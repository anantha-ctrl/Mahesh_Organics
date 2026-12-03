import { ArrowRight, CalendarCheck } from 'lucide-react';
import MagneticButton from '../lib/MagneticButton';
import Reveal from '../lib/Reveal';
import { Eyebrow } from '../lib/brand';
import { IMG } from '../lib/content';

/* "Fresh batch" — a wide photo band with a cream ticket card over it. */
export default function NewArrival({ image }) {
  return (
    <section className="bg-[#FBF6EC] px-5 pb-14 sm:px-10 sm:pb-20 lg:px-12">
      <div className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[32px]">
        <img src={image || IMG.newArrival} alt="A fresh batch of wood-pressed oil" loading="lazy"
          className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F4A2A]/85 via-[#0F4A2A]/45 to-transparent" />

        <div className="relative flex min-h-[440px] items-center p-5 sm:min-h-[480px] sm:p-12 lg:p-16">
          <Reveal className="w-full max-w-md">
            <div className="relative rounded-[24px] bg-[#FBF6EC] p-6 shadow-2xl sm:p-8">
              {/* ticket notches */}
              <span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-[#0F4A2A]/80" />
              <span className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-[#0F4A2A]/30" />

              <Eyebrow>Just pressed</Eyebrow>
              <h2 className="mt-3 font-display text-[32px] font-semibold leading-[1.05] text-[#0F4A2A] sm:text-5xl">
                The fresh batch
                <span className="block font-medium italic text-[#B07418]">is here.</span>
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-[#3D4A40]">
                Pressed in small batches and sealed the same week — so the oil reaches you with its full aroma.
              </p>
              <p className="mt-5 flex items-center gap-2 border-t border-dashed border-[#0F4A2A]/25 pt-4 text-xs font-bold uppercase tracking-wider text-[#0F4A2A]">
                <CalendarCheck size={16} className="text-[#B07418]" /> Small batches, every week
              </p>
              <MagneticButton
                to="/shop?sort=newest"
                className="group mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0F4A2A] px-8 py-4 text-sm font-bold text-white transition-colors hover:bg-[#E7AE45] hover:text-[#0F4A2A] sm:w-auto"
              >
                Shop the fresh batch
                <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
              </MagneticButton>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
