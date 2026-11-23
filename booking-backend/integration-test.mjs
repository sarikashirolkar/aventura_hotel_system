import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const url = new URL(process.env.BOOKING_TEST_URL);
const staffToken = process.env.BOOKING_TEST_TOKEN;
assert(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), 'Use an isolated local test server.');
assert(staffToken, 'Set BOOKING_TEST_TOKEN.');

const day = (offset) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const [first, second, third, fourth, fifth] = [20, 21, 22, 23, 24].map(day);
const roomType = 'teepee';

async function request(action, { method = 'GET', params, body, key, staff = false, headers: extraHeaders } = {}) {
    const address = new URL(url);
    address.search = new URLSearchParams({ action, ...params });
    const headers = new Headers(extraHeaders);
    if (staff) headers.set('Authorization', 'Bearer ' + staffToken);
    if (body !== undefined) headers.set('Content-Type', 'application/json');
    if (key) headers.set('Idempotency-Key', key);
    const response = await fetch(address, { method, headers, body: JSON.stringify(body) });
    return { status: response.status, headers: response.headers, data: await response.json() };
}

function status(result, expected) {
    assert.equal(result.status, expected, JSON.stringify(result.data));
    return result.data;
}

const availability = async (checkIn = first, checkOut = third, units = 1) => {
    const result = await request('availability', { params: { checkIn, checkOut, units } });
    return status(result, 200).rooms.find((room) => room.roomType === roomType);
};

const setRates = async (from, until, rate) => {
    status(await request('staff-rates', { method: 'PUT', staff: true, body: { roomType, from, until, rate } }), 200);
};

const staffEntry = (body) => request('staff-bookings', { method: 'POST', staff: true, key: randomUUID(), body });
const detail = (reference) => request('staff-booking', { staff: true, params: { reference } });
const patch = (reference, body) => request('staff-booking', { method: 'PATCH', staff: true, params: { reference }, body });

assert.equal(status(await request('health'), 200).status, 'ok');
status(await request('staff-bookings'), 401);
status(await request('availability', { headers: { Origin: 'https://untrusted.example' } }), 403);
const approvedOrigin = await request('availability', {
    params: { checkIn: first, checkOut: third },
    headers: { Origin: 'http://localhost:4321' },
});
assert.equal(approvedOrigin.headers.get('Access-Control-Allow-Origin'), 'http://localhost:4321');
status(approvedOrigin, 200);

const empty = await availability();
assert.equal(empty.availableUnits, 10);
assert.equal(empty.quote, null);
assert.equal(empty.bookable, false);
await setRates(first, fifth, 'off-season');
await setRates(second, third, 'season');

const opening = await availability();
assert.equal(opening.bookable, true);
assert.equal(opening.quote.totalPaise, 630000);
assert.equal((await availability(first, third, 2)).quote.totalPaise, 1260000);

const blocked = status(await staffEntry({
    source: 'block', roomType, checkIn: first, checkOut: third, units: 9,
    notes: 'Integration fixture', unitNumbers: [1, 2, 3, 4, 5, 6, 7, 8, 9],
}), 201);
assert.equal((await availability()).availableUnits, 1);

const guest = {
    roomType, checkIn: first, checkOut: third, units: 1, adults: 2, childAges: [7],
    guestName: 'Booking test', guestEmail: 'booking@example.com', guestPhone: '+91 98765 43210',
    expectedTotalPaise: opening.quote.totalPaise,
};
const book = (body, key = randomUUID()) => request('book', { method: 'POST', key, body });

status(await book({ ...guest, childAges: [8] }), 422);
assert.equal(status(await book({ ...guest, expectedTotalPaise: 1 }), 409).error.code, 'price_changed');

const attempts = [randomUUID(), randomUUID()];
const concurrent = await Promise.all(attempts.map((key) => book(guest, key)));
assert.deepEqual(concurrent.map(({ status }) => status).sort(), [201, 409], JSON.stringify(concurrent));
const winnerIndex = concurrent.findIndex(({ status }) => status === 201);
const reservation = concurrent[winnerIndex].data;
assert.equal(reservation.status, 'confirmed');
assert(!('guestEmail' in reservation));
assert.equal(concurrent[1 - winnerIndex].data.error.code, 'unavailable');
assert.equal(status(await book(guest, attempts[winnerIndex]), 200).reference, reservation.reference);
assert.equal(status(await book({ ...guest, adults: 1 }, attempts[winnerIndex]), 409).error.code, 'idempotency_conflict');

const sameDayTurnover = status(await staffEntry({
    source: 'ota', roomType, checkIn: third, checkOut: fourth, units: 1, adults: 1,
    guestName: 'External reservation', unitNumbers: [10],
}), 201);
const active = status(await detail(reservation.reference), 200);
assert.deepEqual(active.unitNumbers, [10]);
assert.equal(status(await patch(reservation.reference, {
    version: active.version, checkOut: fourth, unitNumbers: [10],
}), 409).error.code, 'unavailable');
assert.deepEqual(status(await detail(reservation.reference), 200), active);
assert.equal((await availability()).availableUnits, 0);

const edited = status(await patch(reservation.reference, { version: active.version, guestName: 'Updated guest name' }), 200);
assert.equal(edited.guestName, 'Updated guest name');
assert.equal(edited.price.totalPaise, 630000);
assert.equal(status(await patch(reservation.reference, { version: active.version, status: 'cancelled' }), 409).error.code, 'booking_changed');
status(await patch(sameDayTurnover.reference, { version: sameDayTurnover.version, status: 'cancelled' }), 200);

const extended = status(await patch(reservation.reference, { version: edited.version, checkOut: fourth }), 200);
assert.equal(extended.checkOut, fourth);
assert.equal(extended.price.totalPaise, 910000);
await setRates(first, third, null);
assert.equal((await availability()).bookable, false);
assert.equal(status(await detail(reservation.reference), 200).price.totalPaise, 910000);
await setRates(first, third, 'season');

status(await patch(reservation.reference, { version: extended.version, status: 'cancelled' }), 200);
assert.equal((await availability()).availableUnits, 1);
status(await patch(blocked.reference, { version: blocked.version, status: 'cancelled' }), 200);
assert.equal((await availability()).availableUnits, 10);

const shiftBlock = (checkIn, checkOut, unitNumbers) => staffEntry({
    source: 'block', roomType, checkIn, checkOut, units: unitNumbers.length, unitNumbers, notes: 'Fragmentation fixture',
});
status(await shiftBlock(first, second, [1, 2, 3, 4, 5]), 201);
status(await shiftBlock(second, third, [6, 7, 8, 9, 10]), 201);
assert.equal((await availability(first, second)).availableUnits, 5);
assert.equal((await availability(second, third)).availableUnits, 5);
assert.equal((await availability()).availableUnits, 0);

const list = status(await request('staff-bookings', { staff: true, params: { from: first, until: fourth } }), 200);
assert(list.bookings.some((item) => item.reference === reservation.reference && item.status === 'cancelled'));

const retryKey = randomUUID();
const retryPayload = { ...guest, checkIn: fourth, checkOut: fifth, expectedTotalPaise: 280000 };
const retries = await Promise.all([book(retryPayload, retryKey), book(retryPayload, retryKey)]);
assert.deepEqual(retries.map(({ status }) => status).sort(), [200, 201]);
assert.equal(retries[0].data.reference, retries[1].data.reference);
assert.equal((await availability(fourth, fifth)).availableUnits, 9);
console.log('Booking integration checks passed.');
