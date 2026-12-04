# PHP + MySQLi API

The API lives inside the project at `flight-booking-api/`. The frontend resolves this folder relative to `js/data.js`, so keep the folder name unchanged.

## Local setup
- Start Apache and MySQL in XAMPP.
- Database: `flight_booking`.
- If the 16 tables already exist, do not import the schema again.
- The local XAMPP default is MySQL port `3309`; change `DB_PORT` if your setup differs.
- Open `http://localhost/flight-Booking/flight-booking-api/health`; expected response: `{"status":"ok","database":"connected"}`.

## Endpoints
| Method | Endpoint | Auth |
|---|---|---|
| GET | `/health` | No |
| GET | `/flights`, `/flights/{id}` | No |
| GET | `/airlines`, `/airports`, `/destinations`, `/offers`, `/offers/{id}` | No |
| GET | `/payment-methods` | No |
| POST | `/auth/signup`, `/auth/login` | No |
| GET | `/auth/me` | Bearer token |
| GET | `/bookings`, `/payments` | Bearer token |
| POST | `/bookings` | Bearer token |
| DELETE | `/bookings/{id}` | Bearer token |
| POST | `/payments/confirm` | Bearer token |

## Security and payment notes
- Passwords are stored with PHP `password_hash()`.
- Booking and payment rows are created transactionally. The demo checkout changes a pending payment to `paid` and the booking to `confirmed` only after the authenticated confirmation request.
- No real payment gateway is connected. Card, bank, and wallet are simulated payment choices only; no card/bank details are collected and no real money is charged.
- The checkout includes selectable success and declined test outcomes. A declined attempt is stored as `failed` while the booking remains `pending`; the user can retry and complete the same booking without creating a duplicate.
- Successful demo payments store a `DEMO-SUCCESS-...` transaction reference. Declined attempts store a `DEMO-FAILURE-...` reference. These references are test identifiers, not bank transaction IDs.
- Password reset is disabled until a trusted email verification provider is configured.
- Use HTTPS and a long random `APP_SECRET` before deployment.

## Optional one-time catalogue import
If you retained the original JSON file locally, run:
`php database/seed.php /absolute/path/to/data.json`

The CLI-only importer imports airlines, airports, destinations, payment methods, flights, offers and offer relations. It does not import users or bookings. Run `database/migrations/001_airline_code_non_unique.sql` first because the old dataset repeats airline codes. Run `database/migrations/002_egyptian_destinations.sql` to add Cairo and Sharm El Sheikh to the Africa destination group if they are missing. The application never reads the JSON file during normal operation.
