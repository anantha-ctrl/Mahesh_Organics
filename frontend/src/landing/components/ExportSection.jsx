import { Link } from 'react-router-dom';

import { ArrowRight, Check, Ship, BadgeCheck, Package } from 'lucide-react';
import { EXPORT_GROUPS } from '../../lib/seoKeywords';
import { Eyebrow, OilDrop } from '../lib/brand';

/*
 * "Exports" — B2B section listing every export grade.
 * Each grade is a real heading so search engines index the exact phrases.
 */
const TRUST = [
  [BadgeCheck, 'Lab-tested quality'],
  [Package, 'Bulk & private label'],
  [Ship, 'Worldwide shipping'],
];

export default function ExportSection() {
  return (
    <section id="exports" aria-labelledby="exports-title" className="bg-[#F3E9D6] px-5 py-14 sm:px-10 sm:py-20 lg:px-12">
      <div className="mx-auto max-w-[1400px]">
        {/* Heading */}
        <div className="mx-auto max-w-3xl text-center">
          <Eyebrow>Global exports</Eyebrow>
          <h2 id="exports-title" className="mt-3 font-display text-[32px] font-semibold leading-[1.08] tracking-tight text-[#0F4A2A] sm:text-5xl">
            Coconut, Sesame &amp; Castor Oil
            <span className="block font-medium italic text-[#B07418]">Exporter in India</span>
          </h2>
          <p className="mt-4 text-[#3D4A40]">
            From our mills in Tamil Nadu we supply bulk oils to importers, distributors and brands worldwide —
            consistent grades, export-ready packing and full documentation.
          </p>
          <ul className="mt-6 flex flex-wrap justify-center gap-2">
            {TRUST.map(([Icon, label]) => (
              <li key={label} className="flex items-center gap-2 rounded-full border border-[#0F4A2A]/15 bg-[#FBF6EC] px-4 py-2 text-sm font-semibold text-[#0F4A2A]"><Icon size={15} className="text-[#B07418]" /> {label}</li>
            ))}
          </ul>
        </div>
        {/* Grades */}
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {EXPORT_GROUPS.map((g) => (
            <article
              key={g.oil}
              className="flex flex-col rounded-[28px] border border-[#0F4A2A]/10 bg-[#FBF6EC] p-6 shadow-[0_20px_40px_-28px_rgba(15,74,42,.45)] transition hover:-translate-y-1 sm:p-7"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-10 items-center justify-center rounded-t-full rounded-b-xl bg-[#0F4A2A] text-[#E7AE45]"><OilDrop size={16} /></span>
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#0F4A2A]">{g.oil}</h3>
                  <p className="text-xs text-gray-500">{g.items.length} export grades</p>
                </div>
              </div>
              <p className="mt-4 text-sm text-[#4A4A4A]">{g.blurb}</p>
              <ul className="mt-5 space-y-2.5 border-t border-black/5 pt-5">
                {g.items.map((item) => (
                  <li key={item}>
                    <h4 className="flex items-start gap-2.5 text-[15px] font-medium leading-snug text-[#1F2A1F]">
                      <Check size={16} className="mt-0.5 shrink-0 text-[#0F4A2A]" /> {item}
                    </h4>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/contact" className="inline-flex items-center gap-2 rounded-full bg-[#0F4A2A] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#093A1F]">
            Send an export enquiry <ArrowRight size={16} />
          </Link>
          <p className="text-sm text-gray-600">Ask for price lists, specs (COA) and samples.</p>
        </div>
      </div>
    </section>
  );
}
