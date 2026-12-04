<?php
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
function db(): mysqli {
    static $conn = null;
    if ($conn instanceof mysqli) return $conn;
    $conn = new mysqli(
        getenv('DB_HOST') ?: 'localhost',
        getenv('DB_USER') ?: 'root',
        getenv('DB_PASSWORD') ?: '',
        getenv('DB_NAME') ?: 'flight_booking',
        (int)(getenv('DB_PORT') ?: 3309)
    );
    $conn->set_charset('utf8mb4');
    return $conn;
}
