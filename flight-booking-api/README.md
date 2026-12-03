# PHP + MySQLi API

The API lives inside the project at `flight-booking-api/`. The frontend resolves this folder relative to `js/data.js`, so keep the folder name unchanged.

## Local setup
- Start Apache and MySQL in XAMPP.
- Database: `flight_booking`.
- If the 16 tables already exist, do not import the schema again.
- Configure MySQL credentials in `config/db.php` if needed.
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

## Security and payment notes
- Passwords are stored with PHP `password_hash()`.
- Booking and payment rows are created transactionally; payment status remains `pending`.
- No real payment gateway is connected. Card/bank/wallet fields are currently UI-only and must not be treated as a payment integration.
- Password reset is disabled until a trusted email verification provider is configured.
- Use HTTPS and a long random `APP_SECRET` before deployment.

## Optional one-time catalogue import
If you retained the original JSON file locally, run:
`php database/seed.php /absolute/path/to/data.json`

The CLI-only importer imports airlines, airports, destinations, payment methods, flights, offers and offer relations. It does not import users or bookings. Run `database/migrations/001_airline_code_non_unique.sql` first because the old dataset repeats airline codes. The application never reads the JSON file during normal operation.
