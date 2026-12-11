// "Didn't find your answer? Ask us": the question panel in the FAQ section.
//
// The guest's question goes to WiseOrder, which saves it and sends it to the
// manager on WhatsApp (an approved template). Until that template is approved,
// or when WiseOrder can't be reached, WiseOrder answers sent: false and the
// guest gets a button that opens WhatsApp with the question already written to
// the manager, so no question is lost either way. The switch needs nobody: the
// day the template is approved, WiseOrder starts answering sent: true.
import { ApiError, createClient } from './wiseorder.js';

const panel = document.querySelector('#ask');
const form = panel.querySelector('#ask-form');
const toggle = panel.querySelector('#ask-toggle');
const status = panel.querySelector('#ask-status');
const sendButton = form.querySelector('button[type="submit"]');

const apiUrl = import.meta.env.PUBLIC_WISEORDER_API_URL;
const shop = import.meta.env.PUBLIC_WISEORDER_SHOP;
// Questions are not bookings: PUBLIC_BOOKING_API_URL=off (enquiry-only booking)
// still sends questions through WiseOrder when it is set up.
const api = apiUrl && shop ? createClient({ base: apiUrl, shop }) : null;

const BOXES = ['name', 'phone', 'email', 'question'];

// ── on a phone the panel is folded behind "Ask us anything" ─────────────────
const open = () => {
    panel.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
};
toggle.addEventListener('click', () => {
    const opening = !panel.classList.contains('is-open');
    panel.classList.toggle('is-open', opening);
    toggle.setAttribute('aria-expanded', String(opening));
    if (opening) form.elements.namedItem('name').focus();
});
// "Ask us!" under the booking bar, and any other link to the panel, opens it.
document.querySelectorAll('[data-open-ask]').forEach((link) => link.addEventListener('click', open));
if (location.hash === '#ask') open();

// ── checking the boxes ──────────────────────────────────────────────────────
function phoneProblem(raw) {
    const v = raw.trim();
    if (!v) return 'Please give us your phone number so we can reply.';
    const digits = v.replace(/\D/g, '');
    const ok = v.startsWith('+')
        ? digits.length >= 8 && digits.length <= 15
        : digits.length === 10 || (digits.length === 11 && digits.startsWith('0')) || (digits.length === 12 && digits.startsWith('91'));
    return ok ? '' : 'Please check the phone number, like 98765 43210.';
}

function problems(v) {
    const out = {};
    if (!v.name) out.name = 'Please tell us your name.';
    const phone = phoneProblem(v.phone);
    if (phone) out.phone = phone;
    if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) out.email = 'Please check the email address, or leave it empty.';
    if (!v.question) out.question = 'Please type your question.';
    return out;
}

function showProblems(found) {
    let first = null;
    for (const box of BOXES) {
        const input = form.elements.namedItem(box);
        const note = form.querySelector(`#ask-err-${box}`);
        const words = found[box] || '';
        note.textContent = words;
        note.hidden = !words;
        if (words) { input.setAttribute('aria-invalid', 'true'); first ??= input; }
        else input.removeAttribute('aria-invalid');
    }
    first?.focus();
    return Boolean(first);
}

form.addEventListener('input', (e) => {
    const box = e.target.name;
    if (!BOXES.includes(box)) return;
    e.target.removeAttribute('aria-invalid');
    const note = form.querySelector(`#ask-err-${box}`);
    note.hidden = true;
    note.textContent = '';
});

// ── the answer ──────────────────────────────────────────────────────────────
function whatsappLink(v) {
    const lines = [
        `Hello ${panel.dataset.name}, I have a question.`,
        `Name: ${v.name}`,
        `Phone: ${v.phone}`,
        v.email ? `Email: ${v.email}` : '',
        `Question: ${v.question}`,
    ].filter(Boolean);
    return `https://wa.me/${panel.dataset.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
}

function say(words) {
    status.replaceChildren();
    const p = document.createElement('p');
    p.textContent = words;
    status.append(p);
}

function sent() {
    form.reset();
    say('Sent. Thank you, we’ll get back to you soon.');
}

// WhatsApp on the guest's own phone (until the manager's alert is approved).
function viaWhatsapp(v, { openNow = false } = {}) {
    const url = whatsappLink(v);
    say('Almost there: tap the button below to send your question to us on WhatsApp.');
    const a = document.createElement('a');
    a.className = 'ask-wa';
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Send on WhatsApp';
    status.append(a);
    if (openNow) window.open(url, '_blank', 'noopener');
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const field = (name) => String(form.elements.namedItem(name).value || '').trim();
    const v = { name: field('name'), phone: field('phone'), email: field('email'), question: field('question') };
    status.replaceChildren();
    if (showProblems(problems(v))) return;
    if (field('website')) { sent(); return; } // a robot filled the hidden box

    // No WiseOrder on this copy of the site: straight to WhatsApp, during the tap
    // (a browser only lets a page open WhatsApp from the tap itself).
    if (!api) { viaWhatsapp(v, { openNow: true }); return; }

    sendButton.disabled = true;
    say('Sending…');
    try {
        const reply = await api.enquire({ ...v, website: '' });
        if (reply?.sent) sent();
        else viaWhatsapp(v);
    } catch (err) {
        if (err instanceof ApiError && err.status === 422) {
            status.replaceChildren();
            const fields = Object.fromEntries(Object.entries(err.fields || {}).filter(([k]) => BOXES.includes(k)));
            if (!showProblems(fields)) say(err.message);
        } else {
            // WiseOrder couldn't take it (busy, offline, switched off): WhatsApp still reaches us.
            viaWhatsapp(v);
        }
    } finally {
        sendButton.disabled = false;
    }
});
