# FlightGo — Flight Booking

Frontend + PHP/MySQLi backend integration.

## Requirements
- XAMPP for macOS (Apache + MySQL/MariaDB)
- PHP 8.2+ with MySQLi
- MySQL database named `flight_booking`

## Run locally on macOS
1. Extract this repository inside `/Applications/XAMPP/xamppfiles/htdocs/flight-Booking`.
2. Open XAMPP and start **Apache** and **MySQL**.
3. Open phpMyAdmin at `http://localhost/phpmyadmin`.
4. If the 16 project tables already exist, do **not** import the structure again. If they do not exist, import the saved phpMyAdmin structure export (`flight_booking.sql`) that you already used to create this database.
5. Run `flight-booking-api/database/migrations/001_airline_code_non_unique.sql` once in phpMyAdmin. The source dataset contains repeated airline codes, so airline code is indexed but not unique.
6. If you still have a local copy of the old seed JSON, import only its public catalogue data from Terminal:
   `php flight-booking-api/database/seed.php /absolute/path/to/data.json`
   The importer intentionally ignores old users and bookings. Do not commit or publish the old JSON: it contained plaintext passwords and personal details.
7. Visit `http://localhost/flight-Booking/html/index.html`.
8. Test the API at `http://localhost/flight-Booking/flight-booking-api/health`.

## Backend configuration
Default local MySQL settings are in `flight-booking-api/config/db.php`:
- Host `localhost`
- Port `3306`
- Database `flight_booking`
- User `root`
- Empty password

Edit that file if your XAMPP MySQL credentials differ. Set a long random `APP_SECRET` in the Apache/PHP environment before deployment; the built-in development fallback is not production-safe.

## What is connected
- Flight search, flight details, destinations and offers read from MySQL through PHP.
- Signup and login use PHP `password_hash()` / `password_verify()` and an authentication token.
- Profile bookings are scoped to the authenticated user.
- Booking creation writes booking, passenger, seat, status-history and pending-payment rows in a transaction.
- The frontend no longer requests `json-server` or `data.json` at runtime.

## Important limitations
- The checkout currently creates a **pending booking/payment record**. No card, bank or wallet provider is integrated and no money is charged. Do not enter real card details.
- Password reset is intentionally disabled until a real email-verification/reset provider is configured.
- Old accounts and bookings are not migrated because the old JSON stored passwords in plaintext. Register a new account.
- This repository's former `data.json` was removed from the current branches because it contained personal data and plaintext passwords. Removing it from the latest commit does not erase older Git history; rotate any reused passwords and consider repository history cleanup.

## API and Postman
See `flight-booking-api/README.md` and `flight-booking-api/postman/Flight-Booking-API.postman_collection.json`.
