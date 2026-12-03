<?php
class MiscController
{
    /**
     * GET /api/products/{id}/thumb — public passthrough for a product's primary image.
     * Keeps list/search JSON tiny: heavy admin-uploaded base64 images are streamed
     * as real binary (cached) here instead of being embedded in every response.
     *   - http(s) URL   → 302 redirect to it
     *   - data:... URI  → decode base64 and stream with the right content-type
     *   - none          → 404
     */
    public function productImage(array $p): void
    {
        $stmt = db()->prepare(
            'SELECT image_url FROM product_images WHERE product_id=? ORDER BY is_primary DESC LIMIT 1'
        );
        $stmt->execute([(int) ($p['id'] ?? 0)]);
        Img::stream($stmt->fetchColumn(), self::width(600));
    }

    /** GET /api/product-images/{id} — one product gallery image. */
    public function productImageById(array $p): void
    {
        $stmt = db()->prepare('SELECT image_url FROM product_images WHERE id=? LIMIT 1');
        $stmt->execute([(int) ($p['id'] ?? 0)]);
        Img::stream($stmt->fetchColumn(), self::width(1200));
    }

    /** GET /api/banners/{id}/image — homepage banner image. */
    public function bannerImage(array $p): void
    {
        $stmt = db()->prepare('SELECT image_url FROM banners WHERE id=? AND is_active=1 LIMIT 1');
        $stmt->execute([(int) ($p['id'] ?? 0)]);
        Img::stream($stmt->fetchColumn(), self::width(1600));
    }

    /** GET /api/categories/{slug}/thumb — public passthrough for a category image. */
    public function categoryImage(array $p): void
    {
        $stmt = db()->prepare('SELECT image_url FROM categories WHERE slug=? LIMIT 1');
        $stmt->execute([(string) ($p['slug'] ?? '')]);
        Img::stream($stmt->fetchColumn(), self::width(800));
    }

    /** Requested width (?w=), snapped to a few sizes so the disk cache stays small. */
    private static function width(int $default): int
    {
        $w = (int) ($_GET['w'] ?? $default);
        foreach ([300, 600, 900, 1200, 1600, 2000] as $s) {
            if ($w <= $s) {
                return $s;
            }
        }
        return 2000;
    }

    /** Absolute base URL of this API (e.g. http://host/MaheshOrganics/backend). */
    public static function apiBase(): string
    {
        $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
        $dir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');
        return $scheme . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost') . $dir;
    }

    public function newsletter(array $p): void
    {
        $email = Request::input('email');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('Valid email required', 422);
        }
        db()->prepare('INSERT IGNORE INTO newsletter (email) VALUES (?)')->execute([$email]);
        Response::success(null, 'Subscribed to newsletter');
    }

    public function contact(array $p): void
    {
        $data = Request::body();
        $v = Validator::make($data, [
            'name'    => 'required|min:2',
            'email'   => 'required|email',
            'message' => 'required|min:5',
        ]);
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }

        $name    = trim($data['name']);
        $email   = trim($data['email']);
        $subject = trim($data['subject'] ?? '') ?: 'New message';
        $message = trim($data['message']);

        // 1) Persist so the team never loses a message (visible in Admin → Messages).
        db()->prepare('INSERT INTO contact_messages (name, email, subject, message) VALUES (?,?,?,?)')
            ->execute([$name, $email, $subject, $message]);

        // 2) Notify the store inbox. Reply-To = customer so a reply reaches them.
        $inbox = Setting::get('store_contact_to') ?: env('MAIL_FROM', 'support@maheshorganics.com');
        $e = fn($s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
        Mailer::send(
            $inbox,
            'Contact form: ' . $subject,
            "<p><b>{$e($name)}</b> &lt;{$e($email)}&gt;</p>"
              . '<p><b>Subject:</b> ' . $e($subject) . '</p>'
              . '<p>' . nl2br($e($message)) . '</p>',
            $email
        );
        Response::success(null, 'Message sent. We will get back to you soon.');
    }

    /** GET /api/landing — public, admin-editable copy for the landing hero + story. */
    public function landing(array $p): void
    {
        Response::success([
            'hero_eyebrow'  => Setting::get('landing_hero_eyebrow', 'Mahesh Organics'),
            'hero_title'    => Setting::get('landing_hero_title', 'Pure. Natural. Wood-Pressed.'),
            'hero_accent'   => Setting::get('landing_hero_accent', 'Oils the traditional way.'),
            'hero_subtitle' => Setting::get('landing_hero_subtitle', 'Cold-pressed groundnut, gingelly and coconut oils from Thoothukudi — no chemicals, no preservatives, just honest goodness.'),
            'hero_cta'      => Setting::get('landing_hero_cta', 'Shop Oils'),
            'hero_cta_link' => Setting::get('landing_hero_cta_link', '/shop'),
            'story_quote'   => Setting::get('landing_story_quote', 'Our mission is simple — bring pure, traditionally pressed oils back to every Indian kitchen.'),
            // Editorial imagery (admin-editable URLs; empty -> frontend uses its built-in default).
            // Uploaded (base64) images are served as small cached WebP links, not inline.
            'hero_image'    => self::landingImg('hero'),
            'intro_image'   => self::landingImg('intro'),
            'men_image'     => self::landingImg('men'),
            'women_image'   => self::landingImg('women'),
            'kids_image'    => self::landingImg('kids'),
            'newarrival_image' => self::landingImg('newarrival'),
        ]);
    }

    private const LANDING_IMAGES = ['hero', 'intro', 'men', 'women', 'kids', 'newarrival'];

    private static function landingImg(string $key): string
    {
        $v = (string) Setting::get("landing_img_$key", '');
        if (!str_starts_with($v, 'data:')) {
            return $v;
        }
        return Img::PREFIX . "api/landing/image/$key?v=" . substr(md5($v), 0, 10);
    }

    /** GET /api/landing/image/{key} — an admin-uploaded landing image (WebP, cached). */
    public function landingImage(array $p): void
    {
        $key = (string) ($p['key'] ?? '');
        if (!in_array($key, self::LANDING_IMAGES, true)) {
            http_response_code(404);
            exit;
        }
        Img::stream(Setting::get("landing_img_$key", ''), self::width(1600));
    }

    /** GET /api/store-info — public store config (contact, announcement, socials…). */
    public function storeInfo(array $p): void
    {
        Response::success([
            'name'              => Setting::get('store_name', 'Mahesh Organics'),
            'logo'              => Setting::get('store_logo', ''),
            'email'             => Setting::get('store_contact_email', 'support@maheshorganics.com'),
            'phone'             => Setting::get('store_contact_phone', '+91 98765 43210'),
            'address'           => Setting::get('store_address', 'Bengaluru, India'),
            'announcement'      => Setting::get('store_announcement', ''),
            'free_shipping_min' => (int) Setting::get('store_free_shipping_min', 1999),
            'instagram'         => Setting::get('store_instagram', ''),
            'facebook'          => Setting::get('store_facebook', ''),
            'twitter'           => Setting::get('store_twitter', ''),
            'whatsapp'          => Setting::get('store_whatsapp', ''),
        ]);
    }

    /**
     * Public payee details for the checkout UPI / QR payment panel.
     * Returns the admin-configured UPI id, payee name, optional static QR image
     * and bank-account details. No secrets here — a UPI id is meant to be shared.
     */
    public function paymentInfo(array $p): void
    {
        $upiId = Setting::get('upi_id', '');
        Response::success([
            'razorpay_enabled' => Razorpay::isConfigured(),
            'upi_enabled'    => $upiId !== '',
            'upi_id'         => $upiId,
            'payee_name'     => Setting::get('upi_payee_name', '') ?: Setting::get('store_name', 'Mahesh Organics'),
            'qr_image'       => Setting::get('upi_qr_image', ''),
            'bank_name'      => Setting::get('bank_name', ''),
            'account_name'   => Setting::get('bank_account_name', ''),
            'account_number' => Setting::get('bank_account_number', ''),
            'ifsc'           => Setting::get('bank_ifsc', ''),
        ]);
    }

    /** Public list of active, non-expired coupons (for the offers banner). */
    public function offers(array $p): void
    {
        $rows = db()->query(
            "SELECT code, type, value, min_order, max_discount, first_order_only, expires_at
             FROM coupons
             WHERE is_active = 1
               AND (expires_at IS NULL OR expires_at > NOW())
               AND (usage_limit IS NULL OR used_count < usage_limit)
             ORDER BY value DESC"
        )->fetchAll();
        Response::success($rows);
    }

    /** Public homepage banners. */
    public function banners(array $p): void
    {
        $rows = db()->query(
            'SELECT id, title, subtitle, cta_label, cta_link, image_url
             FROM banners WHERE is_active = 1 ORDER BY sort_order, id'
        )->fetchAll();
        foreach ($rows as &$r) {
            $r['image_url'] = Img::banner($r['image_url'], (int) $r['id']);
        }
        unset($r);
        Response::success($rows);
    }

    /** Register interest in an out-of-stock product. */
    public function notifyStock(array $p): void
    {
        $data = Request::body();
        $productId = (int) ($data['product_id'] ?? 0);
        $email = $data['email'] ?? null;
        if (!$productId || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('Valid product and email are required', 422);
        }
        db()->prepare(
            'INSERT IGNORE INTO stock_notifications (product_id, email) VALUES (?,?)'
        )->execute([$productId, $email]);
        Response::success(null, "We'll email you when it's back in stock");
    }

    public function recentlyViewed(array $p): void
    {
        $userId = Auth::id();
        $stmt = db()->prepare(
            "SELECT p.*, (SELECT image_url FROM product_images WHERE product_id=p.id ORDER BY is_primary DESC LIMIT 1) AS image
             FROM recently_viewed rv JOIN products p ON p.id=rv.product_id
             WHERE rv.user_id=? AND p.is_active=1 ORDER BY rv.viewed_at DESC LIMIT 10"
        );
        $stmt->execute([$userId]);
        Response::success(Img::mapRows($stmt->fetchAll()));
    }

    public function trackView(array $p): void
    {
        $user = Auth::optional();
        if (!$user) {
            Response::success(null); // anonymous - tracked client-side
        }
        $productId = (int) Request::input('product_id');
        if ($productId) {
            db()->prepare(
                'INSERT INTO recently_viewed (user_id, product_id) VALUES (?,?)
                 ON DUPLICATE KEY UPDATE viewed_at=NOW()'
            )->execute([(int) $user['sub'], $productId]);
        }
        Response::success(null);
    }
}
