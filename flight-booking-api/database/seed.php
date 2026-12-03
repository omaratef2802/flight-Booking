<?php
// Run from Terminal only: php flight-booking-api/database/seed.php /path/to/data.json
if (PHP_SAPI !== 'cli') { http_response_code(404); exit("Not found"); }
require_once __DIR__ . '/../config/db.php';
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
$conn = db();
$file = $argv[1] ?? dirname(__DIR__, 2) . '/data.json';
if (!is_file($file)) { fwrite(STDERR, "Pass the original data.json file path as the first argument.\n"); exit(1); }
$data = json_decode(file_get_contents($file), true);
if (!is_array($data)) { fwrite(STDERR, "Invalid JSON seed file.\n"); exit(1); }

function putRow(mysqli $db, string $sql, array $values): int {
    $stmt = $db->prepare($sql);
    $stmt->execute($values);
    return (int)$db->insert_id;
}
function findLegacy(mysqli $db, string $table, $legacy): ?int {
    $stmt = $db->prepare("SELECT id FROM `$table` WHERE legacy_id=? LIMIT 1");
    $value = (string)$legacy; $stmt->bind_param('s',$value); $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row ? (int)$row['id'] : null;
}
function upsertLegacy(mysqli $db, string $table, string $columns, string $placeholders, string $updates, array $values): int {
    $stmt = $db->prepare("INSERT INTO `$table` ($columns) VALUES ($placeholders) ON DUPLICATE KEY UPDATE $updates");
    $stmt->execute($values);
    return (int)$db->insert_id;
}
$counts = ['airlines'=>0,'airports'=>0,'destinations'=>0,'payment_methods'=>0,'flights'=>0,'offers'=>0];
$conn->begin_transaction();
try {
    foreach (($data['airlines'] ?? []) as $r) {
        $legacy=(string)$r['id'];
        upsertLegacy($conn,'airlines','name,code,logo,legacy_id','?,?,?,?','name=VALUES(name),logo=VALUES(logo),id=LAST_INSERT_ID(id)',[$r['name'],$r['code'],$r['logo'] ?? null,$legacy]);
        $counts['airlines']++;
    }
    foreach (($data['airports'] ?? []) as $r) {
        $legacy=(string)$r['id'];
        upsertLegacy($conn,'airports','code,name,city,country,legacy_id','?,?,?,?,?','name=VALUES(name),city=VALUES(city),country=VALUES(country),id=LAST_INSERT_ID(id)',[$r['code'],$r['name'],$r['city'],$r['country'],$legacy]);
        $counts['airports']++;
    }
    foreach (($data['destinations'] ?? []) as $r) {
        $legacy=(string)$r['id'];
        upsertLegacy($conn,'destinations','name,country,region,description,image,starting_price,currency,featured,legacy_id','?,?,?,?,?,?,?,?,?','name=VALUES(name),country=VALUES(country),region=VALUES(region),description=VALUES(description),image=VALUES(image),starting_price=VALUES(starting_price),currency=VALUES(currency),featured=VALUES(featured),id=LAST_INSERT_ID(id)',[
            $r['name'],$r['country'] ?? '',$r['region'] ?? null,$r['description'] ?? null,$r['image'] ?? null,
            $r['startingPrice'] ?? 0,$r['currency'] ?? 'USD',!empty($r['featured']) ? 1 : 0,$legacy
        ]);
        $counts['destinations']++;
    }
    foreach (($data['paymentMethods'] ?? []) as $r) {
        $legacy=(string)$r['id'];
        upsertLegacy($conn,'payment_methods','name,icon,enabled,legacy_id','?,?,?,?','name=VALUES(name),icon=VALUES(icon),enabled=VALUES(enabled),id=LAST_INSERT_ID(id)',[
            $r['name'],$r['icon'] ?? null,!empty($r['enabled']) ? 1 : 0,$legacy
        ]);
        $counts['payment_methods']++;
    }
    foreach (($data['flights'] ?? []) as $r) {
        $legacy=(string)$r['id'];
        $airline=findLegacy($conn,'airlines',$r['airlineId']);
        $dep=findLegacy($conn,'airports',$r['from']['airportId'] ?? '');
        $arr=findLegacy($conn,'airports',$r['to']['airportId'] ?? '');
        if (!$airline || !$dep || !$arr) { fwrite(STDERR,"Skipping flight {$legacy}: missing airline/airport relation.\n"); continue; }
        $fare=$r['fare'] ?? [];
        $bag=$r['baggage'] ?? [];
        $amenities=json_encode($r['amenities'] ?? [],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
        upsertLegacy($conn,'flights',
          'airline_id,flight_number,departure_airport_id,arrival_airport_id,departure_city,arrival_city,departure_date,departure_time,arrival_time,duration,stops,stop_label,price,currency,gate,terminal_departure,terminal_arrival,carry_on,checked_bag,extra_bag,amenities,cancellation_policy,check_in,travel_requirements,base_fare,taxes,total_fare,legacy_id',
          '?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?',
          'price=VALUES(price),departure_time=VALUES(departure_time),arrival_time=VALUES(arrival_time),id=LAST_INSERT_ID(id)',
          [$airline,$r['flightNumber'],$dep,$arr,$r['from']['city'] ?? null,$r['to']['city'] ?? null,$r['departureDate'],
           $r['departureTime'],$r['arrivalTime'],$r['duration'] ?? null,$r['stops'] ?? 0,$r['stopLabel'] ?? null,
           $r['price'],$r['currency'] ?? 'USD',$r['gate'] ?? null,$r['terminalDeparture'] ?? null,$r['terminalArrival'] ?? null,
           $bag['carryOn'] ?? null,$bag['checkedBag'] ?? null,$bag['extraBag'] ?? null,$amenities,
           $r['cancellationPolicy'] ?? null,$r['checkIn'] ?? null,$r['travelRequirements'] ?? null,
           $fare['baseFare'] ?? $r['price'],$fare['taxes'] ?? 0,$fare['total'] ?? $r['price'],$legacy]);
        $counts['flights']++;
    }
    foreach (($data['offers'] ?? []) as $r) {
        $legacy=(string)$r['id'];
        upsertLegacy($conn,'offers','image,title,description,discount_percent,code,valid_until,legacy_id','?,?,?,?,?,?,?,?',
          'image=VALUES(image),title=VALUES(title),description=VALUES(description),discount_percent=VALUES(discount_percent),valid_until=VALUES(valid_until),id=LAST_INSERT_ID(id)',
          [$r['image'] ?? null,$r['title'],$r['description'] ?? null,$r['discountPercent'] ?? 0,$r['code'],$r['validUntil'] ?? null,$legacy]);
        $offerId=findLegacy($conn,'offers',$legacy);
        foreach (($r['destinationIds'] ?? []) as $oldId) {
            $destinationId=findLegacy($conn,'destinations',$oldId);
            if ($destinationId) { $s=$conn->prepare('INSERT IGNORE INTO offer_destinations (offer_id,destination_id) VALUES (?,?)'); $s->bind_param('ii',$offerId,$destinationId); $s->execute(); }
        }
        foreach (($r['flightIds'] ?? []) as $oldId) {
            $flightId=findLegacy($conn,'flights',$oldId);
            if ($flightId) { $s=$conn->prepare('INSERT IGNORE INTO offer_flights (offer_id,flight_id) VALUES (?,?)'); $s->bind_param('ii',$offerId,$flightId); $s->execute(); }
        }
        $counts['offers']++;
    }
    $conn->commit();
    echo "Seed completed. Imported: " . json_encode($counts) . "\n";
    echo "Users and old bookings were intentionally NOT imported.\n";
} catch (Throwable $e) {
    $conn->rollback();
    fwrite(STDERR,"Seed failed: ".$e->getMessage()."\n");
    exit(1);
}
