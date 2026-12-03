import axios from 'axios';

// Resolve the API base URL:
//  - In production, set VITE_API_URL at build time to your real API domain.
//  - Otherwise, follow the host you're browsing from so it works on localhost
//    AND over the local network (e.g. http://192.168.1.20/Zap_Traders(Ecom)/backend
//    when you open the site at http://192.168.1.20:5173 from a phone).
const isLocalhost =
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1' ||
  window.location.hostname.startsWith('192.168.');

const apiBaseURL =
  import.meta.env.VITE_API_URL ||
  (isLocalhost
    ? `${window.location.protocol}//${window.location.hostname}/Zap_Traders(Ecom)/backend`
    : `${window.location.origin}/backend`);

const api = axios.create({
  baseURL: apiBaseURL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT from localStorage + convert PUT/DELETE/PATCH to POST with X-HTTP-Method-Override to bypass host WAFs
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cf_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;

  // Automatically convert PUT, DELETE, and PATCH requests to POST with method override
  // so cPanel / Apache ModSecurity WAF rules never block 403 or fail with 404
  if (config.method) {
    const m = config.method.toUpperCase();
    if (['PUT', 'DELETE', 'PATCH'].includes(m)) {
      config.method = 'POST';
      config.headers = config.headers || {};
      config.headers['X-HTTP-Method-Override'] = m;

      // Also append _method to query string as fallback for environments that strip custom headers
      const sep = config.url.includes('?') ? '&' : '?';
      if (!config.url.includes('_method=')) {
        config.url = `${config.url}${sep}_method=${m}`;
      }
    }
  }
  return config;
});

/**
 * Returns true only when the stored JWT is missing or its `exp` is in the past.
 * Used to decide whether a 401 is a genuine session expiry (log the user out)
 * versus a transient/server hiccup (keep the session — the token is still good).
 */
export function isTokenExpired() {
  const token = localStorage.getItem('cf_token');
  if (!token) return true;
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(part));
    return !payload.exp || payload.exp * 1000 < Date.now() - 5000;
  } catch {
    return true;
  }
}

const forceLogout = () => {
  localStorage.removeItem('cf_token');
  localStorage.removeItem('cf_user');
  window.dispatchEvent(new Event('cf:logout'));
};

/**
 * The API returns heavy images as short links like "@api/api/products/12/thumb?w=600&v=…"
 * (small, cached WebP) instead of inline base64. Expand them to this client's API base,
 * so they work on localhost, a phone on the LAN / a tunnel, and production alike.
 */
const API_IMG = '@api/';
// Old saved links like "http://<this site>/…" would be blocked as mixed content on HTTPS.
const INSECURE_SELF = window.location.protocol === 'https:' ? `http://${window.location.host}/` : null;
const expandImageLinks = (v) => {
  if (typeof v === 'string') {
    if (v.startsWith(API_IMG)) return `${apiBaseURL}/${v.slice(API_IMG.length)}`;
    if (INSECURE_SELF && v.startsWith(INSECURE_SELF)) return `https://${v.slice('http://'.length)}`;
    return v;
  }
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i += 1) v[i] = expandImageLinks(v[i]); return v; }
  if (v && typeof v === 'object') { for (const k of Object.keys(v)) v[k] = expandImageLinks(v[k]); }
  return v;
};

// Normalize errors + handle 401 globally
api.interceptors.response.use(
  (res) => { expandImageLinks(res.data); return res; },
  async (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';

    if (status === 401 && !url.includes('/auth/login')) {
      if (isTokenExpired() || url.includes('/auth/me')) {
        forceLogout();
      } else {
        api.get('/api/auth/me').catch((e) => {
          if (e?.response?.status === 401) forceLogout();
        });
      }
    }

    let message = error.response?.data?.message;
    if (!message) {
      if (status === 413) {
        message = 'Uploaded image file is too large for the server';
      } else if (error.response?.data?.errors) {
        const errs = error.response.data.errors;
        if (typeof errs === 'object') {
          message = Object.values(errs).flat().join(', ');
        }
      }
    }
    if (!message) {
      message = error.message || 'Something went wrong';
    }
    return Promise.reject({ ...error, message, errors: error.response?.data?.errors });
  }
);

const requestCache = new Map();

/**
 * Deduplicates in-flight GET requests and caches responses for a brief duration (default 5s)
 * so multiple simultaneous components don't spam duplicate backend HTTP requests.
 */
export function getCached(url, ttlMs = 5000) {
  const now = Date.now();
  if (requestCache.has(url)) {
    const entry = requestCache.get(url);
    if (now - entry.time < ttlMs) {
      return entry.promise;
    }
  }
  const promise = api.get(url).catch((err) => {
    requestCache.delete(url);
    return Promise.reject(err);
  });
  requestCache.set(url, { time: now, promise });
  return promise;
}

export default api;
