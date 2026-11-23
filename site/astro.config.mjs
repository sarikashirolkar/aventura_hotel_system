// @ts-check
import { defineConfig } from 'astro/config';

const bookingDevTarget = process.env.BOOKING_API_DEV_TARGET;

// https://astro.build/config
export default defineConfig({
  build: { inlineStylesheets: 'always' },
  vite: bookingDevTarget ? {
    server: { proxy: { '/api/booking.php': { target: bookingDevTarget, changeOrigin: false } } },
  } : undefined,
});
