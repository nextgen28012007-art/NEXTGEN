<?php
declare(strict_types=1);

/**
 * NEXTGEN API bootstrap — PHP 8.2+ / PDO MySQL.
 * Run locally: php -S 127.0.0.1:8080 -t server/public server/public/index.php
 * Production document root must point ONLY to server/public.
 */
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('Cache-Control: no-store');

function respond(int $status, array $payload): never {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}
function env_value(string $key, ?string $default = null): ?string {
    $value = getenv($key);
    return ($value === false || $value === '') ? $default : $value;
}
function request_path(): string {
    $uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
    return is_string($uri) ? rtrim($uri, '/') ?: '/' : '/';
}
function db_connection(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;
    $host = env_value('DB_HOST');
    $name = env_value('DB_DATABASE');
    $user = env_value('DB_USERNAME');
    $pass = env_value('DB_PASSWORD');
    if (!$host || !$name || !$user || $pass === null) {
        throw new RuntimeException('Database configuration is incomplete.');
    }
    $port = env_value('DB_PORT', '3306');
    $charset = 'utf8mb4';
    $dsn = "mysql:host={$host};port={$port};dbname={$name};charset={$charset}";
    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_TIMEOUT => 4,
    ]);
    return $pdo;
}

require_once dirname(__DIR__) . '/src/firebase_auth.php';

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
if ($method === 'GET' && $path === '/api/v1/auth/me') {
    try {
        $user = require_linked_firebase_user(db_connection());
        respond(200, ['ok' => true, 'user' => [
            'id' => (int) $user['id'],
            'email' => $user['email'],
            'fullName' => $user['full_name'],
            'role' => $user['role'],
        ]]);
    } catch (Throwable $error) {
        error_log('[NEXTGEN] Auth profile lookup failed: ' . $error->getMessage());
        respond(503, ['error' => ['code' => 'SERVICE_UNAVAILABLE', 'message' => 'The account service is temporarily unavailable.']]);
    }
}

$path = request_path();
if ($method === 'GET' && ($path === '/api/v1/health' || $path === '/health')) {
    try {
        db_connection()->query('SELECT 1');
        respond(200, ['ok' => true, 'service' => 'NEXTGEN API', 'database' => 'connected']);
    } catch (Throwable $error) {
        error_log('[NEXTGEN] Database health check failed: ' . $error->getMessage());
        respond(503, ['ok' => false, 'service' => 'NEXTGEN API', 'database' => 'unavailable']);
    }
}
if ($method === 'GET' && $path === '/api/v1') {
    respond(200, [
        'name' => 'NEXTGEN API',
        'version' => 'v1',
        'status' => 'foundation',
        'health' => '/api/v1/health',
    ]);
}
if ($method === 'OPTIONS') {
    header('Allow: GET, POST, PATCH, DELETE, OPTIONS');
    http_response_code(204);
    exit;
}
header('Allow: GET, POST, PATCH, DELETE, OPTIONS');
respond(404, ['error' => ['code' => 'NOT_FOUND', 'message' => 'The requested API route was not found.']]);
