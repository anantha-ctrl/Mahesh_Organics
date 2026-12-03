import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ShoppingBag, Eye, Star } from 'lucide-react';
import api from '../../api/client';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { SectionHead } from '../lib/brand';
import QuickViewModal from '../../components/QuickViewModal';

import { money } from '../../utils/currency';
const EASE = [0.22, 1, 0.36, 1];

export default function BestSeller() {
  const [products, setProducts] = useState(null);
  const [quick, setQuick] = useState(null);

  useEffect(() => {
    api.get('/api/products/best-sellers?limit=8')
      // Keep the render state predictable if a proxy/server returns a valid
      // response without the expected `data` array.
      .then((r) => setProducts(Array.isArray(r.data?.data) ? r.data.data : []))
      .catch(() => setProducts([]));
  }, []);

  return (
    <section className="bg-[#FBF6EC] py-14 sm:py-20">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-10 lg:px-12">
        <SectionHead
          eyebrow="Most loved"
          title="Best sellers"
          accent="from our kitchen shelf."
          sub="The oils our customers keep coming back for — tasted, trusted and reordered."
        />

        {products === null ? (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="arch-sm aspect-[3/4] animate-pulse bg-[#F3E9D6]" />
            ))}
          </div>
        ) : (!Array.isArray(products) || products.length === 0) ? (
          <p className="rounded-2xl border border-dashed border-[#0F4A2A]/20 p-10 text-center text-[#3D4A40]">Best sellers are on their way. Check back soon.</p>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-6 lg:grid-cols-4">
            {products.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.6, delay: (i % 4) * 0.08, ease: EASE }}
              >
                <LuxeCard product={p} onQuickView={() => setQuick(p.slug)} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
      {quick && <QuickViewModal slug={quick} onClose={() => setQuick(null)} />}
    </section>
  );
}

function LuxeCard({ product, onQuickView }) {
  const { add, loading } = useCart();
  const { has, toggle } = useWishlist();
  const wished = has(product.id);
  const off = product.mrp > product.price ? Math.round((1 - product.price / product.mrp) * 100) : 0;

  return (
    <div className="group relative flex h-full flex-col">
      <div className="arch-sm relative overflow-hidden bg-[#F3E9D6]">
        <Link to={`/product/${product.slug}`} className="block aspect-[3/4] overflow-hidden">
          <img
            src={product.image || "https://images.unsplash.com/photo-1552592074-ea7a91b851b3?w=500"}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-110"
          />
        </Link>

        {off > 0 && (
          <span className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-[#E7AE45] px-3 py-1 text-[11px] font-extrabold text-[#0F4A2A]">
            {off}% OFF
          </span>
        )}

        <div className="absolute bottom-3 right-3 flex flex-col gap-2">
          <button
            onClick={() => toggle(product)}
            aria-label="Wishlist"
            className={`flex h-9 w-9 items-center justify-center rounded-full shadow-md transition ${
              wished ? "bg-[#0F4A2A] text-[#E7AE45]" : "bg-[#FBF6EC] text-[#0F4A2A] hover:bg-[#0F4A2A] hover:text-white"
            }`}
          >
            <Heart size={15} className={wished ? "fill-current" : ""} />
          </button>
          <button
            onClick={onQuickView}
            aria-label="Quick view"
            className="hidden h-9 w-9 items-center justify-center rounded-full bg-[#FBF6EC] text-[#0F4A2A] shadow-md transition hover:bg-[#0F4A2A] hover:text-white sm:flex"
          >
            <Eye size={15} />
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-1 flex-col px-1">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#9A6A12]">Wood-pressed</p>
        <Link to={`/product/${product.slug}`} className="mt-1 line-clamp-2 font-display text-base font-semibold leading-snug text-[#0F4A2A] sm:text-lg">
          {product.name}
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span translate="no" className="text-base font-extrabold text-[#0F4A2A]">{money(product.price)}</span>
          {off > 0 && <span translate="no" className="text-sm text-[#3D4A40]/60 line-through">{money(product.mrp)}</span>}
          {product.rating_avg > 0 && (
            <span className="ml-auto flex items-center gap-1 text-xs font-semibold text-[#3D4A40]">
              <Star size={12} className="fill-[#E7AE45] text-[#E7AE45]" /> {Number(product.rating_avg).toFixed(1)}
            </span>
          )}
        </div>
        <button
          onClick={() => add(product, null, 1)}
          disabled={loading}
          className="mt-3 flex items-center justify-center gap-2 rounded-full border border-[#0F4A2A] py-2.5 text-sm font-bold text-[#0F4A2A] transition hover:bg-[#0F4A2A] hover:text-white disabled:opacity-60 sm:mt-auto sm:translate-y-0"
        >
          <ShoppingBag size={15} /> Add to cart
        </button>
      </div>
    </div>
  );
}