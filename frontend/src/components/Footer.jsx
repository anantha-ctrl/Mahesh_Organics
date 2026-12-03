import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Facebook, Twitter, MapPin, Phone, Mail, ArrowUpRight, ArrowUp, ArrowRight, Leaf } from 'lucide-react';
import { WhatsAppIcon } from './WhatsAppButton';
import api from '../api/client';
import { useStore } from '../context/StoreContext';
import Logo from './Logo';
import { PressSeal, Drip } from '../landing/lib/brand';

/*
 * Site footer — shared by the landing page and every storefront page.
 * Deep-green band with cream text; contact details, socials and shop links
 * all come live from admin settings / DB categories (nothing hard-coded dead).
 */
export default function Footer({ landing = false }) {
  const store = useStore();
  const [cats, setCats] = useState([]);

  useEffect(() => {
    api.get('/api/categories').then((r) => setCats(r.data.data || [])).catch(() => {});
  }, []);

  const SOCIALS = [
    { Icon: Instagram, label: 'Instagram', url: store.instagram },
    { Icon: Facebook, label: 'Facebook', url: store.facebook },
    { Icon: Twitter, label: 'Twitter / X', url: store.twitter },
    { Icon: WhatsAppIcon, label: 'WhatsApp', url: store.whatsapp ? `https://wa.me/${String(store.whatsapp).replace(/\D/g, '')}` : '' },
  ].filter((s) => s.url && s.url !== '#');

  const COLS = [
    ['Shop', [['All Oils', '/shop'], ...cats.slice(0, 5).map((c) => [c.name, `/category/${c.slug}`]), ['New Arrivals', '/shop?sort=newest']]],
    ['Help', [['Contact Us', '/contact'], ['My Orders', '/orders'], ['Wishlist', '/wishlist'], ['My Account', '/profile']]],
    ['Company', [['About Us', '/about'], ['Privacy Policy', '/privacy'], ['Terms & Conditions', '/terms']]],
  ];

  const contact = [
    store.address && { Icon: MapPin, text: store.address },
    store.phone && { Icon: Phone, text: store.phone, href: `tel:${String(store.phone).replace(/\s/g, '')}` },
    store.email && { Icon: Mail, text: store.email, href: `mailto:${store.email}` },
  ].filter(Boolean);

  const wa = store.whatsapp || store.phone;
  const waUrl = wa ? `https://wa.me/${String(wa).replace(/\D/g, '')}` : null;

  return (
    <footer className={`relative overflow-hidden bg-[#0F4A2A] text-[#F3E9D6] ${landing ? '' : 'mt-16'} pb-24 lg:pb-0`}>
      {/* wavy top edge, blending out of the cream page above */}
      <Drip color="#FBF6EC" flip />
      <div className="bg-kolam-soft pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -right-40 top-10 h-[30rem] w-[30rem] rounded-full bg-[#E7AE45]/10 blur-[120px]" />

      <div className="relative mx-auto max-w-[1400px] px-5 sm:px-10 lg:px-12">
        {/* CTA strip */}
        <div className="flex flex-col gap-8 border-b border-white/15 py-12 sm:py-14 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-5 sm:gap-7">
            <PressSeal size={92} className="hidden shrink-0 sm:block" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#E7AE45]">Straight from the chekku</p>
              <h2 className="mt-2 font-display text-[30px] font-semibold leading-[1.08] text-white sm:text-[42px]">
                Taste oil the way it was
                <span className="block font-medium italic text-[#E7AE45]">always meant to be.</span>
              </h2>
            </div>
          </div>
          <div className="flex flex-col gap-3 min-[420px]:flex-row lg:shrink-0">
            <Link to="/shop" className="group inline-flex items-center justify-center gap-2 rounded-full bg-[#E7AE45] px-7 py-4 text-sm font-bold text-[#0F4A2A] transition hover:bg-[#FBF6EC]">
              Shop all oils <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
            {waUrl && (
              <a href={waUrl} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full border border-white/35 px-7 py-4 text-sm font-bold text-white transition hover:border-[#FBF6EC] hover:bg-[#FBF6EC] hover:text-[#0F4A2A]">
                <WhatsAppIcon size={17} /> Order on WhatsApp
              </a>
            )}
          </div>
        </div>

        {/* Columns */}
        <div className="grid grid-cols-3 gap-x-4 gap-y-10 py-12 sm:gap-x-6 lg:grid-cols-[1.2fr_0.75fr_0.75fr_0.85fr_1.6fr] lg:gap-10">
          {/* Brand */}
          <div className="col-span-3 lg:col-span-1">
            <Link to="/" aria-label="Mahesh Organics home" className="inline-block">
              <Logo white className="h-12" />
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-[#F3E9D6]/75">
              Pure wood-pressed and cold-pressed oils from Tamil Nadu — no chemicals, no preservatives, just tradition.
            </p>
            {SOCIALS.length > 0 && (
              <div className="mt-6 flex gap-2.5">
                {SOCIALS.map(({ Icon, label, url }) => (
                  <a key={label} href={url} target="_blank" rel="noreferrer" aria-label={label} title={label}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-[#F3E9D6] transition hover:border-[#E7AE45] hover:bg-[#E7AE45] hover:text-[#0F4A2A]">
                    <Icon size={17} />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Link columns */}
          {COLS.map(([title, links]) => (
            <div key={title}>
              <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#E7AE45] sm:tracking-[0.25em]">
                <span className="hidden h-px w-4 bg-[#E7AE45]/60 sm:block" /> {title}
              </h4>
              <ul className="mt-5 space-y-3">
                {links.map(([label, to]) => (
                  <li key={label + to}>
                    <Link to={to} className="group inline-flex items-center gap-1 text-sm text-[#F3E9D6]/80 transition hover:text-white">
                      <span className="bg-[linear-gradient(#E7AE45,#E7AE45)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-300 group-hover:bg-[length:100%_1px]">{label}</span>
                      <ArrowUpRight size={13} className="-translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Contact cards */}
          <div className="col-span-3 lg:col-span-1">
            <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-[#E7AE45]">
              <span className="h-px w-4 bg-[#E7AE45]/60" /> Get in touch
            </h4>
            <ul className="mt-5 grid gap-2.5 sm:grid-cols-3 lg:grid-cols-1">
              {contact.map(({ Icon, text, href }) => {
                // Let an email wrap cleanly at the "@" instead of mid-word.
                const label = Icon === Mail && String(text).includes('@')
                  ? <>{String(text).split('@')[0]}<wbr />@{String(text).split('@').slice(1).join('@')}</>
                  : text;
                const inner = (
                  <>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E7AE45] text-[#0F4A2A]"><Icon size={15} /></span>
                    <span className="min-w-0 flex-1 text-sm leading-snug text-[#F3E9D6]/90 [overflow-wrap:anywhere]">{label}</span>
                  </>
                );
                const cls = 'flex h-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] px-3.5 py-3 transition';
                return (
                  <li key={text}>
                    {href
                      ? <a href={href} className={`${cls} hover:border-[#E7AE45]/50 hover:bg-white/[0.09]`}>{inner}</a>
                      : <div className={cls}>{inner}</div>}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Signature line + back to top */}
        <div className="flex flex-col items-center border-t border-white/15 pt-8">
        <p aria-hidden="true" className="select-none text-center font-display text-[length:clamp(2.2rem,9vw,7.5rem)] font-medium italic leading-none text-[#E7AE45]/[0.16]">
          Pressed with care.
        </p>
        <button
          type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/25 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#F3E9D6] transition hover:border-[#E7AE45] hover:bg-[#E7AE45] hover:text-[#0F4A2A]"
        >
          <ArrowUp size={14} /> Back to top
        </button>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col items-center justify-between gap-3 py-6 text-center text-xs text-[#F3E9D6]/60 sm:text-sm lg:flex-row lg:pr-20 lg:text-left">
          <p>© {new Date().getFullYear()} {store.name || 'Mahesh Organics'}. All rights reserved.</p>
          <p className="flex items-center gap-1.5"><Leaf size={14} className="text-[#E7AE45]" /> Made with care in Tamil Nadu</p>
          <div>
            <p>
              Designed and Developed by{' '}
              <a href="https://cloudhawk.in/" target="_blank" rel="noreferrer" className="font-semibold text-[#F3E9D6]/85 underline-offset-4 hover:text-white hover:underline">CloudHawk</a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
