-- Migration 002: banners + stock notifications (marketing / admin features)
USE maheshorganics_db;

CREATE TABLE IF NOT EXISTS banners (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    title       VARCHAR(160)    NOT NULL,
    subtitle    VARCHAR(200)    DEFAULT NULL,
    cta_label   VARCHAR(80)     DEFAULT NULL,
    cta_link    VARCHAR(200)    DEFAULT NULL,
    image_url   VARCHAR(500)    NOT NULL,
    sort_order  INT             NOT NULL DEFAULT 0,
    is_active   TINYINT(1)      NOT NULL DEFAULT 1,
    created_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS stock_notifications (
    id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    product_id  BIGINT UNSIGNED NOT NULL,
    email       VARCHAR(160)    NOT NULL,
    notified    TINYINT(1)      NOT NULL DEFAULT 0,
    created_at  TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_notify (product_id, email),
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO banners (title, subtitle, cta_label, cta_link, image_url, sort_order)
SELECT * FROM (
    SELECT 'Pure Wood-Pressed Oils' t, 'Traditional Chekku Goodness' s, 'Shop Oils' cl, '/shop' clk,
           'https://images.unsplash.com/photo-1768689033119-c3ac1e437d20?w=1600' i, 0 o
    UNION ALL SELECT 'Groundnut & Gingelly', 'For Everyday Cooking', 'Shop Groundnut Oil', '/category/groundnut-oil',
           'https://images.unsplash.com/photo-1720468750623-39e9a09f5067?w=1600', 1
    UNION ALL SELECT 'Cold-Pressed Coconut', 'Fresh Batches Every Week', 'Shop Coconut Oil', '/category/coconut-oil',
           'https://images.unsplash.com/photo-1652282556241-0ce13285d00f?w=1600', 2
) seed
WHERE NOT EXISTS (SELECT 1 FROM banners LIMIT 1);
