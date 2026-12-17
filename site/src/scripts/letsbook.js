// LetsBook: the hotel's own booking page, on another website. The booking bar
// hands over the dates and the party size; the guest picks the room and
// finishes there. LetsBook reads only these four (checked 16 Dec 2026): it
// ignores a room count, a stay type and children's ages.
export function letsbookUrl(base, { checkIn, checkOut, adults, children }) {
    const url = new URL(base);
    url.search = new URLSearchParams({ checkin: checkIn, checkout: checkOut, adults, children }).toString();
    return url.href;
}

// Tonight in Ooty, as YYYY-MM-DD, and the morning after: the dates the top
// "Book" button opens LetsBook with (the guest can change them there).
export function tonight(now = new Date()) {
    const day = (d) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    return { checkIn: day(now), checkOut: day(new Date(now.getTime() + 86400000)) };
}
