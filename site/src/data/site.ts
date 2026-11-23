/**
 * All site content lives here. Sources, in order of trust:
 *   [tariff]  owner's tariff sheet (web_design/source/tariff.md)  ← authoritative
 *   [menu]    Anma menu PDF (web_design/source/anma-menu.txt)
 *   [agoda]   Agoda listing (web_design/source/scraped/agoda.md)
 *   [ta]      TripAdvisor (web_design/source/aventura-data.md)
 *   [web]     other public sources (web_design/source/scraped/other-sources.md)
 * Anything tagged CONFIRM should be checked with the owners before launch.
 */

export const site = {
  name: 'Aventura',
  place: 'Fernhill · Ooty',
  fullName: 'Aventura Fernhill',
  tagline: 'Camp. Play. Bond.', // [web] Instagram bio
  description:
    'Hobbit Holes, A-frame teepees and camping tents on five acres of hillside in Fern Hill, Ooty — with an all-day café, weekend bonfires and the blue Nilgiris on every side.',
  since: 2015, // [agoda] opened 2015; Airbnb host 11 yrs
  address: {
    line1: '356/C, South Hobart Road, Bishop Down',
    line2: 'Fernhill, Ooty 643 001',
    region: 'The Nilgiris, Tamil Nadu',
    // [tariff] says 643 001; Agoda/TripAdvisor say 643 004 — CONFIRM
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Aventura+Fern+Hill+Ooty',
    lat: 11.38923,
    lng: 76.698481,
  },
  phone: { display: '+91 89734 12345', tel: '+918973412345' }, // [tariff]
  cafePhone: { display: '+91 87239 12345', tel: '+918723912345' }, // [tariff]
  // CONFIRM the reservations number is on WhatsApp
  whatsapp: '918973412345',
  email: 'aventurafernhill@gmail.com', // [tariff]
  instagram: { handle: '@aventuraooty', url: 'https://www.instagram.com/aventuraooty/' },
  checkIn: '2:00 PM', // [tariff]
  checkOut: '11:00 AM', // [tariff]
};

export type Stay = {
  id: string;
  name: string;
  kind: string;
  units: number;
  sleeps: string;
  blurb: string;
  features: string[];
  price: { season: number; offSeason: number; basis: string };
  image: string;
  imageAlt: string;
  inside: string;
  insideAlt: string;
};

// [tariff] all prices include 12% GST; "may vary on special holidays and events"
export const stays: Stay[] = [
  {
    id: 'hobbit-hole',
    name: 'Hobbit Hole',
    kind: 'Circular cabin',
    units: 10,
    sleeps: '2 adults + 1 child under 8',
    blurb:
      'Our futuristic round cabins: step through the porthole door onto a queen bed with a duvet, and wake with the hills framed in glass.',
    features: ['Queen mattress & duvet', 'Charging points', 'Towels & toiletries', 'Refillable water bottle'],
    price: { season: 4500, offSeason: 3360, basis: 'per cabin, per night' },
    image: 'hobbit-row-sunset',
    imageAlt: 'A row of round Hobbit Hole cabins under a sunset sky',
    inside: 'hobbit-interior',
    insideAlt: 'Inside a Hobbit Hole: queen bed beneath a curved ceiling',
  },
  {
    id: 'teepee',
    name: 'Teepee',
    kind: 'Wooden A-frame cabin',
    units: 10,
    sleeps: '2 adults + 1 child under 8',
    blurb:
      'Pine A-frames tucked under the eucalyptus, warm wood on every side and a lantern-lit doorway that glows after dark.',
    features: ['Queen mattress & duvet', 'Charging points', 'Towels & toiletries', 'Refillable water bottle'],
    price: { season: 3500, offSeason: 2800, basis: 'per cabin, per night' },
    image: 'teepee-night',
    imageAlt: 'A wooden A-frame teepee lit warmly at night',
    inside: 'teepee-interior',
    insideAlt: 'Inside a teepee: wood-panelled walls rising to a peak over the bed',
  },
  {
    id: 'tent',
    name: 'Camping Tent',
    kind: 'Quechua 3-person tent',
    units: 30,
    sleeps: '2 adults + 1 child under 8',
    blurb:
      'The original Aventura night out. Three-person tents pitched for two so your bags fit, with sleeping bags rated for Ooty’s cold.',
    features: ['Wind- & waterproof', 'Temperature-rated sleeping bags', 'Two yoga mats', 'Pitched on the meadow'],
    price: { season: 2500, offSeason: 2240, basis: 'per tent, per night' },
    image: 'tent-blue',
    imageAlt: 'A blue dome tent pitched under tall trees',
    inside: 'tent-meadow',
    insideAlt: 'A camping tent on the green meadow',
  },
];

// [tariff] included with every stay
export const included = [
  'South Indian breakfast',
  'Shared bonfire with music, Fri–Sun, 8–10 pm (weather permitting)',
  'Board games & outdoor games',
  'Three free archery shots',
  'Free parking with 24/7 surveillance',
];

export const activities = [
  { name: 'Weekend bonfire', detail: 'Shared fire with music, Friday to Sunday, 8–10 pm. Included.' },
  { name: 'Private bonfire', detail: 'Your own fire for 6–8 people, 8–10 pm. ₹3,000. Tell us before you arrive.' },
  { name: 'Cycling', detail: 'Two hours on our bikes for ₹250.' },
  { name: 'Archery', detail: 'Three shots free; five more for ₹100.' },
  { name: 'Trekking', detail: 'A trail head one kilometre away; go on your own or ask us to arrange a guide.' },
  { name: 'Games', detail: 'Foosball, carrom and board games indoors; volleyball, cricket, frisbee, badminton and the trampoline outside. Included.' }, // [tariff]
];

export const cafe = {
  name: 'Anma',
  by: 'by MindEscapes',
  tagline: 'Soul food, all day.', // [menu]
  story:
    'Our in-house café is a soul-nourishing table in the hills, kept in memory of Mira, for whom every good day began with a good meal. Three kitchens share one roof: all-day breakfasts and comfort food from Anma, tandoor and curries from Nirvana, and wood-fired pizza and bakes from Euphoria.',
  daisy: 'For every dish served, a daisy is planted in the hills through the Hill of Flowers initiative.', // [menu]
  // [web] District lists 9:00–22:30; old tariff said 11–9, closed Wed (pre-Anma) — CONFIRM
  hours: 'Open daily · 9 am – 10:30 pm',
  note: 'Open to guests and day visitors', // [web] public District listing — CONFIRM
  menuUrl: '/docs/anma-menu.pdf',
  highlights: [
    { name: 'English breakfast', price: 595 },
    { name: 'Pancakes with berries', price: 425 },
    { name: 'Wood-fired pizzas', price: null },
  ],
};

// [ta] road distances; [agoda] straight-line where noted
export const nearby = [
  { name: 'Lovedale & its station', distance: '0.9 km' },
  { name: 'Fernhill railway station', distance: '1.3 km' },
  { name: 'Elk Hill Murugan Temple', distance: '2.7 km' },
  { name: 'Ooty Lake', distance: '3.2 km' },
  { name: 'Government Rose Garden', distance: '3.7 km' },
  { name: 'Ooty bus stand', distance: '4 km' },
  { name: 'Doddabetta Peak', distance: '4.2 km' },
  { name: 'Pykara Lake & Falls', distance: '13 km' },
  { name: 'Coimbatore airport (CJB)', distance: '55 km' },
];

export const faqs = [
  {
    q: 'What time is check-in and check-out?',
    a: `Check-in is from ${site.checkIn} and check-out by ${site.checkOut}.`,
  },
  {
    q: 'Are the washrooms private?',
    a: 'Washrooms are shared and sit 40–50 metres from the cabins and tents, with hot water and health faucets. Most guests find a torch handy at night.',
  },
  {
    q: 'What is the drive in like?',
    a: 'We are tucked away off South Hobart Road, about 4 km from Ooty bus stand. The last stretch is narrow and rough, and there is a short uphill walk with luggage, so pack light where you can. Parking is free.',
  },
  {
    q: 'Do I need an e-pass to visit Ooty?',
    a: 'Visitors driving into the Nilgiris need a Tamil Nadu e-pass. Apply at epass.tnega.org before you travel.',
  },
  {
    q: 'Is breakfast included?',
    a: 'Yes. Every stay includes a South Indian breakfast. Lunch and dinner are served à la carte at Anma, our café.',
  },
  {
    q: 'Is there a bonfire every night?',
    a: 'The shared bonfire with music runs Friday to Sunday, 8–10 pm, weather permitting. On other nights, or for your group alone, a private bonfire for 6–8 people is ₹3,000.',
  },
  {
    q: 'Can children stay?',
    a: 'Yes. Every cabin and tent sleeps two adults and one child under eight.',
  },
  {
    q: 'Is there Wi-Fi?',
    a: 'Free Wi-Fi is available at the café and reception. The cabins are a good place to switch off.',
  },
  {
    q: 'What is your cancellation policy?',
    a: 'Cancel 7 or more days before check-in for a full refund. Cancel 3–7 days before with a valid reason and we will give you a voucher of the same value, valid for three months. Other cancellations are non-refundable.',
  },
  {
    q: 'Is Aventura plastic-free?',
    a: 'We do not allow single-use plastic on site. Every guest gets a refillable bottle.',
  },
];

export const gallery = [
  { src: 'teepees-night', alt: 'Teepees glowing after dark' },
  { src: 'family-hobbit', alt: 'A young guest standing in a Hobbit Hole doorway' },
  { src: 'hobbit-path', alt: 'Lit path between the Hobbit Holes' },
  { src: 'bonfire-cafe', alt: 'Guests around the bonfire outside the café' },
  { src: 'hobbit-open-dusk', alt: 'A Hobbit Hole with its door open at dusk' },
  { src: 'teepees-day', alt: 'Teepees on the slope on a bright day' },
  { src: 'sunset-sky', alt: 'Pink and orange sunset over the trees' },
  { src: 'tents-row', alt: 'Tents pitched beneath the treeline' },
  { src: 'hobbit-bed', alt: 'View out through a Hobbit Hole door from the bed' },
  { src: 'teepee-bed', alt: 'Looking out from a teepee bed' },
  { src: 'teepee-row', alt: 'A row of wooden teepees' },
  { src: 'camp-slope', alt: 'Tents and teepees across the camp' },
];

export const moments = [
  { src: 'img-7053', label: 'Rainbow over the lawn' },
  { src: 'img-5536', label: 'Fire pit at dusk' },
  { src: 'img-6976', label: 'Wildflowers after rain' },
  { src: 'img-6957', label: 'Monsoon mornings' },
  { src: 'img-6188', label: 'The garden walk' },
];
