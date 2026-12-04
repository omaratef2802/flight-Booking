<?php
require_once __DIR__ . '/../config/bootstrap.php';

try {
    $conn = db();
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
    $base = rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');
    $path = ($base && str_starts_with($uri, $base)) ? substr($uri, strlen($base)) : $uri;
    $segments = array_values(array_filter(explode('/', trim($path, '/')), 'strlen'));
    if (($segments[0] ?? '') === 'api') array_shift($segments);
    if (($segments[0] ?? '') === 'index.php') array_shift($segments);
    $resource = $segments[0] ?? '';
    $id = isset($segments[1]) && ctype_digit($segments[1]) ? (int)$segments[1] : null;

    if ($resource === 'health' && $method === 'GET') {
        $conn->query('SELECT 1');
        jsonResponse(['status'=>'ok','database'=>'connected']);
    }

    if ($resource === 'auth' && ($segments[1] ?? '') === 'signup' && $method === 'POST') {
        $data = requestBody();
        $first = cleanString($data['firstName'] ?? '');
        $last = cleanString($data['lastName'] ?? '');
        $email = strtolower(cleanString($data['email'] ?? ''));
        $password = (string)($data['password'] ?? '');
        $phone = cleanString($data['phone'] ?? '');
        $nationality = cleanString($data['nationality'] ?? '');
        if ($first === '' || $last === '' || !filter_var($email,FILTER_VALIDATE_EMAIL) || strlen($password)<8) {
            jsonResponse(['message'=>'First name, last name, valid email and password (8+ characters) are required'],422);
        }
        $hash = password_hash($password,PASSWORD_DEFAULT);
        $stmt = $conn->prepare('INSERT INTO users (first_name,last_name,email,password_hash,phone,nationality) VALUES (?,?,?,?,?,?)');
        $stmt->bind_param('ssssss',$first,$last,$email,$hash,$phone,$nationality);
        try { $stmt->execute(); } catch (mysqli_sql_exception $e) {
            if ((int)$e->getCode()===1062) jsonResponse(['message'=>'Email already registered'],409);
            throw $e;
        }
        $userId = $conn->insert_id;
        jsonResponse(['message'=>'Account created','token'=>createToken($userId),'user'=>[
            'id'=>$userId,'firstName'=>$first,'lastName'=>$last,'email'=>$email,'phone'=>$phone,'nationality'=>$nationality
        ]],201);
    }

    if ($resource === 'auth' && ($segments[1] ?? '') === 'login' && $method === 'POST') {
        $data = requestBody();
        $email = strtolower(cleanString($data['email'] ?? ''));
        $password = (string)($data['password'] ?? '');
        $stmt = $conn->prepare('SELECT id,first_name,last_name,email,password_hash,phone,nationality FROM users WHERE email=?');
        $stmt->bind_param('s',$email); $stmt->execute();
        $user = $stmt->get_result()->fetch_assoc();
        if (!$user || !password_verify($password,$user['password_hash'])) jsonResponse(['message'=>'Email or password is incorrect'],401);
        unset($user['password_hash']);
        $user['firstName']=$user['first_name']; unset($user['first_name']);
        $user['lastName']=$user['last_name']; unset($user['last_name']);
        jsonResponse(['message'=>'Login successful','token'=>createToken((int)$user['id']),'user'=>$user]);
    }
    if ($resource === 'auth' && ($segments[1] ?? '') === 'me' && $method === 'GET') {
        jsonResponse(['user'=>authenticatedUser()]);
    }

    if ($resource === 'flights' && $method === 'GET') {
        $sql = 'SELECT f.*, a.name AS airline_name, a.code AS airline_code, a.logo AS airline_logo,
                dep.city AS departure_city,
                arr.city AS arrival_city,
                dep.code AS departure_code, dep.name AS departure_airport,
                arr.code AS arrival_code, arr.name AS arrival_airport
                FROM flights f JOIN airlines a ON a.id=f.airline_id
                JOIN airports dep ON dep.id=f.departure_airport_id
                JOIN airports arr ON arr.id=f.arrival_airport_id';
        $where=[]; $types=''; $values=[];
        if ($id !== null) { $where[]='f.id=?'; $types.='i'; $values[]=$id; }
        if ($id === null) {
            foreach (['from'=>'dep.city','to'=>'arr.city','date'=>'f.departure_date'] as $key=>$column) {
                $value=cleanString($_GET[$key] ?? '');
                if ($value !== '') { $where[]="$column LIKE ?"; $types.='s'; $values[]=$value; }
            }
        }
        if ($where) $sql .= ' WHERE '.implode(' AND ',$where);
        $sql .= ' ORDER BY f.departure_date,f.departure_time';
        $stmt=$conn->prepare($sql);
        if ($types !== '') $stmt->bind_param($types,...$values);
        $stmt->execute(); $rows=$stmt->get_result()->fetch_all(MYSQLI_ASSOC);
        if ($id !== null) {
            if (!$rows) jsonResponse(['message'=>'Flight not found'],404);
            $rows[0]['amenities']=json_decode($rows[0]['amenities'] ?? '[]',true) ?: [];
            jsonResponse($rows[0]);
        }
        foreach ($rows as &$row) $row['amenities']=json_decode($row['amenities'] ?? '[]',true) ?: [];
        jsonResponse($rows);
    }

    if ($resource === 'offers' && $method === 'GET') {
        if ($id !== null) {
            $stmt=$conn->prepare('SELECT * FROM offers WHERE id=?');
            $stmt->bind_param('i',$id); $stmt->execute(); $offer=$stmt->get_result()->fetch_assoc();
            if (!$offer) jsonResponse(['message'=>'Offer not found'],404);
            $d=$conn->prepare('SELECT destination_id FROM offer_destinations WHERE offer_id=?');
            $d->bind_param('i',$id); $d->execute();
            $offer['destinationIds']=array_map('intval',array_column($d->get_result()->fetch_all(MYSQLI_ASSOC),'destination_id'));
            $f=$conn->prepare('SELECT flight_id FROM offer_flights WHERE offer_id=?');
            $f->bind_param('i',$id); $f->execute();
            $offer['flightIds']=array_map('intval',array_column($f->get_result()->fetch_all(MYSQLI_ASSOC),'flight_id'));
            jsonResponse($offer);
        }
        $offers=$conn->query('SELECT * FROM offers ORDER BY id DESC')->fetch_all(MYSQLI_ASSOC);
        foreach ($offers as &$offer) {
            $oid=(int)$offer['id'];
            $d=$conn->prepare('SELECT destination_id FROM offer_destinations WHERE offer_id=?');
            $d->bind_param('i',$oid); $d->execute();
            $offer['destinationIds']=array_map('intval',array_column($d->get_result()->fetch_all(MYSQLI_ASSOC),'destination_id'));
            $f=$conn->prepare('SELECT flight_id FROM offer_flights WHERE offer_id=?');
            $f->bind_param('i',$oid); $f->execute();
            $offer['flightIds']=array_map('intval',array_column($f->get_result()->fetch_all(MYSQLI_ASSOC),'flight_id'));
        }
        jsonResponse($offers);
    }

    $collections = [
        'airlines'=>'SELECT * FROM airlines ORDER BY name',
        'airports'=>'SELECT * FROM airports ORDER BY city,name',
        'destinations'=>'SELECT * FROM destinations ORDER BY featured DESC,name',
        'payment-methods'=>'SELECT * FROM payment_methods WHERE enabled=1 ORDER BY id'
    ];
    if (isset($collections[$resource]) && $method === 'GET') {
        if ($id !== null && $resource !== 'payment-methods') {
            $table = $resource === 'payment-methods' ? 'payment_methods' : $resource;
            $stmt=$conn->prepare("SELECT * FROM `$table` WHERE id=?");
            $stmt->bind_param('i',$id); $stmt->execute(); $row=$stmt->get_result()->fetch_assoc();
            if (!$row) jsonResponse(['message'=>'Record not found'],404);
            jsonResponse($row);
        }
        jsonResponse($conn->query($collections[$resource])->fetch_all(MYSQLI_ASSOC));
    }

    if ($resource === 'bookings') {
        $user=authenticatedUser();
        if ($method === 'GET') {
            $uid=(int)$user['id'];
            $stmt=$conn->prepare('SELECT b.*,f.flight_number,f.departure_date,f.departure_time,f.arrival_time,
                a.name AS airline_name,dep.code AS departure_code,arr.code AS arrival_code,
                p.payment_status AS payment_status,p.transaction_reference AS transaction_reference,
                p.amount AS payment_amount,p.currency AS payment_currency
                FROM bookings b JOIN flights f ON f.id=b.flight_id JOIN airlines a ON a.id=f.airline_id
                JOIN airports dep ON dep.id=f.departure_airport_id JOIN airports arr ON arr.id=f.arrival_airport_id
                LEFT JOIN payments p ON p.booking_id=b.id
                WHERE b.user_id=? ORDER BY b.booking_date DESC');
            $stmt->bind_param('i',$uid); $stmt->execute(); $rows=$stmt->get_result()->fetch_all(MYSQLI_ASSOC);
            foreach ($rows as &$booking) {
                $bid=(int)$booking['id'];
                $p=$conn->prepare('SELECT first_name AS firstName,last_name AS lastName,email,phone,nationality FROM booking_passengers WHERE booking_id=? LIMIT 1');
                $p->bind_param('i',$bid); $p->execute(); $booking['passenger']=$p->get_result()->fetch_assoc();
            }
            jsonResponse($rows);
        }
        if ($method === 'POST') {
            $data=requestBody(); $flightId=(int)($data['flightId'] ?? 0);
            $seat=cleanString($data['seat'] ?? ''); $passenger=$data['passenger'] ?? [];
            $methodName=cleanString($data['paymentMethod'] ?? '');
            if ($flightId<1 || !is_array($passenger) || empty($passenger['firstName']) || empty($passenger['lastName'])) {
                jsonResponse(['message'=>'Flight and passenger first/last name are required'],422);
            }
            $passengerEmail = strtolower(cleanString($passenger['email'] ?? ''));
            $passengerPhone = cleanString($passenger['phone'] ?? '');
            $passengerNationality = cleanString($passenger['nationality'] ?? '');
            if (!filter_var($passengerEmail, FILTER_VALIDATE_EMAIL) || strlen($passengerPhone) < 8 || $passengerNationality === '') {
                jsonResponse(['message'=>'A valid passenger email, phone number, and nationality are required'],422);
            }
            if (!in_array($methodName, ['card','bank','wallet'], true)) {
                jsonResponse(['message'=>'Please choose a valid preferred payment method'],422);
            }
            $q=$conn->prepare('SELECT id,price,currency,departure_date FROM flights WHERE id=?');
            $q->bind_param('i',$flightId); $q->execute(); $flight=$q->get_result()->fetch_assoc();
            if (!$flight) jsonResponse(['message'=>'Flight not found'],404);
            if ($flight['departure_date'] < date('Y-m-d')) {
                jsonResponse(['message'=>'This flight has already departed and cannot be booked'],422);
            }
            $conn->begin_transaction();
            try {
                $uid=(int)$user['id']; $status='pending'; $paymentMethodId=null;
                $stmt=$conn->prepare('INSERT INTO bookings (user_id,flight_id,seat,payment_method_id,payment_method_name,status) VALUES (?,?,?,?,?,?)');
                $stmt->bind_param('iisiss',$uid,$flightId,$seat,$paymentMethodId,$methodName,$status);
                $stmt->execute(); $bookingId=$conn->insert_id;
                $first=cleanString($passenger['firstName']); $last=cleanString($passenger['lastName']);
                $email=cleanString($passenger['email'] ?? ''); $phone=cleanString($passenger['phone'] ?? '');
                $nationality=cleanString($passenger['nationality'] ?? '');
                $p=$conn->prepare('INSERT INTO booking_passengers (booking_id,first_name,last_name,email,phone,nationality) VALUES (?,?,?,?,?,?)');
                $p->bind_param('isssss',$bookingId,$first,$last,$email,$phone,$nationality); $p->execute();
                if ($seat !== '') {
                    $s=$conn->prepare('INSERT INTO booking_seats (booking_id,seat_number) VALUES (?,?)');
                    $s->bind_param('is',$bookingId,$seat); $s->execute();
                }
                $h=$conn->prepare('INSERT INTO booking_status_history (booking_id,old_status,new_status) VALUES (?,NULL,?)');
                $h->bind_param('is',$bookingId,$status); $h->execute();
                $amount=(float)$flight['price']; $currency=$flight['currency']; $paymentStatus='pending';
                $pay=$conn->prepare('INSERT INTO payments (booking_id,amount,currency,payment_status,provider) VALUES (?,?,?,?,?)');
                $pay->bind_param('idsss',$bookingId,$amount,$currency,$paymentStatus,$methodName); $pay->execute();
                $conn->commit();
                jsonResponse(['message'=>'Booking created','bookingId'=>$bookingId,'status'=>$status],201);
            } catch (Throwable $e) { $conn->rollback(); throw $e; }
        }
        if ($method === 'DELETE' && $id !== null) {
            $uid=(int)$user['id'];
            $conn->begin_transaction();
            try {
                $q=$conn->prepare('SELECT status FROM bookings WHERE id=? AND user_id=? FOR UPDATE');
                $q->bind_param('ii',$id,$uid); $q->execute(); $existing=$q->get_result()->fetch_assoc();
                if (!$existing) { $conn->rollback(); jsonResponse(['message'=>'Booking not found'],404); }
                if ($existing['status'] === 'cancelled') { $conn->commit(); jsonResponse(['message'=>'Booking already cancelled']); }
                $oldStatus=$existing['status']; $newStatus='cancelled';
                $u=$conn->prepare('UPDATE bookings SET status=? WHERE id=? AND user_id=?');
                $u->bind_param('sii',$newStatus,$id,$uid); $u->execute();
                $h=$conn->prepare('INSERT INTO booking_status_history (booking_id,old_status,new_status) VALUES (?,?,?)');
                $h->bind_param('iss',$id,$oldStatus,$newStatus); $h->execute();
                $p=$conn->prepare('UPDATE payments SET payment_status=? WHERE booking_id=? AND payment_status=\'pending\'');
                $p->bind_param('si',$newStatus,$id); $p->execute();
                $conn->commit();
                jsonResponse(['message'=>'Booking cancelled']);
            } catch (Throwable $e) { $conn->rollback(); throw $e; }
        }
    }

    if ($resource === 'payments' && ($segments[1] ?? '') === 'confirm' && $method === 'POST') {
        $user = authenticatedUser();
        $data = requestBody();
        $bookingId = (int)($data['bookingId'] ?? 0);
        if ($bookingId < 1) jsonResponse(['message'=>'A valid booking ID is required'],422);

        $conn->begin_transaction();
        try {
            $uid = (int)$user['id'];
            $stmt = $conn->prepare('SELECT b.id,b.status,p.payment_status,p.transaction_reference,p.id AS payment_id
                FROM bookings b JOIN payments p ON p.booking_id=b.id
                WHERE b.id=? AND b.user_id=? FOR UPDATE');
            $stmt->bind_param('ii',$bookingId,$uid);
            $stmt->execute();
            $payment = $stmt->get_result()->fetch_assoc();
            if (!$payment) {
                $conn->rollback();
                jsonResponse(['message'=>'Booking payment was not found'],404);
            }
            if ($payment['status'] === 'cancelled') {
                $conn->rollback();
                jsonResponse(['message'=>'This booking has been cancelled'],409);
            }
            if ($payment['payment_status'] === 'paid' && $payment['status'] === 'confirmed') {
                $conn->commit();
                jsonResponse(['success'=>true,'message'=>'Demo payment was already confirmed','bookingId'=>$bookingId,
                    'bookingStatus'=>'confirmed','paymentStatus'=>'paid','transactionReference'=>$payment['transaction_reference'] ?? null,'demo'=>true]);
            }

            $method = strtolower(cleanString($data['paymentMethod'] ?? ''));
            $methodNames = ['card'=>'Card','bank'=>'Bank','wallet'=>'Wallet'];
            if (!isset($methodNames[$method])) {
                $conn->rollback();
                jsonResponse(['message'=>'Choose a valid demo payment method'],422);
            }
            $outcome = strtolower(cleanString($data['outcome'] ?? 'success'));
            if (!in_array($outcome,['success','failure'],true)) {
                $conn->rollback();
                jsonResponse(['message'=>'Choose a valid demo payment outcome'],422);
            }

            $paymentId = (int)$payment['payment_id'];
            $transactionReference = 'DEMO-' . strtoupper($outcome) . '-' . $bookingId . '-' . strtoupper(bin2hex(random_bytes(4)));
            $provider = $methodNames[$method];
            $updateMethod = $conn->prepare('UPDATE bookings SET payment_method_name=? WHERE id=? AND user_id=?');
            $updateMethod->bind_param('sii',$provider,$bookingId,$uid);
            $updateMethod->execute();
            if ($outcome === 'failure') {
                $failed = 'failed';
                $updatePayment = $conn->prepare('UPDATE payments SET payment_status=?,paid_at=NULL,provider=?,transaction_reference=? WHERE id=?');
                $updatePayment->bind_param('sssi',$failed,$provider,$transactionReference,$paymentId);
                $updatePayment->execute();
                $conn->commit();
                jsonResponse(['success'=>false,'message'=>'Demo payment declined. Booking remains pending.','bookingId'=>$bookingId,
                    'bookingStatus'=>'pending','paymentStatus'=>'failed','transactionReference'=>$transactionReference,'demo'=>true]);
            }

            $paid = 'paid';
            $confirmed = 'confirmed';
            $updatePayment = $conn->prepare('UPDATE payments SET payment_status=?,paid_at=NOW(),provider=?,transaction_reference=? WHERE id=?');
            $updatePayment->bind_param('sssi',$paid,$provider,$transactionReference,$paymentId);
            $updatePayment->execute();

            $oldStatus = $payment['status'];
            $updateBooking = $conn->prepare('UPDATE bookings SET status=? WHERE id=? AND user_id=?');
            $updateBooking->bind_param('sii',$confirmed,$bookingId,$uid);
            $updateBooking->execute();

            if ($oldStatus !== $confirmed) {
                $history = $conn->prepare('INSERT INTO booking_status_history (booking_id,old_status,new_status) VALUES (?,?,?)');
                $history->bind_param('iss',$bookingId,$oldStatus,$confirmed);
                $history->execute();
            }
            $conn->commit();
            jsonResponse(['success'=>true,'message'=>'Demo payment completed successfully','bookingId'=>$bookingId,
                'bookingStatus'=>'confirmed','paymentStatus'=>'paid','transactionReference'=>$transactionReference,'demo'=>true]);
        } catch (Throwable $e) {
            $conn->rollback();
            throw $e;
        }
    }

    if ($resource === 'payments' && $method === 'GET') {
        $user=authenticatedUser(); $uid=(int)$user['id'];
        $stmt=$conn->prepare('SELECT p.* FROM payments p JOIN bookings b ON b.id=p.booking_id WHERE b.user_id=? ORDER BY p.created_at DESC');
        $stmt->bind_param('i',$uid); $stmt->execute();
        jsonResponse($stmt->get_result()->fetch_all(MYSQLI_ASSOC));
    }

    jsonResponse(['message'=>'Endpoint not found','method'=>$method,'path'=>$path],404);
} catch (mysqli_sql_exception $e) {
    error_log($e->getMessage()); jsonResponse(['message'=>'Database operation failed'],500);
} catch (Throwable $e) {
    error_log($e->getMessage()); jsonResponse(['message'=>'Server error'],500);
}
