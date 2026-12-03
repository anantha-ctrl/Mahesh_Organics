import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,    // expose on the local network (0.0.0.0) so phones/other devices can connect
    // Pin a dedicated port. JWTs live in localStorage, which is PER-ORIGIN
    // (per-port). If Vite fell back to another port (e.g. 5174 when 5173 was
    // taken by another app), the saved token would be orphaned and every admin
    // call would 401. strictPort makes startup fail loudly instead of silently
    // moving ports, so the origin — and your session — stays stable.
    port: 5181,
    strictPort: true,
    open: true,
    // Dev tunnels (devtunnels.ms, ngrok…) and other non-localhost hosts call
    // the API at `<same origin>/backend`. Forward that to the XAMPP backend so
    // login and every API call work from a phone, not only from localhost.
    allowedHosts: true,
    proxy: {
      '/backend': {
        target: 'http://localhost',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/backend/, '/Zap_Traders(Ecom)/backend'),
      },
    },
  },
});
