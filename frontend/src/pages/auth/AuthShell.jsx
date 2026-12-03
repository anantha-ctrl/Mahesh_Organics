import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Leaf, Flame, PackageCheck } from 'lucide-react';
import Logo from '../../components/Logo';
import { Eyebrow, PressSeal } from '../../landing/lib/brand';

const EASE = [0.22, 1, 0.36, 1];

// Rotating brand panel — Mahesh Organics' own 16:9 banners (public/auth, optimised JPGs).
const SLIDES = [
  { img: '/auth/fresh-batch.jpg', text: 'Freshly pressed batches, sealed for you.' },
  { img: '/auth/coconut-oil.jpg', text: 'Pure wood-pressed coconut oil, made the traditional way.' },
  { img: '/auth/gingelly-oil.jpg', text: 'Quality seeds, no chemicals, no preservatives.' },
];

const PROOF = [
  [Leaf, 'No chemicals'],
  [Flame, 'Low-heat press'],
  [PackageCheck, 'Packed fresh'],
];

/**
 * Shared layout for login / register / OTP / password pages.
 * `title` renders in brand green; optional `accent` renders below it in gold italic.
 */
export default function AuthShell({ title, accent, subtitle, eyebrow = 'Mahesh Organics', children, footer }) {
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setI((p) => (p + 1) % SLIDES.length), 5000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="grid min-h-screen bg-[#FBF6EC] lg:grid-cols-[1.05fr_0.95fr]">
      {/* Left: brand panel */}
      {/* Locked to the viewport height (sticky) so nothing is cut off, even when the form side is taller. */}
      <div className="relative hidden overflow-hidden bg-[#0F4A2A] text-[#FBF6EC] lg:sticky lg:top-0 lg:flex lg:h-[100svh] lg:flex-col lg:self-start lg:px-12 lg:py-8 xl:px-16">
        <div className="bg-kolam pointer-events-none absolute inset-0 text-white/[0.07]" />
        <div className="pointer-events-none absolute -right-32 top-1/3 h-[32rem] w-[32rem] rounded-full bg-[#E7AE45]/20 blur-[140px]" />

        <Link to="/" className="relative z-10 inline-block w-fit shrink-0"><Logo white className="h-12 xl:h-14" /></Link>

        <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-center py-6">
          <Eyebrow dark className="w-fit rounded-full border border-[#E7AE45]/35 px-3.5 py-1.5">Wood-pressed oils</Eyebrow>
          <h2 className="mt-4 font-display text-[length:clamp(2rem,min(3.2vw,5.5vh),3.3rem)] font-semibold leading-[1.04] tracking-tight">
            Pure. Natural.
            <span className="block font-medium italic text-[#E7AE45]">Oils the traditional way.</span>
          </h2>

          {/* Framed rotating banner + seal — 16:9 to match the banners, so nothing is cropped.
              Width follows the free height so the frame always fits the viewport. */}
          <div className="relative ml-6 mt-[min(2.25rem,4vh)] w-[min(calc(100%_-_1.5rem),620px,calc((100svh_-_30rem)*16/9))] min-w-[300px]">
            <div className="absolute -inset-3 rounded-[2.25rem] border border-[#E7AE45]/45" />
            <div className="relative aspect-[16/9] overflow-hidden rounded-[1.75rem] bg-[#0A3820] shadow-[0_40px_80px_-30px_rgba(0,0,0,.6)] ring-4 ring-[#E7AE45]/80">
              <AnimatePresence initial={false}>
                <motion.img
                  key={i}
                  src={SLIDES[i].img}
                  alt={SLIDES[i].text}
                  initial={{ opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.9, ease: EASE }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </AnimatePresence>
            </div>
            <PressSeal size={80} className="absolute -bottom-7 -left-7 z-10 drop-shadow-xl" />
          </div>
          {/* Caption sits below the frame — the banners carry their own text */}
          <AnimatePresence mode="wait">
            <motion.p
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="ml-6 mt-6 max-w-[620px] pl-16 text-sm font-medium text-[#FBF6EC]/85"
            >
              {SLIDES[i].text}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="relative z-10 flex shrink-0 items-end justify-between gap-6">
          <ul className="grid flex-1 grid-cols-3 divide-x divide-white/15 border-y border-white/15 py-3.5">
            {PROOF.map(([Icon, label]) => (
              <li key={label} className="flex items-center gap-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#FBF6EC]/85 first:pl-0">
                <Icon size={16} className="shrink-0 text-[#E7AE45]" /> {label}
              </li>
            ))}
          </ul>
          <div className="flex shrink-0 gap-2 pb-1">
            {SLIDES.map((_, n) => (
              <button key={n} onClick={() => setI(n)} aria-label={`Slide ${n + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${n === i ? 'w-8 bg-[#E7AE45]' : 'w-3 bg-white/30 hover:bg-white/60'}`} />
            ))}
          </div>
        </div>
      </div>

      {/* Right: form */}
      <div className="relative flex items-center justify-center overflow-hidden px-5 py-24 sm:px-8">
        <div className="bg-kolam pointer-events-none absolute inset-0 text-[#0F4A2A]/[0.05]" />
        <div className="pointer-events-none absolute -bottom-40 -right-40 h-[26rem] w-[26rem] rounded-full bg-[#E7AE45]/15 blur-[120px]" />

        <Link
          to="/"
          className="absolute left-5 top-6 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#0F4A2A]/15 bg-white/60 px-4 py-2 text-sm font-semibold text-[#0F4A2A] transition hover:border-[#0F4A2A] hover:bg-[#0F4A2A] hover:text-[#FBF6EC] sm:left-8"
        >
          <ArrowLeft size={16} /> Back to home
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="auth-card relative z-10 w-full max-w-[440px] rounded-[1.75rem] border border-[#0F4A2A]/10 bg-white p-7 shadow-[0_30px_70px_-35px_rgba(15,74,42,.45)] sm:p-9"
        >
          <span className="absolute inset-x-10 top-0 h-1 rounded-b-full bg-[#E7AE45]" />
          <Link to="/" className="mb-7 flex justify-center lg:hidden">
            <Logo className="h-12" />
          </Link>
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h1 className="mt-3 font-display text-[2rem] font-semibold leading-[1.08] tracking-tight text-[#0F4A2A] sm:text-[2.3rem]">
            {title}
            {accent && <span className="block font-medium italic text-[#B07418]">{accent}</span>}
          </h1>
          {subtitle && <p className="mt-2.5 text-[15px] leading-relaxed text-[#3D4A40]/80">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-7 border-t border-[#0F4A2A]/10 pt-5 text-center text-sm text-[#3D4A40]/80">{footer}</div>}
        </motion.div>
      </div>
    </div>
  );
}
