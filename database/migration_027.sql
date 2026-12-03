-- Migration 027: default oil categories (Mahesh Organics).
INSERT INTO categories (name, slug, image_url, description, is_active)
SELECT 'Groundnut Oil', 'groundnut-oil', 'https://images.unsplash.com/photo-1567892737950-30c4db37cd89?auto=format&fit=crop&w=600&q=80', 'Wood-pressed (chekku) groundnut oil for everyday cooking.', 1
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'groundnut-oil');

INSERT INTO categories (name, slug, image_url, description, is_active)
SELECT 'Gingelly Oil', 'gingelly-oil', 'https://images.unsplash.com/photo-1590518563786-901882bf6f82?auto=format&fit=crop&w=600&q=80', 'Traditional wood-pressed gingelly (sesame) oil.', 1
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'gingelly-oil');

INSERT INTO categories (name, slug, image_url, description, is_active)
SELECT 'Coconut Oil', 'coconut-oil', 'https://images.unsplash.com/photo-1560769680-ba2f3767c785?auto=format&fit=crop&w=600&q=80', 'Pure cold-pressed coconut oil for cooking, hair & skin.', 1
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'coconut-oil');
