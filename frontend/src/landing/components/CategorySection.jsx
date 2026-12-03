import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Reveal from '../lib/Reveal';
import { SectionHead } from '../lib/brand';
import api from '../../api/client';

export default function CategorySection() {
  const [cats, setCats] = useState(null);

  // Fetch live categories from the DB. Refresh on tab focus and periodically so
  // changes made in Admin (image, name, active state, product count) appear on
  // the storefront without a manual browser refresh.
  useEffect(() => {
    let mounted = true;
    const loadCategories = () => api.get('/api/categories', { params: { _t: Date.now() } })
      .then((r) => {
        const list = (r.data.data || []).map((c) => ({
          id: c.id,
          name: c.name,
          to: `/category/${c.slug}`,
          img: c.image_url || 'https://images.unsplash.com/photo-1552592074-ea7a91b851b3?auto=format&fit=crop&w=600&q=80',
          count: c.product_count,
        }));
        if (mounted) setCats(list);
      })
      .catch(() => { if (mounted) setCats([]); });

    loadCategories();
    const interval = window.setInterval(loadCategories, 20_000);
    window.addEventListener('focus', loadCategories);
    return () => {
      mounted = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', loadCategories);
    };
  }, []);

  // Do not render section if there are no categories in the DB yet
  if (cats && cats.length === 0) return null;

  const items = cats || [];

  return (
    <section className="bg-[#FBF6EC] py-14 sm:py-20">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-10 lg:px-12">
        <SectionHead
          eyebrow="Shop by oil"
          title="Every bottle,"
          accent="from one wooden press."
          action={(
            <Link to="/shop" className="group inline-flex items-center gap-2 rounded-full border border-[#0F4A2A]/25 px-5 py-2.5 text-sm font-bold text-[#0F4A2A] transition hover:border-[#0F4A2A] hover:bg-[#0F4A2A] hover:text-white">
              View all oils <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          )}
        />

        <div className="scrollbar-none -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-6 sm:gap-y-8 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 xl:grid-cols-5">
          {items.map((c, i) => (
            <Reveal key={c.id || c.name} delay={i * 0.04} className="w-[44%] shrink-0 snap-start sm:w-auto">
              <Link to={c.to} className="group block text-center">
                <div className="relative">
                  <div className="arch absolute inset-0 translate-y-2 bg-[#E7AE45]/35 transition-transform duration-500 group-hover:translate-y-3" />
                  <div className="arch relative aspect-[3/4] overflow-hidden bg-[#F3E9D6] ring-2 ring-[#E7AE45]/60 transition-shadow duration-500 group-hover:shadow-[0_24px_50px_-24px_rgba(15,74,42,.55)]">
                    <img src={c.img} alt={c.name} loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0F4A2A]/45 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  </div>
                  <span className="absolute -bottom-4 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full bg-[#0F4A2A] text-[#E7AE45] shadow-lg ring-4 ring-[#FBF6EC] transition group-hover:bg-[#E7AE45] group-hover:text-[#0F4A2A]">
                    <ArrowUpRight size={16} />
                  </span>
                </div>
                <h3 className="mt-7 font-display text-lg font-semibold leading-tight text-[#0F4A2A] sm:text-xl">{c.name}</h3>
                {c.count != null && (
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-[#9A6A12]">
                    {c.count} {c.count === 1 ? "product" : "products"}
                  </p>
                )}
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
