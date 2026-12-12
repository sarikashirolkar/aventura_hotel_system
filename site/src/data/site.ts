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
    'Pods, A-frame teepees and camping tents on five acres of hillside in Fern Hill, Ooty — with an all-day café, weekend bonfires and the blue Nilgiris on every side.',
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
  phone: { display: '+91 89734 12345', tel: '+918973412345' }, // [owner 1 Dec 2026]
  cafePhone: { display: '+91 87239 12345', tel: '+918723912345' }, // [owner 1 Dec 2026]
  // CONFIRM the reservations number is on WhatsApp
  whatsapp: '918973412345',
  email: 'stay@aventuraooty.in', // reservations [owner 1 Dec 2026]
  cafeEmail: 'anma_thediner@aventuraooty.in', // [owner 1 Dec 2026]
  accountsEmail: 'accounts@aventuraooty.in', // [owner 1 Dec 2026]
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
  note?: string;
  blurb: string;
  features: string[];
  price: { season: number; offSeason: number; basis: string };
  image: string;
  imageAlt: string;
  inside: string;
  insideAlt: string;
  gallery: { src: string; alt: string; orientation: 'landscape' | 'portrait' | 'square' }[];
};

// [tariff] all prices include 12% GST; "may vary on special holidays and events"
export const stays: Stay[] = [
  {
    id: 'hobbit-hole',
    name: 'Pod',
    kind: 'Circular cabin',
    units: 10,
    sleeps: '2 adults + 1 child under 8',
    blurb:
      'Our futuristic round cabins: step through the porthole door onto a queen bed with a duvet, and wake with the hills framed in glass.',
    features: ['Queen mattress & duvet', 'Charging points', 'Towels & toiletries', 'Refillable water bottle'],
    price: { season: 4500, offSeason: 3360, basis: 'per cabin, per night' },
    image: 'hobbit-row-sunset',
    imageAlt: 'A row of round Pod cabins under a sunset sky',
    inside: 'hobbit-interior',
    insideAlt: 'Inside a Pod: queen bed beneath a curved ceiling',
    gallery: [
      { src: 'hobbit-row-sunset', alt: 'A row of round Pod cabins under a sunset sky', orientation: 'portrait' },
      { src: 'hobbit-interior', alt: 'Inside a Pod: queen bed beneath a curved ceiling', orientation: 'portrait' },
      { src: "gallery-hobbit-hole-01", alt: "Row of grey round-door pods receding along a lit stone path at dusk under pine trees", orientation: "landscape" },
      { src: "gallery-hobbit-hole-02", alt: "Grey barrel-shaped pods beside a wooden stepping-stone path on a bright blue-sky day", orientation: "landscape" },
      { src: "gallery-hobbit-hole-03", alt: "Night view down a bollard-lit stepping-stone path beside round pods with glowing doors", orientation: "landscape" },
      { src: "gallery-hobbit-hole-04", alt: "Row of dark grey pods with lit oval windows along a path at night", orientation: "landscape" },
      { src: "gallery-hobbit-hole-05", alt: "Night close-up of a grey round pod with its door open and warm light inside", orientation: "landscape" },
      { src: "gallery-hobbit-hole-06", alt: "Front view of a round pod with a white porthole-style door lit from within", orientation: "portrait" },
      { src: "gallery-hobbit-hole-07", alt: "Guest walking into a round-door pod at dusk, pod row and path lights behind", orientation: "landscape" },
      { src: "gallery-hobbit-hole-08", alt: "Pod with its large round door swung open to show a bed and green floor inside", orientation: "landscape" },
      { src: "gallery-hobbit-hole-09", alt: "Round pod at dusk with its door open, revealing a bed and green floor", orientation: "portrait" },
      { src: "gallery-hobbit-hole-10", alt: "View from the bed through the round window and open door of a pod at dusk", orientation: "landscape" },
      { src: "gallery-hobbit-hole-11", alt: "Open round pod door framing a made bed with teal throw and green floor mat", orientation: "portrait" },
    ],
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
    gallery: [
      { src: 'teepee-night', alt: 'A wooden A-frame teepee lit warmly at night', orientation: 'portrait' },
      { src: 'teepee-interior', alt: 'Inside a teepee: wood-panelled walls rising to a peak over the bed', orientation: 'portrait' },
      { src: "gallery-teepee-01", alt: "Row of lit wooden A-frame cabins receding along a path at night, with low path lamps", orientation: "landscape" },
      { src: "gallery-teepee-02", alt: "Row of wooden A-frame cabins on a sunlit lawn with path lights and a sun flare", orientation: "landscape" },
      { src: "gallery-teepee-03", alt: "Two wooden A-frame cabins on a grassy embankment surrounded by dense green trees", orientation: "landscape" },
      { src: "gallery-teepee-04", alt: "Three wooden A-frame cabins among pine trees at dusk with small path lights", orientation: "landscape" },
      { src: "gallery-teepee-05", alt: "Row of wooden A-frame cabins glowing at blue hour beside path lights", orientation: "portrait" },
      { src: "gallery-teepee-06", alt: "Lit wooden A-frame cabin with a yellow gable beside a glowing evening common building", orientation: "landscape" },
      { src: "gallery-teepee-07", alt: "Single wooden A-frame cabin with lit triangular window beside a bollard lamp at night", orientation: "landscape" },
      { src: "gallery-teepee-08", alt: "Symmetrical daytime front view of a wooden A-frame cabin with a lion-head door knocker", orientation: "portrait" },
      { src: "gallery-teepee-09", alt: "Low-angle view up a wooden A-frame gable with a warm lamp glowing inside", orientation: "portrait" },
      { src: "gallery-teepee-10", alt: "A-frame cabin at night with its door open, showing a warmly lit bed inside", orientation: "portrait" },
      { src: "gallery-teepee-11", alt: "Pine-panelled A-frame interior with a made double bed and a round wall light at the apex", orientation: "landscape" },
    ],
  },
  {
    id: 'tent',
    name: 'Camping Tent',
    kind: 'Quechua 3-person tent',
    units: 30,
    sleeps: '2 adults at most',
    // [owner 1 Dec 2026]
    note: 'Children are not recommended for camping, but are welcome if their parents or guardians take complete responsibility for them.',
    blurb:
      'The original Aventura night out. Three-person tents pitched for two so your bags fit, with sleeping bags rated for Ooty’s cold.',
    features: ['Wind- & waterproof', 'Temperature-rated sleeping bags', 'Two yoga mats', 'Pitched on the meadow'],
    price: { season: 2500, offSeason: 2240, basis: 'per tent, per night' },
    image: 'tent-blue',
    imageAlt: 'A blue dome tent pitched under tall trees',
    inside: 'tent-meadow',
    insideAlt: 'A camping tent on the green meadow',
    gallery: [
      { src: 'tent-blue', alt: 'A blue dome tent pitched under tall trees', orientation: 'portrait' },
      { src: 'tent-meadow', alt: 'A camping tent on the green meadow', orientation: 'landscape' },
      { src: "gallery-tent-01", alt: "Blue and green Quechua dome tents pitched on a grassy meadow beneath tall pines", orientation: "landscape" },
      { src: "gallery-tent-02", alt: "Four dome tents on a grassy campsite below tall trees, wooden cabins on the slope behind", orientation: "landscape" },
      { src: "gallery-tent-03", alt: "Stone path with solar lamps running down a grassy hillside toward the valley at dusk", orientation: "landscape" },
      { src: "gallery-tent-04", alt: "Pink and violet clouds lit by a low sun above dark trees at dusk", orientation: "portrait" },
    ],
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

// Wikimedia Commons credit (CC BY / BY-SA photos must show author + licence)
const commons = (file: string, author: string, license: string) => ({
  author, license, url: `https://commons.wikimedia.org/wiki/File:${file}`,
});

// Activity photos: camp's own Drive photos where they exist; Commons otherwise (credited)
export const activities = [
  { name: 'Weekend bonfire', detail: 'Shared fire with music, Friday to Sunday, 8–10 pm. Included.',
    photo: { src: 'act-weekend-bonfire', position: '52% 66%' } },
  { name: 'Private bonfire', detail: 'Your own fire for 6–8 people, 8–10 pm. ₹3,000. Tell us before you arrive.',
    photo: { src: 'act-private-bonfire', position: '50% 50%' } }, // pre-cropped tight on the fire
  { name: 'Cycling', detail: 'Two hours on our bikes for ₹250.',
    photo: { src: 'act-cycling', position: '62% 78%' } },
  // [agoda][other-sources] horse riding offered; no price on record — CONFIRM price/duration
  { name: 'Horse riding', detail: 'Gentle rides through the hills around the camp. Ask us to arrange one.',
    photo: { src: 'act-horse-riding', position: '28% 72%',
      credit: commons('Horse_Riding_at_Aru_(14390931487).jpg', 'Mike Prince', 'CC BY 2.0') } },
  { name: 'Trekking', detail: 'A trail head one kilometre away; go on your own or ask us to arrange a guide.',
    photo: { src: 'act-trekking', position: '40% 62%',
      credit: commons('Western_Ghats,_Masinagudi,_Nilgiris.jpg', 'Adarsh Gopinath', 'CC BY-SA 4.0') } },
  // [tariff] archery folded into games: three shots free, five more for ₹100
  { name: 'Games', detail: 'Archery on the lawn (three shots free, five more for ₹100), volleyball, cricket, frisbee, badminton and the trampoline outside; foosball, carrom and board games indoors. All included except extra arrows.',
    photo: { src: 'act-games', position: '44% 55%',
      credit: commons('Vibrant_volleyball_resting_on_lush_green_grass.jpg', 'Shixart1985', 'CC BY 2.0') } },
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
  events: 'We host private events. Call or email Anma to plan yours.', // [owner 1 Dec 2026]
  menuUrl: '/docs/anma-menu.pdf',
  highlights: [
    { name: 'English breakfast', price: 595 },
    { name: 'Pancakes with berries', price: 425 },
    { name: 'Wood-fired pizzas', price: null },
  ],
};

// [ta] road distances; [agoda] straight-line where noted
export const nearby = [
  { name: 'Nilgiri Mountain Railway', distance: 'Runs past the camp', // [owner] toy-train line passes by — CONFIRM wording
    photo: { src: 'nearby-nilgiri-railway', alt: 'The blue Nilgiri toy train crossing a stone viaduct through forested hills', position: '40% 50%',
      credit: commons('Nilgiri_Queen_Crosses_a_River_(15408096996).jpg', 'David Brossard', 'CC BY-SA 2.0') } },
  { name: 'Lovedale & its station', distance: '0.9 km',
    photo: { src: 'nearby-lovedale', alt: 'The yellow Lovedale station board beside a blue picket fence, seen from the train', position: '60% 50%',
      credit: commons('Lovedale_-Niligiri_Mountain_Railway-_Tamil_Nadu_-India-_04.jpg', 'Savmasca', 'CC BY-SA 4.0') } },
  { name: 'Fernhill railway station', distance: '1.3 km' },
  { name: 'Elk Hill Murugan Temple', distance: '2.7 km',
    photo: { src: 'nearby-elk-hill-temple', alt: 'Elk Hill, home of the Murugan temple, rising above Ooty town', position: '50% 45%',
      credit: commons('North_Elk_Hill_Ooty_Nilgiris_Aug25_A7CR_07231.jpg', 'Timothy A. Gonsalves', 'CC BY-SA 4.0') } },
  { name: 'Ooty Lake', distance: '3.2 km',
    photo: { src: 'nearby-ooty-lake', alt: 'Still water on Ooty Lake under a wide blue sky', position: '50% 50%',
      credit: commons('Ooty_lake(1).jpg', 'Hellowikidoc', 'CC BY-SA 4.0') } },
  { name: 'Government Rose Garden', distance: '3.7 km',
    photo: { src: 'nearby-rose-garden', alt: 'A stone path between terraced rose beds in bloom', position: '45% 60%',
      credit: commons('Rose_Garden_View_in_Ooty,_Tamil_Nadu.JPG', 'KARTY JazZ', 'CC BY-SA 4.0') } },
  { name: 'Ooty bus stand', distance: '4 km',
    photo: { src: 'nearby-ooty-town', alt: 'Morning mist settling over Ooty town', position: '50% 55%',
      credit: commons('Ooty_Town_Winter_Morning_from_Gem_Park_P1040150e.jpg', 'Tagooty', 'CC BY-SA 4.0') } },
  { name: 'Doddabetta Peak', distance: '4.2 km',
    photo: { src: 'nearby-doddabetta', alt: 'Layered Nilgiri ridges seen from Doddabetta Peak', position: '50% 55%',
      credit: commons('View_from_the_Doddabetta_Peak_-_Ooty,Tamil_Nadu.JPG', 'KARTY JazZ', 'CC BY-SA 4.0') } },
  { name: 'Pykara Lake & Falls', distance: '13 km',
    photo: { src: 'nearby-pykara', alt: 'Pykara Lake winding between pine forest and meadows', position: '50% 60%',
      credit: commons('Scenic_View_of_Pykara_Lake_and_Surroundings.jpg', 'Prasannakamble25', 'CC BY-SA 4.0') } },
];

// [owner 1 Dec 2026] how guests pay, and the direct-booking group discount
// [manager Dec 2026] a guest turned back on arrival because of the climb
export const stairsNote = 'Every stay sits up the hillside: reaching it means climbing stairs up two levels. Not suited to guests who find steps or long walks hard.';
export const cancellationPolicyPdf = '/docs/aventura-cancellation-policy.pdf';
export const paymentTerms = 'We collect 100% of the stay as an advance by bank transfer, 24 hours before arrival.';
export const bulkOffer = 'Booking more than 10 rooms? Book directly with us and get 10% off.';

// [owner 2 Dec 2026] Google "write a review" links, each with its QR code in public/images/.
// Anma's Google review link and the District link will be added here (same shape,
// e.g. `anma`, `district`) when the owner sends them. Do not guess them.
export type Review = { label: string; href: string; qr?: string };
export const reviews: { aventura: Review; anma?: Review; district?: Review } = {
  aventura: {
    label: 'Review Aventura on Google',
    href: 'https://g.page/r/CQ39ZkbST-XnEBE/review',
    qr: '/images/review-aventura-qr.svg',
  },
};

export const faqs: { q: string; a: string; list?: string[]; link?: { href: string; label: string }; after?: string }[] = [
  {
    q: 'What time is check-in and check-out?',
    a: `Check-in is from ${site.checkIn} and check-out by ${site.checkOut}.`,
  },
  {
    q: 'Do the rooms have attached washrooms?',
    a: 'No. None of the pods, teepees or tents has an attached washroom. Common washrooms are shared by all guests, 40–50 metres from the cabins and tents, with hot water and health faucets. Most guests find a torch handy at night.',
  },
  {
    q: 'Is there a lot of walking or climbing?',
    a: 'Yes. Aventura is on a hillside, and the pods, teepees and tents are all up two levels of stairs. The washrooms are 40–50 metres from them. If anyone in your group finds stairs or walking hard, please call us before you book.',
  },
  {
    q: 'What is the drive in like?',
    a: 'We are tucked away off South Hobart Road, about 4 km from Ooty bus stand. The last stretch is narrow and rough, and there is a short uphill walk with luggage, so pack light where you can. Parking is free.',
  },
  {
    q: 'Do I need an e-pass to visit Ooty?',
    // [owner 1 Dec 2026] Kalhatti Ghat clause and High Court notice, wording as given
    a: 'Visitors driving into the Nilgiris need a Tamil Nadu e-pass. Apply before you travel:',
    link: { href: 'https://epass.tnega.org/', label: 'epass.tnega.org' },
    after: 'Travelling from Kerala or Karnataka to Ooty through the Kalhatti Ghats? You need to apply for a separate pass for the Kalhatti Ghats as well. Important notice, Nilgiris – Kalhatti Ghat Road: as per the Hon’ble High Court’s orders in W.P. No. 15120 of 2019, tourist vehicles going to Ooty by the Kalhatti Ghat Road are limited to 200 on weekdays and 500 on weekends, and only between 10:00 AM and 4:00 PM.',
  },
  {
    q: 'What should I bring?',
    a: 'A reusable water bottle, an umbrella, any medicines you need, warm clothes and covered shoes. Ooty nights are cold and the paths can be wet.',
  },
  {
    q: 'How do I pay?',
    a: paymentTerms,
  },
  {
    q: 'Do you offer group bookings?',
    a: `Yes. ${bulkOffer} Call or email reservations and we will set it up.`,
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
    a: 'Yes. Every Pod and Teepee sleeps two adults and one child under eight. A tent takes two adults at most; children are not recommended for camping, but are welcome if their parents or guardians take complete responsibility for them.',
  },
  {
    q: 'Is there Wi-Fi?',
    a: 'Free Wi-Fi is available at the café and reception. The cabins are a good place to switch off.',
  },
  {
    q: 'What is your cancellation policy?',
    // [owner 12 Dec 2026] new Cancellation & Rescheduling Policy (public/docs/aventura-cancellation-policy.pdf)
    a: 'It depends on the season and how early you cancel. Read the full',
    link: { href: cancellationPolicyPdf, label: 'Cancellation & Rescheduling Policy (PDF)' },
    list: [
      'Regular season: cancel 7 or more days before check-in for a full refund, less payment gateway charges. Cancel 3 to 6 days before and there is no refund, but you get a reschedule voucher of the same value, valid for 3 months. Less than 3 days before, or a no-show, is non-refundable, with no voucher.',
      'Peak season (20 December to 5 January, long weekends and festival dates): cancel 15 or more days before check-in for a full refund, less payment gateway charges. Cancel 7 to 14 days before and you get a reschedule voucher of the same value, valid for 3 months on non-peak dates only. Less than 7 days before, or a no-show, is non-refundable, with no voucher.',
      'Cancel in writing, by WhatsApp or email. The time we receive your message decides which of the above applies.',
      'Approved refunds go back to your original payment method within 7 to 10 working days.',
      'Leaving early or arriving late: unused nights and services are not refunded.',
    ],
  },
  {
    q: 'Can I change my dates?',
    a: 'Yes, once and free of charge, if you ask at least 7 days before check-in and the new dates are available. If the new dates cost more, you pay the difference; if they cost less, the difference is not refunded. Reschedule vouchers can be used once within 3 months, cannot be exchanged for cash, and depend on availability. If a voucher from an off-season booking is used in peak season, you pay the difference.',
  },
  {
    q: 'What if the weather is bad or the roads are closed?',
    a: 'Normal Ooty weather, including rain, fog and cold, is not a reason to cancel. If the authorities close the roads or issue an official advisory that stops you travelling to us, you can reschedule or take a voucher; please share proof where you can. If we ever have to cancel your booking ourselves, you choose a full refund or a free reschedule.',
  },
  {
    q: 'Is Aventura plastic-free?',
    a: 'We do not allow single-use plastic on site. Every guest gets a refillable bottle.',
  },
];

export const gallery: { src: string; alt: string; orientation: 'landscape' | 'portrait' }[] = [
  { src: "hills-dusk", alt: "Pastel pink and lilac sky streaked with clouds above dark hills at dawn or dusk", orientation: "portrait" },
  { src: "teepees-day", alt: "Four wooden A-frame cabins with timber steps and small path lights on a sunlit lawn", orientation: "landscape" },
  { src: "life-01", alt: "Night view of a row of grey round-ended pods with glowing oval doors along a lit path", orientation: "landscape" },
  { src: "mist-valley", alt: "Small yellow triangular tent on a grassy slope with misty hills and trees beyond", orientation: "portrait" },
  { src: "anma-interior", alt: "Anma cafe dining room with lit mountain wall, mural art and marble tables set for service", orientation: "landscape" },
  { src: "life-02", alt: "Small wooden A-frame cabin with a warm lit doorway standing among tall grass at dusk", orientation: "portrait" },
  { src: "teepees-night", alt: "Row of illuminated wooden A-frame cabins with lit doors and solar lamps along a dirt path at night", orientation: "landscape" },
  { src: "life-03", alt: "Anma cafe dining room with blue-lit mountain mural, zigzag cushions and cane chairs", orientation: "portrait" },
  { src: "life-04", alt: "Close daytime view of a wooden A-frame cabin with horizontal timber cladding and a glass gable", orientation: "portrait" },
  { src: "life-05", alt: "Night view of the lit cafe with glowing windows, picnic benches and a fire pit with a few distant guests", orientation: "landscape" },
  { src: "anma-dusk", alt: "Cafe building lit at dusk beside a stone fire pit and picnic benches on the lawn", orientation: "portrait" },
  { src: "camp-path-golden-hour", alt: "Gravel path with solar lanterns running down a grassy slope toward distant hills", orientation: "portrait" },
  { src: "anma-table-detail", alt: "Blue pot with a succulent on a marble cafe table, dining room soft-focus behind", orientation: "portrait" },
  { src: "life-06", alt: "Row of grey barrel-shaped pods with round windows beside a stepping-stone path under a cloudy dusk sky", orientation: "portrait" },
  { src: "hobbit-night", alt: "Night view up a lamp-lit stepping-stone path past a row of round-windowed pods", orientation: "portrait" },
];

export const moments = [
  { src: 'img-7053', label: 'Rainbow over the lawn' },
  { src: 'img-5536', label: 'Fire pit at dusk' },
  { src: 'img-6976', label: 'Wildflowers after rain' },
  { src: 'img-6957', label: 'Monsoon mornings' },
  { src: 'img-6188', label: 'The garden walk' },
];
