-- The repository's original seed has repeated airline codes (e.g. SK and LX).
-- Keep the airline code searchable, but do not make it a unique identity key.
ALTER TABLE airlines DROP INDEX unique_airline_code;
ALTER TABLE airlines ADD INDEX idx_airlines_code (code);
