<?php
declare(strict_types=1);

function query(PDO $db, string $sql, array $parameters = []): PDOStatement
{
    $statement = $db->prepare($sql);
    $statement->execute($parameters);
    return $statement;
}

function bookingTransaction(PDO $db, callable $work): mixed
{
    $db->beginTransaction();
    try {
        // All inventory, booking, and rate writes acquire this lock before reading state.
        if (!$db->query('SELECT id FROM booking_lock WHERE id = 1 FOR UPDATE')->fetchColumn()) {
            throw new RuntimeException('Booking lock row is missing.');
        }
        $result = $work();
        $db->commit();
        return $result;
    } catch (Throwable $error) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        throw $error;
    }
}

function freeUnits(PDO $db, array $stay, ?int $exceptBooking = null): array
{
    return array_map('intval', query($db, '
        SELECT u.unit_no
        FROM room_units u
        WHERE u.type_code = ?
          AND NOT EXISTS (
              SELECT 1 FROM occupied_nights n
              WHERE n.type_code = u.type_code AND n.unit_no = u.unit_no
                AND n.stay_date >= ? AND n.stay_date < ?
                AND n.booking_id <> ?
          )
        ORDER BY u.unit_no',
        [$stay['roomType'], $stay['checkIn'], $stay['checkOut'], $exceptBooking ?? 0]
    )->fetchAll(PDO::FETCH_COLUMN));
}

function priceFor(PDO $db, array $stay): ?array
{
    $rows = query($db, '
        SELECT stay_date, amount_paise FROM nightly_rates
        WHERE type_code = ? AND stay_date >= ? AND stay_date < ?
        ORDER BY stay_date',
        [$stay['roomType'], $stay['checkIn'], $stay['checkOut']]
    )->fetchAll();
    if (count($rows) !== stayDate($stay['checkIn'])->diff(stayDate($stay['checkOut']))->days) {
        return null;
    }
    $nightly = array_map(static fn(array $row) => [
        'date' => $row['stay_date'],
        'unitPricePaise' => (int) $row['amount_paise'],
    ], $rows);
    return [
        'currency' => 'INR',
        'totalPaise' => array_sum(array_column($nightly, 'unitPricePaise')) * $stay['units'],
        'nightly' => $nightly,
    ];
}

function publicAvailability(PDO $db, array $input, bool $enabled): array
{
    [$in, $out] = dateRange($input['checkIn'] ?? null, $input['checkOut'] ?? null, 30);
    publicDates($in, $out);
    $units = number(filter_var($input['units'] ?? '1', FILTER_VALIDATE_INT), 1, 30, 'units');
    $types = $db->query('SELECT code, name FROM room_types ORDER BY code')->fetchAll();
    $rooms = [];
    foreach ($types as $type) {
        $stay = ['roomType' => $type['code'], 'checkIn' => $in, 'checkOut' => $out, 'units' => $units];
        $available = count(freeUnits($db, $stay));
        $quote = priceFor($db, $stay);
        $rooms[] = [
            'roomType' => $type['code'],
            'name' => $type['name'],
            'availableUnits' => $available,
            'bookable' => $enabled && $available >= $units && $quote !== null,
            'quote' => $quote,
        ];
    }
    return ['checkIn' => $in, 'checkOut' => $out, 'units' => $units, 'publicBookingsEnabled' => $enabled, 'rooms' => $rooms];
}

function allocate(PDO $db, array $stay, ?int $exceptBooking = null, array $preferred = [], array $requested = []): array
{
    $free = freeUnits($db, $stay, $exceptBooking);
    if (count($free) < $stay['units'] || array_diff($requested, $free)) {
        throw new ApiError(409, 'unavailable', 'The requested units are no longer available for the full stay.');
    }
    if ($requested !== []) {
        return $requested;
    }
    $stillFree = array_intersect($preferred, $free);
    return array_slice(array_merge($stillFree, array_diff($free, $stillFree)), 0, $stay['units']);
}

function claimNights(PDO $db, int $bookingId, array $stay, array $unitNumbers): void
{
    $rows = [];
    foreach (nights($stay['checkIn'], $stay['checkOut']) as $date) {
        foreach ($unitNumbers as $unit) {
            $rows[] = [$stay['roomType'], $unit, $date, $bookingId];
        }
    }
    foreach (array_chunk($rows, 200) as $batch) {
        $placeholders = implode(', ', array_fill(0, count($batch), '(?, ?, ?, ?)'));
        query($db, 'INSERT INTO occupied_nights (type_code, unit_no, stay_date, booking_id) VALUES '
            . $placeholders, array_merge(...$batch));
    }
}

function bookingView(array $row, bool $staff): array
{
    $view = [
        'reference' => $row['reference'],
        'status' => $row['status'],
        'roomType' => $row['type_code'],
        'checkIn' => $row['check_in'],
        'checkOut' => $row['check_out'],
        'units' => (int) $row['unit_count'],
        'price' => $row['price_snapshot'] === null ? null : json_decode($row['price_snapshot'], true, 32, JSON_THROW_ON_ERROR),
    ];
    if ($staff) {
        $view += [
            'id' => (int) $row['id'],
            'version' => (int) $row['version'],
            'source' => $row['source'],
            'adults' => (int) $row['adults'],
            'childAges' => json_decode($row['child_ages'], true, 32, JSON_THROW_ON_ERROR),
            'guestName' => $row['guest_name'],
            'guestEmail' => $row['guest_email'],
            'guestPhone' => $row['guest_phone'],
            'notes' => $row['notes'],
            'unitNumbers' => json_decode($row['selected_units'], true, 32, JSON_THROW_ON_ERROR),
            'createdAt' => $row['created_at'],
            'updatedAt' => $row['updated_at'],
            'cancelledAt' => $row['cancelled_at'],
        ];
    }
    return $view;
}

function bookingByReference(PDO $db, mixed $reference): array
{
    if (!is_string($reference) || !preg_match('/^AV-[0-9A-F]{16}$/D', $reference)) {
        invalid('Provide a valid booking reference.');
    }
    $booking = query($db, 'SELECT * FROM bookings WHERE reference = ?', [$reference])->fetch();
    if (!$booking) {
        throw new ApiError(404, 'booking_not_found', 'Booking reference not found.');
    }
    return $booking;
}

function rateLimitBooking(PDO $db, string $secret): void
{
    $ipHash = hash_hmac('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown', $secret, true);
    $window = intdiv(time(), 900) * 900;
    query($db, 'INSERT IGNORE INTO booking_rate_limits VALUES (?, ?, 0)', [$ipHash, $window]);
    $updated = query($db, '
        UPDATE booking_rate_limits
        SET attempts = IF(window_start < ?, 1, attempts + 1), window_start = GREATEST(window_start, ?)
        WHERE ip_hash = ? AND (window_start < ? OR attempts < 12)',
        [$window, $window, $ipHash, $window]
    );
    if (random_int(1, 128) === 1) {
        query($db, 'DELETE FROM booking_rate_limits WHERE window_start < ?', [$window - 900]);
    }
    if ($updated->rowCount() === 0) {
        header('Retry-After: ' . max(1, $window + 900 - time()));
        throw new ApiError(429, 'too_many_requests', 'Too many booking attempts. Please try again later.');
    }
}

function agreedPrice(mixed $amount): ?array
{
    return $amount === null ? null : [
        'currency' => 'INR',
        'totalPaise' => number($amount, 0, 999999999, 'agreedTotalPaise'),
        'nightly' => null,
    ];
}

function createBooking(PDO $db, array $payload, bool $staff, bool $enabled, string $rateLimitSecret): array
{
    $common = ['roomType', 'checkIn', 'checkOut', 'units', 'adults', 'childAges', 'guestName', 'guestEmail', 'guestPhone'];
    fields($payload, array_merge($common, $staff ? ['source', 'notes', 'unitNumbers', 'agreedTotalPaise'] : ['expectedTotalPaise']));
    $source = $staff ? ($payload['source'] ?? null) : 'web';
    if ($staff && !in_array($source, ['phone', 'walk-in', 'ota', 'block'], true)) {
        invalid('Choose a source of phone, walk-in, ota, or block.');
    }
    $stay = bookingInput($payload, $source);
    $requested = unitNumbers($payload['unitNumbers'] ?? null, $stay['units']);
    $amount = $staff ? ($payload['agreedTotalPaise'] ?? null)
        : number($payload['expectedTotalPaise'] ?? null, 0, 999999999, 'expectedTotalPaise');
    if ($source === 'block' && $amount !== null) {
        invalid('Inventory blocks do not have a price.');
    }
    $key = requestKey();
    $scope = $staff ? 'staff' : 'public';
    $hash = hash('sha256', json_encode([$stay, $amount, $requested], JSON_THROW_ON_ERROR), true);
    if (!$staff) {
        rateLimitBooking($db, $rateLimitSecret);
    }

    return bookingTransaction($db, function () use ($db, $staff, $enabled, $stay, $source, $amount, $requested, $key, $scope, $hash): array {
        $prior = query($db, '
            SELECT r.request_hash, b.* FROM booking_requests r
            JOIN bookings b ON b.id = r.booking_id
            WHERE r.scope = ? AND r.request_key = ?', [$scope, $key])->fetch();
        if ($prior) {
            if (!hash_equals($prior['request_hash'], $hash)) {
                throw new ApiError(409, 'idempotency_conflict', 'This Idempotency-Key belongs to another request.');
            }
            return [200, bookingView($prior, $staff)];
        }

        if (!$staff && !$enabled) {
            throw new ApiError(503, 'booking_closed', 'Online bookings are currently closed.');
        }

        $price = agreedPrice($amount);
        if (!$staff) {
            publicDates($stay['checkIn'], $stay['checkOut']);
            $price = priceFor($db, $stay);
            if ($price === null) {
                throw new ApiError(409, 'rate_unavailable', 'Rates are unavailable for one or more nights.');
            }
            if ($price['totalPaise'] !== $amount) {
                throw new ApiError(409, 'price_changed', 'The price changed. Check availability for a fresh quote.');
            }
        }
        $units = allocate($db, $stay, requested: $requested);
        $reference = 'AV-' . strtoupper(bin2hex(random_bytes(8)));
        query($db, '
            INSERT INTO bookings (
                reference, source, type_code, check_in, check_out, unit_count, adults, child_ages,
                guest_name, guest_email, guest_phone, notes, selected_units, price_snapshot, total_paise
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
                $reference, $source, $stay['roomType'], $stay['checkIn'], $stay['checkOut'], $stay['units'],
                $stay['adults'], json_encode($stay['childAges'], JSON_THROW_ON_ERROR), $stay['guestName'],
                $stay['guestEmail'], $stay['guestPhone'], $stay['notes'], json_encode($units, JSON_THROW_ON_ERROR),
                $price === null ? null : json_encode($price, JSON_THROW_ON_ERROR), $price['totalPaise'] ?? null,
            ]);
        $id = (int) $db->lastInsertId();
        claimNights($db, $id, $stay, $units);
        query($db, 'INSERT INTO booking_requests VALUES (?, ?, ?, ?)', [$scope, $key, $hash, $id]);
        return [201, bookingView(bookingByReference($db, $reference), $staff)];
    });
}

function listBookings(PDO $db, array $input): array
{
    $from = $input['from'] ?? hotelToday()->format('Y-m-d');
    $until = $input['until'] ?? stayDate($from)->modify('+365 days')->format('Y-m-d');
    [$from, $until] = dateRange($from, $until, 366);
    $after = number(filter_var($input['afterId'] ?? '0', FILTER_VALIDATE_INT), 0, PHP_INT_MAX, 'afterId');
    $rows = query($db, '
        SELECT * FROM bookings WHERE check_out > ? AND check_in < ? AND id > ?
        ORDER BY id LIMIT 51', [$from, $until, $after])->fetchAll();
    $page = array_slice($rows, 0, 50);
    return [
        'bookings' => array_map(static fn(array $row) => bookingView($row, true), $page),
        'nextAfterId' => count($rows) > 50 ? (int) $page[49]['id'] : null,
    ];
}

function updateBooking(PDO $db, mixed $reference, array $patch): array
{
    $editable = ['roomType', 'checkIn', 'checkOut', 'units', 'adults', 'childAges', 'guestName', 'guestEmail', 'guestPhone', 'notes'];
    fields($patch, array_merge($editable, ['version', 'status', 'agreedTotalPaise', 'unitNumbers']));
    $version = number($patch['version'] ?? null, 1, 4294967295, 'version');
    $cancel = array_key_exists('status', $patch);
    if ($cancel && ($patch['status'] !== 'cancelled' || count($patch) !== 2)) {
        invalid('Send only version and status set to cancelled to cancel a booking.');
    }
    if (count($patch) < 2) {
        invalid('Provide a field to update.');
    }
    return bookingTransaction($db, function () use ($db, $reference, $patch, $cancel, $version): array {
        $current = bookingView(bookingByReference($db, $reference), true);
        if ($current['version'] !== $version) {
            throw new ApiError(409, 'booking_changed', 'This booking changed. Reload it and try again.');
        }
        if ($current['status'] === 'cancelled') {
            throw new ApiError(409, 'booking_cancelled', 'This booking is already cancelled.');
        }
        $id = $current['id'];
        if ($cancel) {
            query($db, 'DELETE FROM occupied_nights WHERE booking_id = ?', [$id]);
            query($db, "UPDATE bookings SET status = 'cancelled', cancelled_at = UTC_TIMESTAMP(), version = version + 1 WHERE id = ?", [$id]);
            return bookingView(bookingByReference($db, $reference), true);
        }

        $stay = bookingInput(array_replace($current, $patch), $current['source']);
        $inventoryFields = ['roomType', 'checkIn', 'checkOut', 'units'];
        $before = array_intersect_key($current, array_flip($inventoryFields));
        $after = array_intersect_key($stay, array_flip($inventoryFields));
        $requested = unitNumbers($patch['unitNumbers'] ?? null, $stay['units']);
        $units = $current['unitNumbers'];
        $price = $current['price'];
        if ($before != $after || $requested !== []) {
            $today = hotelToday()->format('Y-m-d');
            if ($stay['checkIn'] < $today || $current['checkIn'] < $today) {
                $onlyCheckoutChanged = array_diff_assoc($before, $after) === ['checkOut' => $current['checkOut']];
                if (!$onlyCheckoutChanged || $current['checkOut'] < $today || $stay['checkOut'] < $today
                    || $requested !== []) {
                    invalid('For a stay that already started, only the checkout date can change.');
                }
                $requested = $units;
            }
            $preferred = $current['roomType'] === $stay['roomType'] ? $units : [];
            $units = allocate($db, $stay, $id, $preferred, $requested);
            if ($before != $after && $current['source'] === 'web' && !array_key_exists('agreedTotalPaise', $patch)) {
                $price = priceFor($db, $stay);
                if ($price === null) {
                    throw new ApiError(409, 'rate_unavailable', 'Set nightly rates or enter an agreed total for the amended booking.');
                }
            }
            query($db, 'DELETE FROM occupied_nights WHERE booking_id = ?', [$id]);
            claimNights($db, $id, $stay, $units);
        }
        if (array_key_exists('agreedTotalPaise', $patch)) {
            if ($current['source'] === 'block' || ($current['source'] === 'web' && $patch['agreedTotalPaise'] === null)) {
                invalid('A priced reservation requires a total and an inventory block cannot have one.');
            }
            $price = agreedPrice($patch['agreedTotalPaise']);
        }
        query($db, '
            UPDATE bookings SET type_code = ?, check_in = ?, check_out = ?, unit_count = ?,
                adults = ?, child_ages = ?, guest_name = ?, guest_email = ?, guest_phone = ?, notes = ?,
                selected_units = ?, price_snapshot = ?, total_paise = ?, version = version + 1
            WHERE id = ?', [
                $stay['roomType'], $stay['checkIn'], $stay['checkOut'], $stay['units'], $stay['adults'],
                json_encode($stay['childAges'], JSON_THROW_ON_ERROR), $stay['guestName'], $stay['guestEmail'],
                $stay['guestPhone'], $stay['notes'], json_encode($units, JSON_THROW_ON_ERROR),
                $price === null ? null : json_encode($price, JSON_THROW_ON_ERROR), $price['totalPaise'] ?? null, $id,
            ]);
        return bookingView(bookingByReference($db, $reference), true);
    });
}

function writeRates(PDO $db, array $input): array
{
    fields($input, ['roomType', 'from', 'until', 'rate']);
    $type = roomType($input['roomType'] ?? null);
    [$from, $until] = dateRange($input['from'] ?? null, $input['until'] ?? null, 366);
    if ($from < hotelToday()->format('Y-m-d')) {
        invalid('Rates can be set from today onward.');
    }
    if (!array_key_exists('rate', $input)) {
        invalid('Provide a rate in paise, season, off-season, or null to close the dates for web bookings.');
    }
    return bookingTransaction($db, function () use ($db, $input, $type, $from, $until): array {
        $rate = $input['rate'];
        if ($rate === 'season' || $rate === 'off-season') {
            $base = query($db, 'SELECT season_paise, off_season_paise FROM room_types WHERE code = ?', [$type])->fetch();
            $rate = (int) $base[$rate === 'season' ? 'season_paise' : 'off_season_paise'];
        }
        if ($rate === null) {
            query($db, 'DELETE FROM nightly_rates WHERE type_code = ? AND stay_date >= ? AND stay_date < ?', [$type, $from, $until]);
        } else {
            $rate = number($rate, 1, 1000000, 'rate');
            $upsert = $db->prepare('INSERT INTO nightly_rates VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE amount_paise = ?');
            foreach (nights($from, $until) as $date) {
                $upsert->execute([$type, $date, $rate, $rate]);
            }
        }
        return ['roomType' => $type, 'from' => $from, 'until' => $until, 'ratePaise' => $rate];
    });
}
