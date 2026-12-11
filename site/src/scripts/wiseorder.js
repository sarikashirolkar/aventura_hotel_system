// WiseOrder public booking API client. No browser or Astro globals, so the
// node flow test (scripts/booking-flow.test.mjs) runs the same code as the page.

// The site's stay codes → the category names set up in WiseOrder.
export const CATEGORY_NAMES = {
    'hobbit-hole': 'Pod',
    teepee: 'Teepee',
    tent: 'Camping Tent',
};

// The lowest nightly price WiseOrder has for each stay, in whole rupees, keyed by
// the site's stay code — so the cards follow the prices the owner sets in the
// dashboard. A stay WiseOrder does not price (or prices at 0) is left out, and
// the card keeps the price printed in the page.
export function fromPrices(page) {
    const out = {};
    for (const [code, name] of Object.entries(CATEGORY_NAMES)) {
        const cat = (page?.categories || []).find((c) => c.name === name);
        const paise = Number(cat?.from_paise);
        if (Number.isFinite(paise) && paise > 0) out[code] = Math.round(paise / 100);
    }
    return out;
}

export class ApiError extends Error {
    constructor(message, status, fields = {}) {
        super(message);
        this.status = status;
        this.fields = fields; // the server's words for each box, { phone: '...' }
    }
}

// One room per two adults, and at least one room per child.
export const roomsFor = (adults, childCount) => Math.max(Math.ceil(adults / 2), childCount);

// Spread adults and children over the rooms: each room gets at least one adult,
// at most two, and at most one child.
export function guestsPerRoom(adults, childAges) {
    const rooms = roomsFor(adults, childAges.length);
    return Array.from({ length: rooms }, (_, i) => ({
        adults: Math.floor(adults / rooms) + (i < adults % rooms ? 1 : 0),
        child_ages: i < childAges.length ? [childAges[i]] : [],
    }));
}

export const nightsBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

// The total the server shows on a booking reply, in paise.
export function replyTotalPaise(reply) {
    if (Number.isFinite(reply.total_paise)) return reply.total_paise;
    const line = reply.booking?.lines?.find((l) => l.total);
    return line ? line.paise : null;
}

export function createClient({ base, shop, timeoutMs = 15000, fetchImpl = globalThis.fetch }) {
    async function call(path, { query, body, keepalive } = {}) {
        const url = new URL(`${base.replace(/\/+$/, '')}${path}`, globalThis.location?.origin);
        if (query) url.search = new URLSearchParams(query);
        const response = await fetchImpl(url, {
            method: body ? 'POST' : 'GET',
            headers: { 'x-tenant': shop, ...(body ? { 'Content-Type': 'application/json' } : {}) },
            body: body ? JSON.stringify(body) : undefined,
            keepalive,
            signal: AbortSignal.timeout(timeoutMs),
        });
        let data = null;
        try { data = await response.json(); } catch { /* not JSON */ }
        if (!response.ok) {
            throw new ApiError(data?.detail?.message || 'Something went wrong. Please try again or contact reservations.',
                response.status, data?.detail?.errors || {});
        }
        return data;
    }

    return {
        page: () => call(''),
        categoryId(page, stayCode) {
            const name = CATEGORY_NAMES[stayCode];
            return page.categories.find((c) => c.name === name)?.id ?? null;
        },
        availability: ({ from, nights, guests, rooms }) =>
            call('/availability', { query: { from, nights, guests, rooms } }),
        hold: (body) => call('/holds', { body }),
        release: (hold) => call('/holds/release', { body: { hold }, keepalive: true }),
        book: (body) => call('/bookings', { body }),
        enquire: (body) => call('/enquiries', { body }),
    };
}
