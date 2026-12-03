import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { HelmetProvider } from 'react-helmet-async';
import App from './App';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { CompareProvider } from './context/CompareContext';
import { StoreProvider } from './context/StoreContext';
import { refreshRates } from './utils/currency';
import './index.css';

// Refresh exchange rates in the background (cached 12h). Never remount the app
// for this: Google Translate rewrites the DOM, and a remount then crashes React.
refreshRates();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ThemeProvider>
        <AuthProvider>
          <WishlistProvider>
            <CartProvider>
              <CompareProvider>
                <StoreProvider>
                <App />
                </StoreProvider>
                <Toaster
                  position="top-center"
                  toastOptions={{
                    style: { background: '#0F4A2A', color: '#fff', border: '1px solid #B0741866' },
                  }}
                />
              </CompareProvider>
            </CartProvider>
          </WishlistProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>
);

// Register the service worker (production builds only; avoids dev caching headaches).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
