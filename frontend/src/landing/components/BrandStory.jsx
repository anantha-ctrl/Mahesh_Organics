import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Eyebrow, OilDrop } from '../lib/brand';

const DEFAULT_QUOTE = 'Our mission is simple — bring pure, traditionally pressed oils back to every Indian kitchen.';

function Word({ word, progress, start, end }) {
  const opacity = useTransform(progress, [start, end], [0.2, 1]);
  return <motion.span style={{ opacity }} className="inline-block">{word}&nbsp;</motion.span>;
}

/* The brand promise, filled in word by word as you scroll. */
export default function BrandStory({ quote }) {
  const WORDS = (quote || DEFAULT_QUOTE).split(' ');
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.4'] });

  return (
    <section ref={ref} className="relative overflow-hidden bg-[#F3E9D6] py-16 sm:py-24">
      <div className="bg-kolam pointer-events-none absolute inset-0 text-[#0F4A2A]/[0.07] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 select-none font-display text-[180px] font-semibold italic leading-none text-[#E7AE45]/30 sm:text-[260px]">
        &ldquo;
      </span>

      <div className="relative mx-auto max-w-5xl px-5 text-center sm:px-10">
        <Eyebrow>The Mahesh Organics promise</Eyebrow>

        <h2 className="mt-8 font-display text-[28px] font-medium leading-[1.3] text-[#0F4A2A] sm:text-5xl sm:leading-[1.2]">
          {WORDS.map((w, i) => (
            <Word key={i} word={w} progress={scrollYProgress} start={i / WORDS.length} end={(i + 1) / WORDS.length} />
          ))}
        </h2>

        <div className="mt-10 flex items-center justify-center gap-4 text-[#B07418]">
          <span className="h-px w-16 bg-current opacity-50" />
          <OilDrop size={14} />
          <span className="h-px w-16 bg-current opacity-50" />
        </div>
        <p className="mt-5 font-display text-lg italic text-[#3D4A40]">Pressed with care, shared with love.</p>
      </div>
    </section>
  );
}
