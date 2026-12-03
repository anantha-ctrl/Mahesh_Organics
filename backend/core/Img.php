<?php
/**
 * Image helpers: keep heavy base64 (data:) images OUT of JSON responses and
 * serve them as small, cached WebP files instead.
 *
 * JSON gets a short link like "@api/api/products/12/thumb?w=600&v=ab12cd34".
 * The frontend's API client expands the "@api/" prefix to its own API base,
 * so it works on localhost, over the LAN / tunnels and in production alike.
 */
class Img
{
    public const PREFIX = '@api/';

    /** Short version tag so browsers can cache forever and still see a new upload. */
    private static function ver(string $data): string
    {
        return substr(md5($data), 0, 10);
    }

    /** Link for a product's primary image (only rewritten when it is a data: URI). */
    public static function productThumb($value, int $productId, int $w = 600): ?string
    {
        if (!is_string($value) || !str_starts_with($value, 'data:')) {
            return $value;
        }
        return self::PREFIX . "api/products/$productId/thumb?w=$w&v=" . self::ver($value);
    }

    /** Link for one specific product image row. */
    public static function productImage($value, int $imageId, int $w = 1200): ?string
    {
        if (!is_string($value) || !str_starts_with($value, 'data:')) {
            return $value;
        }
        return self::PREFIX . "api/product-images/$imageId?w=$w&v=" . self::ver($value);
    }

    /** Link for a homepage banner. */
    public static function banner($value, int $bannerId, int $w = 1600): ?string
    {
        if (!is_string($value) || !str_starts_with($value, 'data:')) {
            return $value;
        }
        return self::PREFIX . "api/banners/$bannerId/image?w=$w&v=" . self::ver($value);
    }

    /**
     * The admin forms load images as our own display links
     * ("@api/api/product-images/6?…" or its expanded "https://site/backend/api/…").
     * When such a link is saved back, turn it into the image actually stored
     * (data: URI / external URL), so the row never points at another row that
     * may be deleted. Follows chains left by older saves. Returns '' when the
     * link points at nothing any more.
     */
    public static function resolveOwnLink($url): string
    {
        $url = is_string($url) ? trim($url) : '';
        for ($hop = 0; $hop < 5 && $url !== ''; $hop++) {
            if (str_starts_with($url, 'data:')) {
                return $url;
            }
            $path = (string) parse_url(
                str_starts_with($url, self::PREFIX) ? '/' . substr($url, strlen(self::PREFIX)) : $url,
                PHP_URL_PATH
            );
            if (preg_match('#/api/product-images/(\d+)$#', $path, $m)) {
                $stmt = db()->prepare('SELECT image_url FROM product_images WHERE id=?');
                $stmt->execute([(int) $m[1]]);
            } elseif (preg_match('#/api/products/(\d+)/thumb$#', $path, $m)) {
                $stmt = db()->prepare('SELECT image_url FROM product_images WHERE product_id=? ORDER BY is_primary DESC, sort_order LIMIT 1');
                $stmt->execute([(int) $m[1]]);
            } elseif (preg_match('#/api/banners/(\d+)/image$#', $path, $m)) {
                $stmt = db()->prepare('SELECT image_url FROM banners WHERE id=?');
                $stmt->execute([(int) $m[1]]);
            } elseif (preg_match('#/api/categories/([^/]+)/thumb$#', $path, $m)) {
                $stmt = db()->prepare('SELECT image_url FROM categories WHERE slug=?');
                $stmt->execute([urldecode($m[1])]);
            } else {
                return $url; // a normal external / Cloudinary URL
            }
            $url = trim((string) $stmt->fetchColumn());
        }
        return $url;
    }

    /** Rewrite the `image` field of a list of product rows. */
    public static function mapRows(array $rows, string $idKey = 'id', int $w = 600): array
    {
        foreach ($rows as &$r) {
            if (isset($r['image'])) {
                $r['image'] = self::productThumb($r['image'], (int) ($r[$idKey] ?? 0), $w);
            }
        }
        unset($r);
        return $rows;
    }

    /**
     * Stream an image reference as a compact, cached binary:
     *   http(s) URL → 302 redirect; data: URI → resized WebP (disk-cached); else 404.
     */
    public static function stream($img, int $w = 1200): void
    {
        if (!$img) {
            http_response_code(404);
            exit;
        }
        if (preg_match('#^https?://#i', $img)) {
            header('Location: ' . $img, true, 302);
            exit;
        }
        if (!str_starts_with($img, 'data:') || !preg_match('#^data:([^;,]*)[^,]*,(.*)$#s', $img, $m)) {
            http_response_code(404);
            exit;
        }

        $w = max(64, min(2000, $w));
        $etag = '"' . md5($img) . "-$w\"";
        // Versioned links (?v=) never change, so let browsers keep them for a year.
        $cache = isset($_GET['v']) ? 'public, max-age=31536000, immutable' : 'public, max-age=86400';
        header('Cache-Control: ' . $cache);
        header('ETag: ' . $etag);
        if (trim($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) {
            http_response_code(304);
            exit;
        }

        $mime = $m[1] !== '' ? $m[1] : 'image/png';
        $raw = base64_decode($m[2], true);
        if ($raw === false) {
            http_response_code(404);
            exit;
        }

        // Resize + convert to WebP once, then reuse the cached file.
        $out = self::optimised($raw, $mime, $w, trim($etag, '"'));
        if ($out) {
            [$bytes, $mime] = $out;
        } else {
            $bytes = $raw; // GD missing / unsupported format: send the original
        }

        header('Content-Type: ' . $mime);
        header('Content-Length: ' . strlen($bytes));
        echo $bytes;
        exit;
    }

    /** @return array{0:string,1:string}|null [bytes, mime] */
    private static function optimised(string $raw, string $mime, int $w, string $key): ?array
    {
        if (!function_exists('imagecreatefromstring') || !function_exists('imagewebp') || $mime === 'image/svg+xml' || $mime === 'image/gif') {
            return null;
        }
        $dir = BASE_PATH . '/storage/img-cache';
        $file = "$dir/$key.webp";
        if (is_file($file)) {
            return [(string) file_get_contents($file), 'image/webp'];
        }

        $src = @imagecreatefromstring($raw);
        if (!$src) {
            return null;
        }
        $sw = imagesx($src);
        $sh = imagesy($src);
        if ($sw > $w) {
            $nh = (int) round($sh * $w / $sw);
            $dst = imagecreatetruecolor($w, $nh);
            imagealphablending($dst, false);
            imagesavealpha($dst, true);
            imagecopyresampled($dst, $src, 0, 0, 0, 0, $w, $nh, $sw, $sh);
            imagedestroy($src);
            $src = $dst;
        } else {
            imagepalettetotruecolor($src);
            imagealphablending($src, false);
            imagesavealpha($src, true);
        }

        ob_start();
        imagewebp($src, null, 80);
        $bytes = (string) ob_get_clean();
        imagedestroy($src);
        if ($bytes === '' || strlen($bytes) >= strlen($raw)) {
            return null; // not worth it
        }
        if (!is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }
        @file_put_contents($file, $bytes);
        return [$bytes, 'image/webp'];
    }
}
