-- Repair product images that were saved as links to other (since deleted)
-- product_images rows, e.g. ".../api/product-images/6?w=1200&v=...".
-- Points both oil products back to the original files shipped in /Products/.
-- Safe to run more than once. Matches products by slug, so row ids don't matter.

DELETE pi FROM product_images pi
JOIN products p ON p.id = pi.product_id
WHERE p.slug IN ('wood-pressed-coconut-oil-9282', 'wood-pressed-gingelly-oil-sesame-oil-3585');

INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
SELECT id, '/Products/COCONUT_OIL_fp.PNG', 1, 0 FROM products WHERE slug = 'wood-pressed-coconut-oil-9282'
UNION ALL
SELECT id, '/Products/COCONUT_OIL_bp.PNG', 0, 1 FROM products WHERE slug = 'wood-pressed-coconut-oil-9282'
UNION ALL
SELECT id, '/Products/Gingelly_Oil.PNG', 1, 0 FROM products WHERE slug = 'wood-pressed-gingelly-oil-sesame-oil-3585'
UNION ALL
SELECT id, '/Products/Gingelly_Oil_bp.PNG', 0, 1 FROM products WHERE slug = 'wood-pressed-gingelly-oil-sesame-oil-3585';

-- Any OTHER product still holding a dead self-link: list it so it can be re-uploaded in Admin.
SELECT p.id, p.name, pi.image_url
FROM product_images pi JOIN products p ON p.id = pi.product_id
WHERE pi.image_url LIKE '%/api/product-images/%' OR pi.image_url LIKE '%/api/products/%/thumb%';
