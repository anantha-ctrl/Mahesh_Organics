<?php
/**
 * Razorpay helper - order creation + signature verification (no SDK).
 */
class Razorpay
{
    /** True when both API keys are present in .env. */
    public static function isConfigured(): bool
    {
        return (bool) env('RAZORPAY_KEY_ID') && (bool) env('RAZORPAY_KEY_SECRET');
    }

    /** Create a Razorpay order. Returns the order array or null (error is logged). */
    public static function createOrder(int $amountPaise, string $receipt): ?array
    {
        if (!self::isConfigured()) {
            return null;
        }
        $payload = json_encode([
            'amount'          => $amountPaise,
            'currency'        => 'INR',
            'receipt'         => substr($receipt, 0, 40),
            'payment_capture' => 1,
        ]);
        $ch = curl_init('https://api.razorpay.com/v1/orders');
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => $payload,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_USERPWD        => env('RAZORPAY_KEY_ID') . ':' . env('RAZORPAY_KEY_SECRET'),
            CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
            CURLOPT_TIMEOUT        => 30,
        ]);
        $res = curl_exec($ch);
        $err = curl_error($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        $data = json_decode((string) $res, true);
        if (!isset($data['id'])) {
            error_log("Razorpay createOrder failed (HTTP $code): " . ($err ?: (string) $res));
            return null;
        }
        return $data;
    }

    /** Verify the payment signature returned by Razorpay checkout. */
    public static function verifySignature(string $orderId, string $paymentId, string $signature): bool
    {
        $secret = (string) env('RAZORPAY_KEY_SECRET');
        if ($secret === '' || $orderId === '' || $paymentId === '' || $signature === '') {
            return false;
        }
        $expected = hash_hmac('sha256', "$orderId|$paymentId", $secret);
        return hash_equals($expected, $signature);
    }
}
