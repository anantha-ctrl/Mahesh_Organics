/*
 * Mahesh Organics visual language — shared by every landing section so the
 * page reads as one brand, not a template:
 *   • Fraunces display type with an italic gold accent word
 *   • the oil-drop mark and a rotating "press seal"
 *   • gold-ringed rounded image frames (.arch / .arch-sm) and kolam dot grids (.bg-kolam)
 */
import Reveal from './Reveal';

export const GREEN = '#0F4A2A';
export const GOLD = '#E7AE45';

/** Single oil drop. */
export function OilDrop({ size = 18, className = '' }) {
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 20 25" className={className} aria-hidden="true">
      <path d="M10 0C10 0 0 11.2 0 16.5 0 21.2 4.5 25 10 25s10-3.8 10-8.5C20 11.2 10 0 10 0Z" fill="currentColor" />
      <path d="M5.2 16.4c0 2.4 1.8 4.3 4.2 4.6" stroke="#fff" strokeOpacity=".55" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Eyebrow label: drop + small caps. */
export function Eyebrow({ children, dark = false, className = '' }) {
  return (
    <p className={`inline-flex items-start gap-2 text-[10px] font-bold uppercase tracking-[0.16em] sm:items-center sm:text-xs sm:tracking-[0.28em] ${dark ? 'text-[#E7AE45]' : 'text-[#9A6A12]'} ${className}`}>
      <OilDrop size={10} className="mt-[3px] shrink-0 sm:mt-0" /> <span>{children}</span>
    </p>
  );
}

/**
 * Section heading. `title` is plain text; `accent` is rendered in gold italic
 * on its own line — the brand's signature headline treatment.
 */
export function SectionHead({ eyebrow, title, accent, sub, dark = false, align = 'left', action = null }) {
  const center = align === 'center';
  return (
    <div className={`mb-10 flex flex-col gap-5 sm:mb-12 ${center ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between'}`}>
      <div className={center ? 'max-w-3xl' : 'max-w-2xl'}>
        <Reveal><Eyebrow dark={dark}>{eyebrow}</Eyebrow></Reveal>
        <Reveal delay={0.05}>
          <h2 className={`mt-3 font-display text-[34px] font-semibold leading-[1.05] tracking-tight sm:text-5xl ${dark ? 'text-[#FBF6EC]' : 'text-[#0F4A2A]'}`}>
            {title}
            {accent && <span className={`block font-medium italic ${dark ? 'text-[#E7AE45]' : 'text-[#B07418]'}`}>{accent}</span>}
          </h2>
        </Reveal>
        {sub && (
          <Reveal delay={0.1}>
            <p className={`mt-4 max-w-xl text-[15px] leading-relaxed sm:text-base ${center ? 'mx-auto' : ''} ${dark ? 'text-[#FBF6EC]/75' : 'text-[#3D4A40]'}`}>{sub}</p>
          </Reveal>
        )}
      </div>
      {action && <Reveal delay={0.1} className="shrink-0">{action}</Reveal>}
    </div>
  );
}

/** Circular rotating seal: "WOOD PRESSED • CHEKKU OIL • …" around a drop. */
// Text radius 44 → circumference ≈ 276.5; textLength stretches/squeezes the
// letters to exactly one lap so the start and end never overlap.
const SEAL_R = 44;
const SEAL_LEN = 2 * Math.PI * SEAL_R;

export function PressSeal({ size = 128, className = '', text = 'WOOD PRESSED • PURE CHEKKU OIL • ' }) {
  return (
    <div className={`${/\babsolute\b/.test(className) ? '' : 'relative '}${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 120 120" className="seal-spin absolute inset-0 h-full w-full" style={{ transformOrigin: '50% 50%' }}>
        <defs>
          <path id="seal-circle" d={`M60,60 m-${SEAL_R},0 a${SEAL_R},${SEAL_R} 0 1,1 ${SEAL_R * 2},0 a${SEAL_R},${SEAL_R} 0 1,1 -${SEAL_R * 2},0`} />
        </defs>
        <circle cx="60" cy="60" r="59" fill="#E7AE45" />
        <circle cx="60" cy="60" r="55" fill="none" stroke="#0F4A2A" strokeOpacity=".35" strokeWidth=".8" />
        <text fill="#0F4A2A" fontSize="10.5" fontWeight="800" fontFamily="Manrope, sans-serif" dominantBaseline="middle">
          <textPath href="#seal-circle" textLength={SEAL_LEN - 1} lengthAdjust="spacing">{text}</textPath>
        </text>
      </svg>
      <span className="absolute inset-[30%] flex items-center justify-center rounded-full bg-[#0F4A2A] text-[#E7AE45]">
        <OilDrop size={size * 0.15} />
      </span>
    </div>
  );
}

/** Wavy "oil drip" edge — place at the bottom of a dark band. `color` = next section's bg. */
export function Drip({ color = '#FBF6EC', flip = false }) {
  return (
    <svg viewBox="0 0 1440 34" preserveAspectRatio="none" className={`drip-edge ${flip ? 'rotate-180' : ''}`} aria-hidden="true">
      <path
        fill={color}
        d="M0 34V18c60 0 80-12 140-12s70 22 120 22 60-16 120-16 90 10 150 10 80-14 140-14 70 18 130 18 80-12 140-12 70 14 130 14 80-10 140-10 60 8 120 8 60-6 100-6v22Z"
      />
    </svg>
  );
}
