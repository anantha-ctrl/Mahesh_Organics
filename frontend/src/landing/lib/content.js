// Curated imagery + copy for the landing experience.
// (Unsplash — cold-pressed / wood-pressed oil photography.)

const u = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export const IMG = {
  hero: u('1768689033119-c3ac1e437d20', 1400),       // golden oil pouring from the press
  intro: u('1720468750623-39e9a09f5067', 1000),      // glass bottles of fresh oil
  men: u('1552592074-ea7a91b851b3', 1100),           // (featured showcase) oil bottle close-up
  newArrival: u('1652282556241-0ce13285d00f', 1600), // oil flowing over spoons
  story: u('1765118527220-da9c7a560b13', 1200),      // oil poured into a bowl of herbs
};

// Fallback oil categories (used when the DB has none).
export const CATEGORIES = [
  { name: 'Groundnut Oil', to: '/category/groundnut-oil', img: u('1567892737950-30c4db37cd89', 600) },
  { name: 'Gingelly Oil', to: '/category/gingelly-oil', img: u('1590518563786-901882bf6f82', 600) },
  { name: 'Coconut Oil', to: '/category/coconut-oil', img: u('1560769680-ba2f3767c785', 600) },
];

export const SEASONS = [
  { name: 'Groundnut', tone: 'Wood-pressed for everyday South Indian cooking', img: u('1567892737950-30c4db37cd89', 900) },
  { name: 'Gingelly', tone: 'Rich sesame oil for kuzhambu, pickles & oil baths', img: u('1590518563786-901882bf6f82', 900) },
  { name: 'Coconut', tone: 'Pure cold-pressed coconut for cooking, hair & skin', img: u('1560769680-ba2f3767c785', 900) },
  { name: 'Cold Pressed', tone: 'Slow-pressed at low heat to keep nutrients intact', img: u('1768689033119-c3ac1e437d20', 900) },
  { name: 'Hair & Body', tone: 'Traditional oils for massage and hair care', img: u('1722933375700-e297a7996265', 900) },
];

export const TESTIMONIALS = [
  { name: 'Aarohi Menon', role: 'Home Chef', quote: 'The groundnut oil smells exactly like the chekku oil my grandmother used. Food tastes so much better.', img: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80' },
  { name: 'Kabir Rao', role: 'Fitness Coach', quote: 'Pure, chemical-free and freshly pressed. I switched my whole family to wood-pressed oils.', img: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80' },
  { name: 'Meera Nair', role: 'Mother of two', quote: 'The gingelly oil is perfect for our Sunday oil bath. You can feel the quality.', img: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80' },
  { name: 'Dev Sharma', role: 'Restaurant Owner', quote: 'Consistent quality in every can, delivered on time. Worth every rupee.', img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80' },
];

export const INSTAGRAM = [
  u('1552592074-ea7a91b851b3', 500),
  u('1611608927037-4e8da6aa170e', 500),
  u('1640958903174-936043ea7c17', 500),
  u('1652282556241-0ce13285d00f', 500),
  u('1666694890460-37ec16b0df47', 500),
  u('1720468750623-39e9a09f5067', 500),
  u('1709293078197-370c804d610c', 500),
  u('1474979266404-7eaacbcd87c5', 500),
];
