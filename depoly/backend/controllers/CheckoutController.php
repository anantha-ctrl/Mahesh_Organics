<?php
class CheckoutController
{
    /**
     * Create a pending order + Razorpay order. Frontend opens Razorpay checkout with the returned data.
     */
    public function createOrder(array $p): void
    {
        if (!Razorpay::isConfigured()) {
            Response::error('Online card/UPI payment is not configured. Please choose another payment method.', 400);
        }

        $userId = Auth::id();
        $d = OrderController::buildOrderData($userId, Request::body());
        $amount = (int) round($d['total'] * 100);
        if ($amount < 100) {
            Response::error('Order amount is too low for online payment', 400);
        }

        $rzpOrder = Razorpay::createOrder($amount, $d['order_number']);
        if (!$rzpOrder) {
            Response::error('Could not reach the payment gateway. Please try again in a moment.', 502);
        }

        $orderId = OrderController::persistOrder($userId, $d, 'razorpay', 'pending', $rzpOrder['id']);

        $u = db()->prepare('SELECT name, email, phone FROM users WHERE id=?');
        $u->execute([$userId]);
        $user = $u->fetch() ?: [];

        Response::success([
            'order_id'          => $orderId,
            'order_number'      => $d['order_number'],
            'amount'            => $amount,
            'currency'          => 'INR',
            'razorpay_order_id' => $rzpOrder['id'],
            'razorpay_key'      => env('RAZORPAY_KEY_ID'),
            'store_name'        => Setting::get('store_name', 'Mahesh Organics'),
            'prefill'           => [
                'name'    => $d['address']['full_name'] ?? ($user['name'] ?? ''),
                'email'   => $user['email'] ?? '',
                'contact' => $d['address']['phone'] ?? ($user['phone'] ?? ''),
            ],
        ], 'Order created. Proceed to payment.', 201);
    }

    /**
     * Verify the Razorpay signature and finalize the order.
     */
    public function verify(array $p): void
    {
        $userId = Auth::id();
        $data = Request::body();
        $orderId = (int) ($data['order_id'] ?? 0);

        $db = db();
        $stmt = $db->prepare("SELECT * FROM orders WHERE id=? AND user_id=? AND payment_method='razorpay'");
        $stmt->execute([$orderId, $userId]);
        $order = $stmt->fetch();
        if (!$order) {
            Response::error('Order not found', 404);
        }
        if ($order['payment_status'] === 'paid') {
            Response::success(['order_id' => $orderId, 'order_number' => $order['order_number']], 'Already paid');
        }

        $rzpOrderId = (string) ($data['razorpay_order_id'] ?? '');
        $paymentId = (string) ($data['razorpay_payment_id'] ?? '');
        $signature = (string) ($data['razorpay_signature'] ?? '');

        // The payment must belong to the Razorpay order we created for THIS order,
        // and the signature must be valid. There is no client-controlled bypass.
        $ok = $rzpOrderId !== ''
            && hash_equals((string) $order['razorpay_order_id'], $rzpOrderId)
            && Razorpay::verifySignature($rzpOrderId, $paymentId, $signature);

        if (!$ok) {
            $db->prepare("UPDATE orders SET payment_status='failed' WHERE id=?")->execute([$orderId]);
            Response::error('Payment verification failed', 400);
        }

        // Guard against double-finalising on concurrent verify calls.
        $upd = $db->prepare(
            "UPDATE orders SET payment_status='paid', status='processing', razorpay_payment_id=?
             WHERE id=? AND payment_status<>'paid'"
        );
        $upd->execute([$paymentId, $orderId]);

        if ($upd->rowCount() > 0) {
            // Decrement stock, bump coupon usage, send confirmation email.
            OrderController::finalizeFromDb($orderId);
            $db->prepare('DELETE FROM cart WHERE user_id=?')->execute([$userId]);
        }

        Response::success(['order_id' => $orderId, 'order_number' => $order['order_number']], 'Payment successful');
    }

    /**
     * Customer closed the Razorpay window without paying — cancel the unpaid order
     * so it doesn't linger as "pending" (stock was never decremented for it).
     */
    public function abandon(array $p): void
    {
        $userId = Auth::id();
        $orderId = (int) (Request::body()['order_id'] ?? 0);
        db()->prepare(
            "UPDATE orders SET status='cancelled', payment_status='failed'
             WHERE id=? AND user_id=? AND payment_method='razorpay' AND payment_status<>'paid'"
        )->execute([$orderId, $userId]);
        Response::success(null, 'Payment cancelled');
    }
}
