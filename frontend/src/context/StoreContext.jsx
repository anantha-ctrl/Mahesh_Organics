import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api/client';

// Public, store-wide config (announcement bar, socials, contact, shipping…)
// fetched from /api/store-info and kept synced in real-time.
const DEFAULTS = {
  name: 'Mahesh Organics',
  logo: '',
  email: 'support@maheshorganics.com',
  phone: '+91 98765 43210',
  address: 'Thoothukudi, Tamil Nadu, India',
  announcement: '',
  free_shipping_min: 1999,
  instagram: '',
  facebook: '',
  twitter: '',
  whatsapp: '',
};

const StoreContext = createContext({ ...DEFAULTS, refreshStore: () => {} });
export const useStore = () => useContext(StoreContext);

export function StoreProvider({ children }) {
  const [store, setStore] = useState(DEFAULTS);

  const fetchStoreInfo = useCallback(() => {
    return api.get('/api/store-info', { params: { _t: Date.now() } })
      .then((r) => {
        if (r.data?.data) {
          setStore((s) => ({ ...s, ...r.data.data }));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchStoreInfo();

    const onUpdate = () => fetchStoreInfo();
    window.addEventListener('focus', onUpdate);
    window.addEventListener('store-settings-updated', onUpdate);

    let bc;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel('mahesh_organics_realtime');
        bc.onmessage = (e) => {
          if (e.data === 'store-settings-updated') fetchStoreInfo();
        };
      } catch (_) {}
    }

    // Light background poll (same-browser admin edits sync instantly via events)
    const timer = setInterval(() => { if (!document.hidden) fetchStoreInfo(); }, 60000);

    return () => {
      window.removeEventListener('focus', onUpdate);
      window.removeEventListener('store-settings-updated', onUpdate);
      if (bc) bc.close();
      clearInterval(timer);
    };
  }, [fetchStoreInfo]);

  return (
    <StoreContext.Provider value={{ ...store, refreshStore: fetchStoreInfo }}>
      {children}
    </StoreContext.Provider>
  );
}
