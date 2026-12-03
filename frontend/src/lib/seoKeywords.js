/*
 * Export / SEO keywords — one list used by the meta tags, the structured
 * data and the visible "Exports" section on the landing page.
 * Edit here to change them everywhere.
 */
export const EXPORT_GROUPS = [
  {
    oil: 'Coconut Oil',
    blurb: 'Fresh, aromatic coconut oil for food, cosmetics and wellness brands.',
    items: [
      'Cold Pressed Coconut Oil Exporter in India',
      'Extra Virgin Coconut Oil Exporter in India',
      'RBD Coconut Oil Exporter in India',
    ],
  },
  {
    oil: 'Sesame Oil',
    blurb: 'Gingelly oil in cold-pressed, virgin, toasted and refined grades.',
    items: [
      'Cold Pressed Sesame oil Exporter in India',
      'Virgin Sesame Oil Exporter in India',
      'Toasted Sesame Oil Exporter in India',
      'RBD Sesame Oil Exporter in India',
    ],
  },
  {
    oil: 'Castor Oil',
    blurb: 'Pharma, industrial and commercial grades for global buyers.',
    items: [
      'FSG Grade Castor Oil Exporter in India',
      'Industrial Grade Castor Oil Exporter in India',
      'BSS Grade Castor Oil Exporter in India',
    ],
  },
];

export const EXPORT_KEYWORDS = EXPORT_GROUPS.flatMap((g) => g.items);

// Retail keywords for the online store.
export const STORE_KEYWORDS = [
  'Wood Pressed Oil', 'Cold Pressed Oil', 'Chekku Oil', 'Groundnut Oil', 'Gingelly Oil',
  'Sesame Oil', 'Coconut Oil', 'Castor Oil', 'Organic Oil Tamil Nadu',
];

export const ALL_KEYWORDS = [...EXPORT_KEYWORDS, ...STORE_KEYWORDS];
