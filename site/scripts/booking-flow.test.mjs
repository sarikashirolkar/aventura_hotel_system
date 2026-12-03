// Flow test: availability -> hold -> book against a running WiseOrder (no browser, no CORS).
//   WISEORDER_API=http://localhost:8000/api/stay-page WISEORDER_SHOP=aventura node scripts/booking-flow.test.mjs
// Uses fake guest data only. A booking made here stays in that WiseOrder's database.
import assert from 'node:assert/strict';
import {
    ApiError, createClient, guestsPerRoom, nightsBetween, replyTotalPaise, roomsFor,
} from '../src/scripts/wiseorder.js';

const base = process.env.PUBLIC_WISEORDER_API_URL || process.env.WISEORDER_API || 'http://localhost:8000/api/stay-page';
const shop = process.env.PUBLIC_WISEORDER_SHOP || process.env.WISEORDER_SHOP || 'aventura';
const api = createClient({ base, shop });
let passed = 0;
const test = async (name, fn) => { await fn(); passed += 1; console.log(`ok - ${name}`); };

// Party split (pure).
await test('splits adults and children over rooms', () => {
    assert.equal(roomsFor(3, 1), 2);
    assert.deepEqual(guestsPerRoom(3, [4]), [{ adults: 2, child_ages: [4] }, { adults: 1, child_ages: [] }]);
    assert.deepEqual(guestsPerRoom(2, [1, 5]), [{ adults: 1, child_ages: [1] }, { adults: 1, child_ages: [5] }]);
    assert.deepEqual(guestsPerRoom(5, []), [2, 2, 1].map((adults) => ({ adults, child_ages: [] })));
});

const page = await api.page();
const teepee = api.categoryId(page, 'teepee');
await test('finds categories by name, never by id', () => {
    assert.ok(teepee);
    assert.ok(api.categoryId(page, 'hobbit-hole'));
    assert.ok(api.categoryId(page, 'tent'));
});

// A quiet date far out so reruns do not collide: 2 Teepees, 3 adults + 1 child (aged 4), 2 nights.
const offset = 120 + Math.floor(Math.random() * 200);
const from = new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const to = new Date(Date.parse(from) + 2 * 86_400_000).toISOString().slice(0, 10);
const nights = nightsBetween(from, to);
const adults = 3;
const childAges = [4];
const perRoom = guestsPerRoom(adults, childAges);
const rooms = perRoom.length;
const guests = adults + childAges.length;
let offer; let hold; let first;
const guest = { name: 'Test Guest', phone: '98765 04321', email: 'test.guest@example.com', notes: 'Flow test' };

await test('availability offers 2 Teepees with the server total', async () => {
    const av = await api.availability({ from, nights, guests, rooms });
    offer = av.offers.find((o) => o.category_id === teepee);
    assert.equal(offer.ok, true);
    assert.equal(rooms, 2);
    assert.ok(offer.total_paise > 0);
});

await test('hold keeps the rooms at the same price', async () => {
    hold = await api.hold({ category_id: teepee, first_night: from, nights, guests, rooms, guests_per_room: perRoom });
    assert.ok(hold.hold);
    assert.equal(hold.rooms, 2);
    assert.equal(hold.offer.total_paise, offer.total_paise);
});

await test('book returns a reference, 2 rooms and the server total', async () => {
    first = await api.book({ hold: hold.hold, ...guest, pay: 'property', guests_per_room: perRoom });
    assert.ok(first.reference);
    assert.equal(first.rooms, 2);
    assert.equal(replyTotalPaise(first), offer.total_paise);
});

await test('second book on the same hold returns the same reference', async () => {
    const again = await api.book({ hold: hold.hold, ...guest, pay: 'property', guests_per_room: perRoom });
    assert.equal(again.reference, first.reference);
});

await test('one room works and its reply carries a total', async () => {
    const one = [{ adults: 2, child_ages: [] }];
    const h = await api.hold({ category_id: teepee, first_night: from, nights, guests: 2, rooms: 1, guests_per_room: one });
    const b = await api.book({ hold: h.hold, ...guest, phone: '98765 04322', pay: 'property', guests_per_room: one });
    assert.ok(b.reference);
    assert.equal(replyTotalPaise(b), h.offer.total_paise);
});

await test('releasing a hold works', async () => {
    const one = [{ adults: 1, child_ages: [] }];
    const h = await api.hold({ category_id: teepee, first_night: from, nights, guests: 1, rooms: 1, guests_per_room: one });
    await api.release(h.hold);
});

await test('errors carry the server words as-is', async () => {
    await assert.rejects(
        api.hold({ category_id: teepee, first_night: from, nights, guests: 9, rooms: 1, guests_per_room: [{ adults: 9, child_ages: [] }] }),
        (e) => e instanceof ApiError && e.message === 'Each room takes up to 2 adults.',
    );
});

console.log(`${passed} passed`);

// The cards follow the dashboard's prices (fromPrices).
{
    const { fromPrices } = await import('../src/scripts/wiseorder.js');
    const got = fromPrices({ categories: [
        { name: 'Pod', from_paise: 400000 }, { name: 'Teepee', from_paise: 0 }, { name: 'Camping Tent', from_paise: 224050 },
    ] });
    const ok = got['hobbit-hole'] === 4000 && !('teepee' in got) && got.tent === 2241 && Object.keys(fromPrices(null)).length === 0;
    console.log(ok ? 'ok - card prices follow the dashboard' : 'FAIL - card prices follow the dashboard', JSON.stringify(got));
    if (!ok) process.exitCode = 1;
}
