// @ts-check
import { defineConfig } from 'astro/config';

// Dev only: proxy /api/stay-page to a local WiseOrder so the browser needs no CORS.
const bookingDevTarget = process.env.WISEORDER_DEV_TARGET;

// https://astro.build/config
export default defineConfig({
  // SITE_BASE lets the site live under a sub-path, e.g. SITE_BASE=/aventura-site/
  base: process.env.SITE_BASE || '/',
  build: { inlineStylesheets: 'always' },
  vite: bookingDevTarget ? {
    server: { proxy: { '/api/stay-page': { target: bookingDevTarget, changeOrigin: false } } },
  } : undefined,
});
