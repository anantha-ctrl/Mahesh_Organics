import { createContext, useContext, useEffect } from 'react';

const ThemeContext = createContext();
export const useTheme = () => useContext(ThemeContext);

// The store is light-only: dark mode has been removed. `useTheme()` is kept so
// any existing caller still works, but it always reports 'light'.
const VALUE = { theme: 'light', toggle: () => {} };

export function ThemeProvider({ children }) {
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    try {
      localStorage.removeItem('mo_theme');
      localStorage.removeItem('cf_theme');
    } catch (_) {}
  }, []);

  return <ThemeContext.Provider value={VALUE}>{children}</ThemeContext.Provider>;
}
