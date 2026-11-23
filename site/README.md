# Aventura Fernhill — website

Astro static site for Aventura Fernhill.

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # outputs the static site in dist/
```

## Where things live
- **All copy, prices, contacts, FAQ** → `src/data/site.ts` (each fact tagged with its source; `CONFIRM` = check with owners)
- Styles → `src/styles/global.css` (design tokens at the top)
- Page → `src/pages/index.astro`
- Photos → `src/assets/photos/*.jpg` (auto-converted to responsive AVIF/WebP at build). Swap a photo by replacing the file with the same name.
- Videos → `public/video/*.mp4` (transcoded from the iPhone HDR originals in `../web_design/videos/raw/`)
- Anma menu PDF → `public/docs/anma-menu.pdf`

## Booking
The booking form checks live dates and rates and saves reservations through `/api/booking.php` on the same domain by default. If the site and API are deployed separately, set `PUBLIC_BOOKING_API_URL` at build time to the full HTTPS booking endpoint. Enquiry links appear when online bookings are closed or an online quote is unavailable. See the [booking API setup](../booking-backend/README.md) for Hostinger placement, staff operations and launch requirements.

For local development with a running booking API, point Astro to the PHP server with `BOOKING_API_DEV_TARGET=http://127.0.0.1:8000 npm run dev -- --background`. Configure that PHP server to serve the same route `/api/booking.php`. The development proxy is separate from the static production build.

## To confirm before launch
- Reservations number is on WhatsApp (+91 89734 12345)
- PIN 643 001 (tariff) vs 643 004 (Agoda/TripAdvisor)
- Anma hours (9 am – 10:30 pm per District) and whether it's open to day visitors
- Season dates for in-season vs off-season pricing
- ATV price
- Domain (aventura.in?)
