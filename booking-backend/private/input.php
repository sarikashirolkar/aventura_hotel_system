<?php
declare(strict_types=1);

final class ApiError extends RuntimeException
{
    public function __construct(public int $status, public string $errorCode, string $message)
    {
        parent::__construct($message);
    }
}

function invalid(string $message): never
{
    throw new ApiError(422, 'invalid_input', $message);
}

function jsonBody(): array
{
    $contentType = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
    if ($contentType !== 'application/json') {
        throw new ApiError(415, 'unsupported_media_type', 'Send an application/json body.');
    }
    $raw = file_get_contents('php://input', false, null, 0, 16385);
    if (strlen($raw) > 16384) {
        throw new ApiError(413, 'body_too_large', 'The request body is too large.');
    }
    try {
        $decoded = json_decode($raw, false, 32, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        throw new ApiError(400, 'invalid_json', 'Send a valid JSON object.');
    }
    if (!$decoded instanceof stdClass) {
        throw new ApiError(400, 'invalid_json', 'Send a valid JSON object.');
    }
    return (array) $decoded;
}

function fields(array $data, array $accepted): void
{
    if (array_diff(array_keys($data), $accepted)) {
        invalid('The request has an unknown field.');
    }
}

function stayDate(mixed $value): DateTimeImmutable
{
    if (!is_string($value) || !preg_match('/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/D', $value)) {
        invalid('Use dates in YYYY-MM-DD format.');
    }
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value, new DateTimeZone('Asia/Kolkata'));
    if (!$date || $date->format('Y-m-d') !== $value) {
        invalid('Provide a valid calendar date.');
    }
    return $date;
}

function hotelToday(): DateTimeImmutable
{
    return new DateTimeImmutable('today', new DateTimeZone('Asia/Kolkata'));
}

function dateRange(mixed $from, mixed $until, int $maxNights): array
{
    $start = stayDate($from);
    $end = stayDate($until);
    if ($end <= $start || $start->diff($end)->days > $maxNights) {
        invalid("The end date must follow the start date by 1 to {$maxNights} nights.");
    }
    return [$start->format('Y-m-d'), $end->format('Y-m-d')];
}

function nights(string $from, string $until): array
{
    $period = new DatePeriod(stayDate($from), new DateInterval('P1D'), stayDate($until));
    return array_map(static fn(DateTimeImmutable $day) => $day->format('Y-m-d'), iterator_to_array($period));
}

function number(mixed $value, int $min, int $max, string $field): int
{
    if (!is_int($value) || $value < $min || $value > $max) {
        invalid("{$field} must be a whole number from {$min} to {$max}.");
    }
    return $value;
}

function roomType(mixed $value): string
{
    if (!in_array($value, ['hobbit-hole', 'teepee', 'tent'], true)) {
        invalid('Choose hobbit-hole, teepee, or tent.');
    }
    return $value;
}

function cleanText(mixed $value, int $max, string $field, bool $required = false): ?string
{
    if ($value === null && !$required) {
        return null;
    }
    if (!is_string($value) || preg_match('/[[:cntrl:]]/u', $value)) {
        invalid("Provide a valid {$field}.");
    }
    $value = trim($value);
    if (strlen($value) > $max || ($required && $value === '')) {
        invalid("Provide a {$field} of up to {$max} bytes.");
    }
    return $value === '' ? null : $value;
}

function publicDates(string $checkIn, string $checkOut): void
{
    $today = hotelToday();
    if (stayDate($checkIn) < $today || stayDate($checkOut) > $today->modify('+365 days')) {
        invalid('Choose a stay between today and one year from today.');
    }
}

function unitNumbers(mixed $value, int $units): array
{
    if ($value === null) {
        return [];
    }
    if (!is_array($value) || !array_is_list($value) || count($value) !== $units) {
        invalid('Provide one unit number per requested unit, or leave unitNumbers unset for automatic assignment.');
    }
    foreach ($value as $unit) {
        number($unit, 1, 30, 'unit number');
    }
    if (count(array_unique($value)) !== $units) {
        invalid('Unit numbers must be distinct.');
    }
    sort($value);
    return $value;
}

function bookingInput(array $input, string $source): array
{
    $web = $source === 'web';
    $block = $source === 'block';
    [$checkIn, $checkOut] = dateRange($input['checkIn'] ?? null, $input['checkOut'] ?? null, $web ? 30 : 366);
    $units = number($input['units'] ?? null, 1, 30, 'units');
    $adults = number($input['adults'] ?? 0, $block ? 0 : $units, $block ? 0 : $units * 2, 'adults');
    $childAges = array_key_exists('childAges', $input) ? $input['childAges'] : [];
    if (!is_array($childAges) || !array_is_list($childAges) || count($childAges) > ($block ? 0 : $units)) {
        invalid('Each unit can accommodate up to one child under eight.');
    }
    foreach ($childAges as $age) {
        number($age, 0, 7, 'child age');
    }
    $email = cleanText($input['guestEmail'] ?? null, 254, 'email', $web);
    if ($email !== null && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        invalid('Provide a valid email address.');
    }
    $phone = cleanText($input['guestPhone'] ?? null, 24, 'phone number', $web);
    if ($phone !== null && (!preg_match('/^\+?[0-9() -]+$/D', $phone)
        || !preg_match('/^[0-9]{7,15}$/D', preg_replace('/\D/', '', $phone)))) {
        invalid('Provide a valid phone number.');
    }
    return [
        'source' => $source,
        'roomType' => roomType($input['roomType'] ?? null),
        'checkIn' => $checkIn,
        'checkOut' => $checkOut,
        'units' => $units,
        'adults' => $adults,
        'childAges' => $childAges,
        'guestName' => cleanText($input['guestName'] ?? null, 120, 'guest name', !$block),
        'guestEmail' => $email,
        'guestPhone' => $phone,
        'notes' => cleanText($input['notes'] ?? null, 500, 'notes', $block),
    ];
}

function requestKey(): string
{
    $key = $_SERVER['HTTP_IDEMPOTENCY_KEY'] ?? '';
    if (!preg_match('/^[A-Za-z0-9_-]{16,80}$/D', $key)) {
        invalid('Provide an Idempotency-Key header using 16 to 80 letters, digits, hyphens, or underscores.');
    }
    return $key;
}
