# Database seed and migration

1. The schema already exists in phpMyAdmin; do not import the structure again.
2. Run the one-time airline-code migration in phpMyAdmin:
   `database/migrations/001_airline_code_non_unique.sql`.
   The source data contains repeated airline codes, so the code cannot be a unique key.
3. If you still have the original `data.json` file locally, run:
   `php flight-booking-api/database/seed.php /absolute/path/to/data.json`
4. The importer loads airlines, airports, destinations, payment methods, flights and offers, then maps offer relationships using legacy IDs.
5. It deliberately skips old users, their plain-text passwords, and old bookings. New accounts must be registered through the PHP API.

The browser application never fetches `data.json`; it uses MySQL through the PHP API. The JSON file is only accepted as an optional one-time CLI import source.
