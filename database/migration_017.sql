-- Migration 017: admin-editable landing (homepage) storytelling copy.
--   Powers the premium landing hero + brand-story quote, live from the DB.

INSERT INTO settings (`key`, `value`) VALUES
  ('landing_hero_eyebrow',  'Mahesh Organics'),
  ('landing_hero_title',    'Pure. Natural. Wood-Pressed.'),
  ('landing_hero_accent',   'Oils the traditional way.'),
  ('landing_hero_subtitle', 'Cold-pressed groundnut, gingelly and coconut oils from Thoothukudi — no chemicals, no preservatives, just honest goodness.'),
  ('landing_hero_cta',      'Shop Oils'),
  ('landing_hero_cta_link', '/shop'),
  ('landing_story_quote',   'Our mission is simple — bring pure, traditionally pressed oils back to every Indian kitchen.')
ON DUPLICATE KEY UPDATE `value` = `value`;
