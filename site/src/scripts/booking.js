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
const apiUrl = import.meta.env.PUBLIC_BOOKING_API_URL || '/api/booking.php';

let adults = 2;
let quote = null;
let searchVersion = 0;
let pending = null;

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

async function bookingRequest(action, { query = {}, payload, key } = {}) {
    const endpoint = new URL(apiUrl, window.location.origin);
    endpoint.search = new URLSearchParams({ action, ...query });
    const response = await fetch(endpoint, {
        method: payload ? 'POST' : 'GET',
        headers: payload ? { 'Content-Type': 'application/json', 'Idempotency-Key': key } : undefined,
        body: payload ? JSON.stringify(payload) : undefined,
        signal: AbortSignal.timeout(15000),
    });
    const data = await response.json();
    if (!response.ok) {
        throw Object.assign(new Error(data.error?.message), { code: data.error?.code });
    }
    return data;
}

async function checkAvailability(stay, name, notice = '') {
    const version = ++searchVersion;
    quote = null;
    showResult('Checking availability…', notice);
    prepareEnquiry(stay, name);
    try {
        const availability = await bookingRequest('availability', {
            query: { checkIn: stay.checkIn, checkOut: stay.checkOut, units: stay.units },
        });
        if (version !== searchVersion) return;
        const room = availability.rooms.find(({ roomType }) => roomType === stay.roomType);
        const enquiryOnly = { showEnquiry: true };
        if (!availability.publicBookingsEnabled) {
            showResult('Please enquire about your stay', 'Contact reservations to check your dates.', enquiryOnly);
        } else if (room.availableUnits < stay.units) {
            showResult(`${name} is unavailable for these dates`, 'Try another stay type or change your dates.', enquiryOnly);
        } else if (!room.bookable) {
            showResult('Please enquire about these dates', 'Contact reservations for a rate.', enquiryOnly);
        } else {
            quote = { ...stay, expectedTotalPaise: room.quote.totalPaise };
            const units = stay.units === 1 ? name : `${stay.units} × ${name}`;
            showResult(`${units} · ${money.format(room.quote.totalPaise / 100)} total`,
                [notice, 'Includes breakfast.'].filter(Boolean).join(' '), { showDetails: true });
        }
    } catch {
        if (version !== searchVersion) return;
        showResult('Availability could not be loaded', 'Try again or contact reservations.', { showEnquiry: true });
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
    if (pending) return;
    const childAges = [...ages.querySelectorAll('select')].map(({ value }) => Number(value));
    const stay = {
        checkIn: arrival.value,
        checkOut: departure.value,
        roomType: stayChoice.value,
        adults,
        childAges,
        units: Math.max(Math.ceil(adults / 2), childAges.length),
    };
    void checkAvailability(stay, stayChoice.selectedOptions[0].textContent);
});

details.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!quote || confirmButton.disabled) return;
    if (!pending) {
        const guest = Object.fromEntries(new FormData(details));
        pending = { key: crypto.randomUUID(), payload: { ...quote, ...guest } };
    }
    confirmButton.disabled = true;
    confirmButton.textContent = 'Confirming…';
    setPendingControls(true);
    note.textContent = 'Saving your reservation…';
    const { payload, key } = pending;
    let keepPending = false;
    try {
        const booked = await bookingRequest('book', { payload, key });
        if (!booked.reference || !['confirmed', 'cancelled'].includes(booked.status)) {
            throw new Error('Missing booking confirmation');
        }
        const { reference, status, checkIn, checkOut, price } = booked;
        showResult(status === 'confirmed' ? `Booking confirmed · ${reference}` : `Booking cancelled · ${reference}`,
            `${checkIn} to ${checkOut} · ${money.format(price.totalPaise / 100)} total. Save your booking reference.`);
        details.reset();
        quote = null;
    } catch (error) {
        if (['unavailable', 'price_changed', 'rate_unavailable', 'booking_closed'].includes(error.code)) {
            const notice = error.code === 'price_changed' ? 'The price changed. Review the updated total before confirming.' : '';
            const { guestName, guestEmail, guestPhone, expectedTotalPaise, ...stay } = payload;
            await checkAvailability(stay, stayChoice.selectedOptions[0].textContent, notice);
        } else if (error.code === 'invalid_input') {
            note.textContent = error.message;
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
