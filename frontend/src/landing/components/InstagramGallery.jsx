import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react';
import { SectionHead } from '../lib/brand';
import api from '../../api/client';
import { money } from '../../utils/currency';

const IMG_BASE = api.defaults.baseURL || '';
const imgSrc = (p) =>
  p.image && !String(p.image).startsWith('data:') ? p.image : `${IMG_BASE}/api/products/${p.id}/thumb`;

export default function InstagramGallery() {
  const [items, setItems] = useState([]);
  const trackRef = useRef(null);
  const hover = useRef(false);
  const reduce = useReducedMotion();

  // Live, real product looks (best sellers) — shoppable gallery.
  useEffect(() => {
    api.get('/api/products/best-sellers')
      .then((r) => setItems(Array.isArray(r.data.data) ? r.data.data : []))
      .catch(() => setItems([]));
  }, []);

  const scrollByCards = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector('[data-card]');
    const amount = card ? card.offsetWidth + 16 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * amount, behavior: 'smooth' });
  };

  useEffect(() => {
    if (reduce || items.length < 3) return;
    const id = setInterval(() => {
      const el = trackRef.current;
      if (!el || hover.current) return;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) el.scrollTo({ left: 0, behavior: 'smooth' });
      else scrollByCards(1);
    }, 3000);
    return () => clearInterval(id);
  }, [reduce, items]);

  if (items.length === 0) return null;

  const arrow = "flex h-11 w-11 items-center justify-center rounded-full border border-[#0F4A2A]/25 text-[#0F4A2A] transition hover:border-[#0F4A2A] hover:bg-[#0F4A2A] hover:text-white";
  return (
    <section className="bg-[#FBF6EC] py-14 sm:py-20">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-10 lg:px-12">
        <SectionHead
          eyebrow="From our kitchen"
          title="Loved in"
          accent="kitchens like yours."
          action={(
            <div className="flex items-center gap-3">
              <button onClick={() => scrollByCards(-1)} aria-label="Previous" className={arrow}><ChevronLeft size={18} /></button>
              <button onClick={() => scrollByCards(1)} aria-label="Next" className={arrow}><ChevronRight size={18} /></button>
            </div>
          )}
        />
        {/* Auto-sliding shoppable gallery */}
        <div
          ref={trackRef}
          onMouseEnter={() => { hover.current = true; }}
          onMouseLeave={() => { hover.current = false; }}
          className="scrollbar-none -mx-2 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-2 pb-2"
        >
          {items.map((p) => (
            <Link
              key={p.id}
              data-card
              to={`/product/${p.slug}`}
              className="group relative block aspect-[4/5] w-[62%] shrink-0 snap-start overflow-hidden arch-sm sm:w-[38%] lg:w-[24%] xl:w-[19%]"
            >
              <img src={imgSrc(p)} alt={p.name} loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F4A2A]/90 via-[#0F4A2A]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="line-clamp-1 font-display text-base font-semibold text-white">{p.name}</p>
                <p translate="no" className="text-sm font-extrabold text-[#E7AE45]">{money(p.price)}</p>
              </div>
              <div className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-cream/90 text-brand-dark opacity-0 backdrop-blur-md transition group-hover:bg-[#0F4A2A] hover:text-white group- group-hover:opacity-100">
                <ShoppingBag size={16} />
              </div>
            </Link>
          ))}
          <div className="w-1 shrink-0" />
        </div>
      </div>
    </section>
  );
}
