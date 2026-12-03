<?php
/**
 * Authentication & profile.
 */
class AuthController
{
    /**
     * POST /api/auth/google — sign in / sign up with a Google access token.
     * The frontend obtains the token via Google Identity Services; here we
     * validate it really belongs to OUR app, fetch the verified profile, then
     * find-or-create the user and issue our own JWT.
     */
    public function googleLogin(array $p): void
    {
        $clientId = env('GOOGLE_CLIENT_ID');
        if (!$clientId) {
            Response::error('Google sign-in is not configured on the server.', 503);
        }
        $token = trim((string) (Request::body()['access_token'] ?? ''));
        if ($token === '') {
            Response::error('Missing Google token', 422);
        }

        // 1) Validate the token and confirm it was issued for THIS client.
        $info = self::httpJson('https://oauth2.googleapis.com/tokeninfo?access_token=' . urlencode($token));
        $aud = $info['aud'] ?? $info['azp'] ?? null;
        if (!$info || $aud !== $clientId) {
            Response::error('Invalid or mismatched Google token', 401);
        }

        // 2) Fetch the verified profile.
        $profile = self::httpJson('https://www.googleapis.com/oauth2/v3/userinfo', $token);
        $email = $profile['email'] ?? ($info['email'] ?? null);
        if (!$email) {
            Response::error('Google account did not return an email', 422);
        }
        $name    = $profile['name'] ?? explode('@', $email)[0];
        $picture = $profile['picture'] ?? null;

        // 3) Find or create the user (Google accounts are pre-verified).
        $db = db();
        $u = $db->prepare('SELECT * FROM users WHERE email=?');
        $u->execute([$email]);
        $user = $u->fetch();

        if (!$user) {
            $db->prepare('INSERT INTO users (name, email, password_hash, is_verified, avatar_url, referral_code) VALUES (?,?,?,?,?,?)')
               ->execute([
                   $name, $email,
                   password_hash(bin2hex(random_bytes(16)), PASSWORD_BCRYPT), // unusable random password
                   1, $picture, LoyaltyController::makeReferralCode($db),
               ]);
            $u->execute([$email]);
            $user = $u->fetch();
        } elseif ((int) $user['is_verified'] === 0) {
            $db->prepare('UPDATE users SET is_verified=1 WHERE id=?')->execute([$user['id']]);
            $user['is_verified'] = 1;
        }

        if (($user['status'] ?? '') === 'blocked') {
            Response::error('Your account has been blocked', 403);
        }

        Response::success($this->authPayload($user), 'Signed in with Google');
    }

    /** GET JSON over HTTPS (optionally with a bearer token). Returns null on failure. */
    private static function httpJson(string $url, ?string $bearer = null): ?array
    {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 15,
            CURLOPT_SSL_VERIFYPEER => true,
        ]);
        if ($bearer) {
            curl_setopt($ch, CURLOPT_HTTPHEADER, ['Authorization: Bearer ' . $bearer]);
        }
        $res  = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($code !== 200 || !$res) {
            return null;
        }
        $json = json_decode($res, true);
        return is_array($json) ? $json : null;
    }

    public function register(array $p): void
    {
        $data = Request::body();
        $v = Validator::make($data, [
            'name'     => 'required|min:2|max:120',
            'email'    => 'required|email',
            'password' => 'required|min:6|confirmed',
        ]);
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }

        // Phone is required: 10-digit Indian mobile, optional +91 / 0 prefix.
        $phone = preg_replace('/[\s\-()]/', '', (string) ($data['phone'] ?? ''));
        $phone = preg_replace('/^(\+?91|0)(?=\d{10}$)/', '', $phone);
        if (!preg_match('/^[6-9]\d{9}$/', $phone)) {
            Response::error('Please enter a valid 10-digit mobile number', 422, ['phone' => 'Please enter a valid 10-digit mobile number']);
        }
        $data['phone'] = $phone;

        $db = db();
        $exists = $db->prepare('SELECT id, is_verified FROM users WHERE email = ?');
        $exists->execute([$data['email']]);
        if ($row = $exists->fetch()) {
            if ((int) $row['is_verified'] === 1) {
                Response::error('Email already registered', 409);
            }
            $userId = (int) $row['id'];
            $db->prepare('UPDATE users SET name=?, phone=?, password_hash=? WHERE id=?')
               ->execute([$data['name'], $data['phone'], password_hash($data['password'], PASSWORD_BCRYPT), $userId]);
        } else {
            $stmt = $db->prepare('INSERT INTO users (name, email, phone, password_hash, referral_code) VALUES (?,?,?,?,?)');
            $stmt->execute([
                $data['name'], $data['email'], $data['phone'] ?? null,
                password_hash($data['password'], PASSWORD_BCRYPT),
                LoyaltyController::makeReferralCode($db),
            ]);
            $userId = (int) $db->lastInsertId();
        }

        $this->issueOtp($userId, $data['name'], $data['email']);
        Response::success(['email' => $data['email']], 'Registered. OTP sent to email.', 201);
    }

    public function verifyOtp(array $p): void
    {
        $data = Request::body();
        $v = Validator::make($data, ['email' => 'required|email', 'otp' => 'required']);
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }

        $db = db();
        $user = $this->userByEmail($data['email']);
        if (!$user) {
            Response::error('User not found', 404);
        }
        $stmt = $db->prepare(
            "SELECT * FROM auth_tokens WHERE user_id=? AND type='email_otp' AND used=0
             AND expires_at > NOW() ORDER BY id DESC LIMIT 1"
        );
        $stmt->execute([$user['id']]);
        $token = $stmt->fetch();
        if (!$token || !hash_equals($token['token'], (string) $data['otp'])) {
            Response::error('Invalid or expired OTP', 400);
        }

        $db->prepare('UPDATE auth_tokens SET used=1 WHERE id=?')->execute([$token['id']]);
        $db->prepare('UPDATE users SET is_verified=1 WHERE id=?')->execute([$user['id']]);

        Response::success($this->authPayload($user), 'Email verified successfully');
    }

    public function resendOtp(array $p): void
    {
        $email = Request::input('email');
        $user = $this->userByEmail($email);
        if (!$user) {
            Response::error('User not found', 404);
        }
        $this->issueOtp((int) $user['id'], $user['name'], $user['email']);
        Response::success(null, 'OTP resent');
    }

    public function login(array $p): void
    {
        $data = Request::body();
        $v = Validator::make($data, ['email' => 'required|email', 'password' => 'required']);
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }

        $user = $this->userByEmail($data['email']);
        if (!$user || !password_verify($data['password'], $user['password_hash'])) {
            Response::error('Invalid credentials', 401);
        }
        if (($user['role'] ?? '') === 'cashier') {
            // The in-store billing (POS) counter has been removed, so cashier logins are retired.
            Response::error('Cashier accounts are no longer in use', 403);
        }
        if ($user['status'] === 'blocked') {
            Response::error('Your account has been blocked', 403);
        }
        if ((int) $user['is_verified'] === 0) {
            $this->issueOtp((int) $user['id'], $user['name'], $user['email']);
            Response::error('Please verify your email. A new OTP has been sent.', 403, ['needs_verification' => true]);
        }

        Response::success($this->authPayload($user), 'Login successful');
    }

    public function logout(array $p): void
    {
        // Stateless JWT - client simply discards the token.
        Response::success(null, 'Logged out');
    }

    /*
     * Forgot-password flow (3 steps), all stored as auth_tokens type 'password_reset':
     *   1. forgotPassword   → emails a 6-digit OTP (10 min)
     *   2. verifyResetOtp   → checks the OTP, returns a one-time reset token (48 hex, 15 min)
     *   3. resetPassword    → sets the new password using that reset token
     * OTP rows are 6 chars, reset-token rows are 48 chars — the length keeps them apart.
     */
    public function forgotPassword(array $p): void
    {
        $email = trim((string) Request::input('email'));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('Please enter a valid email address', 422, ['email' => 'Please enter a valid email address']);
        }
        $user = $this->userByEmail($email);
        // Always respond the same way to avoid revealing which emails are registered.
        if ($user && ($user['status'] ?? '') !== 'blocked') {
            $db = db();
            // Only the newest code is valid.
            $db->prepare("UPDATE auth_tokens SET used=1 WHERE user_id=? AND type='password_reset' AND used=0")
               ->execute([$user['id']]);
            $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            $db->prepare(
                "INSERT INTO auth_tokens (user_id, token, type, expires_at)
                 VALUES (?,?,'password_reset', DATE_ADD(NOW(), INTERVAL 10 MINUTE))"
            )->execute([$user['id'], $otp]);
            $sent = Mailer::send($user['email'], 'Your ' . Mailer::brand() . ' password reset code',
                Mailer::resetOtpTemplate($user['name'], $otp));
            if (!$sent) {
                Response::error('We couldn\'t send the email right now. Please try again in a moment.', 502);
            }
        }
        Response::success(['email' => $email], 'If an account exists for this email, a reset code has been sent.');
    }

    public function verifyResetOtp(array $p): void
    {
        $data = Request::body();
        $v = Validator::make($data, ['email' => 'required|email', 'otp' => 'required']);
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }
        $db = db();
        $user = $this->userByEmail($data['email']);
        if (!$user) {
            Response::error('Invalid or expired code', 400);
        }
        $stmt = $db->prepare(
            "SELECT * FROM auth_tokens WHERE user_id=? AND type='password_reset' AND used=0
             AND CHAR_LENGTH(token)=6 AND expires_at > NOW() ORDER BY id DESC LIMIT 1"
        );
        $stmt->execute([$user['id']]);
        $row = $stmt->fetch();
        if (!$row || !hash_equals($row['token'], (string) $data['otp'])) {
            if ($row) {
                // Each wrong guess cuts 2 minutes off the code's life → roughly 5 tries max.
                $db->prepare('UPDATE auth_tokens SET expires_at = DATE_SUB(expires_at, INTERVAL 2 MINUTE) WHERE id=?')
                   ->execute([$row['id']]);
            }
            Response::error('Invalid or expired code', 400);
        }
        $db->prepare('UPDATE auth_tokens SET used=1 WHERE id=?')->execute([$row['id']]);

        $resetToken = bin2hex(random_bytes(24)); // 48 chars
        $db->prepare(
            "INSERT INTO auth_tokens (user_id, token, type, expires_at)
             VALUES (?,?,'password_reset', DATE_ADD(NOW(), INTERVAL 15 MINUTE))"
        )->execute([$user['id'], $resetToken]);

        Response::success(['reset_token' => $resetToken], 'Code verified. You can now set a new password.');
    }

    public function resetPassword(array $p): void
    {
        $data = Request::body();
        $v = Validator::make($data, [
            'email'    => 'required|email',
            'token'    => 'required',
            'password' => 'required|min:6|confirmed',
        ]);
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }
        $db = db();
        $user = $this->userByEmail($data['email']);
        if (!$user) {
            Response::error('Invalid reset request', 400);
        }
        $stmt = $db->prepare(
            "SELECT * FROM auth_tokens WHERE user_id=? AND token=? AND type='password_reset'
             AND used=0 AND CHAR_LENGTH(token)=48 AND expires_at > NOW() LIMIT 1"
        );
        $stmt->execute([$user['id'], (string) $data['token']]);
        $token = $stmt->fetch();
        if (!$token) {
            Response::error('Your reset session has expired. Please request a new code.', 400);
        }
        // Verifying the emailed code also proves the email address.
        $db->prepare('UPDATE users SET password_hash=?, is_verified=1 WHERE id=?')
           ->execute([password_hash($data['password'], PASSWORD_BCRYPT), $user['id']]);
        $db->prepare("UPDATE auth_tokens SET used=1 WHERE user_id=? AND type='password_reset' AND used=0")
           ->execute([$user['id']]);
        Response::success(null, 'Password reset successful');
    }

    public function me(array $p): void
    {
        $id = Auth::id();
        $stmt = db()->prepare('SELECT id, name, email, phone, role, avatar_url, created_at FROM users WHERE id=?');
        $stmt->execute([$id]);
        $user = $stmt->fetch();
        if (!$user) {
            Response::error('User not found', 404);
        }
        // Sliding session: hand back a fresh token so an active user's 7-day
        // window keeps rolling forward — they're never silently logged out
        // mid-use. The client swaps this in for the one it sent.
        $user['token'] = Jwt::encode(['sub' => (int) $user['id'], 'role' => $user['role'], 'name' => $user['name']]);
        Response::success($user);
    }

    public function updateProfile(array $p): void
    {
        $id = Auth::id();
        $data = Request::body();
        $v = Validator::make($data, ['name' => 'required|min:2|max:120']);
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }
        db()->prepare('UPDATE users SET name=?, phone=? WHERE id=?')
            ->execute([$data['name'], $data['phone'] ?? null, $id]);
        $this->me($p);
    }

    /**
     * Set or remove the profile photo. Body: { avatar: "data:image/...;base64,..." | null }.
     * Uploads to Cloudinary when configured; otherwise stores the (client-resized) data URI.
     */
    public function updateAvatar(array $p): void
    {
        $id = Auth::id();
        $avatar = Request::input('avatar');

        if ($avatar === null || $avatar === '') {
            db()->prepare('UPDATE users SET avatar_url=NULL WHERE id=?')->execute([$id]);
            $this->me($p);
        }

        if (!is_string($avatar) || !preg_match('#^data:image/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$#', $avatar)) {
            Response::error('Please upload a PNG, JPG or WEBP image', 422);
        }
        if (strlen($avatar) > 2 * 1024 * 1024) {
            Response::error('Image is too large (max 1.5 MB)', 422);
        }

        $url = $avatar;
        $up = Cloudinary::upload($avatar, 'maheshorganics/avatars');
        if ($up) {
            $url = $up['url'];
        }
        db()->prepare('UPDATE users SET avatar_url=? WHERE id=?')->execute([$url, $id]);
        $this->me($p);
    }

    public function changePassword(array $p): void
    {
        $id = Auth::id();
        $data = Request::body();
        $v = Validator::make($data, [
            'current_password' => 'required',
            'password'         => 'required|min:6|confirmed',
        ]);
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }
        $stmt = db()->prepare('SELECT password_hash FROM users WHERE id=?');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row || !password_verify($data['current_password'], $row['password_hash'])) {
            Response::error('Current password is incorrect', 400);
        }
        db()->prepare('UPDATE users SET password_hash=? WHERE id=?')
            ->execute([password_hash($data['password'], PASSWORD_BCRYPT), $id]);
        Response::success(null, 'Password changed');
    }

    // ---------- helpers ----------

    private function issueOtp(int $userId, string $name, string $email): void
    {
        $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        db()->prepare(
            "INSERT INTO auth_tokens (user_id, token, type, expires_at)
             VALUES (?,?,'email_otp', DATE_ADD(NOW(), INTERVAL 10 MINUTE))"
        )->execute([$userId, $otp]);
        Mailer::send($email, 'Your ' . Mailer::brand() . ' verification code', Mailer::otpTemplate($name, $otp));
    }

    private function userByEmail(?string $email): ?array
    {
        if (!$email) {
            return null;
        }
        $stmt = db()->prepare('SELECT * FROM users WHERE email=?');
        $stmt->execute([$email]);
        return $stmt->fetch() ?: null;
    }

    private function authPayload(array $user): array
    {
        $token = Jwt::encode(['sub' => (int) $user['id'], 'role' => $user['role'], 'name' => $user['name']]);
        return [
            'token' => $token,
            'user'  => [
                'id'    => (int) $user['id'],
                'name'  => $user['name'],
                'email' => $user['email'],
                'role'  => $user['role'],
                'phone' => $user['phone'],
                'avatar_url' => $user['avatar_url'] ?? null,
            ],
        ];
    }
}
