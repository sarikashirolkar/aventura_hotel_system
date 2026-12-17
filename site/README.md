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
**On now: LetsBook.** When `PUBLIC_LETSBOOK_URL` is set (`.env.production`), the booking bar opens that page with the dates and guests filled in (`src/scripts/letsbook.js`), the top **Book** button opens it straight away for tonight (Ooty time), 2 adults, no children, and nothing is booked in WiseOrder. Remove it to go back to booking on this page through WiseOrder, as described below.

The booking form talks to WiseOrder's public stay-page API: availability, a 15-minute hold on the rooms, then the booking (pay at the property). WiseOrder computes every price; the page only shows its numbers. Code: `src/scripts/booking.js` (page) and `src/scripts/wiseorder.js` (API client).

Build-time environment variables:
- `PUBLIC_WISEORDER_API_URL` - the stay-page base, e.g. `https://<wiseorder-host>/api/stay-page`
- `PUBLIC_WISEORDER_SHOP` - the shop id sent as `x-tenant` on every call
- `PUBLIC_BOOKING_API_URL=off` - force enquiry only

If `PUBLIC_WISEORDER_API_URL` or `PUBLIC_WISEORDER_SHOP` is unset (or `PUBLIC_BOOKING_API_URL=off`) the form offers WhatsApp, call and email enquiry links instead. WiseOrder must list the site's origin in its `ALLOWED_ORIGINS`.

Local development against a local WiseOrder (no CORS needed, the dev server proxies):

```sh
WISEORDER_DEV_TARGET=http://localhost:8000 PUBLIC_WISEORDER_API_URL=/api/stay-page PUBLIC_WISEORDER_SHOP=aventura npm run dev
```

Flow test against a running WiseOrder (makes real, fake-guest bookings in it):

```sh
PUBLIC_WISEORDER_API_URL=http://localhost:8000/api/stay-page PUBLIC_WISEORDER_SHOP=aventura node scripts/booking-flow.test.mjs
```

## Test deploy on wiseorder.cosmoplex.ai/aventura_test
The WiseOrder Next.js app serves a static copy of this site: files in `web/public/aventura-site/`, page at `web/app/aventura_test/route.ts`. To refresh it, build and copy `dist/` over that folder:

```sh
SITE_BASE=/aventura-site/ LEAN_IMAGES=1 PUBLIC_BOOKING_API_URL=off npm run build
```

That copy is enquiry only: the form offers WhatsApp, call and email.

## To confirm before launch
- Reservations number is on WhatsApp (+91 89734 12345)
- PIN 643 001 (tariff) vs 643 004 (Agoda/TripAdvisor)
- Anma hours (9 am – 10:30 pm per District) and whether it's open to day visitors
- Season dates for in-season vs off-season pricing
- Domain (aventura.in?)
