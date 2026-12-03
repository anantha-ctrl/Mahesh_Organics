import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { SectionHead } from '../lib/brand';
import api from '../../api/client';
import { money } from '../../utils/currency';

const IMG_BASE = api.defaults.baseURL || '';
// Heavy base64 images stream via the cached passthrough; URL images stay direct.
const imgSrc = (p) =>
  p.image && !String(p.image).startsWith('data:') ? p.image : `${IMG_BASE}/api/products/${p.id}/thumb`;

export default function FeaturedCollection() {
  const [items, setItems] = useState([]);
  const trackRef = useRef(null);
  const hover = useRef(false);
  const reduce = useReducedMotion();

  // Live featured products (admin flags them under Admin → Products).
  useEffect(() => {
    api.get('/api/products/featured')
      .then((r) => setItems(Array.isArray(r.data.data) ? r.data.data : []))
      .catch(() => setItems([]));
  }, []);

  const scrollByCards = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector('[data-card]');
    const amount = card ? card.offsetWidth + 20 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * amount, behavior: 'smooth' });
  };

  useEffect(() => {
    if (reduce || items.length < 3) return;
    const id = setInterval(() => {
      const el = trackRef.current;
      if (!el || hover.current) return;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) el.scrollTo({ left: 0, behavior: 'smooth' });
      else scrollByCards(1);
    }, 3400);
    return () => clearInterval(id);
  }, [reduce, items]);

  if (items.length === 0) return null; // nothing featured yet

  const arrow = "flex h-11 w-11 items-center justify-center rounded-full border border-[#0F4A2A]/25 text-[#0F4A2A] transition hover:border-[#0F4A2A] hover:bg-[#0F4A2A] hover:text-white";
  return (
    <section className="overflow-hidden bg-[#FBF6EC] pb-14 sm:pb-20">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-10 lg:px-12">
        <SectionHead
          eyebrow="Handpicked for you"
          title="Featured oils"
          accent="pressed this season."
          action={(
            <div className="flex items-center gap-3">
              <button onClick={() => scrollByCards(-1)} aria-label="Previous" className={arrow}><ChevronLeft size={18} /></button>
              <button onClick={() => scrollByCards(1)} aria-label="Next" className={arrow}><ChevronRight size={18} /></button>
            </div>
          )}
        />
      </div>

      {/* Auto-sliding rail */}
      <div
        ref={trackRef}
        onMouseEnter={() => { hover.current = true; }}
        onMouseLeave={() => { hover.current = false; }}
        className="scrollbar-none flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-5 pb-4 sm:px-10 lg:px-12"
      >
        {items.map((p, i) => (
          <Link
            key={p.id}
            data-card
            to={`/product/${p.slug}`}
            className="group relative flex w-[78vw] shrink-0 snap-start flex-col overflow-hidden rounded-[28px] bg-[#0F4A2A] text-[#FBF6EC] sm:w-[44vw] lg:w-[30vw] xl:w-[25vw]"
          >
            <div className="relative m-3 mb-0 aspect-[4/3] overflow-hidden rounded-[20px]">
              <img src={imgSrc(p)} alt={p.name} loading="lazy"
                className="h-full w-full object-cover transition-transform duration-[1000ms] ease-out group-hover:scale-110" />
              <span className="absolute left-3 top-3 rounded-full bg-[#FBF6EC]/90 px-3 py-1 font-display text-xs font-semibold italic text-[#0F4A2A]">
                Pick {String(i + 1).padStart(2, "0")}
              </span>
            </div>
            <div className="flex items-end justify-between gap-3 p-5 sm:p-6">
              <div className="min-w-0">
                <h3 className="line-clamp-1 font-display text-xl font-semibold sm:text-2xl">{p.name}</h3>
                <p className="mt-1 text-sm">
                  <span translate="no" className="font-extrabold text-[#E7AE45]">{money(p.price)}</span>
                  {p.discount_pct > 0 && <span translate="no" className="ml-2 text-[#FBF6EC]/50 line-through">{money(p.mrp)}</span>}
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E7AE45] text-[#0F4A2A] transition group-hover:rotate-45">
                <ArrowUpRight size={18} />
              </span>
            </div>
          </Link>
        ))}
        <div className="w-2 shrink-0" />
      </div>
    </section>
  );
}