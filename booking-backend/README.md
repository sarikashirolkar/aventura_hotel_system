# Aventura Fernhill booking API

PHP 8.2+ with PDO MySQL and an InnoDB MySQL or MariaDB database. The static Astro site can call this API without an Astro server or a Node service. Deploy it alongside the website on a Hostinger web hosting plan with PHP and MySQL. See [Hostinger's plan limits](https://www.hostinger.com/support/6976044-parameters-and-limits-of-hosting-plans-in-hostinger/) and [database import guide](https://www.hostinger.com/support/1864324-how-to-upload-and-set-up-your-database-at-hostinger/).

## Hostinger setup

1. In hPanel, create a database and import [schema.sql](schema.sql) once through phpMyAdmin. It seeds 10 Hobbit Holes, 10 Teepees, and 30 Camping Tents, alongside the tariff's seasonal and off-season rate presets.
2. Next to the domain's `public_html` directory, create `booking-private`. Upload `private/input.php` and `private/bookings.php` there and copy `private/config.example.php` as `booking-private/config.php`. Set the database connection and staff token hash. Run the following command on a trusted machine to generate a 32-byte hex token and its SHA-256 hash.
   ```sh
   php -r '$token = bin2hex(random_bytes(32)); echo "Staff token: ", $token, PHP_EOL, "SHA-256: ", hash("sha256", $token), PHP_EOL;'
   ```
   Store the token in a staff password manager. Put only its hash in `config.php`. The guest frontend never needs this token.
3. Upload `public/booking.php` and `public/.htaccess` into `public_html/api`. Keep all PHP implementation files and credentials in `booking-private` outside the document root. Enable HTTPS. For a frontend on another origin, enter its exact origin in `allowed_origins`, such as `https://www.example.com`. An alternate folder layout can use the server environment variable `AVENTURA_BOOKING_PRIVATE`.
4. Check `/api/booking.php?action=health` for `{"status":"ok"}` and verify an authenticated staff request. Enter existing stays from phone, walk-in and OTA channels and any out-of-service units. Map each type's unit numbers to the hotel's physical rooms or tents. Configure the actual nightly rates for dates sold online. The tariff provides rate presets but no season calendar. Once the hotel signs off on rates and agrees to accept immediately confirmed reservations without online payment, set `public_bookings_enabled` to `true`.

The API protects inventory entered in this database. If the hotel still takes reservations on other channels, staff must record them in this inventory as they are accepted. OTA synchronization, guest emails, online payments, automated refunds and vouchers are outside this backend.

## Guest frontend integration

Base URL on the same domain is `/api/booking.php`. Availability and reservation dates use `YYYY-MM-DD` in Asia/Kolkata. Check-in is inclusive and checkout is exclusive. A reservation covers one room type and can include multiple units. Each unit takes one or two adults and up to one child age 0–7. Public stays are 1–30 nights within the next 365 days. Amounts are integer paise in INR.

1. Fetch `GET ?action=availability&checkIn=2027-01-10&checkOut=2027-01-12&units=1`. Pass the actual selected unit count for a correct total. The room codes are `hobbit-hole`, `teepee`, and `tent`. The example response below shows the Teepee quote.
   ```json
   {
     "checkIn": "2027-01-10",
     "checkOut": "2027-01-12",
     "units": 1,
     "publicBookingsEnabled": true,
     "rooms": [{
       "roomType": "teepee",
       "name": "Teepee",
       "availableUnits": 10,
       "bookable": true,
       "quote": {
         "currency": "INR",
         "totalPaise": 630000,
         "nightly": [
           {"date": "2027-01-10", "unitPricePaise": 280000},
           {"date": "2027-01-11", "unitPricePaise": 350000}
         ]
       }
     }]
   }
   ```
   Only enable booking when `bookable` is true. A missing nightly rate gives `quote: null`.
2. Submit `POST ?action=book` with `Content-Type: application/json` and `Idempotency-Key: <crypto.randomUUID()>`.
   ```json
   {
     "roomType": "teepee",
     "checkIn": "2027-01-10",
     "checkOut": "2027-01-12",
     "units": 1,
     "adults": 2,
     "childAges": [5],
     "guestName": "Example Guest",
     "guestEmail": "guest@example.com",
     "guestPhone": "+91 98765 43210",
     "expectedTotalPaise": 630000
   }
   ```
3. Display the returned `reference`, dates, and booked amount after a `201` response. If the submit times out, retry the same payload with the same key. A replay returns `200` and the current reservation for that key. Start a new key for a new submission or changed payload. A `409` with `unavailable`, `rate_unavailable`, or `price_changed` means refresh availability and let the guest review before submitting again. A `503 booking_closed` means the property has closed online reservations. A `429` includes a `Retry-After` header.

Error bodies use `{"error":{"code":"...","message":"..."}}`. Availability is a quote. Final prices and unit assignments are checked again when writing the reservation. Successful bookings retain the prices at which they were made. The [Astro frontend](../site/README.md) uses this contract and shows contact options when an online quote is unavailable.

## Staff API

Use `Authorization: Bearer <staff-token>` over HTTPS. Staff date filters and price ranges use inclusive starts and exclusive ends. Write requests use JSON.

| Method and action | Usage |
| --- | --- |
| `GET ?action=staff-bookings&from=2027-01-10&until=2027-02-01` | List overlapping bookings, including cancellations. Results paginate with `nextAfterId`, passed back as `afterId`. The default range starts today and covers one year. |
| `GET ?action=staff-booking&reference=AV-...` | Read the saved booking, allocated units, and current version. |
| `POST ?action=staff-bookings` | Record a `phone`, `walk-in`, `ota`, or `block` via `source`. Use the guest booking fields without `expectedTotalPaise`. Staff can supply `notes`, `unitNumbers`, and an optional `agreedTotalPaise`. For a block, supply dates, room type, unit count, and a reason in `notes`. Send an `Idempotency-Key`. |
| `PATCH ?action=staff-booking&reference=AV-...` | Send the last-read `version` plus the fields to update, for example `{"version":1,"checkOut":"2027-01-13"}`. Web bookings amended to new dates or a new unit count are repriced at current rates unless staff supplies `agreedTotalPaise`. A conflicting revision returns `409 booking_changed`. |
| `PATCH ?action=staff-booking&reference=AV-...` | Cancel using `{"version":2,"status":"cancelled"}`. This frees the units and retains the original booking record. Staff handles any refund or voucher separately. |
| `PUT ?action=staff-rates` | Write ranges using `{"roomType":"teepee","from":"2027-01-10","until":"2027-02-01","rate":"off-season"}`. Accepted rates are `season`, `off-season`, an exact nightly amount in paise, or `null` to remove rates and stop online sales for those nights. Later writes replace existing nightly rates. |

Staff timestamps are UTC. `unitNumbers` can target a physical unit when entering an OTA booking or blocking a room for maintenance. Omitting them assigns available units automatically. A failed amendment leaves the prior reservation and room allocation intact. Staff entry, amendments, cancellation, and pricing updates all use the same inventory transaction as guest bookings.

## Integration verification

Run `BOOKING_TEST_URL=http://127.0.0.1:8000/booking.php BOOKING_TEST_TOKEN=<test-token> node integration-test.mjs` against a fresh test database with public bookings enabled and `http://localhost:4321` in `allowed_origins`. The script writes sample reservations and rates. Serve PHP with at least two workers to exercise concurrent requests.
