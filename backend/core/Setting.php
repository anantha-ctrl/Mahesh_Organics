<?php
/**
 * Tiny key/value settings accessor backed by the `settings` table.
 * Used for store-wide, admin-editable configuration (contact details, etc.).
 */
class Setting
{
    private static ?array $cache = null;

    /** Read all settings as [key => value]. */
    public static function all(): array
    {
        if (self::$cache === null) {
            try {
                self::$cache = db()->query('SELECT `key`,`value` FROM settings')->fetchAll(PDO::FETCH_KEY_PAIR) ?: [];
            } catch (\Throwable $e) {
                self::$cache = [];
            }
        }
        return self::$cache;
    }

    /** Read a single setting, or $default if absent. */
    public static function get(string $key, $default = null)
    {
        $all = self::all();
        return array_key_exists($key, $all) ? $all[$key] : $default;
    }

    /** Read all settings whose key starts with $prefix as [key => value]. */
    public static function many(string $prefix): array
    {
        $all = self::all();
        $res = [];
        foreach ($all as $k => $v) {
            if (str_starts_with($k, $prefix)) {
                $res[$k] = $v;
            }
        }
        return $res;
    }

    /** Upsert a setting. */
    public static function set(string $key, string $value): void
    {
        db()->prepare(
            'INSERT INTO settings (`key`,`value`) VALUES (?,?) ON DUPLICATE KEY UPDATE `value`=VALUES(`value`)'
        )->execute([$key, $value]);
        if (self::$cache !== null) {
            self::$cache[$key] = $value;
        }
    }
}
