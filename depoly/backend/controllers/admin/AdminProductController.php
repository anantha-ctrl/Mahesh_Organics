<?php
class AdminProductController
{
    public function index(array $p): void
    {
        Auth::admin();
        $rows = db()->query(
            "SELECT p.id, p.name, p.slug, p.barcode, p.brand, p.price, p.mrp, p.stock, p.is_active, p.is_featured,
                    p.is_trending, p.rating_avg, p.sold_count, COALESCE(c.name, 'Uncategorized') AS category,
                    (SELECT image_url FROM product_images WHERE product_id=p.id ORDER BY is_primary DESC LIMIT 1) AS image
             FROM products p LEFT JOIN categories c ON c.id=p.category_id ORDER BY p.created_at DESC"
        )->fetchAll();
        Response::success($rows);
    }

    public function store(array $p): void
    {
        Auth::admin();
        $data = Request::body();
        $v = Validator::make($data, [
            'name'        => 'required|min:2|max:200',
            'category_id' => 'required|numeric',
            'price'       => 'required|numeric',
            'mrp'         => 'required|numeric',
        ]);
        if ($v->fails()) {
            Response::error('Validation failed', 422, $v->errors());
        }
        $db = db();
        $slug = AdminCategoryController::slugify($data['name']);
        $barcode = trim((string) ($data['barcode'] ?? '')) ?: null;
        $db->prepare(
            'INSERT INTO products
             (name, slug, barcode, category_id, brand, description, specifications, price, mrp, stock, low_stock_alert,
              is_featured, is_trending, is_active)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
        )->execute([
            $data['name'], $slug, $barcode, (int) $data['category_id'], $data['brand'] ?? null,
            $data['description'] ?? null,
            isset($data['specifications']) ? json_encode($data['specifications']) : null,
            $data['price'], $data['mrp'], (int) ($data['stock'] ?? 0), (int) ($data['low_stock_alert'] ?? 5),
            !empty($data['is_featured']) ? 1 : 0, !empty($data['is_trending']) ? 1 : 0,
            isset($data['is_active']) ? (int) $data['is_active'] : 1,
        ]);
        $productId = (int) $db->lastInsertId();

        // Auto-generate a unique 13-digit EAN-13 barcode when none was supplied.
        if ($barcode === null) {
            $barcode = self::generateBarcode($productId);
            $db->prepare('UPDATE products SET barcode=? WHERE id=?')->execute([$barcode, $productId]);
        }

        $this->syncImages($productId, self::resolveImages((array) ($data['images'] ?? [])));
        $this->syncVariants($productId, $data['variants'] ?? []);

        Response::success(['id' => $productId, 'slug' => $slug, 'barcode' => $barcode], 'Product created', 201);
    }

    /** EAN-13 check digit for a 12-digit numeric string. */
    private static function ean13Check(string $twelve): int
    {
        $sum = 0;
        for ($i = 0; $i < 12; $i++) {
            $sum += (int) $twelve[$i] * ($i % 2 === 0 ? 1 : 3);
        }
        return (10 - ($sum % 10)) % 10;
    }

    /**
     * Deterministic, unique 13-digit EAN-13 barcode for a product.
     * Prefix `200` is reserved for in-store / restricted circulation (safe for a
     * private catalogue), then the 9-digit zero-padded product id, then the check
     * digit — so it is always valid, unique, and stable for reprinting.
     */
    public static function generateBarcode(int $productId): string
    {
        $body = '200' . str_pad((string) $productId, 9, '0', STR_PAD_LEFT); // 12 digits
        return $body . self::ean13Check($body);
    }

    public function update(array $p): void
    {
        Auth::admin();
        $id = (int) $p['id'];
        $data = Request::body();
        $db = db();
        $barcode = trim((string) ($data['barcode'] ?? '')) ?: null;
        $db->prepare(
            'UPDATE products SET name=?, barcode=?, category_id=?, brand=?, description=?, specifications=?,
             price=?, mrp=?, stock=?, low_stock_alert=?, is_featured=?, is_trending=?, is_active=? WHERE id=?'
        )->execute([
            $data['name'], $barcode, (int) $data['category_id'], $data['brand'] ?? null, $data['description'] ?? null,
            isset($data['specifications']) ? json_encode($data['specifications']) : null,
            $data['price'], $data['mrp'], (int) ($data['stock'] ?? 0), (int) ($data['low_stock_alert'] ?? 5),
            !empty($data['is_featured']) ? 1 : 0, !empty($data['is_trending']) ? 1 : 0,
            isset($data['is_active']) ? (int) $data['is_active'] : 1, $id,
        ]);

        // Keep every product barcoded — regenerate a 13-digit EAN-13 if cleared.
        if ($barcode === null) {
            $db->prepare('UPDATE products SET barcode=? WHERE id=?')->execute([self::generateBarcode($id), $id]);
        }

        if (isset($data['variants'])) {
            $db->prepare('DELETE FROM product_variants WHERE product_id=?')->execute([$id]);
            $this->syncVariants($id, $data['variants']);
        }
        // Replace the image set (delete then re-insert) so re-saving doesn't
        // pile up duplicate rows. Only touch images when the client sent them.
        if (isset($data['images'])) {
            // Resolve our own display links to the real image BEFORE deleting the
            // rows they point at — otherwise re-saving a product breaks its images.
            $images = self::resolveImages((array) $data['images']);
            $db->prepare('DELETE FROM product_images WHERE product_id=?')->execute([$id]);
            $this->syncImages($id, $images);
        }
        Response::success(null, 'Product updated');
    }

    public function destroy(array $p): void
    {
        Auth::admin();
        db()->prepare('DELETE FROM products WHERE id=?')->execute([(int) $p['id']]);
        Response::success(null, 'Product deleted');
    }

    /** Bulk activate / deactivate / delete by ids. */
    public function bulk(array $p): void
    {
        Auth::admin();
        $data = Request::body();
        $ids = array_values(array_filter(array_map('intval', (array) ($data['ids'] ?? []))));
        $action = $data['action'] ?? '';
        if (!$ids) {
            Response::error('No products selected', 422);
        }
        $in = implode(',', array_fill(0, count($ids), '?'));
        if ($action === 'delete') {
            db()->prepare("DELETE FROM products WHERE id IN ($in)")->execute($ids);
        } elseif ($action === 'activate' || $action === 'deactivate') {
            $val = $action === 'activate' ? 1 : 0;
            db()->prepare("UPDATE products SET is_active=$val WHERE id IN ($in)")->execute($ids);
        } else {
            Response::error('Invalid bulk action', 422);
        }
        Response::success(['affected' => count($ids)], 'Bulk action applied');
    }

    /**
     * Bulk-create products from parsed CSV rows.
     * Each row: name, category (name or slug), brand, description, price, mrp, stock,
     *           low_stock_alert, pack_sizes ("500 ml:180:30 | 1 L:340:25"),
     *           images (URLs joined by "|"; legacy single "image" also accepted),
     *           barcode (blank = auto EAN-13), featured, trending, active (yes/no).
     * Returns how many were created and per-row errors for the rest.
     */
    public function import(array $p): void
    {
        Auth::admin();
        $rows = Request::input('rows', []);
        if (!is_array($rows) || !$rows) {
            Response::error('No rows to import. Check your CSV file.', 422);
        }

        $db = db();

        // Build a category lookup keyed by lowercased name AND slug.
        $catMap = [];
        foreach ($db->query('SELECT id, name, slug FROM categories')->fetchAll() as $c) {
            $catMap[strtolower(trim($c['name']))] = (int) $c['id'];
            $catMap[strtolower(trim($c['slug']))] = (int) $c['id'];
        }

        $ins = $db->prepare(
            'INSERT INTO products (name, slug, barcode, category_id, brand, description, price, mrp, stock, low_stock_alert,
                                   is_featured, is_trending, is_active)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)'
        );
        $imgIns = $db->prepare(
            'INSERT INTO product_images (product_id, image_url, is_primary, sort_order) VALUES (?,?,?,?)'
        );
        $varIns = $db->prepare(
            'INSERT INTO product_variants (product_id, size, price_diff, stock) VALUES (?,?,?,?)'
        );
        $barcodeUpd = $db->prepare('UPDATE products SET barcode=? WHERE id=?');
        $barcodeCheck = $db->prepare('SELECT COUNT(*) FROM products WHERE barcode=?');
        $catIns = $db->prepare(
            'INSERT INTO categories (name, slug, is_active) VALUES (?,?,1)'
        );

        $yes = static fn($v, int $default): int => ($v === null || trim((string) $v) === '')
            ? $default
            : (in_array(strtolower(trim((string) $v)), ['1', 'yes', 'true', 'active', 'y'], true) ? 1 : 0);

        $created = 0;
        $newCategories = [];
        $errors = [];

        foreach ($rows as $i => $raw) {
            $line = (int) $i + 2; // +1 for header row, +1 for 1-based
            // Normalise headers so "Pack Sizes", "pack-sizes" and "pack_sizes" all work.
            $r = [];
            foreach ((array) $raw as $k => $v) {
                $r[preg_replace('/[\s\-]+/', '_', strtolower(trim((string) $k)))] = is_string($v) ? trim($v) : $v;
            }

            $name = (string) ($r['name'] ?? '');
            $catRaw = (string) ($r['category'] ?? '');

            // Pack sizes: "500 ml:180:30 | 1 L:340:25" → [size, price, stock]
            $packs = [];
            $packError = null;
            $packRaw = (string) ($r['pack_sizes'] ?? '');
            if ($packRaw !== '') {
                foreach (preg_split('/\s*\|\s*/', $packRaw) as $chunk) {
                    if ($chunk === '') continue;
                    $parts = array_map('trim', explode(':', $chunk));
                    $size = $parts[0] ?? '';
                    $pPrice = $parts[1] ?? '';
                    if ($size === '' || $pPrice === '' || !is_numeric($pPrice)) {
                        $packError = "Row $line: pack size \"$chunk\" must look like size:price:stock (e.g. 500 ml:180:30)";
                        break;
                    }
                    $key = strtolower($size);
                    if (isset($packs[$key])) {
                        $packError = "Row $line: pack size \"$size\" is listed twice";
                        break;
                    }
                    $packs[$key] = [$size, (float) $pPrice, max(0, (int) ($parts[2] ?? 0))];
                }
            }
            if ($packError) {
                $errors[] = $packError;
                continue;
            }
            $packs = array_values($packs);

            // Base price: the price column, or the first pack's price when left blank.
            $price = $r['price'] ?? '';
            if (($price === '' || $price === null) && $packs) {
                $price = $packs[0][1];
            }

            if ($name === '' || $price === '' || !is_numeric($price)) {
                $errors[] = "Row $line: 'name' and a numeric 'price' are required";
                continue;
            }
            if ($catRaw === '') {
                $errors[] = "Row $line: 'category' is required";
                continue;
            }

            $barcode = (string) ($r['barcode'] ?? '');
            if ($barcode !== '') {
                $barcodeCheck->execute([$barcode]);
                if ((int) $barcodeCheck->fetchColumn() > 0) {
                    $errors[] = "Row $line: barcode $barcode is already used by another product";
                    continue;
                }
            }
            // Auto-create the category on the fly if it doesn't exist yet,
            // then reuse it for any later rows with the same category.
            $catId = $catMap[strtolower($catRaw)] ?? null;
            if (!$catId) {
                $catSlug = AdminCategoryController::uniqueCategorySlug($catRaw);
                $catIns->execute([$catRaw, $catSlug]);
                $catId = (int) $db->lastInsertId();
                $catMap[strtolower($catRaw)] = $catId;
                $catMap[strtolower($catSlug)] = $catId;
                $newCategories[] = $catRaw;
            }

            $mrp = (isset($r['mrp']) && $r['mrp'] !== '' && is_numeric($r['mrp'])) ? (float) $r['mrp'] : (float) $price;
            // Stock left blank on a pack-size product = total of its pack stocks.
            $stock = (isset($r['stock']) && $r['stock'] !== '')
                ? (int) $r['stock']
                : array_sum(array_map(static fn($p) => $p[2], $packs));
            $lowAlert = (isset($r['low_stock_alert']) && $r['low_stock_alert'] !== '') ? (int) $r['low_stock_alert'] : 5;

            // Images: "images" (URLs joined by |) plus the legacy single "image" column.
            $imgs = [];
            foreach ([(string) ($r['images'] ?? ''), (string) ($r['image'] ?? '')] as $src) {
                foreach (preg_split('/\s*\|\s*/', $src) as $u) {
                    if ($u !== '' && !in_array($u, $imgs, true)) $imgs[] = $u;
                }
            }

            try {
                $db->beginTransaction();
                $ins->execute([
                    $name,
                    $this->uniqueSlug($name),
                    $barcode !== '' ? $barcode : null,
                    $catId,
                    ($r['brand'] ?? '') !== '' ? $r['brand'] : null,
                    ($r['description'] ?? '') !== '' ? $r['description'] : null,
                    (float) $price,
                    $mrp,
                    max(0, $stock),
                    max(0, $lowAlert),
                    $yes($r['featured'] ?? null, 0),
                    $yes($r['trending'] ?? null, 0),
                    $yes($r['active'] ?? null, 1),
                ]);
                $pid = (int) $db->lastInsertId();

                if ($barcode === '') {
                    $barcodeUpd->execute([self::generateBarcode($pid), $pid]);
                }
                foreach ($imgs as $n => $url) {
                    $imgIns->execute([$pid, $url, $n === 0 ? 1 : 0, $n]);
                }
                // Variants store price as a difference from the base price (same as the form).
                foreach ($packs as [$size, $pPrice, $pStock]) {
                    $varIns->execute([$pid, $size, round($pPrice - (float) $price, 2), $pStock]);
                }
                $db->commit();
                $created++;
            } catch (Throwable $e) {
                if ($db->inTransaction()) $db->rollBack();
                $errors[] = "Row $line: " . $e->getMessage();
            }
        }

        Response::success(
            [
                'created'        => $created,
                'failed'         => count($errors),
                'new_categories' => array_values(array_unique($newCategories)),
                'errors'         => array_slice($errors, 0, 20),
            ],
            "Imported $created product(s)" . ($errors ? ', ' . count($errors) . ' skipped' : '')
        );
    }

    /** Generate a slug that is guaranteed unique in the products table. */
    private function uniqueSlug(string $name): string
    {
        $base = AdminCategoryController::slugify($name);
        $slug = $base;
        $db = db();
        $check = $db->prepare('SELECT COUNT(*) FROM products WHERE slug=?');
        $n = 2;
        $check->execute([$slug]);
        while ((int) $check->fetchColumn() > 0) {
            $slug = $base . '-' . $n++;
            $check->execute([$slug]);
        }
        return $slug;
    }

    /** Accepts base64 data URIs or remote URLs; uploads data URIs to Cloudinary when configured. */
    public function uploadImages(array $p): void
    {
        Auth::admin();
        $id = (int) $p['id'];
        $images = Request::input('images', []);
        $stored = $this->syncImages($id, self::resolveImages((array) $images));
        Response::success($stored, 'Images uploaded');
    }

    public function lowStock(array $p): void
    {
        Auth::admin();
        $rows = db()->query(
            'SELECT id, name, stock, low_stock_alert FROM products
             WHERE stock <= low_stock_alert ORDER BY stock ASC'
        )->fetchAll();
        Response::success($rows);
    }

    /** Full inventory: every product with live stock + threshold. */
    public function inventory(array $p): void
    {
        Auth::admin();
        $rows = db()->query(
            "SELECT p.id, p.name, p.brand, p.stock, p.low_stock_alert, p.sold_count, p.is_active,
                    COALESCE(c.name, 'Uncategorized') AS category,
                    (SELECT image_url FROM product_images WHERE product_id=p.id ORDER BY is_primary DESC LIMIT 1) AS image
             FROM products p LEFT JOIN categories c ON c.id = p.category_id
             ORDER BY p.stock ASC, p.name"
        )->fetchAll();

        // Attach pack sizes (each has its own stock) so the screen can edit them too.
        $byProduct = [];
        foreach (db()->query('SELECT id, product_id, size, stock FROM product_variants ORDER BY id')->fetchAll() as $v) {
            $byProduct[$v['product_id']][] = ['id' => (int) $v['id'], 'size' => $v['size'], 'stock' => (int) $v['stock']];
        }
        foreach ($rows as &$r) {
            $r['variants'] = $byProduct[$r['id']] ?? [];
        }
        unset($r);
        Response::success($rows);
    }

    /** Quick stock / threshold update from the inventory screen. */
    public function updateStock(array $p): void
    {
        Auth::admin();
        $data = Request::body();
        $stock = max(0, (int) ($data['stock'] ?? 0));
        if (isset($data['low_stock_alert'])) {
            db()->prepare('UPDATE products SET stock=?, low_stock_alert=? WHERE id=?')
                ->execute([$stock, max(0, (int) $data['low_stock_alert']), (int) $p['id']]);
        } else {
            db()->prepare('UPDATE products SET stock=? WHERE id=?')->execute([$stock, (int) $p['id']]);
        }
        // Optional pack-size stock: [{ id, stock }, …] — only this product's variants.
        if (!empty($data['variants']) && is_array($data['variants'])) {
            $st = db()->prepare('UPDATE product_variants SET stock=? WHERE id=? AND product_id=?');
            foreach ($data['variants'] as $v) {
                if (isset($v['id'])) $st->execute([max(0, (int) ($v['stock'] ?? 0)), (int) $v['id'], (int) $p['id']]);
            }
        }
        Response::success(null, 'Stock updated');
    }

    // ---------- helpers ----------

    /** Replace self-referencing image links with the stored image data/URL. */
    private static function resolveImages(array $images): array
    {
        foreach ($images as $i => $img) {
            if (is_array($img)) {
                $images[$i]['url'] = Img::resolveOwnLink($img['url'] ?? '');
            } else {
                $images[$i] = Img::resolveOwnLink($img);
            }
        }
        return array_values($images);
    }

    private function syncImages(int $productId, array $images): array
    {
        $db = db();
        $stored = [];
        foreach ($images as $i => $img) {
            $url = is_array($img) ? ($img['url'] ?? '') : $img;
            $publicId = null;
            if (str_starts_with($url, 'data:image')) {
                $up = Cloudinary::upload($url);
                if ($up) {
                    $url = $up['url'];
                    $publicId = $up['public_id'];
                }
            }
            if (!$url) {
                continue;
            }
            $db->prepare('INSERT INTO product_images (product_id, image_url, public_id, is_primary, sort_order) VALUES (?,?,?,?,?)')
               ->execute([$productId, $url, $publicId, $i === 0 ? 1 : 0, $i]);
            $stored[] = ['url' => $url, 'public_id' => $publicId];
        }
        return $stored;
    }

    private function syncVariants(int $productId, array $variants): void
    {
        $db = db();
        $stmt = $db->prepare('INSERT INTO product_variants (product_id, size, color, color_hex, sku, price_diff, stock) VALUES (?,?,?,?,?,?,?)');
        foreach ($variants as $v) {
            $stmt->execute([
                $productId, $v['size'] ?? null, $v['color'] ?? null, $v['color_hex'] ?? null,
                $v['sku'] ?? null, (float) ($v['price_diff'] ?? 0), (int) ($v['stock'] ?? 0),
            ]);
        }
    }
}
