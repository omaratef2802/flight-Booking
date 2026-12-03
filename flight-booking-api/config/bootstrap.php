<?php
require_once __DIR__ . '/db.php';
header('Content-Type: application/json; charset=utf-8');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = ['http://localhost:5500','http://127.0.0.1:5500','http://localhost:5501','http://127.0.0.1:5501','http://localhost'];
if (in_array($origin, $allowed, true)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }

function jsonResponse($data, int $status = 200): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function requestBody(): array {
    $data = json_decode(file_get_contents('php://input') ?: '{}', true);
    if (!is_array($data)) jsonResponse(['message'=>'Invalid JSON body'], 400);
    return $data;
}
function cleanString($value): string { return trim((string)($value ?? '')); }
function getBearerToken(): ?string {
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    return preg_match('/Bearer\s+(.+)/i', $header, $m) ? trim($m[1]) : null;
}
function createToken(int $userId): string {
    $secret = getenv('APP_SECRET') ?: 'CHANGE_THIS_SECRET_BEFORE_DEPLOYMENT';
    $payload = $userId . '|' . (time() + 604800);
    $signature = hash_hmac('sha256', $payload, $secret);
    return rtrim(strtr(base64_encode($payload . '|' . $signature), '+/', '-_'), '=');
}
function authenticatedUser(): array {
    $token = getBearerToken();
    if (!$token) jsonResponse(['message'=>'Authentication required'], 401);
    $decoded = base64_decode(strtr($token, '-_', '+/'), true);
    $parts = $decoded ? explode('|', $decoded) : [];
    if (count($parts) !== 3) jsonResponse(['message'=>'Invalid token'], 401);
    [$userId,$expires,$signature] = $parts;
    $secret = getenv('APP_SECRET') ?: 'CHANGE_THIS_SECRET_BEFORE_DEPLOYMENT';
    $expected = hash_hmac('sha256', $userId . '|' . $expires, $secret);
    if (!ctype_digit($userId) || !ctype_digit($expires) || (int)$expires < time() || !hash_equals($expected,$signature)) {
        jsonResponse(['message'=>'Invalid or expired token'], 401);
    }
    $id = (int)$userId;
    $stmt = db()->prepare('SELECT id,first_name,last_name,email,phone,nationality FROM users WHERE id=?');
    $stmt->bind_param('i',$id); $stmt->execute();
    $user = $stmt->get_result()->fetch_assoc();
    if (!$user) jsonResponse(['message'=>'User not found'], 401);
    return $user;
}
