import { Helmet } from 'react-helmet-async';
import { useStore } from '../context/StoreContext';
import { ALL_KEYWORDS, EXPORT_GROUPS } from '../lib/seoKeywords';

const DEFAULT_DESC = 'Pure wood-pressed and cold-pressed oils from Tamil Nadu. Shop chemical-free groundnut, gingelly (sesame) and coconut oils online. Exporter of coconut, sesame and castor oil from India.';

/**
 * Per-page SEO: title, description, Open Graph / Twitter tags and (with `org`)
 * Organization structured data. The site/brand name is the live, admin-editable
 * store name. Site-wide keywords live in index.html (static, so every crawler
 * sees them); pass `keywords` only to add page-specific ones.
 */
export default function Seo({ title, description = DEFAULT_DESC, image, type = 'website', keywords = null, org = false }) {
  const store = useStore();
  const SITE = store.name || 'Mahesh Organics';
  const fullTitle = title ? `${title} — ${SITE}` : `${SITE} — Wood-Pressed & Cold-Pressed Oils`;
  const url = typeof window !== 'undefined' ? window.location.origin : '';

  const orgLd = org && {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE,
    url,
    logo: `${url}/logo.png`,
    description,
    ...(store.email && { email: store.email }),
    ...(store.phone && { telephone: store.phone }),
    address: { '@type': 'PostalAddress', addressRegion: 'Tamil Nadu', addressCountry: 'IN' },
    knowsAbout: ALL_KEYWORDS,
    makesOffer: EXPORT_GROUPS.flatMap((g) => g.items.map((name) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Product', name: name.replace(/ Exporter in India$/i, ''), category: g.oil },
      eligibleRegion: 'Worldwide',
    }))),
  };

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {keywords?.length > 0 && <meta name="keywords" content={keywords.join(', ')} />}

      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:site_name" content={SITE} />
      {image && <meta property="og:image" content={image} />}

      <meta name="twitter:card" content={image ? 'summary_large_image' : 'summary'} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      {image && <meta name="twitter:image" content={image} />}

      {orgLd && <script type="application/ld+json">{JSON.stringify(orgLd)}</script>}
    </Helmet>
  );
}
