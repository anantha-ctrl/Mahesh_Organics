/*
 * Visitor currency: prices are stored in INR; the storefront shows them in the
 * visitor's local currency. The country is guessed from the browser's time zone
 * (then locale) — no IP lookup — and the visitor can override it in the top bar.
 * Payments are still charged in INR (Razorpay / UPI), so checkout shows both.
 */

export const CURRENCIES = {
  INR: { label: 'INR ₹', locale: 'en-IN', decimals: 0 },
  AED: { label: 'AED د.إ', locale: 'en-AE', decimals: 2 },
  SAR: { label: 'SAR ﷼', locale: 'en-SA', decimals: 2 },
  QAR: { label: 'QAR', locale: 'en-QA', decimals: 2 },
  KWD: { label: 'KWD', locale: 'en-KW', decimals: 3 },
  BHD: { label: 'BHD', locale: 'en-BH', decimals: 3 },
  OMR: { label: 'OMR', locale: 'en-OM', decimals: 3 },
  USD: { label: 'USD $', locale: 'en-US', decimals: 2 },
  CAD: { label: 'CAD $', locale: 'en-CA', decimals: 2 },
  GBP: { label: 'GBP £', locale: 'en-GB', decimals: 2 },
  EUR: { label: 'EUR €', locale: 'de-DE', decimals: 2 },
  AUD: { label: 'AUD $', locale: 'en-AU', decimals: 2 },
  NZD: { label: 'NZD $', locale: 'en-NZ', decimals: 2 },
  SGD: { label: 'SGD $', locale: 'en-SG', decimals: 2 },
  MYR: { label: 'MYR RM', locale: 'en-MY', decimals: 2 },
  LKR: { label: 'LKR Rs', locale: 'en-LK', decimals: 0 },
  JPY: { label: 'JPY ¥', locale: 'ja-JP', decimals: 0 },
  CNY: { label: 'CNY ¥', locale: 'zh-CN', decimals: 2 },
  CHF: { label: 'CHF', locale: 'de-CH', decimals: 2 },
  ZAR: { label: 'ZAR R', locale: 'en-ZA', decimals: 2 },
};

// Approximate INR -> X rates, used until live rates load (or if they can't).
const FALLBACK_RATES = {
  INR: 1, AED: 0.0435, SAR: 0.0444, QAR: 0.0431, KWD: 0.00364, BHD: 0.00446, OMR: 0.00456,
  USD: 0.01184, CAD: 0.0165, GBP: 0.0093, EUR: 0.0109, AUD: 0.0182, NZD: 0.0204,
  SGD: 0.0157, MYR: 0.0525, LKR: 3.55, JPY: 1.78, CNY: 0.0855, CHF: 0.0103, ZAR: 0.213,
};

const COUNTRY_CURRENCY = {
  IN: 'INR', AE: 'AED', SA: 'SAR', QA: 'QAR', KW: 'KWD', BH: 'BHD', OM: 'OMR',
  US: 'USD', CA: 'CAD', GB: 'GBP', AU: 'AUD', NZ: 'NZD', SG: 'SGD', MY: 'MYR',
  LK: 'LKR', JP: 'JPY', CN: 'CNY', CH: 'CHF', ZA: 'ZAR',
  DE: 'EUR', FR: 'EUR', NL: 'EUR', BE: 'EUR', IT: 'EUR', ES: 'EUR', PT: 'EUR', IE: 'EUR',
  AT: 'EUR', FI: 'EUR', GR: 'EUR', LU: 'EUR', SK: 'EUR', SI: 'EUR', EE: 'EUR', LV: 'EUR',
  LT: 'EUR', MT: 'EUR', CY: 'EUR', HR: 'EUR',
};

// Time zone -> currency (time zone is the most reliable offline country signal).
const TZ_CURRENCY = {
  'Asia/Kolkata': 'INR', 'Asia/Calcutta': 'INR',
  'Asia/Dubai': 'AED', 'Asia/Riyadh': 'SAR', 'Asia/Qatar': 'QAR', 'Asia/Kuwait': 'KWD',
  'Asia/Bahrain': 'BHD', 'Asia/Muscat': 'OMR', 'Asia/Singapore': 'SGD',
  'Asia/Kuala_Lumpur': 'MYR', 'Asia/Colombo': 'LKR', 'Asia/Tokyo': 'JPY', 'Asia/Shanghai': 'CNY',
  'Europe/London': 'GBP', 'Europe/Zurich': 'CHF', 'Africa/Johannesburg': 'ZAR',
  'Pacific/Auckland': 'NZD',
};

const KEY = 'currency';
const RATES_KEY = 'fx_rates_inr';
const RATES_TTL = 12 * 3600 * 1000;

function detect() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (TZ_CURRENCY[tz]) return TZ_CURRENCY[tz];
    if (tz.startsWith('Europe/')) return 'EUR';
    if (tz.startsWith('Australia/')) return 'AUD';
    if (/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns)/.test(tz)) return 'CAD';
    if (tz.startsWith('America/')) return 'USD';
  } catch { /* ignore */ }
  for (const l of navigator.languages || [navigator.language]) {
    const region = (l || '').split('-')[1]?.toUpperCase();
    if (region && COUNTRY_CURRENCY[region]) return COUNTRY_CURRENCY[region];
  }
  return 'INR';
}

function loadCachedRates() {
  try {
    const c = JSON.parse(localStorage.getItem(RATES_KEY) || 'null');
    if (c?.rates) return c;
  } catch { /* ignore */ }
  return null;
}

const saved = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
let code = saved && CURRENCIES[saved] ? saved : detect();
let rates = { ...FALLBACK_RATES, ...(loadCachedRates()?.rates || {}) };

export const getCurrency = () => code;

/**
 * Switch currency. Reloads (like the language picker) instead of re-rendering the
 * whole tree, which conflicts with Google Translate's DOM changes. Pass
 * `{ reload: false }` when the caller reloads itself (e.g. a combined country switch).
 */
export function setCurrency(next, { reload = true } = {}) {
  if (!CURRENCIES[next]) return;
  code = next;
  try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
  if (reload) window.location.reload();
}

/** Currency that goes with a site language (undefined = keep the current one). */
export const LANG_CURRENCY = {
  ta: 'INR', ml: 'INR', hi: 'INR', ar: 'AED', nl: 'EUR', de: 'EUR', fr: 'EUR', es: 'EUR',
  'zh-CN': 'CNY', ja: 'JPY',
};

/** Refresh live INR rates (cached 12h). Free, keyless, CORS-enabled endpoint. */
export async function refreshRates() {
  const c = loadCachedRates();
  if (c && Date.now() - c.at < RATES_TTL) return;
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/INR');
    const data = await res.json();
    if (data?.result !== 'success' || !data.rates) return;
    const picked = {};
    Object.keys(CURRENCIES).forEach((k) => { if (data.rates[k]) picked[k] = data.rates[k]; });
    rates = { ...FALLBACK_RATES, ...picked };
    localStorage.setItem(RATES_KEY, JSON.stringify({ at: Date.now(), rates: picked }));
  } catch { /* keep fallback rates */ }
}

/** Convert an INR amount to the visitor's currency. */
export const convert = (n, to = code) => (Number(n) || 0) * (rates[to] || 1);

/** Format an INR amount in the visitor's currency. */
export function money(n, to = code) {
  const c = CURRENCIES[to] || CURRENCIES.INR;
  return new Intl.NumberFormat(c.locale, {
    style: 'currency', currency: to, minimumFractionDigits: 0, maximumFractionDigits: c.decimals,
  }).format(convert(n, to));
}

/** Currency symbol only (e.g. for input placeholders). */
export function currencySymbol(to = code) {
  const c = CURRENCIES[to] || CURRENCIES.INR;
  const part = new Intl.NumberFormat(c.locale, { style: 'currency', currency: to })
    .formatToParts(0).find((p) => p.type === 'currency');
  return part ? part.value : to;
}
