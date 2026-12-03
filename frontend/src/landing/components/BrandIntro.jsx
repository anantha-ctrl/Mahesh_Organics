import { Sprout, Cog, Sun, PackageCheck } from 'lucide-react';
import Reveal from '../lib/Reveal';
import { SectionHead } from '../lib/brand';
import { IMG } from '../lib/content';

/*
 * "From seed to bottle" — the four steps of the traditional chekku process,
 * laid out as a numbered path beside a gold-framed 4:5 photo.
 */
const STEPS = [
  [Sprout, 'Handpicked seeds', 'Groundnut, sesame and copra bought straight from Tamil Nadu farmers, cleaned and sun-dried.'],
  [Cog, 'Wooden chekku press', 'Crushed slowly in a wooden press at low speed, so the oil never overheats.'],
  [Sun, 'Natural settling', 'Left to settle in the sun and filtered through cloth. No refining, bleaching or chemicals.'],
  [PackageCheck, 'Sealed fresh', 'Bottled in small batches and shipped within days of pressing.'],
];

export default function BrandIntro({ image }) {
  return (
    <section className="relative overflow-hidden bg-[#F3E9D6] py-14 sm:py-20">
      <div className="bg-kolam pointer-events-none absolute inset-y-0 right-0 w-1/3 text-[#0F4A2A]/[0.08]" />
      <div className="relative mx-auto grid max-w-[1400px] items-center gap-12 px-5 sm:px-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20 lg:px-12">
        {/* Photo */}
        <Reveal className="relative mx-auto w-full max-w-[340px] sm:max-w-[400px] lg:order-none">
          <div className="absolute -inset-3 rounded-[2.25rem] border border-[#B07418]/35 sm:-inset-4 sm:rounded-[2.5rem]" />
          <div className="arch relative aspect-[4/5] overflow-hidden shadow-[0_30px_60px_-30px_rgba(15,74,42,.55)] ring-4 ring-[#E7AE45]/80">
            <img src={image || IMG.intro} alt="Freshly pressed oil from Mahesh Organics" loading="lazy" className="h-full w-full object-cover" />
          </div>
        </Reveal>

        {/* Steps */}
        <div>
          <SectionHead
            eyebrow="From seed to bottle"
            title="Pressed slowly."
            accent="Packed fresh."
            sub="The same way oil was made in every Tamil village — a wooden chekku, patience, and nothing else."
          />
          <ol className="relative grid gap-4 sm:grid-cols-2">
            {STEPS.map(([Icon, title, text], i) => (
              <Reveal key={title} delay={i * 0.06}>
                <li className="group flex h-full gap-4 rounded-2xl border border-[#0F4A2A]/10 bg-[#FBF6EC] p-5 transition hover:-translate-y-1 hover:border-[#0F4A2A]/30 hover:shadow-[0_18px_40px_-24px_rgba(15,74,42,.5)]">
                  <div className="flex shrink-0 flex-col items-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0F4A2A] text-[#E7AE45] transition group-hover:bg-[#E7AE45] group-hover:text-[#0F4A2A]">
                      <Icon size={23} strokeWidth={2.5} />
                    </span>
                    <span className="mt-2 font-display text-sm font-semibold italic text-[#9A6A12]">0{i + 1}</span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold text-[#0F4A2A]">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#3D4A40]">{text}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
