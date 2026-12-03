-- Add the Egyptian cities used by the home-page destination selectors.
-- Safe to run more than once; does not modify users, bookings, or flights.

UPDATE destinations
SET country = 'Egypt', region = 'Africa'
WHERE LOWER(TRIM(name)) IN ('cairo', 'sharm el sheikh', 'sharm el-sheikh', 'sharm elsheikh');

INSERT INTO destinations (name, country, region, description, starting_price, currency, featured)
SELECT 'Cairo', 'Egypt', 'Africa', 'Discover the history and energy of Egypt capital.', 150, 'USD', 1
WHERE NOT EXISTS (
  SELECT 1 FROM destinations WHERE LOWER(TRIM(name)) = 'cairo'
);

INSERT INTO destinations (name, country, region, description, starting_price, currency, featured)
SELECT 'Sharm El Sheikh', 'Egypt', 'Africa', 'Enjoy the Red Sea, beaches, and coral reefs.', 120, 'USD', 1
WHERE NOT EXISTS (
  SELECT 1 FROM destinations
  WHERE LOWER(TRIM(name)) IN ('sharm el sheikh', 'sharm el-sheikh', 'sharm elsheikh')
);
