import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Leaf, Flame, PackageCheck } from 'lucide-react';
import MagneticButton from '../lib/MagneticButton';
import { IMG } from '../lib/content';
import { Eyebrow, PressSeal, Drip } from '../lib/brand';
import api from '../../api/client';

const EASE = [0.22, 1, 0.36, 1];

// Our API image links (cached WebP) accept ?w= — phones get a smaller file.
const isApiImg = (url) => typeof url === 'string' && /\/api\/(landing|banners)\/.*[?&]v=/.test(url);
const heroSrc = (url, w) => (isApiImg(url) ? `${url.replace(/([?&])w=\d+&?/, '$1').replace(/[?&]$/, '')}&w=${w}` : url);

const DEFAULTS = {
  hero_eyebrow: 'Mahesh Organics',
  hero_title: 'Pure. Natural. Wood-Pressed.',
  hero_accent: 'Oils the traditional way.',
  hero_subtitle: 'Cold-pressed groundnut, gingelly and coconut oils from Thoothukudi — no chemicals, no preservatives, just honest goodness.',
  hero_cta: 'Shop Oils',
  hero_cta_link: '/shop',
};

const PROOF = [
  [Leaf, 'No chemicals'],
  [Flame, 'Low-heat press'],
  [PackageCheck, 'Packed fresh'],
];

export default function Hero({ content }) {
  const c = { ...DEFAULTS, ...(content || {}) };
  // Live, admin-managed hero slides (Admin → Banners). null = still loading.
  const [slides, setSlides] = useState(null);

  const loadBanners = useCallback(() => {
    api.get('/api/banners', { params: { _t: Date.now() } })
      .then((r) => setSlides(Array.isArray(r.data.data) ? r.data.data : []))
      .catch(() => setSlides([]));
  }, []);

  useEffect(() => {
    loadBanners();
    window.addEventListener('focus', loadBanners);
    window.addEventListener('banners-updated', loadBanners);
    let bc;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel('mahesh_organics_realtime');
        bc.onmessage = (e) => { if (e.data === 'banners-updated') loadBanners(); };
      } catch (_) {}
    }
    const timer = setInterval(() => { if (!document.hidden) loadBanners(); }, 60000);
    return () => {
      window.removeEventListener('focus', loadBanners);
      window.removeEventListener('banners-updated', loadBanners);
      if (bc) bc.close();
      clearInterval(timer);
    };
  }, [loadBanners]);

  // Admin banners → one slide each. None → the editorial hero copy.
  const list = slides && slides.length > 0
    ? slides.map((b) => ({
      key: b.id, eyebrow: c.hero_eyebrow, title: b.title, accent: null, subtitle: b.subtitle,
      cta: b.cta_label, link: b.cta_link, image: b.image_url || IMG.hero,
    }))
    : [{
      key: 'default', eyebrow: c.hero_eyebrow, title: c.hero_title, accent: c.hero_accent, subtitle: c.hero_subtitle,
      cta: c.hero_cta, link: c.hero_cta_link || '/shop', image: c.hero_image || IMG.hero, secondary: true,
    }];

  return <HeroBand slides={list} />;
}

function HeroBand({ slides }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  const hover = useRef(false);
  const n = slides.length;
  const go = (idx) => setI(((idx % n) + n) % n);

  useEffect(() => {
    if (reduce || n < 2) return undefined;
    const id = setInterval(() => { if (!hover.current) setI((p) => (p + 1) % n); }, 5500);
    return () => clearInterval(id);
  }, [n, reduce]);
  useEffect(() => { if (i >= n) setI(0); }, [n, i]);

  const s = slides[i] || slides[0];

  // Frame follows each banner's real shape (admin uploads are usually 16:9),
  // so the artwork fills the frame edge-to-edge with no bars or cropping.
  const [ratios, setRatios] = useState({});
  const ratio = Math.min(2.2, Math.max(0.8, ratios[s.key] || 16 / 9));
  const onImgLoad = (key) => (e) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
    if (w && h) setRatios((r) => (r[key] === w / h ? r : { ...r, [key]: w / h }));
  };

  return (
    <section
      onMouseEnter={() => { hover.current = true; }}
      onMouseLeave={() => { hover.current = false; }}
      className="relative overflow-hidden bg-[#0F4A2A] text-[#FBF6EC]"
    >
      {/* Texture: kolam dots + warm oil glow + Tamil watermark ("wood press") */}
      <div className="bg-kolam pointer-events-none absolute inset-0 text-white/[0.07]" />
      <div className="pointer-events-none absolute -right-32 top-1/4 h-[36rem] w-[36rem] rounded-full bg-[#E7AE45]/20 blur-[140px]" />

      <div className="relative mx-auto grid max-w-[1400px] items-center gap-10 px-5 pb-14 pt-36 sm:px-10 sm:pt-40 lg:min-h-[100svh] lg:grid-cols-[0.85fr_1.15fr] lg:gap-14 lg:px-12 lg:pb-16 lg:pt-36">
        {/* Copy */}
        <AnimatePresence mode="wait">
          <motion.div
            key={s.key}
            initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="relative z-10 min-w-0"
          >
            {s.eyebrow && <Eyebrow dark className="leading-relaxed sm:rounded-full sm:border sm:border-[#E7AE45]/35 sm:px-3.5 sm:py-1.5">{s.eyebrow}</Eyebrow>}

            <h1 className="mt-5 font-display text-[length:clamp(2.35rem,min(6vw,8vh),5.1rem)] font-semibold leading-[1.02] tracking-tight">
              {s.title}
              {s.accent && <span className="mt-1 block font-medium italic text-[#E7AE45]">{s.accent}</span>}
            </h1>

            {s.subtitle && (
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#FBF6EC]/80 sm:text-lg">{s.subtitle}</p>
            )}

            <div className="mt-7 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap min-[420px]:items-center">
              {s.cta && s.link && (
                <MagneticButton
                  to={s.link}
                  className="group inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#E7AE45] px-7 py-4 text-sm font-bold text-[#0F4A2A] shadow-[0_14px_30px_-12px_rgba(231,174,69,.7)] transition-colors hover:bg-[#FBF6EC]"
                >
                  {s.cta}
                  <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                </MagneticButton>
              )}
              {s.secondary && (
                <MagneticButton
                  to="/shop?sort=newest" strength={0.25}
                  className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-[#FBF6EC]/40 px-7 py-4 text-sm font-bold text-[#FBF6EC] transition-colors hover:border-[#FBF6EC] hover:bg-[#FBF6EC] hover:text-[#0F4A2A]"
                >
                  This week&apos;s fresh batch
                </MagneticButton>
              )}
            </div>

            <ul className="mt-8 grid max-w-xl grid-cols-3 divide-x divide-white/15 border-y border-white/15 py-4 text-center sm:text-left">
              {PROOF.map(([Icon, label]) => (
                <li key={label} className="flex flex-col items-center gap-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#FBF6EC]/85 sm:flex-row sm:gap-2.5 sm:px-4 sm:text-xs first:sm:pl-0">
                  <Icon size={17} className="shrink-0 text-[#E7AE45]" /> {label}
                </li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence>

        {/* Framed image + seal — rounded-rectangle frame so poster-style banners
            (logo/text at the top) are never clipped; image is shown whole. */}
        <div className={`relative mx-auto w-full ${ratio >= 1.2 ? 'max-w-[760px]' : 'max-w-[560px] lg:max-w-[min(640px,80svh)]'}`}>
          <div className="absolute -inset-3 rounded-[2.25rem] border border-[#E7AE45]/45 sm:-inset-4 sm:rounded-[2.5rem]" />
          <div
            style={{ aspectRatio: ratio }}
            className="relative overflow-hidden rounded-[1.75rem] bg-[#0A3820] shadow-[0_40px_80px_-30px_rgba(0,0,0,.6)] ring-4 ring-[#E7AE45]/80 transition-[aspect-ratio] duration-500 sm:rounded-[2rem]"
          >
            <AnimatePresence initial={false}>
              <motion.div
                key={s.key}
                initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease: EASE }}
                className="absolute inset-0"
              >
                {/* Blurred fill — only visible for very tall/very wide images outside the clamp */}
                <img src={heroSrc(s.image, 600)} alt="" aria-hidden="true" decoding="async" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
                <img
                  onLoad={onImgLoad(s.key)}
                  src={heroSrc(s.image, 1600)}
                  srcSet={isApiImg(s.image) ? `${heroSrc(s.image, 900)} 900w, ${heroSrc(s.image, 1600)} 1600w` : undefined}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  fetchpriority={i === 0 ? 'high' : 'auto'}
                  decoding="async"
                  alt={s.title || 'Mahesh Organics wood-pressed oil'}
                  className="relative h-full w-full object-contain"
                />
              </motion.div>
            </AnimatePresence>
          </div>
          <PressSeal size={110} className="absolute -bottom-10 -left-8 z-10 drop-shadow-xl sm:-left-14" />
        </div>
      </div>

      {/* Slide controls */}
      {n > 1 && (
        <div className="relative mx-auto -mt-6 flex max-w-[1400px] items-center gap-3 px-5 pb-8 sm:px-10 lg:absolute lg:inset-x-0 lg:bottom-12 lg:mt-0 lg:px-12 lg:pb-0">
          <button onClick={() => go(i - 1)} aria-label="Previous slide" className="rounded-full border border-white/30 p-2.5 transition hover:border-[#E7AE45] hover:bg-[#E7AE45] hover:text-[#0F4A2A]"><ChevronLeft size={18} /></button>
          <div className="flex items-center gap-2">
            {slides.map((sl, idx) => (
              <button key={sl.key} onClick={() => go(idx)} aria-label={`Go to slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${idx === i ? 'w-10 bg-[#E7AE45]' : 'w-4 bg-white/30 hover:bg-white/60'}`} />
            ))}
          </div>
          <button onClick={() => go(i + 1)} aria-label="Next slide" className="rounded-full border border-white/30 p-2.5 transition hover:border-[#E7AE45] hover:bg-[#E7AE45] hover:text-[#0F4A2A]"><ChevronRight size={18} /></button>
        </div>
      )}

      <Drip color="#FBF6EC" />
    </section>
  );
}
