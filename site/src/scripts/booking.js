import { letsbookUrl, tonight } from './letsbook.js';
import { ApiError, createClient, fromPrices, guestsPerRoom, nightsBetween, replyTotalPaise, roomsFor } from './wiseorder.js';

const section = document.querySelector('#reserve');
const search = section.querySelector('#booking-form');
const searchFields = search.querySelector('fieldset');
const details = section.querySelector('#booking-details');
const guestFields = details.querySelector('fieldset');
const confirmButton = details.querySelector('button[type="submit"]');
const result = section.querySelector('#booking-result');
const summary = section.querySelector('#booking-summary');
const note = section.querySelector('#booking-note');
const enquiry = section.querySelector('#booking-enquiry');
const help = section.querySelector('#booking-help');
const ages = section.querySelector('#booking-ages');
const arrival = search.elements.namedItem('arrive');
const departure = search.elements.namedItem('depart');
const stayChoice = search.elements.namedItem('stay');
const childCount = search.elements.namedItem('children');
const adultCount = search.elements.namedItem('adults');
const adultButtons = [...search.querySelectorAll('[data-step]')];
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const dayMs = 86_400_000;
const apiUrl = import.meta.env.PUBLIC_WISEORDER_API_URL;
const shop = import.meta.env.PUBLIC_WISEORDER_SHOP;
// Enquiry only (WhatsApp / call / email) unless WiseOrder is configured and booking is not switched off.
const bookingOff = import.meta.env.PUBLIC_BOOKING_API_URL === 'off' || !apiUrl || !shop;
// Set: the bar opens LetsBook with the dates and guests filled in, and nothing is
// held or booked in WiseOrder. Unset: booking works here as before.
const letsbook = import.meta.env.PUBLIC_LETSBOOK_URL || '';

// The top "Book" button goes straight to LetsBook: tonight, 2 adults, no
// children. The date is worked out on the tap, so a page left open overnight
// still opens on the right day.
document.querySelectorAll('[data-letsbook-quick]').forEach((a) => {
    const point = () => { a.href = letsbookUrl(letsbook, { ...tonight(), adults: 2, children: 0 }); };
    point();
    a.addEventListener('pointerdown', point);
    a.addEventListener('click', point);
});
const roomsNote = section.querySelector('#booking-rooms-note');
const api = bookingOff ? null : createClient({ base: apiUrl, shop });

// The room cards' "From ₹… / night" follow the prices set in the WiseOrder
// dashboard. If WiseOrder can't be reached, the printed prices stay.
const wholeRupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
if (api) {
    api.page().then((page) => {
        for (const [code, rupees] of Object.entries(fromPrices(page))) {
            const el = document.querySelector(`#${code} [data-amount]`);
            if (!el) continue;
            el.dataset.amount = String(rupees);
            const show = () => { el.textContent = wholeRupees.format(rupees); };
            show();
            setTimeout(show, 2500); // after the cards' count-up, which may have started from the old price
        }
    }).catch(() => { /* the printed prices stay */ });
}

let adults = 2;
let quote = null;
let searchVersion = 0;
let pending = null;
let held = null;

const hotelDate = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Kolkata',
});
const parts = Object.fromEntries(hotelDate.formatToParts(new Date()).map(({ type, value }) => [type, value]));
const today = `${parts.year}-${parts.month}-${parts.day}`;
const addDays = (date, days) => new Date(Date.parse(date) + days * dayMs).toISOString().slice(0, 10);
arrival.min = today;
arrival.max = addDays(today, 364);
arrival.value = addDays(today, 7);
departure.value = addDays(today, 9);

function syncDeparture() {
    if (!arrival.value || !arrival.validity.valid) return;
    departure.min = addDays(arrival.value, 1);
    departure.max = [addDays(arrival.value, 30), addDays(today, 365)].sort()[0];
    if (departure.value < departure.min || departure.value > departure.max) {
        departure.value = departure.min;
    }
}

function syncParty() {
    adultCount.value = String(adults);
    adultButtons[0].disabled = adults === 1;
    adultButtons[1].disabled = adults === 12;
    for (const option of childCount.options) {
        option.disabled = Number(option.value) > adults;
    }
    if (Number(childCount.value) > adults) childCount.value = String(adults);
    if (letsbook) { // it asks for the rooms itself, and takes no ages
        const rooms = roomsFor(adults, Number(childCount.value));
        roomsNote.hidden = rooms < 2;
        roomsNote.textContent = `Your group needs about ${rooms} rooms. The next page starts with 1 room, so please add the rest there.`;
        return;
    }
    while (ages.childElementCount > Number(childCount.value)) ages.lastElementChild.remove();
    while (ages.childElementCount < Number(childCount.value)) {
        const field = document.createElement('label');
        field.className = 'field';
        const label = document.createElement('span');
        label.className = 'label';
        label.textContent = `Child ${ages.childElementCount + 1} age`;
        const select = document.createElement('select');
        select.required = true;
        select.append(new Option('Select age', ''));
        for (let age = 0; age < 8; age += 1) select.append(new Option(age === 0 ? 'Under 1' : String(age), String(age)));
        field.append(label, select);
        ages.append(field);
    }
    ages.hidden = ages.childElementCount === 0;
}

function showResult(title, message, { showDetails = false, showEnquiry = false, showHelp = false } = {}) {
    result.hidden = false;
    summary.textContent = title;
    note.textContent = message;
    details.hidden = !showDetails;
    enquiry.hidden = !showEnquiry;
    help.hidden = !showHelp;
}

function invalidateSearch() {
    searchVersion += 1;
    if (!pending) releaseHold();
    quote = null;
    result.hidden = true;
    details.hidden = true;
}

function setPendingControls(locked) {
    searchFields.disabled = locked;
    guestFields.disabled = locked;
}

function prepareEnquiry(stay, name) {
    const message = `Hi Aventura! Is ${name} available from ${stay.checkIn} to ${stay.checkOut} for ${stay.adults} adult(s) and ${stay.childAges.length} child(ren)? We need ${stay.units} unit(s).`;
    section.querySelector('#wa-link').href = `https://wa.me/${section.dataset.whatsapp}?text=${encodeURIComponent(message)}`;
    section.querySelector('#mail-link').href = `mailto:${section.dataset.email}?subject=Booking%20enquiry&body=${encodeURIComponent(message)}`;
}

function releaseHold() {
    if (!held) return;
    const { hold } = held;
    held = null;
    api?.release(hold).catch(() => {});
}

async function checkAvailability(stay, name, notice = '') {
    const version = ++searchVersion;
    quote = null;
    releaseHold();
    prepareEnquiry(stay, name);
    if (bookingOff) {
        showResult('Please enquire about your stay', 'Message or call reservations to check these dates.', { showEnquiry: true });
        return;
    }
    showResult('Checking availability…', notice);
    try {
        const categoryId = api.categoryId(await api.page(), stay.roomType);
        if (!categoryId) {
            showResult('Please enquire about your stay', 'Contact reservations to check your dates.', { showEnquiry: true });
            return;
        }
        const nights = nightsBetween(stay.checkIn, stay.checkOut);
        const guests = stay.adults + stay.childAges.length;
        const availability = await api.availability({ from: stay.checkIn, nights, guests, rooms: stay.units });
        if (version !== searchVersion) return;
        const offer = availability.offers.find((o) => o.category_id === categoryId);
        if (!offer?.ok) {
            // WiseOrder's own words for why (e.g. not enough left).
            showResult(`${name} is unavailable for these dates`, offer?.words || 'Try another stay type or change your dates.', { showEnquiry: true });
            return;
        }
        // Keep the rooms for the guest while they fill in their details.
        const kept = await api.hold({
            category_id: categoryId, first_night: stay.checkIn, nights, guests, rooms: stay.units,
            guests_per_room: guestsPerRoom(stay.adults, stay.childAges),
        });
        if (version !== searchVersion) {
            api.release(kept.hold).catch(() => {});
            return;
        }
        held = { hold: kept.hold };
        quote = stay;
        const units = stay.units === 1 ? name : `${stay.units} × ${name}`;
        showResult(`${units} · ${money.format(kept.offer.total_paise / 100)} total`,
            [notice, kept.words, kept.pay?.words].filter(Boolean).join(' '), { showDetails: true });
    } catch (error) {
        if (version !== searchVersion) return;
        if (error instanceof ApiError) {
            showResult('These dates are not available', error.message, { showEnquiry: true });
        } else {
            showResult('Availability could not be loaded', 'Try again or contact reservations.', { showEnquiry: true });
        }
    }
}

syncDeparture();
syncParty();
search.addEventListener('input', (event) => {
    if (event.target === arrival) syncDeparture();
    if (event.target === childCount) syncParty();
    invalidateSearch();
});

for (const button of adultButtons) {
    button.addEventListener('click', () => {
        adults += Number(button.dataset.step);
        syncParty();
        invalidateSearch();
    });
}

search.addEventListener('submit', (event) => {
    event.preventDefault();
    if (letsbook) {
        window.location.assign(letsbookUrl(letsbook, {
            checkIn: arrival.value, checkOut: departure.value, adults, children: Number(childCount.value),
        }));
        return;
    }
    if (pending) return;
    const childAges = [...ages.querySelectorAll('select')].map(({ value }) => Number(value));
    const stay = {
        checkIn: arrival.value,
        checkOut: departure.value,
        roomType: stayChoice.value,
        adults,
        childAges,
        units: roomsFor(adults, childAges.length),
    };
    void checkAvailability(stay, stayChoice.selectedOptions[0].textContent);
});

window.addEventListener('pagehide', () => { if (!pending) releaseHold(); });

details.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!quote || !held || confirmButton.disabled) return;
    if (!pending) {
        const guest = Object.fromEntries(new FormData(details));
        pending = {
            stay: quote,
            payload: {
                hold: held.hold, name: guest.guestName, phone: guest.guestPhone, email: guest.guestEmail,
                notes: '', pay: 'property', guests_per_room: guestsPerRoom(quote.adults, quote.childAges),
                // The unticked "Send me offers and news on WhatsApp" box: WiseOrder
                // keeps a yes for this place only when the guest ticked it.
                offers: details.elements.namedItem('offers').checked,
            },
        };
    }
    confirmButton.disabled = true;
    confirmButton.textContent = 'Confirming…';
    setPendingControls(true);
    note.textContent = 'Saving your reservation…';
    const { payload, stay } = pending;
    let keepPending = false;
    try {
        // Sending the same hold and phone again returns the same booking, so a retry is safe.
        const booked = await api.book(payload);
        if (!booked.reference) throw new Error('Missing booking confirmation');
        const total = replyTotalPaise(booked);
        const payWords = booked.booking?.pay_words || "We'll call you to confirm and share the payment details.";
        const when = booked.dates_words || booked.booking?.dates_words || '';
        const detail = [when, total == null ? '' : `${money.format(total / 100)} total`].filter(Boolean).join(' · ');
        showResult(`Booking confirmed · ${booked.reference}`,
            `${detail ? `${detail}. ` : ''}${payWords} Save your booking reference.`);
        held = null;
        details.reset();
        quote = null;
    } catch (error) {
        if (error instanceof ApiError) {
            // WiseOrder's plain words, as-is. Rooms taken or hold ended: look again.
            if ([404, 409, 410].includes(error.status)) {
                held = null;
                await checkAvailability(stay, stayChoice.selectedOptions[0].textContent, error.message);
            } else {
                note.textContent = error.message;
            }
        } else {
            keepPending = true;
            showResult('Booking confirmation pending', 'Retry this booking to check its status. If the issue continues, call reservations before making another booking.',
                { showDetails: true, showHelp: true });
        }
    } finally {
        if (!keepPending) pending = null;
        setPendingControls(keepPending);
        confirmButton.textContent = keepPending ? 'Retry booking' : 'Confirm booking';
        confirmButton.disabled = false;
    }
});
