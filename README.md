# Aventura Fernhill

The [Astro website](site/) and [booking API](booking-backend/) live in this repository.

## Deploy the website to Vercel

Import the GitHub repository, set the Root Directory to `site`, and select the Astro framework preset. Use `npm run build` and the `dist` output directory.

For live bookings, deploy the PHP API and MariaDB database using the [booking setup guide](booking-backend/README.md). When the site and API are hosted on different origins, set the Vercel build environment variable `PUBLIC_BOOKING_API_URL` to the complete HTTPS endpoint, such as `https://booking.example.com/api/booking.php`. Add the exact Vercel or custom website origin to the PHP configuration's `allowed_origins`, then redeploy the site to pick up the environment variable. Keep database credentials and the staff token on the backend.

The property can use a subdomain for the API if the main domain later points to Vercel. Configure nightly rates and enter existing reservations before enabling online bookings.
