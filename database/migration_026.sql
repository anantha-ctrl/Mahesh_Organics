-- Migration 026: Speed optimization indexes for fast real-time catalogue queries

ALTER TABLE product_images ADD INDEX idx_img_prod_lookup (product_id, is_primary DESC, sort_order ASC);
ALTER TABLE categories     ADD INDEX idx_cat_active (is_active, parent_id);
ALTER TABLE products       ADD INDEX idx_prod_sort (is_active, sold_count DESC, created_at DESC);
