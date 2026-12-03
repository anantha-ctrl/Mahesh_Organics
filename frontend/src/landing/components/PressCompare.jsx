import { Link } from 'react-router-dom';
import { Check, X, ArrowRight } from 'lucide-react';
import Reveal from '../lib/Reveal';
import { SectionHead, PressSeal, Drip } from '../lib/brand';

/* Why wood-pressed: a side-by-side with ordinary refined oil. */
const ROWS = [
  ['How it is pressed', 'Wooden chekku, slow and low-heat', 'High-heat expellers and solvents'],
  ['Processing', 'Settled and cloth-filtered', 'Refined, bleached and deodorised'],
  ['Aroma & colour', 'Natural, as the seed made it', 'Stripped out, then neutral'],
  ['Additives', 'None', 'Often preservatives'],
  ['Nutrients', 'Retained', 'Largely lost in heat'],
];

export default function PressCompare({ image }) {
  return (
    <section className="relative overflow-hidden bg-[#0F4A2A] text-[#FBF6EC]">
      <Drip color="#F3E9D6" flip />
      <div className="bg-kolam pointer-events-none absolute inset-0 text-white/[0.05]" />
      <div className="relative mx-auto max-w-[1400px] px-5 py-14 sm:px-10 sm:py-20 lg:px-12">
        <SectionHead
          dark
          eyebrow="Why wood-pressed"
          title="Not all oil is"
          accent="made the same way."
          sub="Most supermarket oil is refined with heat and chemicals. Ours is simply pressed — here is the difference."
        />

        <div className="grid items-start gap-10 lg:grid-cols-[1fr_320px] lg:gap-14">
          <Reveal>
            <div className="overflow-hidden rounded-3xl border border-white/15">
              {/* header row */}
              <div className="grid grid-cols-[0.9fr_1fr_1fr] bg-white/[0.06] text-[11px] font-bold uppercase tracking-wider sm:text-xs">
                <span className="p-3 text-[#FBF6EC]/60 sm:p-4" />
                <span className="bg-[#E7AE45] p-3 text-[#0F4A2A] sm:p-4">Mahesh wood-pressed</span>
                <span className="p-3 text-[#FBF6EC]/70 sm:p-4">Refined oil</span>
              </div>
              {ROWS.map(([label, ours, theirs]) => (
                <div key={label} className="grid grid-cols-[0.9fr_1fr_1fr] border-t border-white/10 text-[13px] sm:text-[15px]">
                  <span className="p-3 font-semibold text-[#FBF6EC]/85 sm:p-4">{label}</span>
                  <span className="flex items-start gap-2 bg-[#E7AE45]/[0.12] p-3 sm:p-4">
                    <Check size={16} className="mt-0.5 hidden shrink-0 text-[#E7AE45] sm:block" /> {ours}
                  </span>
                  <span className="flex items-start gap-2 p-3 text-[#FBF6EC]/65 sm:p-4">
                    <X size={16} className="mt-0.5 hidden shrink-0 text-[#FBF6EC]/40 sm:block" /> {theirs}
                  </span>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.1} className="relative mx-auto w-full max-w-[320px]">
            <div className="arch aspect-[4/5] overflow-hidden bg-[#0A3820] shadow-[0_30px_60px_-30px_rgba(0,0,0,.6)] ring-4 ring-[#E7AE45]/80">
              <img src={image} alt="Wood-pressed oil" loading="lazy" className="h-full w-full object-cover" />
            </div>
            <PressSeal size={96} className="absolute -right-3 -top-4" />
            <Link to="/shop" className="group mt-6 flex items-center justify-center gap-2 rounded-full bg-[#E7AE45] px-6 py-4 text-sm font-bold text-[#0F4A2A] transition hover:bg-[#FBF6EC]">
              Taste the difference <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
      </div>
      <Drip color="#FBF6EC" />
    </section>
  );
}
