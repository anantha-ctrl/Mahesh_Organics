import { useEffect, useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// Resets the window scroll to the top on every route change (link clicks, navigate()).
// Browser back/forward (POP) keeps the browser's own scroll restoration.
export default function ScrollToTop() {
  const { pathname, search } = useLocation();
  const navType = useNavigationType();

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'auto';
  }, []);

  useLayoutEffect(() => {
    if (navType === 'POP') return;
    // 'instant' overrides the global `scroll-behavior: smooth` so the new page opens at the top.
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, search, navType]);

  return null;
}
