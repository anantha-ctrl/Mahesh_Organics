/*
 * Site translation via the Google Translate website widget.
 * The widget script is only loaded once a visitor picks a non-English
 * language (or has one saved), so English visitors load nothing extra.
 */
export const LANGUAGES = [
  { code: 'en', label: 'English', flag: 'gb' },
  { code: 'ta', label: 'தமிழ்', flag: 'in' },
  { code: 'ml', label: 'മലയാളം', flag: 'in' },
  { code: 'hi', label: 'हिन्दी', flag: 'in' },
  { code: 'ar', label: 'العربية', flag: 'ae' },
  { code: 'nl', label: 'Nederlands', flag: 'nl' },
  { code: 'de', label: 'Deutsch', flag: 'de' },
  { code: 'fr', label: 'Français', flag: 'fr' },
  { code: 'es', label: 'Español', flag: 'es' },
  { code: 'zh-CN', label: '中文', flag: 'cn' },
  { code: 'ja', label: '日本語', flag: 'jp' },
];

export const flagUrl = (cc) => `https://flagcdn.com/w40/${cc}.png`;

const readCookie = () => {
  const m = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : '';
};

/** Currently selected language code ('en' when untranslated). */
export function currentLang() {
  const v = readCookie(); // e.g. "/en/ta"
  const code = v.split('/')[2];
  return code && LANGUAGES.some((l) => l.code === code) ? code : 'en';
}

/**
 * Every domain a `googtrans` cookie may live on. Google's widget sets its own
 * copy, sometimes on a parent domain (e.g. `.devtunnels.ms`, `.example.com`),
 * so "back to English" must clear all of them — otherwise the old language
 * comes straight back after the reload.
 */
function cookieDomains() {
  const host = window.location.hostname;
  if (!host.includes('.') || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return [null, host];
  const parts = host.split('.');
  const out = [null];
  for (let i = 0; i < parts.length - 1; i += 1) {
    const d = parts.slice(i).join('.');
    out.push(d, `.${d}`);
  }
  return out;
}

function clearCookie() {
  const exp = 'Thu, 01 Jan 1970 00:00:00 GMT';
  cookieDomains().forEach((d) => {
    document.cookie = `googtrans=; expires=${exp}; path=/${d ? `; domain=${d}` : ''}`;
  });
}

function writeCookie(value) {
  clearCookie(); // never leave an older language behind on another domain
  const exp = new Date(Date.now() + 365 * 864e5).toUTCString();
  document.cookie = `googtrans=${value}; expires=${exp}; path=/`;
}

let loading = null;
/** Inject the widget once (hidden). */
export function loadTranslator() {
  if (loading) return loading;
  loading = new Promise((resolve) => {
    if (!document.getElementById('google_translate_element')) {
      const holder = document.createElement('div');
      holder.id = 'google_translate_element';
      holder.style.display = 'none';
      document.body.appendChild(holder);
    }
    window.googleTranslateElementInit = () => {
      // eslint-disable-next-line no-new
      new window.google.translate.TranslateElement({ pageLanguage: 'en', autoDisplay: false }, 'google_translate_element');
      resolve();
    };
    const s = document.createElement('script');
    s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    s.async = true;
    s.onerror = () => resolve();
    document.body.appendChild(s);
  });
  return loading;
}

/** Switch the whole site to `code`. */
/** Remember `code` for the next page load without switching live (caller reloads). */
export function saveLanguage(code) {
  if (code === 'en') {
    clearCookie();
    // If a cookie survived (set on a domain we can't touch), pin it to English.
    if (readCookie() && readCookie() !== '/en/en') {
      document.cookie = `googtrans=/en/en; expires=${new Date(Date.now() + 365 * 864e5).toUTCString()}; path=/`;
    }
    return;
  }
  writeCookie(`/en/${code}`);
}

export async function setLanguage(code) {
  if (code === 'en') {
    saveLanguage('en');
    window.location.reload();
    return;
  }
  writeCookie(`/en/${code}`);
  await loadTranslator();
  // Drive the hidden widget directly (no reload) once it has rendered.
  for (let i = 0; i < 20; i += 1) {
    const combo = document.querySelector('.goog-te-combo');
    if (combo) {
      combo.value = code;
      combo.dispatchEvent(new Event('change'));
      return;
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  window.location.reload(); // fallback: the cookie makes it translate on load
}
