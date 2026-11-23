<?php
declare(strict_types=1);

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function reply(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
}

try {
    // In production this folder sits next to public_html, beyond the document root.
    $private = getenv('AVENTURA_BOOKING_PRIVATE') ?: dirname(__DIR__, 2) . '/booking-private';
    require $private . '/input.php';
    require $private . '/bookings.php';
    $config = require $private . '/config.php';

    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '') {
        header('Vary: Origin');
        $scheme = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https' : 'http';
        $sameOrigin = $scheme . '://' . ($_SERVER['HTTP_HOST'] ?? '');
        if ($origin !== $sameOrigin && !in_array($origin, $config['allowed_origins'], true)) {
            throw new ApiError(403, 'origin_denied', 'This origin is not allowed.');
        }
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Headers: Content-Type, Idempotency-Key, Authorization');
        header('Access-Control-Allow-Methods: GET, POST, PATCH, PUT, OPTIONS');
        header('Access-Control-Expose-Headers: Retry-After');
    }
    $method = $_SERVER['REQUEST_METHOD'];
    if ($method === 'OPTIONS') {
        http_response_code(204);
        return;
    }

    $action = $_GET['action'] ?? '';
    $methods = [
        'health' => ['GET'],
        'availability' => ['GET'],
        'book' => ['POST'],
        'staff-bookings' => ['GET', 'POST'],
        'staff-booking' => ['GET', 'PATCH'],
        'staff-rates' => ['PUT'],
    ];
    if (!is_string($action) || !isset($methods[$action])) {
        throw new ApiError(404, 'not_found', 'Unknown booking endpoint.');
    }
    if (!in_array($method, $methods[$action], true)) {
        header('Allow: ' . implode(', ', $methods[$action]));
        throw new ApiError(405, 'method_not_allowed', 'This method is not allowed for the endpoint.');
    }

    $staffHash = $config['staff_token_sha256'];
    if (str_starts_with($action, 'staff-')) {
        $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        if (!preg_match('/^[a-f0-9]{64}$/D', $staffHash)
            || !preg_match('/^Bearer ([a-f0-9]{64})$/Di', $auth, $matches)
            || !hash_equals($staffHash, hash('sha256', $matches[1]))) {
            header('WWW-Authenticate: Bearer');
            throw new ApiError(401, 'unauthorized', 'A valid staff token is required.');
        }
    }

    $db = new PDO($config['db_dsn'], $config['db_user'], $config['db_password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    $db->exec("SET time_zone = '+00:00'");
    $enabled = $config['public_bookings_enabled'] === true;
    if ($action === 'health' && !$db->query('SELECT id FROM booking_lock WHERE id = 1')->fetchColumn()) {
        throw new ApiError(503, 'service_unavailable', 'The booking inventory is unavailable.');
    }

    [$status, $body] = match ([$action, $method]) {
        ['health', 'GET'] => [200, ['status' => 'ok']],
        ['availability', 'GET'] => [200, publicAvailability($db, $_GET, $enabled)],
        ['book', 'POST'] => createBooking($db, jsonBody(), false, $enabled, $staffHash),
        ['staff-bookings', 'GET'] => [200, listBookings($db, $_GET)],
        ['staff-bookings', 'POST'] => createBooking($db, jsonBody(), true, $enabled, $staffHash),
        ['staff-booking', 'GET'] => [200, bookingView(bookingByReference($db, $_GET['reference'] ?? null), true)],
        ['staff-booking', 'PATCH'] => [200, updateBooking($db, $_GET['reference'] ?? null, jsonBody())],
        ['staff-rates', 'PUT'] => [200, writeRates($db, jsonBody())],
    };
    reply($status, $body);
} catch (ApiError $error) {
    reply($error->status, ['error' => ['code' => $error->errorCode, 'message' => $error->getMessage()]]);
} catch (Throwable $error) {
    error_log('Aventura booking API error: ' . get_class($error) . ' (' . $error->getCode() . ') at '
        . basename($error->getFile()) . ':' . $error->getLine());
    reply(500, ['error' => ['code' => 'internal_error', 'message' => 'The booking service could not complete the request.']]);
}
