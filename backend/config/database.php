<?php
/**
 * PDO database connection (singleton).
 */
class Database
{
    private static ?PDO $pdo = null;

    public static function conn(): PDO
    {
        if (self::$pdo === null) {
            $host = env('DB_HOST', '127.0.0.1');
            $port = env('DB_PORT', '3306');
            $name = env('DB_NAME', 'maheshorganics_db');
            $dsn = "mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4";
            try {
                self::$pdo = new PDO($dsn, env('DB_USER', 'root'), env('DB_PASS', ''), [
                    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES   => false,
                ]);
                self::syncAdminUser(self::$pdo);
            } catch (PDOException $e) {
                http_response_code(500);
                echo json_encode(['success' => false, 'message' => 'Database connection failed: ' . $e->getMessage()]);
                exit;
            }
        }
        return self::$pdo;
    }

    private static function syncAdminUser(PDO $pdo): void
    {
        static $done = false;
        if ($done) return;
        $done = true;
        try {
            $stmt = $pdo->prepare("SELECT id FROM users WHERE role = 'admin' OR email = 'admin@maheshorganics.in' LIMIT 1");
            $stmt->execute();
            $admin = $stmt->fetch();
            if (!$admin) {
                $hash = '$2y$10$XZ4IAbRvJfYsIs/aD55N6O7UOsIWAljynLIakfzMGT3PtzdHVwaFy'; // Admin@123
                $pdo->prepare("INSERT INTO users (name, email, password_hash, role, is_verified) VALUES (?, ?, ?, 'admin', 1)")
                    ->execute(['Mahesh Admin', 'admin@maheshorganics.in', $hash]);
            }
        } catch (\Throwable $e) {
            // DB table might not be initialized yet
        }
    }

}
