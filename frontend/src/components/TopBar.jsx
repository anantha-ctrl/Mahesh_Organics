import { useEffect, useState } from 'react';
import { Phone, Mail, Globe, ChevronDown } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { WhatsAppIcon } from './WhatsAppButton';
import { LANGUAGES, flagUrl, currentLang, setLanguage, saveLanguage, loadTranslator } from '../lib/translate';
import { CURRENCIES, LANG_CURRENCY, getCurrency, setCurrency } from '../utils/currency';

/*
 * Slim contact bar above the storefront header.
 *   left   — phone + WhatsApp (+ email icon on mid sizes)
 *   middle — announcement ticker (very wide screens only)
 *   right  — email, country flags, currency and language pickers
 *
 * Responsive plan (nothing may overlap at any width):
 *   < 640   phone icon · WhatsApp icon            | currency · language
 *   640+    phone number                          |
 *   768+    WhatsApp label · email icon           |
 *   1024+                                         | country flags
 *   1280+   (email icon → full email address)     |
 *   1536+   announcement ticker in the middle
 *
 * Picking a country flag switches language AND currency together; picking a
 * language switches to that language's currency (English keeps the current one).
 */
const COUNTRIES = [
  { flag: 'in', label: 'India — ₹ INR', lang: 'en', currency: 'INR' },
  { flag: 'gb', label: 'United Kingdom — £ GBP', lang: 'en', currency: 'GBP' },
  { flag: 'nl', label: 'Netherlands — € EUR', lang: 'nl', currency: 'EUR' },
  { flag: 'ae', label: 'UAE — AED', lang: 'ar', currency: 'AED' },
];

export default function TopBar() {
  const { phone, whatsapp, email, announcement } = useStore();
  const [lang, setLang] = useState('en');
  const currency = getCurrency();

  useEffect(() => {
    const l = currentLang();
    setLang(l);
    if (l !== 'en') loadTranslator(); // keep a saved language applied
  }, []);

  /** Apply a language (and optionally a currency); reload once if the currency changes. */
  const apply = (nextLang, nextCurrency) => {
    if (nextCurrency && nextCurrency !== currency) {
      setCurrency(nextCurrency, { reload: false });
      saveLanguage(nextLang);
      window.location.reload();
      return;
    }
    if (nextLang !== lang) { setLang(nextLang); setLanguage(nextLang); }
  };

  const tel = phone ? `tel:${String(phone).replace(/[^\d+]/g, '')}` : null;
  const wa = (whatsapp || phone) ? `https://wa.me/${String(whatsapp || phone).replace(/\D/g, '')}` : null;

  // One shared pill style so every item in the bar is the same height.
  const pill = 'flex h-8 shrink-0 items-center justify-center gap-2 rounded-full border border-white/30 font-semibold transition hover:border-[#E7AE45] hover:bg-[#E7AE45] hover:text-[#0F4A2A]';
  const select = 'notranslate h-8 cursor-pointer appearance-none rounded-full border border-white/30 bg-white/10 pr-7 text-[13px] font-semibold text-[#FBF6EC] outline-none transition hover:border-[#E7AE45] focus:border-[#E7AE45] focus:ring-2 focus:ring-[#E7AE45]/40';

  return (
    <div className="bg-[#0F4A2A] text-[#FBF6EC]">
      <div className="mx-auto flex h-12 max-w-[1640px] items-center gap-2 px-4 text-[13px] sm:h-11 sm:gap-3 sm:px-6 lg:px-8 xl:px-16 2xl:px-32">
        {/* Left: phone + WhatsApp (+ email icon on mid sizes) */}
        <div className="flex shrink-0 items-center gap-2">
          {tel && (
            <a href={tel} aria-label={`Call ${phone}`} className={`${pill} w-8 sm:w-auto sm:px-3`}>
              <Phone size={14} className="shrink-0" />
              <span className="hidden whitespace-nowrap sm:inline">{phone}</span>
            </a>
          )}
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" aria-label="WhatsApp" className={`${pill} w-8 md:w-auto md:px-3`}>
              <WhatsAppIcon size={15} /> <span className="hidden md:inline">WhatsApp</span>
            </a>
          )}
          {email && (
            <a href={`mailto:${email}`} aria-label={`Email ${email}`} className={`${pill} hidden w-8 min-[400px]:flex xl:hidden`}>
              <Mail size={14} />
            </a>
          )}
        </div>

        {/* Middle: announcement ticker (only where there is room for it); otherwise a spacer */}
        <div className="min-w-0 flex-1">
          {announcement && (
            <div className="topbar-marquee mx-4 hidden overflow-hidden 2xl:block" aria-label={announcement}
              style={{ maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)' }}>
              <div className="topbar-marquee-track flex w-max">
                {[0, 1].map((k) => (
                  <span key={k} aria-hidden={k === 1} className="flex items-center whitespace-nowrap pr-16 text-xs font-medium uppercase tracking-[0.14em] text-[#FBF6EC]/90">
                    <span className="mr-3 inline-block h-1.5 w-1.5 rounded-full bg-[#E7AE45]" />{announcement}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: email | country flags | currency | language */}
        <div className="notranslate flex shrink-0 items-center gap-2 sm:gap-3" translate="no">
          {email && (
            <a href={`mailto:${email}`} className="hidden items-center gap-2 whitespace-nowrap font-medium transition hover:text-[#E7AE45] xl:flex">
              <Mail size={14} /> {email}
            </a>
          )}

          <div className="hidden h-8 items-center gap-1.5 rounded-full border border-white/20 px-2 lg:flex" role="group" aria-label="Choose your country">
            {COUNTRIES.map((c) => {
              const active = currency === c.currency && lang === c.lang;
              return (
                <button key={c.flag} type="button" data-country={c.flag} onClick={() => apply(c.lang, c.currency)} title={c.label} aria-label={c.label} aria-pressed={active}
                  className={`block h-4 w-6 overflow-hidden rounded-[3px] transition hover:scale-110 ${active ? 'ring-2 ring-[#E7AE45] ring-offset-1 ring-offset-[#0F4A2A]' : 'opacity-80 hover:opacity-100'}`}>
                  <img src={flagUrl(c.flag)} alt="" width="24" height="16" className="block h-full w-full object-cover" />
                </button>
              );
            })}
          </div>

          <label className="relative flex items-center" translate="no" title="Currency">
            <span className="sr-only">Currency</span>
            <select value={currency} onChange={(e) => apply(lang, e.target.value)}
              className={`${select} w-[78px] pl-3 sm:w-[92px]`}>
              {Object.entries(CURRENCIES).map(([c, v]) => <option key={c} value={c} className="bg-white text-[#0F4A2A]">{v.label}</option>)}
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute right-2 text-[#FBF6EC]/80" />
          </label>

          <label className="relative flex items-center" translate="no" title="Language">
            <span className="sr-only">Language</span>
            <Globe size={14} className="pointer-events-none absolute left-3 text-[#E7AE45]" />
            <select value={lang} onChange={(e) => apply(e.target.value, LANG_CURRENCY[e.target.value])}
              className={`${select} w-[108px] pl-8 sm:w-36`}>
              {LANGUAGES.map((l) => <option key={l.code} value={l.code} className="bg-white text-[#0F4A2A]">{l.label}</option>)}
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute right-2.5 text-[#FBF6EC]/80" />
          </label>
        </div>
      </div>
    </div>
  );
}
