/* the Philippines — deterministic political simulation core.
   Same seed + same day count => same world. No rendering, no Math.random.
   1 real minute = 1 game hour. */
(function (root) {
'use strict';
const N = 128, DAY_MIN = 24, YEAR = 365, TERM = 6 * YEAR, CAMPAIGN = 90;
const EPOCH = Date.UTC(2026, 9, 2, 0, 0, 0); // game day 0, hour 0
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MLEN = [31,28,31,30,31,30,31,31,30,31,30,31];
const DISTRICTS = ['Metro Manila','Luzon','Visayas','Mindanao','Bicol'];
const DCENTER = [[59,44],[56,37],[80,78],[89,98],[76,53]]; // Manila, Central Luzon, Cebu, Bukidnon, Bicol
const PARTIES = {
  KBA: { name: 'Kapit-Bisig Alliance', color: '#e8772e', bloc: 'trapo' },
  UNA: { name: 'Unang Kapuluan', color: '#2f6fd6', bloc: 'trapo' },
  BL:  { name: 'Bagong Liwayway', color: '#1f9d55', bloc: 'reform' },
  IND: { name: 'Independent', color: '#8a8f98', bloc: 'ind' }
};
const CLANS = [
  { fam: 'Gahaman', party: 'KBA', greed: 0.85 }, { fam: 'Dela Plata', party: 'KBA', greed: 0.75 },
  { fam: 'Villaroyo', party: 'UNA', greed: 0.8 }, { fam: 'Tongco', party: 'UNA', greed: 0.7 }
];
const FIRST = ['Bong','Jun-Jun','Toto','Baby','Chito','Lito','Nene','Ditas','Marites','Popoy','Boyet','Dodong','Inday','Mylene','Rodel','Jojo','Cora','Tessie','Ramil','Weng','Nonoy','Pinky','Gelo','Bambi','Tonyo','Lorna','Edgar','Susan','Rey','Liza','Migs','Carmela','Ruben','Joy','Arnel','Rosalie','Dante','Grace','Paolo','Bea'];
const SUR = ['Santos','Reyes','Cruz','Bautista','Ocampo','Mendoza','Torres','Flores','Ramos','Valenzuela','Castillo','Rivera','Navarro','Salazar','Pascual','Domingo','Malonzo','Sarmiento','Lualhati','Magsino','Panganiban','Dimaculangan','Macalintal','Umali','Katigbak','Malabanan','Comia','Medina','Aguilar','Valdez'];
const FIRMS = ['Golden Dike Builders','Triple Sigaw Construction','JRC Bakal Corp.','Sta. Teresita Development','Kapuluan Megaworks','Bagyong Ready Builders'];
const FAKE_NAMES = ['Juan Turon','Maria Polvoron','Pedro Banana-Q','Lucia Kropek','Ramon Chicharon','Divina Piaya','Kiko Taho','Nena Bibingka','Celso Kikiam','Rosa Yema','Dindo Fishball','Amor Puto-Bumbong','Benny Barquillos','Carla Otap'];
const NGOS = ['Kalinga ng Bayan Foundation','Sagip Magsasaka Inc.','Bayanihan Para sa Lahat NGO','Tulong Agad Livelihood Assn.','Ginintuang Puso Cooperative'];

/* Sources: patterns the country's schemes are drawn from (all verified in research). */
const SOURCES = {
  yolanda: { t: 'COA: Yolanda relief goods spoiled and aid left unused (Inquirer)', u: 'https://newsinfo.inquirer.net/637302/coa-yolanda-aid-wasted-unused' },
  taal: { t: 'Taal Volcano eruption displaces over 26,000 families in Batangas (2020)', u: 'https://newsinfo.inquirer.net/1213821/over-26000-families-in-batangas-affected-by-taal-eruption' },
  epal: { t: 'Palace: aid and food packs must bear no names of officials (2020)', u: 'https://newsinfo.inquirer.net/1251674/palace-aid-food-packs-must-bear-no-names-of-govt-officials' },
  chico: { t: 'Ex-lawmaker raises alarm over "onerous" China loan for Chico River irrigation (Inquirer)', u: 'https://newsinfo.inquirer.net/1090608/ex-lawmaker-raises-alarm-over-onerous-china-loan' },
  debt: { t: 'Philippines ends 2025 with record ₱17.71 trillion debt (GMA News)', u: 'https://www.gmanetwork.com/news/money/economy/975224/ph-ends-2025-with-record-17-71-trillion-debt/story' },
  rpvara: { t: 'Will the Real Property Valuation Reform Act raise amilyar? (Manila Bulletin, 2024)', u: 'https://mb.com.ph/2024/6/13/will-real-property-valuation-reform-act-lead-to-increased-amilyar' },
  train: { t: 'PIDS: more Filipinos dragged into poverty by higher taxes under TRAIN', u: 'https://pids.gov.ph/details/more-filipinos-dragged-into-poverty-by-higher-taxes-under-train' },
  pantry: { t: 'Maginhawa community pantry continues despite red-tagging (2021)', u: 'https://newsinfo.inquirer.net/1421479/maginhawa-community-pantry-to-continue-despite-red-tagging-says-organizer' },
  typhoon: { t: 'Typhoon Kalmaegi floods trap survivors on roofs; dozens dead (Al Jazeera, Nov 2025)', u: 'https://www.aljazeera.com/news/2025/11/4/typhoon-kalmaegi-flooding-kills-more-than-40-in-the-philippines' },
  pressKill: { t: 'Radio journalist shot dead by motorcycle-riding gunmen (CPJ, July 2025)', u: 'https://cpj.org/2025/07/radio-journalist-erwin-labitad-segovia-shot-dead-in-the-philippines/' },
  hospital: { t: 'Public hospital ER at two to three times capacity (Philstar, 2025)', u: 'https://www.philstar.com/headlines/2025/03/28/2431761/critical-overcapacity-pgh-overwhelmed-patient-load-doubles-er' },
  incvote: { t: 'Iglesia ni Cristo and bloc voting in Philippine elections', u: 'https://en.wikipedia.org/wiki/Iglesia_ni_Cristo_and_Philippine_elections' },
  socorro: { t: 'Philippines "doomsday cult" accused of child abuse, forced marriage (Al Jazeera, 2023)', u: 'https://www.aljazeera.com/news/2023/9/19/philippines-doomsday-cult-accused-of-child-sex-abuse' },
  kojc: { t: 'Police siege and surrender at a Davao megachurch compound (2024)', u: 'https://en.wikipedia.org/wiki/Arrest_of_Apollo_Quiboloy' },
  faithbias: { t: 'PIDS: the bias against Muslims, a creeping perception (hiring and renting)', u: 'https://pids.gov.ph/details/development-research-news/the-bias-against-muslims-a-creeping-perception' },
  flood: { t: '2025 flood-control projects scandal (ghost projects, 10–25% kickbacks)', u: 'https://en.wikipedia.org/wiki/Flood_control_projects_scandal_in_the_Philippines' },
  discaya: { t: 'Contractors name lawmakers in kickback scheme (Sept 2025)', u: 'https://newsinfo.inquirer.net/2106503/discayas-name-solons-in-flood-control-mess' },
  pdaf: { t: 'Pork barrel (PDAF) scam via bogus NGOs', u: 'https://en.wikipedia.org/wiki/Pork_barrel_scam' },
  confi: { t: 'Confidential funds and food-named acknowledgment receipts', u: 'https://en.wikipedia.org/wiki/Sara_Duterte_confidential_funds_controversy' },
  pharmally: { t: 'Pandemic supply deals flagged by COA (2021)', u: 'https://www.rappler.com/newsbreak/iq/list-doh-suppliers-companies-flagged-by-coa-expensive-face-masks-shields/' },
  laptops: { t: 'COA flags ₱2.4B purchase of pricey, outdated teacher laptops', u: 'https://news.abs-cbn.com/news/08/05/22/deped-tags-ps-dbm-on-pricey-outdated-laptops' },
  philhealth: { t: 'Supreme Court voids transfer of PhilHealth reserve funds (2025)', u: 'https://www.gmanetwork.com/news/topstories/nation/968577/sc-orders-return-of-p60-b-excess-funds-back-to-philhealth/story' },
  pastillas: { t: '"Pastillas" bribery scheme at the Bureau of Immigration', u: 'https://www.philstar.com/headlines/2020/10/20/2051039/masterminds-behind-pastillas-scheme-pocketed-around-p40-billion-hontiveros-says' },
  pogo: { t: 'Questioned identity of a POGO-linked town mayor', u: 'https://en.wikipedia.org/wiki/Alice_Guo' },
  jueteng: { t: 'Plunder conviction over illegal-gambling protection money (2007)', u: 'https://en.wikipedia.org/wiki/Trial_of_Joseph_Estrada' },
  sugar: { t: 'Senate probe into favored sugar importers (2023)', u: 'https://newsinfo.inquirer.net/1732803/hontiveros-exposes-government-sponsored-sugar-smuggling' },
  fertilizer: { t: 'Fertilizer fund scam and other unresolved cases', u: 'https://rollingstonephilippines.com/state-of-affairs/philippine-politics/6-philippine-corruption-scandals/' },
  parking: { t: 'Allegedly overpriced ₱2.2B city parking building', u: 'https://newsinfo.inquirer.net/677236/ombudsman-set-to-start-probe-on-binay-makati-parking-building-overprice-case' },
  nbn: { t: 'Kickback-laden broadband deal and other scandals', u: 'https://newsinfo.inquirer.net/1014535/arroyo-survives-multimillion-peso-scandals' },
  votebuy: { t: 'EU observers: vote buying "endemic" in 2025 polls', u: 'https://mb.com.ph/2025/05/14/vote-buying-in-ph-is-endemic-well-entrenchedeu-observer' },
  dynasty: { t: 'PIDS: dynasties dominate 2025 elections', u: 'https://pids.gov.ph/details/news/in-the-news/zero-in-dynasties-plague-2025-philippine-elections' },
  march: { t: 'Trillion Peso March anti-corruption rallies (2025–26)', u: 'https://www.philstar.com/headlines/2025/09/22/2474562/trillion-peso-march-punish-corrupt' },
  bigfish: { t: 'Pork scam postmortem: big fish mostly getting away', u: 'https://newsinfo.inquirer.net/2132088/pork-scam-postmortem-big-fish-mostly-getting-away' },
  eo41: { t: 'Marcos halts "pass-through" fees on goods transport (EO 41, 2023)', u: 'https://philstar.com/headlines/2023/09/29/2299928/marcos-halts-pass-through-fees-goods-transport' },
  asf: { t: 'Misamis Oriental bans pork from Luzon, Visayas amid ASF (2019)', u: 'https://www.rappler.com/business/240031-misamis-oriental-bans-pork-from-luzon-visayas' },
  ferry: { t: 'MV Princess of the Stars sinks in Typhoon Frank (2008)', u: 'https://en.wikipedia.org/wiki/MV_Princess_of_the_Stars' },
  cabotage: { t: 'PIDS: high domestic shipping cost blamed on lack of competition', u: 'https://pids.gov.ph/details/high-shipping-cost-blamed-on-lack-of-competition-pids' },
  mandanas: { t: 'PIDS: LGUs to get windfall from the Mandanas-Garcia ruling', u: 'https://pids.gov.ph/details/lgus-to-get-windfall-thanks-to-mandanas-garcia-ruling' },
  smuggle: { t: 'Gov\'t asked: why still no rice smugglers charged? (2023)', u: 'https://newsinfo.inquirer.net/1835155/govt-asked-why-still-no-rice-smugglers-charged' },
  fdi: { t: 'Foreign direct investments sink to 5-year low amid flood control scandal (2025)', u: 'https://mb.com.ph/2025/12/10/foreign-direct-investments-sink-to-over-5-year-low-in-september-amid-flood-control-corruption-scandal' }
};

/* ---------- RNG & helpers ---------- */
function R(S) { S.r = (S.r + 0x6D2B79F5) | 0; let t = S.r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const ri = (S, a, b) => a + Math.floor(R(S) * (b - a + 1));
const pick = (S, a) => a[Math.floor(R(S) * a.length)];
const ch = (S, p) => R(S) < p;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const MSCALE = 7000, PPL = 300000, EVT = 1000; // ₱ millions per engine unit; people per agent; reported casualties per victim agent
function peso(u) { const m = u * MSCALE; return m >= 1e6 ? '₱' + (m / 1e6).toFixed(2) + 'T' : m >= 1000 ? '₱' + (m / 1000).toFixed(1) + 'B' : m >= 1 ? '₱' + m.toFixed(1) + 'M' : '₱' + Math.round(m * 1e6).toLocaleString('en-US'); }
function cal(day) { const y = Math.floor(day / YEAR) + 1; let d = ((day % YEAR) + YEAR) % YEAR, m = 0; while (d >= MLEN[m]) { d -= MLEN[m]; m++; } return { y, m, d: d + 1, doy: ((day % YEAR) + YEAR) % YEAR }; }
function fmt(day, hr) { const c = cal(day); return MONTHS[c.m] + ' ' + c.d + ', Year ' + c.y + (hr == null ? '' : ' · ' + String(hr).padStart(2, '0') + ':00'); }
const idx = (x, z) => z * N + x;

/* ---------- Map: the Philippine archipelago (engine 10) ----------
   Islands are hand-traced lon/lat polygons projected onto the grid (8 tiles per degree), so the map
   uses only + - * / and comparisons: every browser builds the same tiles. Tile types:
   0 countryside · 1 road · 2 river · 3 farmland · 4 plaza · 5 lot · 6 highland · 7 dike · 8 bridge · 9 sea or lake · 10 pier */
const GX = lon => (lon - 116.9) * 8 + 25, GZ = lat => (19.8 - lat) * 8 + 3;
const LON = x => (x - 25) / 8 + 116.9, LAT = z => 19.8 - (z - 3) / 8;
const ISLES = {
  luzon: [[120.57,18.55],[120.95,18.65],[121.5,18.62],[121.95,18.3],[122.25,18.52],[122.35,17.9],[122.2,17.25],[122.45,17.0],[122.25,16.4],[121.65,15.85],[121.45,15.35],[121.65,14.75],[121.6,14.45],[121.95,14.15],[122.35,13.95],[122.65,14.2],[123.0,14.1],[123.35,13.95],[123.9,13.85],[124.05,13.55],[123.8,13.15],[124.1,12.95],[124.15,12.55],[123.85,12.6],[123.65,12.95],[123.2,13.25],[122.75,13.45],[122.5,13.2],[122.3,13.55],[121.9,13.75],[121.6,13.88],[121.3,13.65],[121.05,13.7],[120.85,13.68],[120.62,13.85],[120.6,14.1],[120.75,14.38],[120.95,14.5],[120.98,14.65],[120.85,14.8],[120.6,14.82],[120.55,14.6],[120.5,14.42],[120.35,14.6],[120.25,14.85],[120.05,15.3],[119.8,15.85],[119.9,16.4],[120.2,16.1],[120.35,16.08],[120.4,16.5],[120.45,17.3],[120.38,17.6],[120.5,18.0],[120.55,18.2]],
  mindoro: [[120.4,13.5],[121.0,13.55],[121.55,13.15],[121.45,12.6],[121.25,12.25],[120.85,12.25],[120.6,12.6],[120.35,13.2]],
  palawan: [[119.55,11.4],[119.85,10.75],[119.2,10.05],[118.8,9.6],[118.1,8.9],[117.4,8.35],[117.15,8.45],[117.9,9.25],[118.5,9.95],[119.25,10.7],[119.3,11.3]],
  masbate: [[123.15,12.45],[123.75,12.45],[124.05,12.15],[123.85,11.95],[123.45,12.05],[123.15,12.2]],
  samar: [[124.25,12.6],[125.0,12.6],[125.5,12.25],[125.75,11.3],[125.6,11.0],[125.1,11.2],[124.9,11.5],[124.55,11.85],[124.3,12.2]],
  leyte: [[124.35,11.6],[124.95,11.4],[125.05,10.4],[125.25,10.05],[125.0,9.95],[124.75,10.05],[124.75,10.45],[124.35,10.95],[124.3,11.35]],
  panay: [[121.9,11.95],[122.65,11.65],[123.15,11.35],[122.7,10.7],[122.5,10.6],[122.1,10.4],[121.95,10.45],[121.85,11.3]],
  negros: [[123.0,10.95],[123.55,10.75],[123.3,10.1],[123.25,9.6],[123.15,9.05],[122.85,9.35],[122.45,9.9],[122.4,10.45],[122.9,10.6]],
  cebu: [[124.05,11.3],[124.1,10.6],[123.95,10.25],[123.7,9.65],[123.35,9.4],[123.55,10.2],[123.85,10.95]],
  bohol: [[123.8,10.1],[124.55,10.15],[124.6,9.65],[124.1,9.55],[123.8,9.65]],
  mindanao: [[123.42,8.66],[123.8,8.55],[123.85,8.15],[124.23,8.23],[124.65,8.5],[125.0,9.0],[125.5,9.0],[125.5,9.8],[126.1,9.25],[126.4,8.5],[126.6,7.3],[126.2,6.3],[125.95,7.0],[125.7,7.35],[125.6,6.9],[125.45,6.0],[125.4,5.6],[125.1,6.05],[124.5,6.0],[124.2,6.5],[124.2,7.2],[123.95,7.6],[123.45,7.8],[122.95,7.45],[122.4,7.4],[122.05,6.9],[121.95,7.15],[122.15,7.8],[122.85,8.15]]
};
const GROUPS = ['Luzon', 'Visayas', 'Mindanao'];
const GN = g => g === 1 ? 'the Visayas' : GROUPS[g];
const DGROUP = [0, 0, 1, 2, 0]; // district → island group (Metro Manila, Luzon, Visayas, Mindanao, Bicol)
const LAKES = [[121.27, 14.36, 0.15, 0.1], [121.0, 14.03, 0.07, 0.06]]; // Laguna de Bay, Taal Lake (lon, lat, radii)
const PLAINS = [[120.45, 14.85, 121.25, 15.75], [121.45, 16.4, 121.95, 18.25], [124.3, 6.5, 125.0, 7.4], [125.4, 7.8, 125.85, 9.0], [122.3, 10.55, 122.9, 11.3], [122.8, 9.9, 123.1, 10.9], [124.8, 7.6, 125.4, 8.4], [120.9, 13.8, 121.5, 14.15]];
// [name, province, lon, lat, urban radius, has port]
const LGUS = [
  ['Manila', 'Metro Manila', 120.98, 14.6, 7, 1], ['Quezon City', 'Metro Manila', 121.06, 14.69, 3, 0], ['Malolos', 'Bulacan', 120.81, 14.86, 3, 0], ['Antipolo', 'Rizal', 121.2, 14.6, 2, 0],
  ['Dasmariñas', 'Cavite', 120.94, 14.3, 3, 0], ['Calamba', 'Laguna', 121.17, 14.2, 2, 0], ['San Fernando', 'Pampanga', 120.69, 15.05, 3, 0],
  ['Batangas City', 'Batangas', 121.06, 13.77, 2, 1], ['Lipa', 'Batangas', 121.22, 13.93, 2, 0], ['Lucena', 'Quezon', 121.62, 13.93, 2, 1], ['Cabanatuan', 'Nueva Ecija', 120.97, 15.49, 3, 0],
  ['Dagupan', 'Pangasinan', 120.34, 16.05, 3, 1], ['Baguio', 'Benguet', 120.6, 16.41, 2, 0], ['Vigan', 'Ilocos Sur', 120.42, 17.57, 2, 1], ['Laoag', 'Ilocos Norte', 120.6, 18.18, 2, 0],
  ['Tuguegarao', 'Cagayan', 121.73, 17.61, 2, 0], ['Santiago', 'Isabela', 121.55, 16.69, 2, 0], ['Calapan', 'Oriental Mindoro', 121.18, 13.38, 2, 1], ['Puerto Princesa', 'Palawan', 118.74, 9.78, 2, 1],
  ['Naga', 'Camarines Sur', 123.19, 13.62, 3, 0], ['Legazpi', 'Albay', 123.74, 13.15, 3, 1], ['Daet', 'Camarines Norte', 122.95, 14.08, 2, 0], ['Sorsogon City', 'Sorsogon', 123.98, 12.85, 2, 1], ['Masbate City', 'Masbate', 123.6, 12.33, 2, 1],
  ['Iloilo City', 'Iloilo', 122.56, 10.74, 3, 1], ['Roxas', 'Capiz', 122.75, 11.55, 2, 1], ['Bacolod', 'Negros Occidental', 122.97, 10.66, 3, 1], ['Dumaguete', 'Negros Oriental', 123.28, 9.34, 2, 1],
  ['Cebu City', 'Cebu', 123.88, 10.33, 4, 1], ['Tagbilaran', 'Bohol', 123.9, 9.68, 2, 1], ['Tacloban', 'Leyte', 124.97, 11.22, 3, 1], ['Ormoc', 'Leyte', 124.62, 11.0, 2, 1], ['Catbalogan', 'Samar', 124.9, 11.78, 2, 1],
  ['Cagayan de Oro', 'Misamis Oriental', 124.65, 8.45, 3, 1], ['Iligan', 'Lanao del Norte', 124.25, 8.2, 2, 1], ['Marawi', 'Lanao del Sur', 124.3, 7.98, 2, 0], ['Butuan', 'Agusan del Norte', 125.53, 8.93, 2, 1],
  ['Surigao City', 'Surigao del Norte', 125.48, 9.72, 2, 1], ['Malaybalay', 'Bukidnon', 125.12, 8.15, 2, 0], ['Davao City', 'Davao del Sur', 125.58, 7.1, 4, 1], ['General Santos', 'South Cotabato', 125.15, 6.15, 3, 1],
  ['Cotabato City', 'Maguindanao', 124.27, 7.22, 2, 1], ['Pagadian', 'Zamboanga del Sur', 123.45, 7.85, 2, 1], ['Dipolog', 'Zamboanga del Norte', 123.36, 8.55, 2, 1], ['Zamboanga City', 'Zamboanga', 122.1, 6.98, 3, 1]];
const HIGHWAYS = [['Laoag', 'Vigan', 'Dagupan', 'San Fernando', 'Malolos', 'Manila'], ['Tuguegarao', 'Santiago', 'Cabanatuan', 'San Fernando'], ['Baguio', 'Dagupan'], ['Manila', 'Quezon City', 'Antipolo'], ['Manila', 'Dasmariñas', 'Lipa', 'Batangas City'], ['Quezon City', 'Calamba', 'Lipa'], ['Calamba', 'Lucena', 'Daet', 'Naga', 'Legazpi', 'Sorsogon City'],
  ['Catbalogan', 'Tacloban', 'Ormoc'], ['Roxas', 'Iloilo City'], ['Bacolod', 'Dumaguete'], ['Dipolog', 'Pagadian', 'Zamboanga City'], ['Surigao City', 'Butuan', 'Cagayan de Oro', 'Iligan', 'Marawi', 'Cotabato City', 'General Santos', 'Davao City', 'Malaybalay', 'Cagayan de Oro'], ['Iligan', 'Pagadian']];
const RIVER = [[123.42, 13.33], [123.3, 13.48], [123.19, 13.6], [123.08, 13.72], [123.0, 13.84]]; // Bicol River, Naga to San Miguel Bay
const TAAL = [Math.floor(GX(121.0)), Math.floor(GZ(14.03))];
// Shipping routes between ports: [from, to, sea waypoints (lon, lat), kind]
const ROUTES = [
  ['Manila', 'Cebu City', [[120.55, 14.5], [120.45, 13.95], [120.9, 13.62], [121.7, 13.2], [122.5, 12.75], [123.05, 11.75], [123.7, 11.15], [124.1, 10.4]], 'cargo'],
  ['Batangas City', 'Calapan', [[121.08, 13.6]], 'roro'],
  ['Sorsogon City', 'Catbalogan', [[124.15, 12.7], [124.25, 12.62], [124.6, 12.1]], 'roro'],
  ['Manila', 'Iloilo City', [[120.55, 14.5], [120.45, 13.95], [120.9, 13.62], [121.7, 12.9], [122.3, 12.0], [122.95, 11.3], [122.75, 10.75]], 'cargo'],
  ['Iloilo City', 'Bacolod', [[122.75, 10.68]], 'roro'],
  ['Cebu City', 'Tagbilaran', [[123.95, 10.0]], 'roro'],
  ['Cebu City', 'Ormoc', [[124.15, 10.6], [124.45, 10.9]], 'roro'],
  ['Cebu City', 'Cagayan de Oro', [[124.0, 10.0], [124.4, 9.3], [124.6, 8.7]], 'cargo'],
  ['Dumaguete', 'Dipolog', [[123.3, 9.0]], 'roro'],
  ['Tacloban', 'Surigao City', [[125.1, 10.9], [125.35, 10.0]], 'roro'],
  ['Manila', 'Davao City', [[120.55, 14.5], [120.45, 13.95], [120.9, 13.62], [121.7, 13.2], [122.5, 12.75], [123.4, 11.5], [124.25, 10.3], [125.4, 9.5], [126.3, 9.9], [126.85, 8.5], [126.85, 6.6], [126.2, 6.1], [125.75, 6.75]], 'cargo'],
  ['Manila', 'Puerto Princesa', [[120.55, 14.5], [120.2, 13.8], [119.9, 12.5], [119.9, 10.8], [119.0, 9.9]], 'cargo'],
  ['Zamboanga City', 'Cebu City', [[122.3, 7.2], [122.8, 8.3], [123.3, 8.95], [123.6, 9.55]], 'cargo'],
  ['General Santos', 'Manila', [[125.15, 5.9], [126.2, 6.1], [126.85, 6.6], [126.85, 8.5], [126.3, 9.9], [125.4, 9.5], [124.25, 10.3], [123.4, 11.5], [122.5, 12.75], [121.7, 13.2], [120.9, 13.62], [120.45, 13.95], [120.55, 14.5]], 'cargo']];
function inPoly(px, pz, poly) { let ins = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const xi = GX(poly[i][0]), zi = GZ(poly[i][1]), xj = GX(poly[j][0]), zj = GZ(poly[j][1]); if ((zi > pz) !== (zj > pz) && px < (xj - xi) * (pz - zi) / (zj - zi) + xi) ins = !ins; } return ins; }
function landDistrict(isle, lon, lat) {
  if (isle === 'luzon') return lon >= 120.4 && lon <= 121.75 && lat >= 14.12 && lat <= 15.3 ? 0 : // "Metro Manila" here is the Mega Manila belt: NCR, Bulacan, Pampanga, Rizal, Cavite, Laguna
    lon >= 122.55 && lat < 14.35 ? 4 : 1;
  if (isle === 'masbate') return 4; if (isle === 'mindoro' || isle === 'palawan') return 1; if (isle === 'mindanao') return 3; return 2;
}
function bfs(seeds, pass) { // multi-source breadth-first distance on the grid
  const dist = new Array(N * N).fill(-1), src = new Array(N * N).fill(-1), q = [];
  for (const [i, s] of seeds) { dist[i] = 0; src[i] = s; q.push(i); }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % N, z = (i - x) / N;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue; const j = nz * N + nx; if (dist[j] >= 0 || !pass(j)) continue; dist[j] = dist[i] + 1; src[j] = src[i]; q.push(j); } }
  return { dist, src };
}
function walk(x0, z0, x1, z1, f) { let x = x0, z = z0; f(x, z); while (x !== x1 || z !== z1) { const dx = x1 - x, dz = z1 - z; if (Math.abs(dx) * 1.0001 >= Math.abs(dz)) x += Math.sign(dx); else z += Math.sign(dz); f(x, z); } }
function buildMap(S) {
  const T = new Array(N * N).fill(9), E = new Array(N * N).fill(0), D = new Array(N * N).fill(-1), I = new Array(N * N).fill('');
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const i = idx(x, z), px = x + 0.5, pz = z + 0.5, lon = LON(px), lat = LAT(pz);
    for (const k in ISLES) if (inPoly(px, pz, ISLES[k])) { I[i] = k; break; }
    if (!I[i]) continue;
    D[i] = landDistrict(I[i], lon, lat); T[i] = 0;
    for (const [lo, la, rx, rz] of LAKES) { const u = (lon - lo) / rx, v = (lat - la) / rz; if (u * u + v * v < 1) T[i] = 9; }
  }
  // highlands: distance from the coast; plains stay low and become farmland
  const cd = bfs([...Array(N * N).keys()].filter(i => T[i] === 9).map(i => [i, 0]), j => T[j] !== 9).dist;
  for (let i = 0; i < N * N; i++) if (T[i] === 0) {
    const lon = LON(i % N + 0.5), lat = LAT(Math.floor(i / N) + 0.5);
    const plain = PLAINS.some(([a, b, c, d]) => lon >= a && lon <= c && lat >= b && lat <= d);
    if (plain) T[i] = 3; else if (cd[i] >= 4) { T[i] = 6; E[i] = Math.min(3, cd[i] - 3); }
  }
  S.T = T; S.E = E; S.D = D; S.b = {};
  // towns and cities: a street grid, lots, and a ring of farmland
  S.lgu = [];
  const nearLand = (x, z) => { let best = -1, bd = 1e9; for (let i = 0; i < N * N; i++) if (I[i] && T[i] !== 9) { const dx = i % N - x, dz = Math.floor(i / N) - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } } return best; };
  LGUS.forEach(([name, prov, lon, lat, r, port], k) => {
    let cx = Math.floor(GX(lon)), cz = Math.floor(GZ(lat)); if (T[idx(cx, cz)] === 9) { const j = nearLand(cx, cz); cx = j % N; cz = Math.floor(j / N); }
    for (let z = cz - r - 2; z <= cz + r + 2; z++) for (let x = cx - r - 2; x <= cx + r + 2; x++) {
      if (x < 0 || z < 0 || x >= N || z >= N) continue; const i = idx(x, z); if (T[i] === 9) continue;
      const ring = Math.max(Math.abs(x - cx), Math.abs(z - cz));
      if (ring <= r) { const sp = r >= 4 ? 5 : 4; T[i] = (x - cx) % sp === 0 || (z - cz) % sp === 0 ? 1 : 5; if (name !== 'Baguio') E[i] = 0; }
      else if (T[i] === 0 || (T[i] === 6 && E[i] <= 1)) { T[i] = 3; E[i] = 0; }
    }
    S.lgu.push({ id: k, name, prov, d: D[idx(cx, cz)], x: cx, z: cz, r, port: !!port, pier: -1, hall: -1 });
  });
  const byName = n => S.lgu.find(l => l.name === n);
  // Bicol River and its dikes
  const rv = []; for (let k = 0; k < RIVER.length - 1; k++) walk(Math.floor(GX(RIVER[k][0])), Math.floor(GZ(RIVER[k][1])), Math.floor(GX(RIVER[k + 1][0])), Math.floor(GZ(RIVER[k + 1][1])), (x, z) => { const i = idx(x, z); if (T[i] !== 9 && !rv.includes(i)) { rv.push(i); T[i] = 2; } });
  const dk = []; for (const i of rv) for (const o of [1, -1, N, -N]) { const j = i + o; if (T[j] !== 2 && T[j] !== 9 && !dk.includes(j)) dk.push(j); }
  S.dikes = []; const seg = Math.ceil(dk.length / 8);
  for (let s = 0; s < 8 && s * seg < dk.length; s++) { if (!dk.slice(s * seg, s * seg + seg).length) continue; const tiles = dk.slice(s * seg, s * seg + seg); S.dikes.push({ id: S.dikes.length, tiles, q: 0.35 + R(S) * 0.3, ghost: false, sch: null, z0: Math.floor(tiles[0] / N) }); }
  for (const d of S.dikes) for (const t of d.tiles) T[t] = 7;
  // highways link the towns of each island; bridges where they cross the river
  for (const chain of HIGHWAYS) for (let k = 0; k < chain.length - 1; k++) { const a = byName(chain[k]), b = byName(chain[k + 1]);
    walk(a.x, a.z, b.x, b.z, (x, z) => { const i = idx(x, z); if (T[i] === 2) T[i] = 8; else if (T[i] === 0 || T[i] === 3 || T[i] === 6 || T[i] === 7) { if (T[i] === 7) for (const d of S.dikes) d.tiles = d.tiles.filter(t => t !== i); T[i] = 1; E[i] = Math.min(E[i], 1); } }); }
  // piers: the sea tile nearest each port town
  for (const l of S.lgu) if (l.port) { let best = -1, bd = 1e9; for (let z = l.z - 6; z <= l.z + 6; z++) for (let x = l.x - 6; x <= l.x + 6; x++) { if (x < 1 || z < 1 || x >= N - 1 || z >= N - 1) continue; const i = idx(x, z); if (T[i] !== 9 || D[i] >= 0 && I[i]) continue; if (![1, -1, N, -N].some(o => T[i + o] !== 9 && T[i + o] !== 10)) continue; const d = (x - l.x) * (x - l.x) + (z - l.z) * (z - l.z); if (d < bd) { bd = d; best = i; } } if (best >= 0) { T[best] = 10; l.pier = best; } }
  // sea and lake tiles belong to the nearest district (for news locations)
  const near = bfs([...Array(N * N).keys()].filter(i => D[i] >= 0).map(i => [i, D[i]]), () => true).src;
  for (let i = 0; i < N * N; i++) if (D[i] < 0) D[i] = near[i];
  // national landmarks: Malacañang, the courts and EDSA in Metro Manila; Carbon Market in Cebu City
  const place = (k, x, z, w, d, extra) => { const i = idx(x, z); for (let a = 0; a < w; a++) for (let c = 0; c < d; c++) { const j = idx(x + a, z + c); T[j] = 5; E[j] = 0; } S.b[i] = Object.assign({ k, w, d, st: 'ok' }, extra || {}); for (let a = 0; a < w; a++) for (let c = 0; c < d; c++) if (a || c) S.b[idx(x + a, z + c)] = { k: 'part', of: i }; return i; };
  const fits = (x, z, w, d, dist) => { for (let a = -1; a <= w; a++) for (let c = -1; c <= d; c++) { const j = idx(x + a, z + c), inner = a >= 0 && c >= 0 && a < w && c < d; if (S.b[j] || (inner && (T[j] === 9 || T[j] === 10 || T[j] === 2 || T[j] === 7 || T[j] === 4 || D[j] !== dist))) return false; } return true; };
  const spot = (l, w, d) => { for (let rad = 0; rad < 16; rad++) for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== rad) continue; const x = l.x + dx, z = l.z + dz; if (fits(x, z, w, d, l.d)) return [x, z]; } return [l.x, l.z]; };
  const mnl = byName('Manila'), qc = byName('Quezon City'), cebu = byName('Cebu City');
  const P4 = spot(mnl, 3, 3); for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) { T[idx(P4[0] + a, P4[1] + c)] = 4; E[idx(P4[0] + a, P4[1] + c)] = 0; }
  const at = (l, k, w, d) => { const [x, z] = spot(l, w, d); return place(k, x, z, w, d); };
  S.civic = { plaza: idx(P4[0] + 1, P4[1] + 1), hall: at(mnl, 'hall', 3, 2), church: at(mnl, 'church', 2, 3), school: at(mnl, 'school', 2, 2), clinic: at(mnl, 'clinic', 2, 2), court: at(qc, 'court', 2, 2), market: at(cebu, 'market', 3, 2) };
  { const p = mnl.pier, cand = [1, -1, N, -N].map(o => p + o).filter(j => T[j] !== 9 && T[j] !== 10 && !S.b[j]); const j = cand.length ? cand[0] : at(mnl, 'port', 1, 1); if (cand.length) { T[j] = 5; S.b[j] = { k: 'port', w: 1, d: 1, st: 'ok' }; } S.civic.port = j; }
  for (const l of S.lgu) { const [x, z] = spot(l, 1, 1); l.hall = place('mhall', x, z, 1, 1, { lgu: l.id }); }
  // homes: densest in the cities, thinner in the provinces
  for (let i = 0; i < N * N; i++) {
    if (T[i] !== 5 || S.b[i]) continue; const d = D[i], dens = [0.45, 0.62, 0.66, 0.6, 0.8][d];
    if (ch(S, dens)) S.b[i] = { k: 'house', v: d === 0 ? 2 : d === 4 || d === 3 ? (ch(S, 0.7) ? 0 : 1) : (ch(S, 0.5) ? 1 : 0), w: 1, d: 1, st: 'ok', c: ri(S, 0, 5) };
  }
  S.mapVer = 1;
}
function emptyLot(S, d, pred) {
  const c = []; for (let i = 0; i < N * N; i++) if (S.T[i] === 5 && !S.b[i] && S.D[i] === d && (!pred || pred(i))) c.push(i);
  return c.length ? pick(S, c) : -1;
}
const locOf = i => [i % N, Math.floor(i / N)];

/* ---------- People ---------- */
let uid = 0;
function mkPol(S, o) {
  const p = Object.assign({ id: S.nid++, first: pick(S, FIRST), fam: pick(S, SUR), party: 'IND', role: null, status: 'free',
    greed: 0.2 + R(S) * 0.4, honesty: R(S) * 0.5, charisma: 0.3 + R(S) * 0.6, fear: 0.1, wealth: 2 + R(S) * 8, declared: 0,
    terms: 0, mayorTerms: 0, cases: 0, known: 0, mansion: -1, born: S.day, reform: false, clan: null, age: 32 + Math.floor(R(S) * 30), parent: null, kids: 0, everOffice: false }, o || {});
  p.declared = p.wealth; S.pols.push(p); return p;
}
const pname = p => p.first + ' ' + p.fam;
const ptitle = p => ({ mayor: 'President ', vm: 'Vice President ', coun: 'Senator ', eng: 'Public Works Secretary ', treas: 'Budget Secretary ' }[p.role] || '') + pname(p);
function clanPol(S, clan, o) {
  const heir = S.pols.find(p => p.clan === clan.fam && p.status === 'free' && p.heir && !p.role && p.age >= 25 && !p.used);
  if (heir) { heir.used = true; return heir; }
  return mkPol(S, Object.assign({ fam: clan.fam, party: clan.party, clan: clan.fam, greed: cl(clan.greed + (R(S) - 0.5) * 0.3), honesty: R(S) * 0.25, charisma: 0.5 + R(S) * 0.45, wealth: 20 + R(S) * 40 }, o)); }
function reformer(S) {
  const h = S.pols.find(p => p.status === 'free' && p.reform && p.heir && !p.used && p.age >= 25); if (h) { h.used = true; return h; }
  const ci = S.cit.find(c => c.grudge != null && c.age >= 25 && c.age < 60 && !c.ran);
  if (ci && ch(S, 0.6)) { ci.ran = true; const p = mkPol(S, { first: ci.first, fam: ci.fam, party: 'BL', reform: true, greed: 0.05, honesty: 0.85, charisma: 0.6 + R(S) * 0.35, wealth: 1, age: ci.age, legacyOf: ci.pname });
    news(S, 'ELECTION', 3, `${ci.first} ${ci.fam}, child of ${ci.pname}, enters politics`, `"My parent was killed for speaking up. I will finish the work," ${ci.first} told supporters in ${DISTRICTS[ci.d]}.`, { loc: DCENTER[ci.d] }); return p; }
  return mkPol(S, { party: 'BL', reform: true, greed: 0.05 + R(S) * 0.2, honesty: 0.6 + R(S) * 0.4, charisma: 0.35 + R(S) * 0.5, wealth: 1 + R(S) * 4 }); }
const inOffice = S => S.pols.filter(p => p.role && p.status === 'office');
const byRole = (S, r) => S.pols.find(p => p.role === r && p.status === 'office');
const bloc = p => p.reform || (p.party === 'IND' && p.greed < 0.4) ? 'reform' : 'trapo';

function mkCitizens(S) {
  S.cit = [];
  for (let k = 0; k < 360; k++) {
    const d = pick(S, [0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4]);
    const cls = d === 0 ? 2 : d === 4 || d === 3 ? 0 : (ch(S, 0.5) ? 1 : 0);
    S.cit.push({ id: S.nid++, first: pick(S, FIRST), fam: pick(S, SUR), age: ri(S, 0, 78), gen: 0, pname: null, grudge: null, job: k < 6 ? 'press' : null, d, cls, anger: 0.15 + R(S) * 0.15, trust: 0.45 + R(S) * 0.2, mem: 0,
      aware: cl([0.25, 0.5, 0.75][cls] + (R(S) - 0.5) * 0.4), buy: cl([0.7, 0.35, 0.1][cls] + (R(S) - 0.5) * 0.3),
      th: cl(0.45 + R(S) * 0.5), act: ch(S, 0.06), loyal: ch(S, 0.25) ? pick(S, CLANS).fam : null, bought: null, home: -1, eff: 0.5 });
  }
  S.perHouse = S.cit.length / houseCount(S);
}

/* ---------- News ---------- */
function news(S, cat, imp, h, b, o) {
  o = o || {};
  const n = { id: S.nid++, day: S.day, hr: o.hr != null ? o.hr : ri(S, 6, 21), cat, imp, h, b, loc: o.loc != null ? o.loc : null, src: o.src || null };
  S.news.push(n); if (imp >= 4) S.chron.push(n.id);
  if (S.news.length > 6000) S.news.splice(0, 1000);
  return n;
}
function shock(S, sev, d) { // a public revelation hits citizens through media reach
  for (const c of S.cit) { const reach = c.aware * (0.55 + S.press * 0.6); const hit = 0.8 * sev * reach * (d == null || c.d === d ? 1 : 0.6) * (0.6 + R(S) * 0.8); c.anger = cl(c.anger + hit); c.mem = cl(c.mem + hit * 0.8); c.trust = cl(c.trust - hit * 0.6); }
}

/* ---------- Schemes ---------- */
const SCHEMES = [
  { k: 'ghost_dike', role: ['mayor', 'eng', 'coun'], w: 3, src: 'flood' },
  { k: 'insertion', role: ['coun', 'vm'], w: 2, src: 'discaya' },
  { k: 'pork_ngo', role: ['coun', 'vm', 'mayor'], w: 1.5, src: 'pdaf' },
  { k: 'confi', role: ['mayor', 'vm'], w: 1.4, src: 'confi' },
  { k: 'ppe', role: ['mayor', 'treas'], w: 6, src: 'pharmally', need: S => S.outbreak > 0 },
  { k: 'laptops', role: ['mayor', 'treas', 'coun'], w: 0.8, src: 'laptops' },
  { k: 'healthfund', role: ['mayor', 'treas'], w: 0.5, src: 'philhealth', need: S => S.healthFund > 60 },
  { k: 'pastillas', role: ['mayor', 'vm'], w: 0.7, src: 'pastillas', need: S => !S.flags.pastillas },
  { k: 'jueteng', role: ['mayor', 'vm', 'coun'], w: 0.8, src: 'jueteng', need: S => !S.flags.jueteng },
  { k: 'cartel', role: ['mayor', 'coun'], w: 0.6, src: 'sugar', need: S => S.cartel <= 0 },
  { k: 'fertilizer', role: ['mayor', 'coun'], w: 4, src: 'fertilizer', need: S => (TERM - S.day % TERM) < 300 },
  { k: 'parking', role: ['mayor'], w: 0.4, src: 'parking', need: S => !S.flags.parking },
  { k: 'broadband', role: ['mayor', 'treas'], w: 0.4, src: 'nbn', need: S => !S.flags.broadband },
  { k: 'permit', role: ['mayor', 'vm', 'eng'], w: 2.2, src: 'fdi', need: S => S.inv && S.inv.some(i => i.st !== 'gone') }
];
function firm(S) { return pick(S, FIRMS); }
/* ---------- Self-learning agents (tabular reinforcement learning, Q-learning style) ----------
   Each clan (or independent official) keeps a playbook: a learned value for every scheme type,
   plus a "boldness" score. Rewards: money that stays hidden pays off; exposure and jail punish.
   Heirs who continue a legacy inherit the playbook; heirs who break with it start clean.
   Citizens learn a belief that protest works (eff), from what happened the last time they marched. */
/* A small neural network, written from scratch: no library, plain + and * only, so every browser
   computes the same numbers and every visitor sees the same lessons.
   Politicians: one network per family (12 inputs -> 10 hidden -> 14 outputs, one per scheme type).
   Inputs describe the situation: impunity, audit, press, Ombudsman, police, protest size, election
   nearness, own fear and scandals, services, outbreak, who controls the Senate. Outputs estimate how
   well each scheme will pay off right now. Trained online by gradient descent on what really happened.
   Citizens: one shared "street" network (7 -> 6 -> 1) predicting whether a march would win anything. */
const SKEYS = ['ghost_dike', 'insertion', 'pork_ngo', 'confi', 'ppe', 'laptops', 'healthfund', 'pastillas', 'jueteng', 'cartel', 'fertilizer', 'parking', 'broadband', 'permit'];
const NLR = 0.06;
const ssgn = a => a / (1 + (a < 0 ? -a : a));             // softsign activation
const dssgn = a => { const d = 1 + (a < 0 ? -a : a); return 1 / (d * d); };
function irand(seed) { let x = seed >>> 0; return () => { x = (Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; x ^= x >>> 12; return (x >>> 0) / 4294967296; }; }
function mkNet(nin, nh, nout, seed) {
  const r = irand(seed), w = n => Array.from({ length: n }, () => (r() - 0.5) * 0.6);
  return { nin, nh, nout, W1: w(nin * nh), b1: w(nh).map(v => v * 0.2), W2: w(nh * nout).map(v => v * 0.5), b2: new Array(nout).fill(0) };
}
function fwd(n, x) {
  const a = new Array(n.nh), h = new Array(n.nh), o = new Array(n.nout);
  for (let j = 0; j < n.nh; j++) { let s = n.b1[j]; for (let i = 0; i < n.nin; i++) s += n.W1[j * n.nin + i] * x[i]; a[j] = s; h[j] = ssgn(s); }
  for (let k = 0; k < n.nout; k++) { let s = n.b2[k]; for (let j = 0; j < n.nh; j++) s += n.W2[k * n.nh + j] * h[j]; o[k] = s; }
  return { a, h, o };
}
function train(n, x, k, target) {
  const f = fwd(n, x), err = cl(target - f.o[k], -2, 2);
  for (let j = 0; j < n.nh; j++) {
    const g = err * n.W2[k * n.nh + j] * dssgn(f.a[j]);
    n.W2[k * n.nh + j] += NLR * err * f.h[j];
    n.b1[j] += NLR * g; for (let i = 0; i < n.nin; i++) n.W1[j * n.nin + i] += NLR * g * x[i];
  }
  n.b2[k] += NLR * err; return err;
}
const SCHEME_NAME = { ghost_dike: 'ghost flood walls', insertion: 'budget insertions', pork_ngo: 'pork through fake NGOs', confi: 'confidential funds', ppe: 'overpriced outbreak supplies', laptops: 'overpriced laptops', healthfund: 'health-fund raids', pastillas: 'airport bribes', jueteng: 'jueteng protection', cartel: 'import cartels', fertilizer: 'fertilizer kickbacks', parking: 'overpriced buildings', broadband: 'broadband deals', permit: 'permit extortion' };
function polX(S, p) {
  const toVote = (TERM - S.day % TERM) / TERM;
  return [S.impunity, S.audit, S.press, S.ombud, S.police, S.protest.share, 1 - toVote, p ? p.fear : 0.1, p ? cl(p.known / 4) : 0, S.services, S.outbreak > 0 ? 1 : 0, councilControl(S) === 'reform' ? 1 : 0];
}
function boldness(S, p) { const q = qvals(S, p); let m = -9; for (const s of SCHEMES) if (s.role.includes(p.role) && (!s.need || s.need(S))) m = Math.max(m, q[SKEYS.indexOf(s.k)]); return m < -8 ? 1 : cl(1 + 0.5 * m, 0.35, 1.8); }
function brainKey(p) { return p.clan || ('p' + p.id); }
function brain(S, p) {
  const k = brainKey(p); let b = S.lrn[k];
  if (!b) b = S.lrn[k] = { n: 0, bold: 0 };
  if (!b.net) { // new mind, or a lookup table from engine 3: distill the table into the network
    b.net = mkNet(12, 10, SKEYS.length, (S.seed ^ (p.id * 2654435761)) >>> 0);
    if (b.q) { const x = polX(S, p); for (let it = 0; it < 40; it++) for (const sk in b.q) train(b.net, x, SKEYS.indexOf(sk), b.q[sk]); delete b.q; }
  }
  return b;
}
function qvals(S, p, x) { return fwd(brain(S, p).net, x || polX(S, p)).o; }
function learn(S, p, k, r, x) {
  if (!p) return; const b = brain(S, p);
  if (!k && p.lastSch) { k = p.lastSch.k; x = p.lastSch.x; }
  if (k && SKEYS.indexOf(k) >= 0) { train(b.net, x || polX(S, p), SKEYS.indexOf(k), cl(r, -3, 3)); b.tried = b.tried || {}; b.tried[k] = 1; }
  b.bold = cl(b.bold + 0.125 * (cl(r, -2, 2) - b.bold), -1.5, 1.5); b.n++;
}
function streetX(S) { const m = byRole(S, 'mayor'); return [S.police, S.press, m && bloc(m) === 'reform' ? 1 : 0, S.protest.share, S.impunity, cl((S.day - S.uprisingDay) / 3650), S.audit]; }
function street(S) { if (!S.street) { S.street = mkNet(7, 6, 1, (S.seed ^ 0x51ee7) >>> 0); S.street.b2[0] = 0.5; } return S.street; } // starts undecided: 50%
function citLearn(S, r, who) { train(street(S), streetX(S), 0, r); for (const c of S.cit) if (!who || who(c)) c.eff = cl(c.eff + 0.3 * (r - c.eff)); }
function startScheme(S, p) {
  const opts = SCHEMES.filter(s => s.role.includes(p.role) && (!s.need || s.need(S)));
  if (!opts.length) return;
  const x = polX(S, p), q = qvals(S, p, x), wt = o => o.w * cl(1 + q[SKEYS.indexOf(o.k)], 0.08, 3);
  let tot = opts.reduce((a, s) => a + wt(s), 0), r = R(S) * tot, s = opts[0];
  for (const o of opts) { r -= wt(o); if (r <= 0) { s = o; break; } }
  const kick = cl(0.10 + S.impunity * 0.3 + (R(S) - 0.5) * 0.06, 0.08, 0.45);
  const allies = inOffice(S).filter(q => q !== p && bloc(q) === 'trapo' && q.greed > 0.45 && ch(S, 0.5)).slice(0, 2);
  p.lastSch = { k: s.k, x }; const sc = { id: S.nid++, x, k: s.k, src: s.src, who: [p.id].concat(allies.map(a => a.id)), firm: firm(S), day: S.day, amt: 0, take: 0, found: false, sloppy: 1, loc: null, d: null, extra: {} };
  const hall = locOf(S.civic.hall);
  switch (s.k) {
    case 'ghost_dike': {
      const dk = pick(S, S.dikes); const ghost = ch(S, 0.2 + S.impunity * 0.55);
      sc.amt = 25 + R(S) * 90; sc.take = sc.amt * (ghost ? 0.85 : kick); sc.d = 4; sc.extra = { dike: dk.id, ghost };
      dk.sch = sc.id; dk.ghost = ghost; dk.q = ghost ? Math.max(0.05, dk.q - 0.15) : cl(dk.q + 0.12); dk.reported = cl(dk.q + 0.5);
      const t = dk.tiles[Math.floor(dk.tiles.length / 2)]; sc.loc = locOf(t); dk.sign = true; S.mapVer++;
      news(S, 'TOWN', 2, `${sc.firm} wins ${peso(sc.amt)} flood-control program on the Bicol River`, `The Department of Public Works awarded ${sc.firm} contracts to "rehabilitate and raise" hundreds of riverbank segments across Bicol. A signboard bearing ${ptitle(p)}'s name and face went up the same week. "Bicol will never flood again," the signboard promises.`, { loc: sc.loc });
      break; }
    case 'insertion': {
      const d = pick(S, [1, 2, 4]); const lot = emptyLot(S, d); sc.amt = 15 + R(S) * 45; sc.take = sc.amt * kick; sc.d = d; sc.sloppy = 0.9;
      if (lot >= 0) { const ghost = ch(S, S.impunity * 0.5); S.b[lot] = { k: ghost ? 'sign' : 'shed', w: 1, d: 1, st: 'ok', sch: sc.id, label: ghost ? 'MULTI-PURPOSE BLDG · COMPLETED' : 'WAITING SHED' }; sc.loc = locOf(lot); sc.extra.ghost = ghost; S.mapVer++; }
      news(S, 'BUDGET', 1, `Senate approves ${peso(sc.amt)} in "district projects" during bicameral-style budget huddle`, `Line items for a multi-purpose building and waiting sheds in ${DISTRICTS[d]} appeared in the final budget, though they were absent from the version debated in public. ${ptitle(p)} said the insertions were "for the people."`, { loc: sc.loc });
      break; }
    case 'pork_ngo': {
      const ngo = pick(S, NGOS); sc.amt = 8 + R(S) * 30; sc.take = sc.amt * 0.7; sc.extra.ngo = ngo; sc.sloppy = 1.3; sc.loc = hall;
      news(S, 'BUDGET', 1, `${ptitle(p)} channels ${peso(sc.amt)} discretionary fund to "${ngo}"`, `The release was made under the senator's development assistance allocation for "livelihood kits and seedlings" for farmers in Mindanao. The foundation's listed office is a residential address.`, { loc: locOf(S.lgu.find(l => l.name === 'Cagayan de Oro').hall) });
      break; }
    case 'confi': {
      sc.amt = 10 + R(S) * 25; sc.take = sc.amt * 0.75; sc.sloppy = 2.2; sc.loc = hall; sc.extra.days = ri(S, 9, 14);
      sc.extra.names = [pick(S, FAKE_NAMES), pick(S, FAKE_NAMES), pick(S, FAKE_NAMES)];
      news(S, 'BUDGET', 2, `${ptitle(p)}'s office spends ${peso(sc.amt)} confidential fund in ${sc.extra.days} days`, `The office liquidated the entire confidential and intelligence allocation within ${sc.extra.days} days of release, citing "peace-and-order operations." Details are classified, the office said.`, { loc: hall });
      break; }
    case 'ppe': {
      sc.amt = 40 + R(S) * 80; sc.take = sc.amt * (0.3 + S.impunity * 0.3); sc.sloppy = 1.6; sc.loc = locOf(S.civic.clinic);
      sc.extra.shell = pick(S, ['Pharmawell Trading', 'MediKapuluan Supplies', 'Quickcure Ventures']);
      news(S, 'HEALTH', 2, `Government buys ${peso(sc.amt)} in outbreak supplies from ${sc.extra.shell}`, `The emergency purchase of masks, shields and test kits was awarded without bidding to ${sc.extra.shell}, a company incorporated four months ago with a paid-up capital of ₱625,000.`, { loc: sc.loc });
      break; }
    case 'laptops': {
      sc.amt = 18 + R(S) * 22; sc.take = sc.amt * (kick + 0.1); sc.sloppy = 1.4; sc.loc = locOf(S.civic.school);
      news(S, 'SCHOOLS', 1, `${peso(sc.amt)} laptop package delivered to public school teachers`, `Each unit cost the country ₱58,300, roughly ₱23,000 above the school division's own estimate. Teachers report the machines take four minutes to open a spreadsheet.`, { loc: sc.loc });
      break; }
    case 'healthfund': {
      sc.amt = Math.min(S.healthFund * 0.6, 60 + R(S) * 60); S.healthFund -= sc.amt; sc.take = sc.amt * 0.35; sc.sloppy = 0.7; sc.loc = locOf(S.civic.clinic);
      S.services = cl(S.services - 0.06);
      news(S, 'HEALTH', 3, `${peso(sc.amt)} "idle" health insurance reserve moved to country's unprogrammed fund`, `${ptitle(p)} called the reserve "lazy money." Clinic staff say patient benefits were frozen the following week. Where the realigned money went is not itemised.`, { loc: sc.loc });
      break; }
    case 'pastillas': {
      S.flags.pastillas = 1; sc.amt = 12 + R(S) * 20; sc.take = sc.amt; sc.sloppy = 0.8; sc.loc = locOf(S.civic.port); sc.extra.ongoing = true;
      news(S, 'TOWN', 1, `Ferry checkpoint at Cebu pier reports record "smooth arrivals"`, `Passenger processing time at the river ferry checkpoint has dropped to under a minute for certain foreign arrivals, the port office said. Locals still wait in line for an hour.`, { loc: sc.loc });
      break; }
    case 'jueteng': {
      S.flags.jueteng = 1; sc.amt = 15 + R(S) * 25; sc.take = sc.amt; sc.sloppy = 0.9; sc.loc = locOf(S.lgu.find(l => l.name === 'Cebu City').hall); sc.extra.ongoing = true;
      news(S, 'TOWN', 1, `Illegal numbers game "Swerte ng Bayan" draws openly in the Visayas`, `Bet collectors walk the market with tally sheets twice a day. Police say they have "no reports." A collector told the Herald a share goes "upstairs, every Friday."`, { loc: sc.loc });
      break; }
    case 'cartel': {
      S.cartel = 150; sc.amt = 20 + R(S) * 30; sc.take = sc.amt; sc.sloppy = 1.1; sc.loc = locOf(S.civic.market);
      sc.extra.traders = ['Kapuluan Countertrade', 'Golden Grain Mktg.', 'Sucre Ventures'];
      news(S, 'MARKET', 2, `Rice and sugar prices jump 30% after import allocation goes to three traders`, `An undated memo from the country's agriculture department gave exclusive import allocations to ${sc.extra.traders.join(', ')}. Market vendors report panic buying.`, { loc: sc.loc });
      break; }
    case 'fertilizer': {
      sc.amt = 10 + R(S) * 20; sc.take = sc.amt * 0.9; sc.sloppy = 1; sc.loc = locOf(S.lgu.find(l => l.name === 'Cagayan de Oro').hall); sc.extra.campaign = true; p.wealth += sc.amt * 0.5;
      news(S, 'FARMS', 1, `${peso(sc.amt)} farm input fund released months before election`, `The fertilizer and seedling fund was released in one tranche to barangay "coordinators." Farmers in Mindanao say they received campaign shirts instead.`, { loc: sc.loc });
      break; }
    case 'parking': {
      S.flags.parking = 1; const lot = emptyLot(S, 1) >= 0 ? emptyLot(S, 1) : emptyLot(S, 2); sc.amt = 120 + R(S) * 100; sc.take = sc.amt * 0.45; sc.sloppy = 0.9;
      if (lot >= 0) { S.b[lot] = { k: 'tower', w: 1, d: 1, st: 'build', sch: sc.id, prog: 0 }; sc.loc = locOf(lot); S.mapVer++; }
      news(S, 'TOWN', 2, `Construction begins on ${peso(sc.amt)} Malacañang annex and parking building`, `${ptitle(p)} said the 11-storey annex will "bring the Philippines into the future." Engineers note similar buildings elsewhere cost about a third as much.`, { loc: sc.loc });
      break; }
    case 'broadband': {
      S.flags.broadband = 1; sc.amt = 60 + R(S) * 60; sc.take = sc.amt * 0.4; sc.sloppy = 1; sc.loc = hall;
      news(S, 'TECH', 1, `Government signs ${peso(sc.amt)} "Kapuluan Wired" broadband deal with foreign supplier`, `The contract was signed over golf. Several bidders say they were not told the bidding had opened.`, { loc: hall });
      break; }
    case 'permit': {
      const iv = pick(S, S.inv.filter(i => i.st !== 'gone')); iv.squeezed++; sc.amt = 6 + R(S) * 18; sc.take = sc.amt; sc.sloppy = 0.9; sc.loc = locOf(iv.lot); sc.extra.inv = iv.name; S.treasury += sc.amt;
      news(S, 'ECONOMY', 1, `${iv.name}'s building permit "still under evaluation" after ${ri(S, 5, 14)} months`, `The company says it has submitted every requirement twice. A consultant recommended by the president's office offered to "expedite" the papers.`, { loc: sc.loc });
      if (iv.squeezed >= 3 && ch(S, 0.4)) investorLeave(S, iv, 'squeeze');
      break; }
  }
  S.treasury -= sc.amt; S.leakYear += sc.take; S.stolen += sc.take; S.stolenTerm += sc.take;
  const shares = sc.who.length; for (const id of sc.who) { const q = S.pols[idxPol(S, id)]; if (q) q.wealth += sc.take / shares; }
  S.schemes.push(sc);
  if (s.k === 'cartel') for (const c of S.cit) if (c.cls === 0) c.anger = cl(c.anger + 0.05);
}
function idxPol(S, id) { if (!S._pi || S._pi.n !== S.pols.length) { S._pi = { n: S.pols.length, m: new Map() }; S.pols.forEach((p, i) => S._pi.m.set(p.id, i)); } return S._pi.m.get(id); }
const pol = (S, id) => S.pols[idxPol(S, id)];

/* ---------- Exposure & justice ---------- */
const EXPOSE = {
  ghost_dike: (S, sc, a) => [`GHOST DIKE: ${peso(sc.amt)} Bicol flood wall "completed" on paper only`, `Herald reporters walked the riverbank where ${sc.firm} certified a finished flood wall. There is a signboard. There is no wall. ${a} signed the certificate of completion. Kickback demands on such projects run from 10% to as high as 40%, contractors have told investigators.`],
  ghost_dike_real: (S, sc, a) => [`Substandard: ${peso(sc.amt)} Bicol dike cracks within months`, `Core samples show the wall used half the specified steel. ${sc.firm} says the river "was stronger than expected." ${a} approved the payment.`],
  insertion: (S, sc, a) => [`Budget insertions traced to ${a}'s favored contractor`, `Documents show the ${peso(sc.amt)} in district projects went to ${sc.firm}, whose owners hosted ${a}'s birthday party. ${sc.extra.ghost ? 'The "completed" multi-purpose building is an empty lot with a sign.' : ''}`],
  pork_ngo: (S, sc, a) => [`"${sc.extra.ngo}" is a fake foundation, auditors find`, `The NGO that received ${peso(sc.amt)} from ${a}'s discretionary fund has no members, no office and no seedlings. Its signatories include two people who died before it was incorporated.`],
  confi: (S, sc, a) => [`Auditors: confidential fund receipts signed by "${sc.extra.names[0]}" and "${sc.extra.names[1]}"`, `The Commission on Audit says acknowledgment receipts used to liquidate ${a}'s ${peso(sc.amt)} confidential fund bear names with no birth, marriage or death records — including "${sc.extra.names[2]}". No official receipts were submitted.`],
  ppe: (S, sc, a) => [`${sc.extra.shell} overpriced outbreak supplies; some shields relabelled`, `A former warehouse employee testified that expiry dates were changed. ${a} insists the prices were "the cheapest at the time."`],
  laptops: (S, sc, a) => [`COA flags ${peso(sc.amt)} pricey, outdated teacher laptops`, `Auditors say the units use obsolete processors and cost far above market. Hundreds of teachers were "deprived of the benefits," the report says. ${a} blames the procurement service.`],
  healthfund: (S, sc, a) => [`Where did the health fund go? Court asked to void ${peso(sc.amt)} transfer`, `Health advocates sued, arguing reserve premiums belong to members. Part of the realigned money paid for road projects under ${a}'s allies.`],
  pastillas: (S, sc, a) => [`"Pastillas" bribes at the ferry checkpoint: cash rolled in paper like milk candy`, `A whistleblower says arriving foreign workers paid ₱10,000 each, rolled in bond paper, to skip inspection. Proceeds allegedly went to ${a}.`],
  jueteng: (S, sc, a) => [`Bet collector's ledger names ${a} as "protector" of Swerte ng Bayan`, `The notebook records weekly envelopes for "the big boss" over many months. ${a} said the handwriting "isn't even neat enough to be mine."`],
  cartel: (S, sc, a) => [`"Smoking gun" memo: import cartel tied to ${a}`, `The undated allocation memo was signed without the full Senate's approval. The three traders' combined windfall is estimated at ${peso(sc.amt)}.`],
  fertilizer: (S, sc, a) => [`Farm fund financed ${a}'s campaign, witness says`, `A provincial coordinator says the ${peso(sc.amt)} fertilizer fund bought campaign shirts, rally sound systems and "snacks for leaders."`],
  parking: (S, sc, a) => [`Audit: ${peso(sc.amt)} annex building overpriced, bidding rigged`, `A special audit found the same contractor won all phases. ${a} signed the awards and fund releases.`],
  permit: (S, sc, a) => [`${sc.extra.inv} executives: ${a}'s office demanded ${peso(sc.amt)} in "facilitation fees"`, `Leaked messages show payments routed through a consultant's firm in exchange for permits, tax holidays and the closure of a competing water source. The company's AI compliance system flagged the transfers and reported them abroad.`],
  broadband: (S, sc, a) => [`Witness: "Moderate your greed," ${a} told supplier over broadband deal`, `A losing bidder says he was offered a cut to withdraw. The deal price includes an alleged ${peso(sc.take)} in "commissions."`]
};
const DENIALS = ['"I have never seen those receipts," {n} told reporters.', '"This is pure politics. The election is coming," said {n}.', '{n}\'s lawyer said the documents were "fabricated by the opposition."', '"Ask the contractor. I only signed," said {n}.', '{n} declined to comment, citing "a pending medical procedure."', '"The project exists. It is just not visible from the road," {n} said.', '{n} said the money was spent "for the people, and the people know it."'];

function expose(S, sc, how) {
  if (sc.found) return; sc.found = true; sc.foundDay = S.day;
  const accused = sc.who.map(id => pol(S, id)).filter(Boolean);
  const a = accused[0] ? ptitle(accused[0]) : 'officials';
  const key = sc.k === 'ghost_dike' && !sc.extra.ghost ? 'ghost_dike_real' : sc.k;
  const [h, b] = EXPOSE[key](S, sc, a);
  const via = { audit: 'The findings come from the Commission on Audit.', press: 'The story was first reported by the Herald.', flood: 'The revelation came as floodwaters receded.', witness: 'The information came from a contractor-turned-witness.', rival: 'Documents were leaked by a rival camp.', lifestyle: 'A lifestyle check flagged unexplained wealth.' }[how] || '';
  const sev = cl(0.08 + sc.amt / 600 + (sc.k === 'confi' ? 0.05 : 0), 0.06, 0.32);
  news(S, 'EXPOSÉ', sev > 0.15 ? 5 : 4, h, b + ' ' + via + ' ' + pick(S, DENIALS).replace('{n}', accused[0] ? pname(accused[0]) : 'The president'), { loc: sc.loc, src: sc.src });
  shock(S, sev, sc.d);
  for (const q of accused) { q.known++; q.cases++; learn(S, q, sc.k, -0.3 - S.ombud, sc.x); }
  if (sc.extra.ongoing) { if (sc.k === 'pastillas') S.flags.pastillas = 0; if (sc.k === 'jueteng') S.flags.jueteng = 0; sc.extra.ongoing = false; }
  if (sc.k === 'ghost_dike') { const dk = S.dikes[sc.extra.dike]; dk.exposed = true; S.mapVer++; }
  S.cases.push({ id: S.nid++, sc: sc.id, who: sc.who.slice(), stage: 'exposed', next: S.day + ri(S, 4, 20), firm: sc.firm });
  // a firm whose project is exposed may turn witness
  if (ch(S, 0.25 + S.press * 0.2)) S.witness.push({ firm: sc.firm, day: S.day + ri(S, 15, 60) });
}
function councilControl(S) { const c = inOffice(S).filter(p => ['coun', 'vm'].includes(p.role)); const r = c.filter(p => bloc(p) === 'reform').length; return r * 2 > c.length ? 'reform' : 'trapo'; }
function stepCases(S) {
  for (const cs of S.cases) {
    if (cs.stage === 'closed' || S.day < cs.next) continue;
    const accused = cs.who.map(id => pol(S, id)).filter(Boolean); const p = accused[0]; if (!p) { cs.stage = 'closed'; continue; }
    const sc = S.schemes.find(s => s.id === cs.sc);
    if (cs.stage === 'exposed') {
      const allied = councilControl(S) === bloc(p) && p.status === 'office';
      if (allied && ch(S, 0.55)) {
        news(S, 'INQUIRY', 2, `Senate inquiry into ${pname(p)} adjourned "until further notice"`, `The Senate blue ribbon committee, dominated by ${pname(p)}'s allies, suspended hearings after one session. Two members walked out.`, { loc: locOf(S.civic.hall) });
        S.impunity = cl(S.impunity + 0.015); cs.stage = 'ombud'; cs.next = S.day + ri(S, 60, 200);
      } else {
        news(S, 'INQUIRY', 3, `Live-streamed hearing: ${ptitle(p)} grilled over ${peso(sc ? sc.amt : 10)} deal`, `${pname(p)} answered "I cannot recall" 41 times. A contractor's employee broke down on the stand. The panel recommended charges for graft and malversation.`, { loc: locOf(S.civic.hall), src: 'march' });
        shock(S, 0.05); cs.stage = 'ombud'; cs.next = S.day + ri(S, 40, 140);
      }
    } else if (cs.stage === 'ombud') {
      if (ch(S, 0.22 + S.ombud * 0.6)) {
        news(S, 'COURT', 3, `Ombudsman files graft charges against ${pname(p)}${accused.length > 1 ? ' and ' + (accused.length - 1) + ' others' : ''}`, `The anti-graft court will hear the case. ${p.status === 'office' && ch(S, 0.4) ? pname(p) + ' was placed under preventive suspension.' : 'Lawyers for the accused filed a motion to quash within the hour.'}`, { loc: locOf(S.civic.hall), src: 'flood' });
        if (p.status === 'office' && ch(S, 0.35)) suspend(S, p);
        cs.stage = 'trial'; cs.next = S.day + ri(S, 220, 1100);
        S.impunity = cl(S.impunity - 0.015);
      } else {
        news(S, 'COURT', 2, `Complaint against ${pname(p)} dismissed for "lack of probable cause"`, `The dismissal came ${Math.round((S.day - (sc ? sc.foundDay : S.day)) / 30)} months after the exposé. Complainants plan to appeal.`, { src: 'bigfish' });
        S.impunity = cl(S.impunity + 0.02); cs.stage = 'closed';
      }
    } else if (cs.stage === 'trial') {
      const small = ['eng', 'treas'].includes(p.role);
      const pc = cl(0.12 + S.ombud * 0.45 * (small ? 1.4 : 0.85) - Math.min(0.12, p.wealth / 1500) + (S.reformDrive || 0) * 0.15, 0.04, 0.85);
      if (ch(S, pc)) {
        const rec = sc ? sc.take * (0.1 + R(S) * 0.3) : 0; S.recovered += rec; S.treasury += rec; p.wealth = Math.max(0, p.wealth - rec * 1.2);
        news(S, 'COURT', 5, `GUILTY: ${pname(p)} convicted of ${sc ? 'plunder' : 'murder'}, sentenced to life`, `The anti-graft court ordered ${peso(rec)} returned to the country. ${pname(p)} called it "a political verdict" and will appeal. Protesters outside cheered.`, { loc: locOf(S.civic.hall), src: 'jueteng' });
        jail(S, p); for (const q of inOffice(S)) q.fear = cl(q.fear + 0.22);
        S.impunity = cl(S.impunity - 0.12); for (const c of S.cit) { c.trust = cl(c.trust + 0.05); c.anger = cl(c.anger - 0.06); }
        for (const o of accused.slice(1)) if (ch(S, 0.4)) jail(S, o);
      } else {
        const why = pick(S, ['for insufficient evidence', 'after the case was dismissed for "inordinate delay"', 'after a key witness recanted', 'on a technicality over the chain of custody of documents']);
        news(S, 'COURT', 4, `${pname(p)} acquitted ${why}`, `The ruling came years after the exposé. ${pname(p)} thanked God, the court, and "my loyal supporters." Lower-level staff in the same case remain in detention.`, { loc: locOf(S.civic.hall), src: 'bigfish' });
        S.impunity = cl(S.impunity + 0.03); shock(S, 0.04);
        if (p.status === 'susp') p.status = 'office';
      }
      cs.stage = 'closed';
    }
  }
  for (let i = S.witness.length - 1; i >= 0; i--) {
    const w = S.witness[i]; if (S.day < w.day) continue; S.witness.splice(i, 1);
    const hid = S.schemes.filter(s => !s.found && s.firm === w.firm);
    const names = [...new Set(hid.flatMap(s => s.who))].map(id => pol(S, id)).filter(Boolean).slice(0, 4).map(pname);
    news(S, 'EXPOSÉ', 5, `${w.firm} owners turn witness, name ${names.length || 'several'} officials in kickback ledger`, `In a sworn affidavit, the contractor couple say "SOP" cuts of 10 to 25 percent were collected in cash at a restaurant near EDSA. ${names.length ? 'Named: ' + names.join(', ') + '.' : ''} All named officials deny the claims.`, { loc: locOf(S.civic.hall), src: 'discaya' });
    for (const s of hid) if (ch(S, 0.7)) expose(S, s, 'witness');
  }
}
function suspend(S, p) { p.status = 'susp'; if (p.role === 'mayor') { const vm = byRole(S, 'vm'); if (vm) news(S, 'TOWN', 2, `${pname(vm)} sworn in as acting president`, `${pname(vm)} takes over while ${pname(p)} serves a 90-day preventive suspension.`, { loc: locOf(S.civic.hall) }); } S.susp.push({ id: p.id, until: S.day + 90 }); }
function jail(S, p) { learn(S, p, null, -2); const r = p.role; p.status = 'jail'; p.role = null; succeed(S, r, p); S.mapVer++; }
function succeed(S, role, gone) {
  if (role === 'mayor') { const vm = byRole(S, 'vm'); if (vm) { vm.role = 'mayor'; news(S, 'TOWN', 3, `${pname(vm)} becomes President of the Philippines`, `${pname(vm)} took the oath on the Malacañang steps after ${pname(gone)} left office.`, { loc: locOf(S.civic.hall) }); succeed(S, 'vm', vm); } }
  else if (role === 'vm') { const cs = inOffice(S).filter(p => p.role === 'coun').sort((a, b) => b.charisma - a.charisma); if (cs[0]) { cs[0].role = 'vm'; succeed(S, 'coun', cs[0]); } }
  else if (role === 'coun') { const nx = S.waitlist.shift(); const q = nx != null ? pol(S, nx) : null; if (q && q.status === 'free') { q.role = 'coun'; q.status = 'office'; } }
  else if (role === 'eng' || role === 'treas') appoint(S, role);
}
function appoint(S, role) {
  const m = byRole(S, 'mayor'); let p;
  if (m && bloc(m) === 'trapo' && ch(S, 0.6)) p = mkPol(S, { fam: m.fam, clan: m.clan, party: m.party, greed: 0.5 + R(S) * 0.4 });
  else p = mkPol(S, { greed: m && bloc(m) === 'reform' ? 0.1 + R(S) * 0.3 : 0.3 + R(S) * 0.5, honesty: R(S) });
  p.role = role; p.status = 'office'; p.everOffice = true; return p;
}

/* ---------- Elections ---------- */
function eligible(p) { return p.status === 'free' || p.status === 'office' || p.status === 'susp'; }
function fileCandidacies(S) {
  const C = { mayor: [], vm: [], coun: [] };
  const off = inOffice(S).concat(S.pols.filter(p => p.status === 'susp'));
  const anger = avg(S.cit, 'anger'), mem = avg(S.cit, 'mem');
  // dynasties field their people; term-limited presidents send relatives (seat-warmers)
  for (const clan of CLANS) {
    const mine = off.filter(p => p.clan === clan.fam);
    const m = mine.find(p => p.role === 'mayor');
    if (m) { if (m.mayorTerms >= 1 || m.status === 'susp') { const rel = clanPol(S, clan, { first: pick(S, FIRST) }); C.mayor.push(rel); m.role = null; m.status = 'free'; m.wasMayor = true; C.vm.push(m); rel.seatWarmer = m.id; } else C.mayor.push(m); }
    for (const p of mine.filter(q => q.role === 'vm' || q.role === 'coun')) { if (p.role === 'vm' && !C.mayor.some(q => q.clan === clan.fam) && ch(S, 0.7)) C.mayor.push(p); else if (p.role === 'vm') C.vm.push(p); else C.coun.push(p); }
    if (!C.mayor.some(q => q.clan === clan.fam) && ch(S, 0.35)) C.mayor.push(clanPol(S, clan));
    const nC = ri(S, 1, 2) - mine.filter(q => q.role === 'coun').length; for (let k = 0; k < nC; k++) C.coun.push(clanPol(S, clan, { greed: cl(clan.greed - 0.15 + R(S) * 0.3) }));
  }
  for (const p of off.filter(q => !q.clan && ['coun', 'vm', 'mayor'].includes(q.role))) { if (p.role === 'mayor' && p.mayorTerms < 1) C.mayor.push(p); else if (p.role === 'vm') (ch(S, 0.5) ? C.mayor : C.vm).push(p); else if (p.role !== 'mayor') C.coun.push(p); }
  // reformists rise with public anger
  const reformPull = cl(0.15 + anger * 1.4 + mem * 0.8 + (S.uprisingDay > S.day - 900 ? 0.4 : 0));
  if (ch(S, reformPull)) C.mayor.push(reformer(S)); if (ch(S, reformPull * 0.8)) C.vm.push(reformer(S));
  const nr = Math.round(reformPull * 4 + R(S)); for (let k = 0; k < nr; k++) C.coun.push(reformer(S));
  if (ch(S, 0.4)) { const celeb = mkPol(S, { party: 'IND', charisma: 0.9, greed: R(S), honesty: R(S) * 0.6, wealth: 30, celeb: true }); C.coun.push(celeb); }
  for (let k = 0; k < 2; k++) C.coun.push(mkPol(S, { party: 'IND' }));
  if (!S.flags.mystery && S.term >= 2 && ch(S, 0.35)) { // mystery candidate (identity pattern)
    const m = mkPol(S, { first: 'Celestina', fam: 'Yu-Marangal', party: 'IND', charisma: 0.85, greed: 0.9, honesty: 0, wealth: 300, mystery: true });
    S.flags.mystery = m.id; C.mayor.push(m);
    const lot = emptyLot(S, 4) >= 0 ? emptyLot(S, 4) : emptyLot(S, 2); if (lot >= 0) { S.b[lot] = { k: 'hub', w: 1, d: 1, st: 'ok', own: m.id }; S.mapVer++; m.hub = lot; }
    news(S, 'ELECTION', 3, `Newcomer ${pname(m)} files for president, promises "Bayan Muna Lagi"`, `The wealthy businesswoman owns a large "offshore services" compound in ${DISTRICTS[S.D[lot] || 4]}. She says she grew up on a farm in Mindanao, though no classmates or neighbors remember her.`, { loc: lot >= 0 ? locOf(lot) : null, src: 'pogo' });
  }
  for (const k in C) C[k] = [...new Set(C[k])];
  if (C.mayor.length < 2) C.mayor.push(reformer(S));
  if (C.vm.length < 2) C.vm.push(ch(S, 0.5) ? reformer(S) : clanPol(S, pick(S, CLANS)));
  S.cands = { mayor: C.mayor.map(p => p.id), vm: C.vm.map(p => p.id), coun: C.coun.map(p => p.id) };
  const mList = C.mayor.map(p => pname(p) + ' (' + p.party + ')').join(', ');
  news(S, 'ELECTION', 4, `Campaign season opens: ${C.mayor.length} file for president`, `Candidates for president: ${mList}. ${C.coun.length} people are running for six Senate seats. ${C.mayor.concat(C.vm, C.coun).filter(p => p.clan).length} candidates belong to political families. Tarpaulins went up overnight.`, { loc: locOf(S.civic.hall), src: 'dynasty' });
  S.campaign = true; S.mapVer++;
}
function avg(a, k) { let s = 0; for (const o of a) s += o[k]; return s / a.length; }
function voteBuying(S) {
  const all = [...S.cands.mayor, ...S.cands.vm, ...S.cands.coun].map(id => pol(S, id));
  let total = 0, buyers = 0;
  for (const p of all) {
    if (bloc(p) !== 'trapo' || p.greed < 0.45 || !ch(S, 0.85)) continue;
    const spend = p.wealth * (0.12 + R(S) * 0.12); p.wealth -= spend; total += spend; buyers++;
    let reach = Math.floor(spend / 0.15);
    for (let k = 0; k < reach && k < 200; k++) { const c = pick(S, S.cit); if (!c.bought || ch(S, 0.5)) c.bought = p.id; }
  }
  faithEndorse(S);
  const inc = byRole(S, 'mayor');
  if (inc && bloc(inc) === 'trapo') { const ay = 20 + R(S) * 20; S.treasury -= ay; for (const c of S.cit) if (c.cls < 2 && ch(S, 0.5)) c.ayuda = inc.clan || inc.id; news(S, 'ELECTION', 2, `${peso(ay)} in "ayuda" handed out in envelopes printed with ${pname(inc)}'s face`, `Government relief funds were distributed by barangay coordinators wearing campaign shirts. Recipients were asked to show their voter IDs.`, { loc: locOf(S.civic.plaza), src: 'votebuy' }); }
  if (buyers) news(S, 'ELECTION', 3, `Poll watchers: vote buying "endemic" — up to ${peso(total)} changed hands`, `Bantay Balota volunteers documented envelopes of ₱1,000 to ₱3,000 distributed house to house in Bicol and Mindanao, and e-wallet transfers to first-time voters.`, { loc: DCENTER[4], src: 'votebuy' });
}
function score(S, c, p) {
  const scand = Math.min(1.6, p.known * 0.4 + (p.status === 'susp' ? 0.4 : 0));
  let u = 0.9 * p.charisma + (p.role ? 0.35 : 0) + (p.clan ? 0.25 : 0) + (c.loyal && c.loyal === p.clan ? 0.9 : 0)
    + (c.bought === p.id ? 0.35 + c.buy * 1.3 : 0) + (c.ayuda && (c.ayuda === p.clan || c.ayuda === p.id) ? 0.35 * (1 - c.aware) : 0)
    - c.aware * (0.4 + c.mem * 0.9 + c.anger * 0.6) * scand
    + (p.reform ? c.anger * c.aware * 0.9 + (1 - c.trust) * 0.45 + (S.uprisingDay > S.day - 900 ? 0.35 : 0) - 0.42 : 0)
    + (c.faith >= 0 && S.faiths[c.faith] && S.faiths[c.faith].endorse === p.id ? 0.9 * S.faiths[c.faith].zeal : 0)
    + (p.celeb ? 0.4 * (1 - c.aware) : 0) + (p.mystery ? 0.3 * (1 - c.aware) + (c.bought === p.id ? 0.4 : 0) : 0);
  return u - Math.log(-Math.log(R(S) + 1e-9)) * 0.45;
}
function runElection(S) {
  for (const r of ['mayor', 'vm']) { S.cands[r] = S.cands[r].filter(id => pol(S, id).status !== 'dead'); if (S.cands[r].length < 1) S.cands[r].push(reformer(S).id); }
  S.cands.coun = S.cands.coun.filter(id => pol(S, id).status !== 'dead');
  const res = {}; const votes = {};
  for (const race of ['mayor', 'vm']) { const ids = S.cands[race]; const t = {}; ids.forEach(i => t[i] = 0);
    for (const c of S.cit) { if (c.age < 18 || c.away || !ch(S, 0.78)) continue; let best = null, bs = -1e9; for (const id of ids) { const s = score(S, c, pol(S, id)); if (s > bs) { bs = s; best = id; } } t[best]++; }
    res[race] = ids.slice().sort((a, b) => t[b] - t[a]); votes[race] = t; }
  const t = {}; S.cands.coun.forEach(i => t[i] = 0);
  for (const c of S.cit) { if (c.age < 18 || c.away || !ch(S, 0.78)) continue; const sc = S.cands.coun.map(id => [id, score(S, c, pol(S, id))]).sort((a, b) => b[1] - a[1]); for (let k = 0; k < Math.min(6, sc.length); k++) t[sc[k][0]]++; }
  res.coun = S.cands.coun.slice().sort((a, b) => t[b] - t[a]); votes.coun = t;
  // vacate everyone, then seat winners
  for (const p of S.pols) if (['mayor', 'vm', 'coun'].includes(p.role)) { p.role = null; if (p.status === 'office' || p.status === 'susp') p.status = 'free'; }
  const seat = (id, role) => { const p = pol(S, id); p.role = role; p.status = 'office'; p.everOffice = true; p.terms++; if (role === 'mayor') p.mayorTerms++; };
  seat(res.mayor[0], 'mayor'); if (res.vm[0] === res.mayor[0]) res.vm.shift(); seat(res.vm[0], 'vm');
  const cw = res.coun.filter(id => id !== res.mayor[0] && id !== res.vm[0]).slice(0, 6); cw.forEach(id => seat(id, 'coun'));
  S.waitlist = res.coun.filter(id => !cw.includes(id)).slice(0, 4);
  for (const r of ['eng', 'treas']) { const o = byRole(S, r); if (o) { o.role = null; o.status = 'free'; } appoint(S, r); }
  for (const c of S.cit) { c.bought = null; c.ayuda = null; }
  S.campaign = false; S.term++; S.stolenTerm = 0;
  const m = pol(S, res.mayor[0]); const tot = Object.values(votes.mayor).reduce((a, b) => a + b, 0) || 1;
  const line = res.mayor.slice(0, 4).map(id => `${pname(pol(S, id))} ${Math.round(votes.mayor[id] / tot * 100)}%`).join(' · ');
  const seats = inOffice(S).filter(p => ['mayor', 'vm', 'coun'].includes(p.role));
  const dyn = seats.filter(p => p.clan).length, ref = seats.filter(p => bloc(p) === 'reform').length;
  const upset = m.reform ? 'UPSET' : m.mystery ? 'SHOCK' : m.clan ? 'DYNASTY HOLDS' : 'NEW PRESIDENT';
  news(S, 'ELECTION', 5, `${upset}: ${pname(m)} wins the Philippine presidency`, `Results: ${line}. ${dyn} of 8 elected seats went to political families; ${ref} to reform-minded candidates. ${m.seatWarmer ? 'Critics call the new president a seat-warmer for a term-limited relative.' : ''} ${m.reform ? 'Supporters wept in EDSA as the count ended.' : ''}`, { hr: 23, loc: locOf(S.civic.hall), src: m.clan ? 'dynasty' : null });
  S.elections.push({ day: S.day, term: S.term, mayor: pname(m), party: m.party, dyn, ref, line });
  if (m.mystery) S.mysteryDay = S.day + ri(S, 200, 600);
  S.mapVer++;
}

/* ---------- Unrest ---------- */
function stepUnrest(S) {
  const prev = S.protest.share; let n = 0; const sp = cl(fwd(street(S), streetX(S)).o[0]);
  for (const c of S.cit) { if (c.age < 15 || c.away) continue; const eff = c.anger + prev * 0.35 + (c.act ? 0.1 : 0) + ((c.eff + sp) / 2 - 0.5) * 0.1; if (eff > c.th) n++; }
  const share = n / Math.max(1, S.cit.filter(c => c.age >= 15 && !c.away).length); S.protest.share = share;
  const lvl = share > 0.3 ? 3 : share > 0.15 ? 2 : share > 0.05 ? 1 : 0;
  if (lvl > S.protest.lvl) {
    const sqLoc = locOf(S.civic.plaza), crowd = Math.round(share * S.cit.length * PPL * 0.012);
    if (lvl === 1) news(S, 'PROTEST', 3, `Rally at EDSA: ${crowd.toLocaleString('en-US')} demand accountability`, `Students, teachers and flood-hit families from Bicol marched to Malacañang with placards reading "Ibalik ang pera" — return the money.`, { loc: sqLoc, src: 'march' });
    if (lvl === 2) news(S, 'PROTEST', 4, `"Trilyong Piso March": ${crowd.toLocaleString('en-US')} flood EDSA`, `The largest protest in the country's history stretched from EDSA to Quiapo bridge. Church bells rang at noon. Organizers demand jail for "the big fish."`, { loc: sqLoc, src: 'march' });
    if (lvl === 3) news(S, 'PROTEST', 5, `PEOPLE POWER: crowds occupy EDSA for a third day`, `An estimated ${crowd.toLocaleString('en-US')} people refuse to leave EDSA. Shops have closed. Rumors swirl that the country police will not follow orders.`, { loc: sqLoc, src: 'march' });
    if (lvl >= 1) govResponse(S, lvl);
  }
  if (lvl === 0 && S.protest.lvl >= 2) news(S, 'PROTEST', 2, `Protesters go home; organizers vow to return`, `"We will be back, and we will remember in the election," one organizer said as volunteers swept EDSA.`, { loc: locOf(S.civic.plaza) });
  if (lvl >= 2) for (const c of S.cit) if (c.anger > 0.4) c.eff = cl(c.eff - 0.004); // protest fatigue: marching without results teaches doubt
  S.protest.lvl = lvl; S.protest.days = lvl === 3 ? S.protest.days + 1 : 0;
  if (S.protest.days === 6 && S.day - S.uprisingDay > 2200 && S.day - (S.crackDay || -9999) > 700) uprising(S);
}
function govResponse(S, lvl) {
  const m = byRole(S, 'mayor'); if (!m) return;
  if (bloc(m) === 'reform') { news(S, 'TOWN', 2, `President ${pname(m)} joins protesters, opens contracts to public`, `The president posted every infrastructure contract online and invited marchers into the session hall.`, { loc: locOf(S.civic.hall) }); S.audit = cl(S.audit + 0.04); citLearn(S, 0.9, c => c.anger > 0.4); return; }
  const r = R(S);
  if (r < 0.35) { const e = byRole(S, 'eng'); if (e) { news(S, 'TOWN', 3, `Public Works Secretary ${pname(e)} fired; president vows "full investigation"`, `${pname(m)} said the engineer "betrayed my trust." Critics call it sacrificing a small fish.`, { loc: locOf(S.civic.hall) }); e.status = 'jail'; e.role = null; appoint(S, 'eng'); for (const c of S.cit) c.anger = cl(c.anger - 0.04); citLearn(S, 0.6, c => c.anger > 0.4); } }
  else if (r < 0.65) { const ay = 15 + R(S) * 15; S.treasury -= ay; for (const c of S.cit) if (c.cls === 0) c.anger = cl(c.anger - 0.05 * (1 - c.aware)); news(S, 'TOWN', 2, `President announces ${peso(ay)} emergency "ayuda" as protests grow`, `Rice packs bearing the president's initials were distributed in Bicol and Mindanao.`, { loc: DCENTER[4] }); }
  else { S.press = cl(S.press - 0.04); for (const c of S.cit) if (c.aware > 0.5) c.anger = cl(c.anger + 0.04); citLearn(S, 0.3, c => c.anger > 0.4); news(S, 'TOWN', 3, `President ${pname(m)} calls protest leaders "paid destabilizers"; libel suit filed vs. Herald`, `Police set up checkpoints around EDSA. Press groups condemned the suit as harassment.`, { loc: locOf(S.civic.plaza) }); }
}
function uprising(S) {
  const m = byRole(S, 'mayor'); if (!m || bloc(m) === 'reform') return;
  const p = cl(0.12 + (1 - S.police) * 0.5 + (S.protest.share - 0.3) * 1.5);
  if (ch(S, p)) {
    news(S, 'PROTEST', 5, `PRESIDENT ${pname(m).toUpperCase()} FLEES AS POLICE STAND DOWN`, `Police lowered their shields and joined the crowd at dawn. ${pname(m)} left the country on a private van before noon. The Senate convened an emergency session under public watch.`, { loc: locOf(S.civic.hall), src: 'march' });
    m.status = 'exile'; const role = m.role; m.role = null; succeed(S, role, m);
    S.audit = cl(S.audit + 0.15); S.press = cl(S.press + 0.12); S.ombud = cl(S.ombud + 0.1); S.impunity = cl(S.impunity - 0.22); S.police = cl(S.police - 0.1);
    for (const c of S.cit) { c.anger = cl(c.anger * 0.55); c.trust = cl(c.trust + 0.1); c.act = c.act || ch(S, 0.15); }
    S.uprisingDay = S.day; S.uprisings++; citLearn(S, 1); learn(S, m, null, -2);
    for (const sc of S.schemes) if (!sc.found && ch(S, 0.35)) expose(S, sc, 'press');
  } else {
    news(S, 'PROTEST', 5, `Crackdown: police disperse EDSA occupation; dozens arrested`, `Water cannons cleared EDSA overnight. ${pname(m)} declared a curfew "for public safety." Video of the dispersal spread across the province by morning.`, { loc: locOf(S.civic.plaza) });
    S.police = cl(S.police + 0.05); S.press = cl(S.press - 0.05); S.protest.share *= 0.4; S.crackDay = S.day;
    for (const c of S.cit) { c.anger = cl(c.anger * 0.8 + (c.aware > 0.6 ? 0.08 : 0)); c.mem = cl(c.mem + 0.1); } citLearn(S, 0.1, c => c.anger > 0.4); learn(S, m, null, 0.8);
  }
  S.protest.days = 0;
}

/* ---------- Governance, weather, economy ---------- */
const REFORMS = [
  { n: 'Freedom of Information Act', f: S => S.press = cl(S.press + 0.08) },
  { n: 'Independent Commission on Audit', f: S => S.audit = cl(S.audit + 0.1) },
  { n: 'Open contracting portal (every peso online)', f: S => { S.audit = cl(S.audit + 0.06); S.reformDrive = cl((S.reformDrive || 0) + 0.2); } },
  { n: 'Lifestyle checks for all officials', f: S => { S.lifestyle = 1; } },
  { n: 'Citizen integrity board', f: S => S.ombud = cl(S.ombud + 0.08) },
  { n: 'Anti-Political Dynasty Act', f: S => { S.antiDyn = 1; for (const c of S.cit) if (c.loyal && ch(S, 0.3)) c.loyal = null; } }
];
const COUNTER = [
  { n: 'doubling the president\'s confidential fund', f: S => S.impunity = cl(S.impunity + 0.04) },
  { n: 'cutting the audit office budget by 40%', f: S => S.audit = cl(S.audit - 0.07) },
  { n: 'a "fake news" law aimed at the media', f: S => S.press = cl(S.press - 0.07) },
  { n: 'unlimited budget "realignment" powers for the president', f: S => S.impunity = cl(S.impunity + 0.05) }
];
function legislate(S) {
  faithLaw(S);
  const ctl = councilControl(S), m = byRole(S, 'mayor');
  if (ctl === 'reform' && S.ec.levy > 0.05 && ch(S, 0.4)) { S.ec.levy = cl(S.ec.levy - 0.02); S.ec.evasion = cl(S.ec.evasion - 0.08); news(S, 'ECONOMY', 3, `Congress cuts VAT on basic goods, goes after tax evasion in Makati`, `The measure lowers taxes on basic goods and orders an audit of the country's 40 largest landowners, many of whom have not paid property tax in a decade.`, { loc: DCENTER[0], src: 'x_train-levy' }); return; }
  if (ctl === 'reform' || (m && bloc(m) === 'reform' && ch(S, 0.4))) { const r = pick(S, REFORMS); r.f(S); S.impunity = cl(S.impunity - 0.04); news(S, 'COUNCIL', 3, `Congress passes ${r.n}`, `The measure passed over objections from family-backed senators. Transparency groups called it "a first step, not a finish line."`, { loc: locOf(S.civic.hall) }); }
  else if (ch(S, 0.5)) { const r = pick(S, COUNTER); r.f(S); news(S, 'COUNCIL', 2, `Congress quietly approves ${r.n}`, `The measure passed on third reading at 11:40 p.m., with the gallery closed "for renovation."`, { loc: locOf(S.civic.hall) }); }
}
function evolveOfficials(S) {
  const off = inOffice(S); const corruptShare = off.filter(p => p.greed > 0.5).length / Math.max(1, off.length);
  for (const p of off) {
    const drift = (0.05 * (S.impunity - 0.4) + 0.05 * (corruptShare - 0.4) - 0.06 * p.fear) * (1 - p.honesty * 0.8);
    p.greed = cl(p.greed + drift + (R(S) - 0.5) * 0.03);
    p.fear = cl(p.fear * 0.6);
    if (p.reform && p.greed > 0.5 && !p.turned) { p.turned = true; news(S, 'OPINION', 3, `Has ${pname(p)} changed? Reformist's new SUV raises eyebrows`, `Once the face of the "Bagong Liwayway" slate, ${pname(p)} now votes with the family blocs. "The system eats everyone," a former campaign volunteer told the Herald.`, { loc: locOf(S.civic.hall) }); }
  }
  // dynasty infighting: rival clans leak each other's deals
  if (ch(S, 0.35)) { const hid = S.schemes.filter(s => !s.found && S.day - s.day > 60); const sc = hid.length ? pick(S, hid) : null; if (sc) { const a = pol(S, sc.who[0]); if (a && a.clan) { news(S, 'POLITICS', 2, `Feud: rival clan accuses ${pname(a)} of "secret deals"`, `The ${a.clan === 'Gahaman' || a.clan === 'Dela Plata' ? 'Villaroyo' : 'Gahaman'} camp held a press conference waving folders of documents.`, { loc: locOf(S.civic.hall) }); if (ch(S, 0.6)) expose(S, sc, 'rival'); } } }
}
function weather(S, doy) {
  if (S.storm) {
    S.storm.days--; const st = S.storm;
    const def = avg(S.dikes, 'q');
    if (st.days === st.len - 1) {
      const lvl = cl(st.pow - def * 0.9 + 0.15); S.flood = lvl;
      if (lvl > 0.18) {
        const d0 = S.deaths;
        const disp = Math.round(lvl * 420000 + R(S) * 50000);
        const ghosts = S.dikes.filter(d => d.ghost && !d.exposed).length;
        news(S, 'WEATHER', lvl > 0.5 ? 5 : 4, `Typhoon ${st.name} submerges Bicol; ${disp.toLocaleString('en-US')} displaced`, `Floodwater reached the rooftops of homes along the Bicol River and the Samar coast within two hours. ${ghosts ? 'Residents asked where the "completed" flood wall was.' : 'The dike held in places but overtopped in others.'} Evacuees crowded basketball courts and public schools across the region.`, { loc: DCENTER[4] });
        if (lvl > 0.45) { const vic = S.cit.filter(c => c.d === 4 && (c.age > 70 || c.age < 8 || ch(S, 0.1))); const nd = Math.min(vic.length, Math.round((lvl - 0.4) * 10)); for (let k = 0; k < nd; k++) die(S, vic[k], 'flood'); if (nd) news(S, 'OBITUARY', 4, `${(nd * EVT).toLocaleString('en-US')} dead in Bicol and Samar floods, including ${vic[0].first} ${vic[0].fam}, ${vic[0].age}`, `Families say the victims could not reach the evacuation center in time. Survivors will not forget whose names were on the flood-wall signboards.`, { loc: DCENTER[4] }); }
        for (const c of S.cit) if (c.d === 4 || (c.d === 2 && lvl > 0.45)) { c.anger = cl(c.anger + lvl * 0.35); c.flooded = 60; }
        for (const dk of S.dikes) if (dk.sch && !dk.exposed) { const sc = S.schemes.find(s => s.id === dk.sch); if (sc && !sc.found && ch(S, dk.ghost ? 0.6 : 0.3)) expose(S, sc, 'flood'); }
        for (let i = 0; i < N * N; i++) { const b = S.b[i]; if (b && b.k === 'house' && S.D[i] === 4 && b.st === 'ok' && ch(S, lvl * 0.25)) b.st = 'ruin'; }
        S.mapVer++;
        startCrisis(S, 'typhoon', { name: `Typhoon ${st.name}`, sev: lvl, d: 4, deaths: S.deaths - d0, displaced: disp }); if (lvl > 0.3 && ch(S, 0.4)) S.leptoDay = S.day + ri(S, 10, 25);
      } else news(S, 'WEATHER', 2, `Typhoon ${st.name} brings strong winds; dikes hold`, `Classes were suspended. Minor flooding was reported near San Juanico Bridge.`, { loc: DCENTER[4] });
    }
    if (st.days <= 0) { S.storm = null; }
  } else if (doy >= 152 && doy <= 334 && ch(S, 0.011)) {
    const NAMES = ['Amang', 'Betong', 'Chedeng', 'Dodong', 'Egay', 'Falcon', 'Goring', 'Hanna', 'Ineng', 'Jenny', 'Kabayan', 'Liwayway', 'Marilyn', 'Nimfa', 'Onyok', 'Perla', 'Quiel', 'Ramon', 'Sarah', 'Tamaraw'];
    const len = ri(S, 2, 4); S.storm = { name: NAMES[S.stormN++ % NAMES.length], pow: 0.25 + R(S) * 0.75, len, days: len };
    news(S, 'WEATHER', 2, `Signal No. ${Math.min(5, 1 + Math.floor(S.storm.pow * 4))} raised as Typhoon ${S.storm.name} approaches`, `Forecasters expect heavy rain over the Bicol River basin. Riverside families in Bicol are advised to evacuate.`, { loc: DCENTER[4] });
  }
  S.flood = S.storm ? S.flood : Math.max(0, S.flood - 0.04 - 0.05 * (S.drainQ || 0));
}
function newYear(S, y) {
  const needs = 2.3 * S.cit.length, left = S.treasury;
  let borrow = Math.max(0, needs - S.budget) + Math.max(0, -left);
  S.ec.debt = Math.max(0, S.ec.debt * 0.95);
  S.ec.deficit = borrow > 20; S.ec.debt += borrow;
  if (S.ec.debt > 0 && left > 50 && councilControl(S) === 'reform') { const pay = Math.min(S.ec.debt, left * 0.5); S.ec.debt -= pay; }
  const honest = S.budget - S.leakYear + borrow * 0.6;
  S.services = cl(S.services * 0.6 + cl(honest / needs) * 0.4 - 0.05);
  S.treasury = 0;
  S.hist.push({ y: y - 1, unemp: S.ec.unemp, infl: S.ec.infl, hunger: S.ec.hunger, gdp: S.ec.gdp, inv: S.inv.filter(i => i.st === 'ok').length, stolen: S.leakYear, anger: avg(S.cit, 'anger'), trust: avg(S.cit, 'trust'), imp: S.impunity, corr: S.leakYear / S.budget, aud: S.audit, press: S.press });
  S.budget = econYear(S); S.treasury = S.budget; S.healthFund += 22;
  news(S, 'BUDGET', 1, `Year ${y} budget of ${peso(S.budget)} signed`, `${S.leakYear > 0 ? `Watchdogs estimate ${peso(S.leakYear)} of last year's spending leaked to kickbacks and ghost projects.` : 'Watchdogs found no major leaks in last year\'s spending.'} The country's services rating is ${Math.round(S.services * 100)}/100.`, { hr: 9, loc: locOf(S.civic.hall) });
  news(S, 'TOWN', 1, `Census: ${Math.round(S.births / Math.max(1, S.cit.length) * 1000)} births and ${Math.round(S.deaths / Math.max(1, S.cit.length) * 1000)} deaths per 1,000 Filipinos in Year ${y - 1}`, `The Philippines' population model stands at ${(S.cit.length * PPL).toLocaleString('en-US')} residents. ${S.killed ? (S.killed * EVT).toLocaleString('en-US') + ' deaths were violent.' : 'No violent deaths were recorded.'} Families average ${S.ec.tfr.toFixed(1)} children. ${S.migIn ? (S.migIn * PPL / 10).toLocaleString('en-US') + ' people moved in.' : ''}${S.migOut ? ' ' + (S.migOut * PPL / 10).toLocaleString('en-US') + ' moved away.' : ''}`, { hr: 8 });
  S.hist[S.hist.length - 1].pop = S.cit.length; S.hist[S.hist.length - 1].tfr = S.ec.tfr; S.births = 0; S.deaths = 0; S.killed = 0; S.migIn = 0; S.migOut = 0;
  grow(S); playbook(S, y);
  for (const c of S.cit) { c.age++; c.eff += (0.5 - c.eff) * 0.15; }
  for (const p of S.pols) if (p.status !== 'dead') { p.age++; polYear(S, p); }
  S.leakYear = 0;
  for (let i = 0; i < N * N; i++) { const b = S.b[i]; if (b && b.k === 'house' && b.st === 'ruin' && ch(S, 0.5)) b.st = 'ok'; }
  evolveOfficials(S); legislate(S); fiscYear(S); loanDecide(S); lguYear(S, y);
  for (const dk of S.dikes) dk.q = cl(dk.q - 0.04);
  if (S.services > 0.5 && S.dikes.some(d => d.q < 0.3) && councilControl(S) === 'reform') { const dk = S.dikes.reduce((a, b) => a.q < b.q ? a : b); dk.q = 0.85; dk.ghost = false; dk.sign = false; news(S, 'TOWN', 2, `Rebuilt Bicol flood wall passes independent inspection`, `Engineers from the provincial university certified the segment. Residents painted the wall in murals.`, { loc: locOf(dk.tiles[2]) }); S.mapVer++; }
  S.mapVer++;
}
function mansions(S) {
  for (const p of S.pols) {
    if (p.status === 'child') continue; if (p.status === 'jail' || p.status === 'exile' || p.status === 'dead') { if (p.mansion >= 0 && S.b[p.mansion]) S.b[p.mansion].st = p.status === 'jail' ? 'seized' : 'empty'; continue; }
    const lvl = p.wealth > 160 ? 4 : p.wealth > 90 ? 3 : p.wealth > 45 ? 2 : p.wealth > 22 ? 1 : 0;
    if (lvl && p.mansion < 0) { const lot = emptyLot(S, 0) >= 0 ? emptyLot(S, 0) : emptyLot(S, 1); if (lot >= 0) { p.mansion = lot; S.b[lot] = { k: 'mansion', own: p.id, lvl, w: 1, d: 1, st: 'ok' }; S.mapVer++; } }
    else if (p.mansion >= 0 && S.b[p.mansion] && S.b[p.mansion].lvl !== lvl && lvl) { S.b[p.mansion].lvl = lvl; S.mapVer++; if (lvl >= 3 && S.lifestyle && ch(S, 0.5)) { const hid = S.schemes.filter(s => !s.found && s.who.includes(p.id)); if (hid.length) expose(S, hid[0], 'lifestyle'); } }
  }
}


/* ---------- Life, death, lineage ---------- */
function die(S, c, how) {
  const i = S.cit.indexOf(c); if (i < 0) return; S.cit.splice(i, 1); S.deaths++; if (['hit', 'crime', 'riot', 'raid', 'revenge'].includes(how)) S.killed++;
  if (c.home >= 0) {}
  // children who are alive inherit memory of the dead parent
  for (const k of S.cit) if (k.parent === c.id) { k.mem = cl(k.mem + (how === 'natural' ? 0.05 : 0.35)); if (how === 'hit' || how === 'flood') { k.anger = cl(k.anger + 0.3); k.act = true; k.pname = c.first + ' ' + c.fam; if (how === 'hit') k.grudge = c.killer; } }
  c.deadHow = how;
}
function newborn(S, par) {
  const c = { id: S.nid++, first: pick(S, FIRST), fam: par.fam, age: 0, gen: par.gen + 1, parent: par.id, pname: par.first + ' ' + par.fam, d: par.d,
    cls: ch(S, 0.8) ? par.cls : cl(par.cls + (S.services > 0.6 ? 1 : -1), 0, 2), anger: par.anger * 0.5, trust: par.trust, mem: par.mem * 0.6,
    aware: cl(par.aware * 0.5 + S.ec.edu * 0.4 + R(S) * 0.15), buy: cl(par.buy * 0.7 + R(S) * 0.2), th: cl(0.45 + R(S) * 0.5),
    act: par.act && ch(S, 0.5), loyal: par.loyal && ch(S, 0.7) ? par.loyal : null, grudge: par.grudge, bought: null, home: -1, job: null, eff: cl(par.eff * 0.7 + 0.15), help: cl((par.help || 0.3) * 0.7 + 0.1), faith: par.faith != null ? par.faith : -1, lg: par.lg };
  S.cit.push(c); S.births++; return c;
}
/* ---------- Faith: churches, sects, cults and the friction between them ----------
   Every faith here is fictional. Patterns drawn from public reporting: bloc voting by a disciplined
   church, a "messiah" cult exposed for abusing children, a megachurch compound besieged by police,
   and everyday bias against a religious minority in hiring and renting. */
const FAITH_COL = ['#f2e3a4', '#3d6fb0', '#2fa37a', '#8e44ad', '#c0392b', '#e8772e', '#16a085', '#7f8c8d', '#d35400', '#2c3e50', '#b03a6a', '#6d4c41'];
const FNAMES = ['Living Water', 'Second Harvest', 'Narrow Gate', 'Morning Bell', 'Seven Lamps', 'Open Plaza', 'True Rosary', 'Golden Rice', 'Quiet River', 'Burning Reed', 'Last Lantern', 'New Covenant', 'Mountain Spring', 'Rising Tide'];
const FKIND = { church: 'church', sect: 'breakaway church', cult: 'cult', move: 'reform movement' };
function initFaiths(S) {
  S.faiths = []; S.heat = {}; S.fbias = {}; S.flaw = 0;
  const mk = (o) => { const f = Object.assign({ id: S.faiths.length, st: 'ok', born: S.day, zeal: 0.5, tol: 0.5, bloc: false, endorse: null, wealth: 10, leader: null, abuse: 0, exposed: false, prophecy: null, col: FAITH_COL[S.faiths.length % FAITH_COL.length], hq: -1 }, o); S.faiths.push(f); return f; };
  const holy = mk({ name: 'Holy River Parish', kind: 'church', zeal: 0.45, tol: 0.55, hq: S.civic.church, wealth: 80 });
  const ilog = mk({ name: 'Brethren of the Eastern Shore', kind: 'church', zeal: 0.8, tol: 0.35, bloc: true, wealth: 40 });
  const bukid = mk({ name: 'Way of the Southern Light', kind: 'church', zeal: 0.5, tol: 0.75, wealth: 8 });
  for (const f of [ilog, bukid]) { const lot = emptyLot(S, f === ilog ? 1 : 3); if (lot >= 0) { f.hq = lot; S.b[lot] = { k: f === ilog ? 'temple' : 'chapel', faith: f.id, w: 1, d: 1, st: 'ok' }; } }
  for (const c of S.cit) { const h = hsh(c.id, 77); c.faith = c.d === 3 && h < 0.35 ? bukid.id : h < 0.05 ? -1 : h < 0.15 ? ilog.id : h < 0.19 ? bukid.id : holy.id; }
  S.mapVer++;
}
const members = (S, f) => S.cit.filter(c => c.faith === f.id);
const liveFaiths = S => S.faiths.filter(f => f.st !== 'gone');
function pickFaith(S, poor) {
  const L = liveFaiths(S); if (!L.length || ch(S, 0.08)) return -1;
  const w = L.map(f => Math.pow(members(S, f).length + 1, 0.8) * (0.5 + f.zeal) * (poor && f.kind === 'cult' ? 2 : 1));
  let r = R(S) * w.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) { r -= w[i]; if (r <= 0) return L[i].id; } return L[0].id;
}
function faithName(S, kind, lead) {
  if (kind === 'cult') return `${pick(S, ['Kingdom', 'Holy Ark', 'Divine Mission', 'Celestial Order', 'Last Light'])} of ${pick(S, ['Señor', 'Maestro', 'Ina', 'Apo', 'Kuya'])} ${lead.first}`;
  for (let k = 0; k < 20; k++) { const w = pick(S, FNAMES); if (!S.faiths.some(f => f.name.endsWith(w))) return `${pick(S, ['Church', 'Assembly', 'Fellowship', 'Congregation', 'Brotherhood'])} of the ${w}`; }
  return `Fellowship No. ${S.faiths.length}`;
}
function foundFaith(S) {
  const E = S.ec, ang = avg(S.cit, 'anger'), L = liveFaiths(S);
  const r = R(S), kind = r < 0.25 + E.hunger * 0.6 ? 'cult' : ang > 0.4 && r < 0.6 ? 'move' : 'sect';
  const pool = S.cit.filter(c => c.age >= 26 && c.age <= 62 && !c.away && !c.prophet && (kind === 'cult' ? c.aware < 0.55 : kind === 'move' ? c.aware > 0.55 : true));
  if (!pool.length) return; const lead = pick(S, pool);
  const parent = lead.faith >= 0 ? S.faiths[lead.faith] : null;
  const f = { id: S.faiths.length, name: faithName(S, kind, lead), kind, st: 'ok', born: S.day, leader: lead.id, founder: lead.first + ' ' + lead.fam, parent: parent ? parent.id : null,
    zeal: kind === 'cult' ? 0.9 : kind === 'move' ? 0.55 : 0.6 + R(S) * 0.25, tol: kind === 'cult' ? 0.15 + R(S) * 0.15 : kind === 'move' ? 0.8 + R(S) * 0.15 : 0.25 + R(S) * 0.5,
    bloc: kind === 'cult' || ch(S, 0.3), endorse: null, wealth: 2, abuse: 0, exposed: false, prophecy: kind === 'cult' && ch(S, 0.6) ? S.day + ri(S, 400, 1400) : null, col: FAITH_COL[S.faiths.length % FAITH_COL.length], hq: -1 };
  S.faiths.push(f); lead.prophet = f.id; lead.faith = f.id;
  const d = kind === 'cult' ? pick(S, [3, 4]) : lead.d, lot = emptyLot(S, d);
  if (lot >= 0) { f.hq = lot; S.b[lot] = { k: kind === 'cult' ? 'compound' : 'chapel', faith: f.id, w: 1, d: 1, st: 'ok' }; S.mapVer++; }
  const cand = S.cit.filter(c => c !== lead && !c.away && (kind === 'cult' ? c.cls === 0 && c.aware < 0.5 : kind === 'move' ? c.act || c.eff > 0.6 : parent && c.faith === parent.id && c.trust < 0.45));
  const n = Math.min(cand.length, ri(S, 3, kind === 'sect' ? 14 : 8)); for (let k = 0; k < n; k++) cand[(k * 7919 + S.day) % cand.length].faith = f.id;
  const where = f.hq >= 0 ? locOf(f.hq) : DCENTER[lead.d];
  if (kind === 'cult') news(S, 'FAITH', 3, `"I was chosen": ${lead.first} ${lead.fam}, ${lead.age}, founds the ${f.name} in ${DISTRICTS[d]}`, `Followers sold their carabaos and moved into a fenced compound. The new leader, once a ${pick(S, ['tricycle driver', 'faith healer', 'barangay tanod', 'coconut farmer'])}, claims the power to calm typhoons.${f.prophecy ? ` A date has been named for the end of the world: ${fmt(f.prophecy)}.` : ''}`, { loc: where, src: 'socorro' });
  else if (kind === 'move') news(S, 'FAITH', 2, `${f.name} forms among EDSA activists`, `Founded by ${f.founder}, the fellowship holds services on the steps of Malacañang and runs a soup kitchen in Bicol. "Faith without justice is just a choir," its first sermon said.`, { loc: where });
  else news(S, 'FAITH', 2, `Schism: ${f.founder} leads ${n ? (n * EVT).toLocaleString('en-US') + ' families' : 'a handful of followers'} out of the ${parent ? parent.name : 'old church'} to found the ${f.name}`, `The split followed a dispute over ${pick(S, ['tithes and who spends them', 'a pastor seen campaigning for the president', 'the new building fund', 'who may preach'])}. Both sides claim the true teaching.`, { loc: where });
}
function faithMonth(S) {
  const E = S.ec, L = liveFaiths(S);
  if (L.length < 9 && ch(S, 0.01 * (0.5 + E.hunger * 1.5 + avg(S.cit, 'anger') + (S.flood > 0.3 ? 0.5 : 0)))) foundFaith(S);
  // conversion and drift
  for (const c of S.cit) {
    if (c.away || c.age < 15) continue;
    const pr = 0.003 * (1 + E.hunger * 2 + (c.flooded ? 1 : 0));
    if (ch(S, pr)) { const nf = pickFaith(S, c.cls === 0); if (nf !== c.faith && !c.prophet) c.faith = nf; }
  }
  for (const f of L) {
    const m = members(S, f), n = m.length;
    if (f.kind !== 'church' && n < 4) { f.st = 'gone'; if (f.hq >= 0 && S.b[f.hq]) S.b[f.hq].st = 'ruin'; S.mapVer++; news(S, 'FAITH', 1, `The ${f.name} closes its doors`, `The last families have drifted back to the old churches. The building's paint is already peeling.`, { loc: f.hq >= 0 ? locOf(f.hq) : null }); continue; }
    f.wealth += n * 0.015 * f.zeal * (f.kind === 'cult' ? 2 : 1);
    if (f.kind !== 'church') { f.zeal = cl(f.zeal - 0.004); for (const c of m) if (!c.prophet && ch(S, 0.012 * (1 - f.zeal))) c.faith = c.parent != null && ch(S, 0.5) ? -1 : 0; } // first fervor fades; many drift back to the parish
    const lead = f.leader != null ? S.cit.find(c => c.id === f.leader) : null;
    if (f.leader != null && !lead) { // leader died or was taken away
      if (f.kind === 'cult' && ch(S, 0.5)) { f.st = 'gone'; for (const c of m) c.faith = -1; if (f.hq >= 0 && S.b[f.hq]) S.b[f.hq].st = 'ruin'; S.mapVer++; news(S, 'FAITH', 3, `Without its prophet, the ${f.name} dissolves`, `Former followers walked out of the compound gates for the first time in years. Social workers are helping families find relatives.`, { loc: f.hq >= 0 ? locOf(f.hq) : null }); continue; }
      const heir = m.find(c => c.age > 22 && c.parent === f.leader) || m.find(c => c.age > 25); f.leader = heir ? heir.id : null; if (heir) { heir.prophet = f.id; news(S, 'FAITH', 2, `${heir.first} ${heir.fam} takes over the ${f.name}`, `${heir.parent === f.leader ? 'The founder\'s child' : 'A senior member'} was installed in a ceremony closed to outsiders.`, { loc: f.hq >= 0 ? locOf(f.hq) : null }); }
    }
    if (f.kind === 'cult') {
      if (!f.exposed) { f.abuse = cl(f.abuse + 0.02); if (ch(S, 0.012 * f.abuse * (S.press + 0.2))) { f.exposed = true; f.probe = S.day + ri(S, 60, 240);
        news(S, 'FAITH', 5, `Ex-members of the ${f.name} describe forced labor and child marriages inside the compound`, `Three former followers told the Herald that children as young as 12 were married off and that members who left were threatened. ${lead ? lead.first + ' ' + lead.fam : 'The leader'} calls the stories "persecution." Many of the claims are still unproven.`, { loc: f.hq >= 0 ? locOf(f.hq) : null, src: 'socorro' }); for (const c of S.cit) if (c.faith !== f.id) c.anger = cl(c.anger + 0.02); } }
      else if (f.probe && S.day >= f.probe) { f.probe = null; const prot = f.endorse != null && inOffice(S).some(p => p.id === f.endorse);
        if (prot && ch(S, 0.4 + S.impunity * 0.4)) { news(S, 'FAITH', 4, `Probe into the ${f.name} stalls; Senate ally calls it "religious persecution"`, `The case has been "referred for further study." The sect delivered its votes to ${pname(pol(S, f.endorse))} in the last election.`, { loc: locOf(S.civic.hall), src: 'incvote' }); S.impunity = cl(S.impunity + 0.03); f.exposed = false; f.abuse *= 0.6; }
        else { const r = R(S);
          news(S, 'FAITH', 5, `Police surround the ${f.name} compound; followers form a human barricade`, `Officers served a warrant on ${lead ? lead.first + ' ' + lead.fam : 'the sect leader'} for child abuse and trafficking. Members linked arms at the gate and sang for hours.`, { loc: f.hq >= 0 ? locOf(f.hq) : null, src: 'kojc' });
          if (f.hq >= 0 && S.b[f.hq]) S.b[f.hq].st = 'raided'; S.mapVer++;
          if (lead && r < 0.55) { S.cit.splice(S.cit.indexOf(lead), 1); news(S, 'FAITH', 4, `${lead.first} ${lead.fam} surrenders after a 16-day standoff`, `The sect leader walked out under a 24-hour ultimatum and was flown to the provincial jail. Followers wept at the gate.`, { loc: f.hq >= 0 ? locOf(f.hq) : null, src: 'kojc' }); }
          else if (lead && r < 0.8) { S.cit.splice(S.cit.indexOf(lead), 1); news(S, 'FAITH', 4, `${lead.first} ${lead.fam} slips out of the compound through a tunnel`, `Police found an underground passage behind the altar. The sect says its leader "is with God."`, { loc: f.hq >= 0 ? locOf(f.hq) : null }); }
          else if (lead) { die(S, lead, 'raid'); news(S, 'FAITH', 5, `Sect leader ${lead.first} ${lead.fam} killed as raid turns violent`, `Police say shots were fired from the prayer hall. Followers call it a martyrdom; human-rights groups want an inquiry.`, { loc: f.hq >= 0 ? locOf(f.hq) : null }); }
          f.zeal = cl(f.zeal - 0.2); } }
      if (f.prophecy && S.day >= f.prophecy) { f.prophecy = null; const leave = m.filter(() => ch(S, 0.35)); for (const c of leave) c.faith = -1;
        news(S, 'FAITH', 3, `The world did not end; ${(leave.length * EVT).toLocaleString('en-US')} followers leave the ${f.name}`, `Members who had sold their land waited on the compound roof all night. ${lead ? lead.first : 'The leader'} now says "the date was a test of faith."`, { loc: f.hq >= 0 ? locOf(f.hq) : null }); }
    }
    // tolerance drifts with the law, with how much hostility a faith gives and gets
    let h = 0; for (const k in S.heat) if (k.split('-').includes(String(f.id))) h += S.heat[k];
    f.tol = cl(f.tol + ((f.kind === 'cult' ? 0.2 : f.kind === 'move' ? 0.85 : 0.55) - 0.3 * h - 0.15 * S.flaw - f.tol) * 0.03);
  }
  // friction between faiths: bias in hiring, renting, schools; sermons, vandalism, rarely riots
  const A = liveFaiths(S).map(f => ({ f, n: members(S, f).length })).filter(x => x.n >= 3);
  for (const k in S.heat) S.heat[k] *= 0.96;
  for (let i = 0; i < A.length; i++) for (let j = 0; j < A.length; j++) {
    if (i === j) continue; const a = A[i], b = A[j]; if (a.n < b.n) continue; // the bigger group discriminates against the smaller
    const tension = (1 - a.f.tol) * (0.4 + a.f.zeal) * Math.min(3, a.n / b.n) / 3 * (1 + 0.6 * S.flaw) * (S.flaw < 0 ? 0.6 : 1);
    if (!ch(S, 0.05 * tension)) continue;
    const key = a.f.id + '-' + b.f.id; S.heat[key] = cl((S.heat[key] || 0) + 0.12, 0, 2);
    const vs = members(S, b.f).filter(c => c.age >= 16 && !c.away); if (!vs.length) continue; const v = pick(S, vs);
    v.anger = cl(v.anger + 0.12); v.trust = cl(v.trust - 0.06); b.f.zeal = cl(b.f.zeal + 0.02);
    const loc = DCENTER[v.d], kind = R(S);
    if (S.heat[key] > 0.55 && ch(S, 0.1)) {
      const pool = S.cit.filter(c => c.d === v.d && (c.faith === b.f.id || c.faith === a.f.id) && c.age > 16 && c.age < 60); const nd = Math.min(pool.length, ri(S, 1, 3));
      for (let k = 0; k < nd; k++) die(S, pool[(k * 31 + S.day) % pool.length], 'riot');
      if (b.f.hq >= 0 && S.b[b.f.hq]) { S.b[b.f.hq].st = 'ruin'; S.mapVer++; }
      S.heat[key] = 0.4; for (const c of S.cit) c.anger = cl(c.anger + 0.03);
      news(S, 'FAITH', 5, `${nd > 1 ? nd * 10 : 10} dead as ${a.f.name} and ${b.f.name} members clash in ${DISTRICTS[v.d]}`, `A procession route dispute turned into a street fight; ${b.f.hq >= 0 ? `the ${b.f.name} chapel was set on fire. ` : ''}Police arrived 40 minutes later. Both groups blame the other.`, { loc });
    } else if (kind < 0.25) news(S, 'FAITH', 2, `${firm(S)} turns away ${v.first} ${v.fam} after interview; applicant says faith was the reason`, `${v.first}, a member of the ${b.f.name}, was told the company needs people "who fit our culture." Members say it is not the first time. A country survey found many residents would not hire or rent to the group.`, { loc, src: 'faithbias' });
    else if (kind < 0.45) news(S, 'FAITH', 2, `Landlords in ${DISTRICTS[v.d]} refuse to rent to ${b.f.name} families`, `Rooms advertised as vacant became "taken" once applicants gave their names. A ${a.f.name} elder said residents "just prefer their own."`, { loc, src: 'faithbias' });
    else if (kind < 0.6) news(S, 'SCHOOLS', 2, `${b.f.name} children bullied at school; parents pull them out`, `Classmates mocked the children's prayers and head coverings. The principal promised an anti-bullying seminar.`, { loc: locOf(S.civic.school) });
    else if (kind < 0.8) news(S, 'FAITH', 2, `${a.f.name} preacher calls ${b.f.name} "deceivers" in sermon broadcast on local radio`, `Clips of the sermon spread on social media. ${b.f.name} members say their stalls in the market were boycotted the next day.`, { loc });
    else { news(S, 'FAITH', 3, `${b.f.name} ${b.f.hq >= 0 ? 'chapel' : 'meeting house'} vandalized overnight`, `Slurs were spray-painted across the door and windows were broken. ${a.f.tol < 0.4 ? 'No one has been charged.' : `${a.f.name} leaders condemned the attack.`}`, { loc: b.f.hq >= 0 ? locOf(b.f.hq) : loc }); }
  }
  // interfaith dialogue cools things when a tolerant faith or reform Senate steps in
  const hot = Object.keys(S.heat).filter(k => S.heat[k] > 0.5);
  if (hot.length && ch(S, 0.04 * (1 + (councilControl(S) === 'reform' ? 1 : 0) + (S.flaw < 0 ? 1 : 0)))) {
    const k = pick(S, hot), [ia, ib] = k.split('-').map(Number); S.heat[k] *= 0.5;
    news(S, 'FAITH', 2, `Leaders of the ${S.faiths[ia].name} and the ${S.faiths[ib].name} share a meal at EDSA`, `The interfaith pledge was organized by ${councilControl(S) === 'reform' ? 'the Senate' : 'students from the school'}. "We pray to the same sky," one elder said.`, { loc: locOf(S.civic.plaza) });
  }
  // discrimination penalty per faith: used for jobs and anger
  S.fbias = {}; for (const k in S.heat) { const b = k.split('-')[1]; S.fbias[b] = (S.fbias[b] || 0) + S.heat[k]; }
}
function faithEndorse(S) {
  for (const f of liveFaiths(S)) {
    if (!f.bloc || members(S, f).length < 4 || !S.cands.mayor.length) continue;
    const cs = S.cands.mayor.map(id => pol(S, id)).filter(Boolean);
    const best = cs.reduce((a, b) => (b.charisma + (bloc(b) === 'trapo' ? f.wealth * 0.004 + 0.2 : 0) + (f.kind === 'move' && b.reform ? 1 : 0)) > (a.charisma + (bloc(a) === 'trapo' ? f.wealth * 0.004 + 0.2 : 0) + (f.kind === 'move' && a.reform ? 1 : 0)) ? b : a);
    f.endorse = best.id;
    news(S, 'FAITH', 3, `The ${f.name} tells its members to vote as one: for ${pname(best)}`, `The endorsement was read at every service. ${bloc(best) === 'trapo' ? `Weeks earlier, the country approved a road to the ${f.kind === 'cult' ? 'compound' : 'church'}${f.kind === 'cult' ? ' and dropped a pending case' : ''}.` : 'The candidate thanked the faithful at a rally.'}`, { loc: f.hq >= 0 ? locOf(f.hq) : locOf(S.civic.church), src: 'incvote' });
  }
}
function faithLaw(S) {
  const ctl = councilControl(S), dom = liveFaiths(S).reduce((a, f) => members(S, f).length > members(S, a).length ? f : a, S.faiths[0]);
  const heat = Object.values(S.heat).reduce((a, b) => a + b, 0);
  if (ctl === 'reform' && S.flaw >= 0 && heat > 0.6 && ch(S, 0.5)) { S.flaw = -1; news(S, 'COUNCIL', 3, `Congress passes anti-discrimination law covering faith`, `Employers and landlords who turn people away over religion now face fines. The ${dom.name} called it "a solution looking for a problem."`, { loc: locOf(S.civic.hall), src: 'faithbias' }); }
  else if (ctl !== 'reform' && S.flaw <= 0 && (dom.tol < 0.5 || S.impunity > 0.6) && ch(S, 0.2)) { S.flaw = 1; news(S, 'COUNCIL', 3, `"Morality law" restricts street worship by smaller faiths`, `Only "established congregations" may now hold processions. Leaders of minority churches say they will hold services in their homes.`, { loc: locOf(S.civic.hall) }); }
}
/* ---------- Disasters, aid and mutual help ----------
   Typhoons, monsoon floods, epidemics, leptospirosis after floods, pandemics, droughts, earthquakes,
   market fires and eruptions of Taal Volcano. Each crisis runs impact -> relief -> recovery.
   Citizens ask for aid. Each official responds by character: some deliver, some stamp their faces on
   relief packs, some request emergency budgets and steal them. When the state fails, citizens learn
   to help each other (community pantries, bayanihan), and pass that habit to their children.
   Patterns: Yolanda relief goods left to rot, the 2020 Taal eruption, "epal" relief packs, Pharmally,
   and the 2021 community pantries, whose organizers were red-tagged. */
const DTYPE = {
  typhoon: { n: 'Typhoon', src: 'typhoon', scene: 'flood' },
  flood: { n: 'Monsoon flood', src: 'typhoon' },
  epidemic: { n: 'Dengue epidemic', src: 'hospital' },
  lepto: { n: 'Leptospirosis outbreak', src: 'hospital' },
  pandemic: { n: 'Pandemic', src: 'pharmally' },
  drought: { n: 'El Niño drought', src: 'x_rice-emergency' },
  quake: { n: 'Earthquake', src: 'yolanda' },
  fire: { n: 'Market fire', src: 'yolanda' },
  eruption: { n: 'Taal Volcano eruption', src: 'taal' }
};
const DSCHEME = {
  relief_overprice: (S, sc, a) => [`Relief packs bought at triple the market price, auditors find`, `The ${peso(sc.amt)} emergency purchase of food packs from ${sc.firm} priced a ₱400 bag of rice, sardines and noodles at ₱1,250. ${a} signed the emergency procurement without bidding, citing the ${sc.extra.dis}.`],
  ghost_evac: (S, sc, a) => [`The ${peso(sc.amt)} evacuation center in ${DISTRICTS[sc.d]} does not exist`, `Disbursement records list a "fully equipped evacuation center" built after the ${sc.extra.dis}. The site is a vacant lot with a tarpaulin bearing ${a}'s face.`],
  rotten: (S, sc, a) => [`Rotting relief goods found buried behind the country warehouse`, `Sacks of rice and boxes of canned goods meant for ${sc.extra.dis} survivors were dumped and covered with soil. Auditors say ${peso(sc.amt)} in relief was "lost to spoilage" while families went hungry. ${a} blamed the heat.`],
  divert: (S, sc, a) => [`Calamity fund drained: ${peso(sc.amt)} "for the ${sc.extra.dis}" went to a resort and SUVs`, `Bank records show transfers from the calamity account to ${sc.firm}, which supplied three vehicles and a beachfront function hall. ${a} says the vehicles are "for rescue operations."`],
  rehab: (S, sc, a) => [`Rehabilitation contracts after the ${sc.extra.dis} went to a firm with no equipment`, `${sc.firm} received ${peso(sc.amt)} to rebuild homes and a school. Survivors are still in tents. ${a}'s cousin is listed as a director.`]
};
const DSCHEME_NAME = { relief_overprice: 'overpriced relief packs', ghost_evac: 'ghost evacuation centers', rotten: 'spoiled relief goods', divert: 'calamity-fund diversion', rehab: 'rehabilitation contracts' };
function crisisVictims(S, n, pred, how) {
  const pool = S.cit.filter(c => !c.away && pred(c)).map(c => ({ c, w: (c.age > 65 || c.age < 6 ? 3 : 1) * (c.cls === 0 ? 2 : 1) * (1.6 - S.ec.health[c.d]) * (1 - 0.5 * cl(S.mutual)) }));
  const out = []; for (let k = 0; k < n && pool.length; k++) { let r = R(S) * pool.reduce((a, x) => a + x.w, 0), i = 0; for (; i < pool.length - 1; i++) { r -= pool[i].w; if (r <= 0) break; } out.push(pool[i].c); pool.splice(i, 1); }
  for (const c of out) die(S, c, how); return out;
}
function startCrisis(S, k, o) {
  const ds = { id: S.nid++, k, name: o.name || DTYPE[k].n, sev: o.sev, d: o.d != null ? o.d : -1, day: S.day, deaths: o.deaths || 0, displaced: o.displaced || 0,
    need: Math.round((20 + o.sev * 90) * (S.cit.length / 360)), gov: 0, stolen: 0, mutual: 0, asked: false, phase: 'relief', end: S.day + (o.len || ri(S, 30, 70)), src: DTYPE[k].src };
  S.dis.push(ds); if (S.dis.length > 40) S.dis.shift();
  for (const c of S.cit) if (ds.d < 0 || c.d === ds.d) { c.hit = ds.id; c.anger = cl(c.anger + o.sev * 0.15); }
  return ds;
}
function rollDisasters(S, doy) {
  const E = S.ec, cur = S.dis.filter(x => x.phase !== 'done').length; if (cur >= 2) return;
  if (doy >= 160 && doy <= 300 && !S.storm && ch(S, 0.0022)) { // habagat monsoon flood
    const sev = cl(0.25 + R(S) * 0.6 - avg(S.dikes, 'q') * 0.3, 0.15, 0.9), disp = Math.round(sev * 300000);
    for (let i = 0; i < N * N; i++) { const b = S.b[i]; if (b && b.k === 'house' && S.D[i] === 4 && b.st === 'ok' && ch(S, sev * 0.12)) b.st = 'ruin'; } S.mapVer++;
    const v = crisisVictims(S, Math.round(sev * 2.5 * R(S)), c => c.d === 4, 'flood'); S.flood = Math.max(S.flood, sev * 0.8);
    for (const c of S.cit) if (c.d === 4) c.flooded = 45;
    news(S, 'WEATHER', sev > 0.55 ? 4 : 3, `Monsoon rains swamp Bicol and Visayas; ${disp.toLocaleString('en-US')} evacuate`, `Water rose waist-deep in the market within a night. ${v.length ? `${v.length * 100 > 100 ? v.length : 'One'} drowned, including ${v[0].first} ${v[0].fam}, ${v[0].age}.` : 'No deaths have been reported.'} Families sheltered in the school.`, { loc: DCENTER[4], src: 'typhoon' });
    startCrisis(S, 'flood', { sev, d: 4, deaths: v.length, displaced: disp });
    if (ch(S, 0.35)) S.leptoDay = S.day + ri(S, 10, 25);
    return;
  }
  if (S.leptoDay && S.day === S.leptoDay) { S.leptoDay = 0; const v = crisisVictims(S, ri(S, 0, 2), c => c.d === 4 || c.d === 2, 'illness'); S.outbreak = Math.max(S.outbreak, 60);
    news(S, 'HEALTH', 4, `Leptospirosis cases surge after the flood${v.length ? `; ${(v.length * EVT).toLocaleString('en-US')} dead` : ''}`, `Doctors say residents waded through water contaminated by rat urine. Public hospitals have run out of doxycycline${S.services < 0.5 ? ', which was "in the procurement pipeline" for months' : ''}.`, { loc: locOf(S.civic.clinic), src: 'hospital' });
    startCrisis(S, 'lepto', { sev: 0.35, d: 4, deaths: v.length, len: 40 }); return; }
  if (ch(S, 0.00007)) { // pandemic
    S.pandemic = { until: S.day + ri(S, 420, 760), wave: 0 }; S.outbreak = Math.max(S.outbreak, 200); S.lockdown = true;
    news(S, 'HEALTH', 5, `PANDEMIC: a new virus reaches the Philippines; country under lockdown`, `Checkpoints went up at the bridges overnight. Jeepneys stopped running, the market was closed, and quarantine passes were issued one per household. Daily-wage earners say they will run out of food within a week.`, { loc: locOf(S.civic.clinic), src: 'pharmally' });
    startCrisis(S, 'pandemic', { sev: 0.9, deaths: 0, len: 360 }); return; }
  if (doy < 150 && ch(S, 0.0006)) { // drought
    S.drought = ri(S, 120, 240); E.farm = Math.max(30, E.farm - 6);
    news(S, 'FARMS', 4, `El Niño: Mindanao rice fields crack as the river runs low`, `Farmers say the irrigation canal promised in the last budget was never dug. Rice prices at Carbon Market rose overnight.`, { loc: DCENTER[3], src: 'x_rice-emergency' });
    startCrisis(S, 'drought', { sev: 0.5, d: 3, len: S.drought }); return; }
  if (ch(S, 0.00011)) { // earthquake
    const sev = 0.3 + R(S) * 0.65; let ruined = 0;
    for (let i = 0; i < N * N; i++) { const b = S.b[i]; if (b && (b.k === 'house' || b.k === 'shed' || b.k === 'sign') && b.st === 'ok' && ch(S, sev * (b.v === 0 ? 0.18 : 0.07))) { b.st = 'ruin'; ruined++; } }
    const v = crisisVictims(S, Math.round(sev * 4 * R(S)), () => true, 'quake'); S.mapVer++;
    const fake = S.schemes.filter(sc => !sc.found && (sc.k === 'insertion' || sc.k === 'laptops' || sc.k === 'parking'));
    news(S, 'TOWN', sev > 0.6 ? 5 : 4, `Magnitude ${(5 + sev * 2.2).toFixed(1)} earthquake shakes the Philippines; ${(ruined * 1000).toLocaleString('en-US')} homes collapse`, `${v.length ? `${(v.length * EVT).toLocaleString('en-US')} people died under fallen walls.` : 'Remarkably, no one died.'} Cracks opened in Malacañang's stairs. ${fake.length ? 'Engineers are asking why a "new" public building came down first.' : ''}`, { loc: DCENTER[1], src: 'yolanda' });
    if (fake.length && ch(S, 0.6)) expose(S, fake[0], 'flood');
    startCrisis(S, 'quake', { sev, deaths: v.length, displaced: ruined * 100 }); return; }
  if (ch(S, 0.00025)) { // market fire
    const mk = S.b[S.civic.market]; if (mk) mk.burnt = S.day + 300; S.mapVer++; E.smes = Math.max(20, E.smes - 8);
    const v = crisisVictims(S, R(S) < 0.4 ? 1 : 0, c => c.d === 2, 'fire');
    news(S, 'TOWN', 4, `Fire guts Carbon Market; ${ri(S, 180, 420)} stalls lost`, `The blaze started past midnight and burned for six hours. ${v.length ? `${v[0].first} ${v[0].fam}, a vendor sleeping at the stall, died. ` : ''}The fire truck bought last year "had no water pump installed," firefighters said.`, { loc: locOf(S.civic.market) });
    startCrisis(S, 'fire', { sev: 0.45, d: 2, deaths: v.length, displaced: 0, len: 60 }); return; }
  if (ch(S, 0.00008)) { // eruption
    S.ash = ri(S, 40, 90); const sev = 0.4 + R(S) * 0.6, disp = Math.round(sev * 90000);
    const v = crisisVictims(S, Math.round(sev * 3 * R(S)), c => c.d === 1 || c.d === 0, 'eruption'); E.farm = Math.max(30, E.farm - 8 * sev);
    for (let i = 0; i < N * N; i++) { const b = S.b[i]; if (b && b.k === 'house' && S.D[i] === 1 && b.st === 'ok' && ch(S, sev * 0.15)) b.st = 'ruin'; } S.mapVer++;
    news(S, 'TOWN', 5, `TAAL VOLCANO ERUPTS: ash column 14 km high; ${disp.toLocaleString('en-US')} flee Batangas and Cavite`, `Ash turned day into night and collapsed roofs across the farms. ${v.length ? `${(v.length * EVT).toLocaleString('en-US')} died, most of them elderly residents who could not be moved in time.` : 'No deaths were reported.'} Residents say they evacuated on their own before any official order came.`, { loc: DCENTER[3], src: 'taal' });
    startCrisis(S, 'eruption', { sev, d: 3, deaths: v.length, displaced: disp, len: 90 }); return; }
}
function dlabel(ds) { return ds.k === 'typhoon' ? ds.name : ds.k === 'drought' ? 'El Niño drought' : ds.k === 'eruption' ? 'Taal Volcano eruption' : ds.name.toLowerCase(); }
function officialResponse(S, ds) {
  const label = ds.k === 'typhoon' ? 'typhoon' : dlabel(ds), where = ds.d >= 0 ? DCENTER[ds.d] : locOf(S.civic.hall);
  const minor = ds.sev < 0.4; let told = 0;
  const pool = inOffice(S).filter(p => ['mayor', 'vm', 'coun', 'treas', 'eng'].includes(p.role) && ch(S, p.role === 'mayor' ? 0.95 : minor ? 0.12 : 0.3));
  for (const p of pool) {
    const say = p.role === 'mayor' || told < 2; if (say) told++;
    const exploit = p.greed * (0.45 + S.impunity) * boldness(S, p) * (1 - 0.5 * p.fear) * (bloc(p) === 'reform' ? 0.15 : 1);
    if (ch(S, cl(exploit * (minor ? 0.35 : 0.75)))) { // asks for a budget and turns it into a scandal
      const kind = p.role === 'eng' ? 'rehab' : ds.k === 'pandemic' && ch(S, 0.5) ? 'relief_overprice' : pick(S, ['relief_overprice', 'relief_overprice', 'ghost_evac', 'rotten', 'divert', 'rehab']);
      const amt = Math.round(ds.need * (0.3 + R(S) * 0.5) * 10) / 10, take = amt * (kind === 'rotten' ? 0.4 : kind === 'divert' ? 0.9 : 0.35 + S.impunity * 0.3);
      const sc = { id: S.nid++, k: kind, src: kind === 'rotten' ? 'yolanda' : kind === 'relief_overprice' ? 'pharmally' : 'flood', who: [p.id], firm: firm(S), day: S.day, amt, take, found: false, sloppy: 1.15, loc: where, d: ds.d >= 0 ? ds.d : 4, extra: { dis: label }, x: polX(S, p) };
      S.treasury -= amt; S.leakYear += take; S.stolen += take; S.stolenTerm += take; p.wealth += take; S.schemes.push(sc); p.lastSch = { k: kind, x: sc.x };
      ds.gov += (amt - take) * 0.6; ds.stolen += take; ds.scam = true;
      news(S, 'BUDGET', 2, `${ptitle(p)} asks for ${peso(amt)} emergency fund for the ${label}; Congress approves in 20 minutes`, `The special session waived public bidding "because people are hungry." Relief deliveries will be handled by ${sc.firm}.`, { loc: locOf(S.civic.hall), src: sc.src });
    } else if (p.honesty > 0.55 || bloc(p) === 'reform') { // helps
      const give = Math.round(ds.need * (0.12 + R(S) * 0.2) * 10) / 10; S.treasury -= give; ds.gov += give; p.charisma = cl(p.charisma + 0.03);
      for (const c of S.cit) if (c.hit === ds.id) c.trust = cl(c.trust + 0.03);
      if (say) news(S, 'TOWN', 2, `${ptitle(p)} wades into ${ds.d >= 0 ? DISTRICTS[ds.d] : 'the shelters'} with relief packs and a medical team`, `No tarpaulins, no photographers. ${give >= 10 ? `The ${peso(give)} relief drive reached families the barangay list had missed.` : 'Residents say it was the first official they saw all week.'}`, { loc: where });
    } else { // epal: relief stamped with a face
      const give = Math.round(ds.need * 0.1 * 10) / 10; S.treasury -= give; ds.gov += give; for (const c of S.cit) if (c.hit === ds.id && c.cls < 2 && ch(S, 0.5)) c.ayuda = p.clan || p.id;
      if (say && (!minor || ch(S, 0.35)) && S.day - (S.lastEpal || -999) > 60) { S.lastEpal = S.day; news(S, 'TOWN', 2, `Relief bags arrive with ${pname(p)}'s face printed larger than the rice`, `Each pack carried a sticker reading "Tulong mula kay ${p.first}" ("Help from ${p.first}"). Volunteers were told to wait for the photographer before handing them out.`, { loc: where, src: 'epal' }); }
    }
  }
}
function crisisStep(S) {
  for (const ds of S.dis) {
    if (ds.phase === 'done') continue;
    const age = S.day - ds.day, hit = S.cit.filter(c => c.hit === ds.id);
    if (age === 2) officialResponse(S, ds);
    if (age === 6 && ds.gov < ds.need * 0.5 && !ds.asked) { ds.asked = true; for (const c of hit) c.anger = cl(c.anger + 0.03); }
    if (age === 6 && ds.gov < ds.need * 0.5 && (ds.sev >= 0.4 || ds.stolen > 0) && S.day - (S.lastAsk || -999) > 150) { S.lastAsk = S.day;
      for (const c of hit) c.anger = cl(c.anger + 0.06);
      news(S, 'TOWN', 3, `"Nasaan ang tulong?" Evacuees in ${ds.d >= 0 ? DISTRICTS[ds.d] : 'the shelters'} paint WHERE IS THE AID on the school roof`, `Six days after the ${ds.k === 'pandemic' ? 'lockdown began' : 'disaster'}, families say they have received one pack of noodles each. ${ds.stolen > 0 ? 'Truckloads of relief were seen at a politician\'s warehouse.' : 'Officials blame "validation of beneficiary lists."'}`, { loc: ds.d >= 0 ? DCENTER[ds.d] : locOf(S.civic.school), src: ds.src });
    }
    // neighbors help each other: strength grows from what people have learned
    if (age >= 1 && age <= 30 && age % 3 === 0) {
      const helpers = S.cit.filter(c => !c.away && c.age > 15 && c.help > 0.3 && c.hit !== ds.id);
      const gap = Math.max(0, ds.need * 1.1 - ds.gov - ds.mutual), m = Math.min(gap, ds.need * 0.15 * helpers.reduce((a, c) => a + c.help * c.help, 0) / Math.max(1, S.cit.filter(c => c.age > 15).length) * (ds.gov < ds.need * 0.5 ? 1.6 : 1));
      ds.mutual += m;
      if (age === 9 && helpers.length && ds.mutual > ds.need * 0.2 && !ds.pantry && S.day - (S.lastPantry || -999) > 300) { ds.pantry = true; S.lastPantry = S.day;
        const org = helpers.reduce((a, c) => c.help + c.aware > a.help + a.aware ? c : a, helpers[0]); org.act = true;
        const lot = emptyLot(S, ds.d >= 0 ? ds.d : 1); if (lot >= 0) { S.b[lot] = { k: 'pantry', w: 1, d: 1, st: 'ok', until: S.day + 120 }; S.mapVer++; }
        news(S, 'TOWN', 3, `"Take what you need, give what you can": ${org.first} ${org.fam}'s bamboo cart becomes a community pantry`, `It started with one cart of vegetables and rice. Within a week ${(ri(S, 6, 25) * 100).toLocaleString('en-US')} pantries had opened across the country. ${S.faiths && S.faiths[0] ? `The ${S.faiths[0].name} opened its hall as a shelter.` : ''}`, { loc: lot >= 0 ? locOf(lot) : DCENTER[1], src: 'pantry' });
        const m2 = byRole(S, 'mayor'); if (m2 && bloc(m2) !== 'reform' && ch(S, 0.3 + S.impunity * 0.3)) { org.anger = cl(org.anger + 0.3);
          news(S, 'TOWN', 3, `Police ask pantry organizer ${org.first} ${org.fam} for "affiliations"; posters call the pantries a front`, `Donations doubled the next day. "Does helping people need a permit?" ${org.first} asked.`, { loc: lot >= 0 ? locOf(lot) : DCENTER[1], src: 'pantry' }); for (const c of S.cit) c.help = cl(c.help + 0.01); }
      }
    }
    if (S.day >= ds.end) {
      ds.phase = 'done';
      const covered = cl((ds.gov + ds.mutual) / ds.need), govShare = ds.gov / Math.max(1, ds.need);
      // citizens learn: when the state fails and neighbours step in, helping becomes a habit
      const lesson = cl(0.5 + (ds.mutual / Math.max(1, ds.need)) * 1.2 - govShare * 0.4 + (ds.stolen > 0 ? 0.15 : 0));
      for (const c of S.cit) c.help = cl(c.help + 0.12 * (lesson - c.help) * (c.hit === ds.id ? 1.5 : 0.6));
      S.mutual = avg(S.cit, 'help');
      const hunger = cl(1 - covered) * 0.25; S.ec.hunger = cl(S.ec.hunger + hunger);
      if (ds.k !== 'pandemic') for (const c of hit) c.anger = cl(c.anger + (1 - covered) * 0.12 + (ds.stolen > 0 ? 0.05 : 0));
      for (const c of hit) c.hit = 0;
      news(S, 'TOWN', 2, `After the ${dlabel(ds)}: ${Math.round(covered * 100)}% of needs met; neighbors gave ${Math.round(ds.mutual / Math.max(1, ds.gov + ds.mutual) * 100)}% of the help`, `The country's own count: ${peso(ds.gov)} in official relief reached families${ds.stolen ? `, ${peso(ds.stolen)} did not` : ''}, and residents' pantries and donations covered ${peso(ds.mutual)}. ${ds.deaths ? `${(ds.deaths * EVT).toLocaleString('en-US')} lives were lost.` : ''}`, { loc: ds.d >= 0 ? DCENTER[ds.d] : locOf(S.civic.hall) });
    }
  }
  // pandemic waves and lockdown
  if (S.pandemic) {
    const P = S.pandemic;
    if (S.day % 90 === 0 && S.day < P.until) { P.wave++; const v = crisisVictims(S, ri(S, 0, 2) + Math.round((1 - S.services) * 1.5), c => c.age > 50 || ch(S, 0.2), 'illness');
      S.ec.smes = Math.max(25, S.ec.smes * 0.93);
      news(S, 'HEALTH', 4, `Wave ${P.wave + 1}: ${(v.length * EVT).toLocaleString('en-US')} more deaths as public hospitals run out of oxygen`, `Families queue for oxygen refills at dawn. ${S.schemes.some(s => s.k === 'ppe' && !s.found) ? 'Masks bought at four times the market price are stacked unused in the warehouse.' : 'Nurses have not been paid hazard pay in three months.'}`, { loc: locOf(S.civic.clinic), src: 'hospital' }); }
    if (S.day >= P.until) { S.pandemic = null; S.lockdown = false; news(S, 'HEALTH', 4, `Lockdown lifted: the pandemic is declared over in the Philippines`, `Jeepneys are back and the market is open. ${S.cit.filter(c => c.pname && c.age < 18).length ? 'Many children lost a grandparent.' : ''} An audit of every emergency purchase has been promised.`, { loc: locOf(S.civic.plaza) }); }
  }
  if (S.drought > 0) { S.drought--; if (S.day % 30 === 0) S.ec.hunger = cl(S.ec.hunger + 0.01); }
  if (S.ash > 0) S.ash--;
  for (const i in S.b) { const b = S.b[i]; if (b.k === 'pantry' && S.day > b.until) { delete S.b[i]; S.mapVer++; } }
}

Object.assign(EXPOSE, DSCHEME); Object.assign(SCHEME_NAME, DSCHEME_NAME);
function disView(S) { return { active: S.dis.filter(d => d.phase !== 'done'), recent: S.dis.slice(-8).reverse(), mutual: S.mutual || 0, lockdown: !!S.lockdown, ash: S.ash || 0, drought: S.drought || 0 }; }
/* ---------- Taxes, fairness and infrastructure loans (engine 7) ----------
   Who pays: each tax lands differently on poor, middle and rich residents.
   Loans: projects are borrowed for, built (or padded and half-built), and must be repaid. */
const LENDERS = [
  { id: 'exim', n: 'Eastern Exim Bank', rate: [0.02, 0.03], term: 20, grace: 7, coll: true, pad: 1.1, note: 'a foreign state bank that names its own contractor and takes country revenue as collateral' },
  { id: 'pdb', n: 'Pacific Development Bank', rate: [0.01, 0.025], term: 25, grace: 8, coll: false, pad: 0.45, note: 'a development bank that requires open bidding' },
  { id: 'bank', n: 'Global dollar bonds', rate: [0.055, 0.08], term: 10, grace: 2, coll: false, pad: 1, note: 'dollar bonds sold to foreign funds at market rates' },
  { id: 'bond', n: 'Retail Treasury Bonds', rate: [0.065, 0.09], term: 7, grace: 0, coll: false, pad: 1, note: 'peso bonds sold to banks and wealthy families' }];
const PROJ = [
  { k: 'irrigation', n: 'Mindanao irrigation program', d: 3, cost: [225, 450], yrs: 2, coll: 'irrigation fees', eff: (S, q) => { S.ec.farm = Math.min(85, S.ec.farm + 7 * q); } },
  { k: 'bridge', n: 'Luzon–Samar bridge program', d: 4, cost: [300, 625], yrs: 3, coll: 'bridge tolls', eff: (S, q) => { S.ec.smes += 5 * q; S.ec.conf = cl(S.ec.conf + 0.03 * q); if (S.trade) S.trade.bridge = Math.max(S.trade.bridge, q); } },
  { k: 'road', n: 'farm-to-market road program', d: 2, cost: [150, 350], yrs: 1, coll: 'market stall rents', eff: (S, q) => { S.ec.farm = Math.min(85, S.ec.farm + 3 * q); S.ec.smes += 3 * q; } },
  { k: 'drain', n: 'Bicol flood-control program', d: 4, cost: [250, 550], yrs: 2, coll: 'water utility revenue', eff: (S, q) => { S.drainQ = Math.max(S.drainQ || 0, q); } },
  { k: 'hospital', n: 'regional specialty hospitals program', d: 1, cost: [375, 750], yrs: 3, coll: 'hospital income', eff: (S, q) => { for (let i = 0; i < 5; i++) S.ec.health[i] = cl(S.ec.health[i] + 0.07 * q * (i >= 3 ? 1.5 : 1)); } },
  { k: 'port', n: 'Visayas ports modernization program', d: 2, cost: [350, 700], yrs: 3, coll: 'port fees', eff: (S, q) => { S.ec.smes += 6 * q; S.ec.conf = cl(S.ec.conf + 0.04 * q); if (S.trade) S.trade.cap = Math.min(1.6, S.trade.cap + 0.2 * q); } }];
const fiscInit = (S) => { const E = S.ec; E.fees = 0.015; E.prop = 0.015; E.exempt = 0.2; E.arrears = 0; E.loanDue = 0; E.burden = [0, 0, 0];
  S.loans = []; S.fisc = { arrY: 0, seized: 0, lastRevolt: -999, lastAuction: -999, squeeze: [] }; };
function burden(S) { const E = S.ec;
  E.burden = [E.levy * 1.4 + E.fees * 1.6 + E.prop * 0.35, E.tax * 0.55 + E.levy * 0.8 + E.fees * 0.5 + E.prop * 1.0, (E.tax * 0.9 + E.prop * 0.8) * (1 - E.exempt) * (1 - E.evasion * 0.8) + E.levy * 0.25];
  return E.burden; }
const yearOf = (S, d) => cal(d != null ? d : S.day).y;
function loanTotal(S) { return S.loans.reduce((a, l) => a + (l.st === 'paid' ? 0 : l.bal), 0); }
// yearly repayment schedule, applied inside econYear
function loanService(S) {
  let due = 0; const y = yearOf(S);
  for (const l of S.loans) { if (l.st === 'paid') { l.due = 0; continue; }
    const t = y - l.y0, prin = t >= l.grace ? Math.min(l.bal, l.amt / Math.max(1, l.term - l.grace)) : 0;
    l.int = l.bal * l.rate; l.prin = prin; l.due = l.int + prin; due += l.due; }
  return due;
}
function payLoans(S, pay, due) {
  const f = due > 0 ? pay / due : 1;
  for (const l of S.loans) if (l.st !== 'paid' && l.due > 0) { const p = l.due * f; l.paid += p; l.bal = Math.max(0, l.bal - Math.max(0, p - l.int));
    if (l.bal < 0.05 && yearOf(S) - l.y0 >= l.grace) { l.bal = 0; l.st = 'paid';
      news(S, 'ECONOMY', 3, `The Philippines makes its last payment on the ${l.name} loan`, `The country borrowed ${peso(l.amt)} from ${l.lender} in Year ${l.y0} and repaid ${peso(l.paid)} in all. ${l.q < 0.35 ? 'The project it paid for never worked.' : 'The project is still in use.'}`, { loc: locOf(S.civic.hall), src: 'debt' }); } }
}
// Congress decides how to cover a squeeze: fair or unfair taxes
function fiscalSqueeze(S) {
  const E = S.ec, ctl = councilControl(S), m = byRole(S, 'mayor'), hall = locOf(S.civic.hall), due = E.loanDue + E.debtService;
  const why = E.arrears > 0 ? `The country is ${peso(E.arrears)} behind on its loan payments.` : `Loan and debt payments will take ${peso(due)} of this year's budget.`;
  if (ctl === 'reform' || (m && bloc(m) === 'reform' && ch(S, 0.5))) {
    const opt = pick(S, ['reassess', 'evasion', 'idle', E.fees > 0.03 ? 'cutfees' : 'evasion']);
    if (opt === 'reassess') { E.prop = cl(E.prop + 0.008, 0, 0.9); E.exempt = cl(E.exempt - 0.2); news(S, 'COUNCIL', 3, `Congress orders Forbes Park and Dasmariñas mansions reassessed at market value; some were still taxed at 1998 prices`, `${why} The reform bloc chose to tax property where the money is. Forbes Park homeowners' associations have filed a petition against it.`, { loc: DCENTER[0], src: 'rpvara' }); }
    else if (opt === 'idle') { E.prop = cl(E.prop + 0.005, 0, 0.9); E.exempt = cl(E.exempt - 0.12); news(S, 'COUNCIL', 3, `Idle-land tax passed on Forbes Park estates held for speculation`, `${why} Landowners who leave lots empty will pay an extra 5% a year. Three families with seats in Congress own most of the land affected.`, { loc: DCENTER[0], src: 'rpvara' }); }
    else if (opt === 'cutfees') { E.fees = cl(E.fees - 0.012, 0.005, 0.12); E.evasion = cl(E.evasion - 0.05); news(S, 'COUNCIL', 3, `Congress repeals excise taxes on fuel and motorcycles, sends the BIR after Makati instead`, `${why} The reform bloc says the country's ten largest taxpayers owe more in back taxes than all excise on jeepney fuel raises in a year.`, { loc: locOf(S.civic.market), src: 'train' }); }
    else { E.evasion = cl(E.evasion - 0.07); news(S, 'COUNCIL', 3, `BIR publishes list of the country's biggest tax delinquents`, `${why} Most names on the list are construction firms and families with seats in Congress.`, { loc: hall, src: 'train' }); }
    return; }
  const opt = pick(S, ['fees', 'levy', 'amilyar', 'amnesty', 'fees']);
  if (opt === 'fees') { E.fees = cl(E.fees + 0.015, 0, 0.9); const f = ri(S, 10, 40);
    news(S, 'COUNCIL', 3, `New excise taxes on fuel, sugary drinks and motorcycles; jeepney fares rise ₱${f > 25 ? 3 : 2}`, `${why} Congress also let local governments raise vendor, tricycle and barangay clearance fees. Economists say the poorest tenth of households will pay a larger share of income than the richest.`, { loc: locOf(S.civic.market), src: 'train' }); }
  else if (opt === 'levy') { E.levy = cl(E.levy + 0.012, 0, 0.9);
    news(S, 'COUNCIL', 3, `VAT exemptions on rice, sardines and medicine removed to pay the country's loans`, `${why} Economists say a tax on basic goods takes a larger share of a poor family's income than a rich one's.`, { loc: locOf(S.civic.market), src: 'train' }); }
  else if (opt === 'amilyar') { E.prop = cl(E.prop + 0.01, 0, 0.9); E.exempt = cl(E.exempt + 0.15);
    news(S, 'COUNCIL', 3, `Provincial homes reassessed upward under the new valuation law; Forbes Park estates kept at old values`, `${why} Property bills in Bicol, Samar and the Visayas will roughly double. Makati's schedule of values "is still under review", as it has been for 20 years.`, { loc: DCENTER[4], src: 'rpvara' }); }
  else { E.exempt = cl(E.exempt + 0.1); E.evasion = cl(E.evasion + 0.03); E.fees = cl(E.fees + 0.008, 0, 0.9);
    news(S, 'COUNCIL', 3, `Tax amnesty for "big taxpayers" passed alongside new fees for small ones`, `${why} Delinquent estates and firms may settle for 10% of what they owe. Sari-sari stores and market vendors will pay a new "business recovery fee."`, { loc: hall, src: 'train' }); }
}
// presidents borrow for infrastructure; some pad the loan
function loanDecide(S) {
  const E = S.ec, m = byRole(S, 'mayor'); if (!m) return;
  const active = S.loans.filter(l => l.st !== 'paid'), y = yearOf(S);
  const elec = (nextElectionDay(S) - S.day) < 730, ref = bloc(m) === 'reform';
  if (!ch(S, 0.18 + (elec ? 0.18 : 0) + m.greed * 0.15 - (ref ? 0.05 : 0))) return;
  const opts = PROJ.filter(p => !S.loans.some(l => l.k === p.k && (l.st !== 'paid' || y - l.y0 < 18))); if (!opts.length) return;
  const pj = pick(S, opts), exploit = m.greed * (0.45 + S.impunity) * boldness(S, m) * (1 - 0.5 * m.fear) * (ref ? 0.15 : 1);
  const L = ref ? (ch(S, 0.7) ? LENDERS[1] : LENDERS[2]) : pick(S, [LENDERS[0], LENDERS[0], LENDERS[1], LENDERS[2], LENDERS[3]]);
  const cost = Math.round((pj.cost[0] + R(S) * (pj.cost[1] - pj.cost[0])) * (S.cit.length / 360));
  const padded = ch(S, cl(exploit * L.pad * 0.8)), amt = Math.round(cost * (padded ? 1.3 + R(S) * 0.6 : 1));
  const take = padded ? Math.round((amt - cost) * (0.5 + R(S) * 0.4) + amt * 0.05) : 0, q = padded ? 0.15 + R(S) * 0.45 : 0.7 + R(S) * 0.3;
  const rate = Math.round((L.rate[0] + R(S) * (L.rate[1] - L.rate[0]) + (E.rateBump || 0)) * 1000) / 1000;
  let lot = emptyLot(S, pj.d); for (const d2 of [3, 2, 1, 4, 0]) if (lot < 0) lot = emptyLot(S, d2);
  const l = { id: S.nid++, k: pj.k, name: pj.n, lender: L.n, lid: L.id, amt, cost, rate, term: L.term, grace: L.grace, y0: y + 1, bal: amt, paid: 0, due: 0, q, st: 'build', done: S.day + pj.yrs * 365, coll: L.coll ? pj.coll : null, seized: false, lot, by: m.id };
  S.loans.push(l); if (lot >= 0) { S.b[lot] = { k: 'infra', w: 1, d: 1, st: 'build', sub: pj.k, lid: L.id }; S.mapVer++; }
  const share = Math.round(amt * MSCALE * 1e6 / Math.max(1, S.cit.length * PPL)), total = Math.round(amt * (1 + rate * (L.term - L.grace / 2) * 0.55));
  news(S, 'BUDGET', 3, `${peso(amt)} loan from ${L.n} for the ${pj.n} approved`, `${ptitle(m)} signed the loan with ${L.note}. ${(E.debtRatio || 0) > 0.2 ? 'Congress raised the borrowing ceiling again to approve it. ' : ''}Interest is ${(rate * 100).toFixed(1)}% a year, with payments starting in Year ${y + 1 + L.grace} and running to Year ${y + 1 + L.term}. With interest the country will repay about ${peso(total)}, or ₱${share.toLocaleString('en-US')} for every resident.${L.coll ? ` The ${pj.coll} are pledged as collateral.` : ''}`, { loc: lot >= 0 ? locOf(lot) : locOf(S.civic.hall), src: L.coll ? 'chico' : 'debt' });
  if (padded) { const eng = byRole(S, 'eng'), who = [m.id].concat(eng && eng.id !== m.id && eng.greed > 0.4 ? [eng.id] : []);
    const sc = { id: S.nid++, k: 'loanpad', src: L.coll ? 'chico' : 'flood', who, firm: firm(S), day: S.day, amt: amt - cost, take, found: false, sloppy: 1.1, loc: lot >= 0 ? locOf(lot) : locOf(S.civic.hall), d: pj.d, extra: { proj: pj.n, lender: L.n, total: amt, endY: y + 1 + L.term, tied: L.coll }, x: polX(S, m) };
    S.schemes.push(sc); S.leakYear += take; S.stolen += take; S.stolenTerm += take; m.wealth += take; m.lastSch = { k: 'loanpad', x: sc.x }; l.sch = sc.id; }
}
function loansDaily(S) {
  for (const l of S.loans) if (l.st === 'build' && S.day >= l.done) {
    const b = l.lot >= 0 ? S.b[l.lot] : null; S.mapVer++;
    if (l.q < 0.35) { l.st = 'idle'; l.broken = true; if (b) b.st = 'idle';
      news(S, 'TOWN', 4, `The ${peso(l.amt)} ${l.name} is "finished" but does not work`, `${l.k === 'irrigation' ? 'The pumps were installed above the river line and have never drawn water.' : l.k === 'bridge' ? 'Engineers closed the bridge a week after it opened because of cracks in two pillars.' : l.k === 'hospital' ? 'The building has no equipment, no water connection and no staff.' : l.k === 'drain' ? 'The pumping station floods along with the rest of Bicol.' : 'Contractors left months ago; the work stopped at half the planned length.'} The country will keep paying for it until Year ${l.y0 + l.term}.`, { loc: l.lot >= 0 ? locOf(l.lot) : locOf(S.civic.hall), src: l.lid === 'exim' ? 'chico' : 'flood' });
      const sc = l.sch && S.schemes.find(s => s.id === l.sch); if (sc && !sc.found && ch(S, 0.5)) expose(S, sc, 'press');
    } else { l.st = 'ok'; if (b) b.st = 'ok'; const pj = PROJ.find(p => p.k === l.k); pj.eff(S, l.q); const m = pol(S, l.by);
      news(S, 'TOWN', 2, `${l.name[0].toUpperCase() + l.name.slice(1)} opens`, `${m && bloc(m) === 'trapo' ? `Tarpaulins thanking ${pname(m)} lined the road to the ribbon-cutting, although residents are paying for it.` : 'The opening was a short ceremony with no tarpaulins.'} Repayments to ${l.lender} run until Year ${l.y0 + l.term}.`, { loc: l.lot >= 0 ? locOf(l.lot) : locOf(S.civic.hall) }); }
  }
}
function fiscYear(S) {
  const E = S.ec;
  // default: unpaid amounts compound at penalty rates; lenders seize what was pledged; nobody steps in
  if (E.arrears > 0.5) { S.fisc.arrY++; E.arrears *= 1.12; E.rateBump = (E.rateBump || 0) + 0.004;
    if (S.fisc.arrY === 1) news(S, 'ECONOMY', 5, `The Philippines defaults: ${peso(E.arrears)} in loan payments missed`, `The treasurer told lenders the country cannot pay. Unpaid amounts now grow at 12% a year, and every future loan will cost more. Salaries of teachers and health workers are being delayed.`, { loc: locOf(S.civic.hall), src: 'debt' });
    for (const l of S.loans) if (l.coll && !l.seized && l.st !== 'paid' && ch(S, 0.6)) { l.seized = true; S.fisc.seized += 0.05; E.conf = cl(E.conf - 0.08); for (const c of S.cit) c.anger = cl(c.anger + 0.04);
      news(S, 'ECONOMY', 5, `${l.lender} takes over the country's ${l.coll} after missed payments`, `Under the loan contract, ${l.lender} now collects the ${l.coll} until the debt is settled. Lawyers say the agreement was signed under foreign law and that the country "waived immunity." Residents' fees will now go abroad.`, { loc: l.lot >= 0 ? locOf(l.lot) : locOf(S.civic.hall), src: 'chico' }); } }
  else S.fisc.arrY = 0;
  const squeeze = E.arrears > 0 || (E.loanDue + E.debtService) > S.budget * 0.16 || S.budget < 2.3 * S.cit.length * 0.75;
  if (squeeze) fiscalSqueeze(S);
  else if (councilControl(S) === 'reform' && E.fees > 0.02 && ch(S, 0.3)) { E.fees = cl(E.fees - 0.01, 0.005, 0.12); news(S, 'COUNCIL', 2, `Congress lowers excise taxes on fuel and basic goods`, `With loan payments under control, the reform bloc rolled back last term's taxes on small earners.`, { loc: locOf(S.civic.market), src: 'train' }); }
  // tax-delinquency auctions of poor homes when property tax bites
  const b = burden(S);
  if (E.prop > 0.025 && b[0] > 0.12 && ch(S, 0.5)) { S.fisc.lastAuction = S.day;
    const v = S.cit.filter(c => c.cls === 0 && (c.d === 4 || c.d === 2) && c.age > 25); const n = Math.min(v.length, ri(S, 2, 6)); const clan = pick(S, inOffice(S).filter(p => p.clan)) || byRole(S, 'mayor');
    for (let k = 0; k < n; k++) { const c = v[Math.floor(R(S) * v.length)]; c.anger = cl(c.anger + 0.2); c.trust = cl(c.trust - 0.1); c.mem = cl(c.mem + 0.1); } if (clan) clan.wealth += n * 2;
    news(S, 'TOWN', 3, `${(n * EVT * 5).toLocaleString('en-US')} families in Bicol and Visayas lose homes at a tax-delinquency auction`, `The lots sold for a fraction of their value${clan && clan.clan ? ` to a firm whose directors include relatives of the ${clan.clan} family` : ''}. Most owners said they could not pay the new property bills.`, { loc: DCENTER[4], src: 'rpvara' }); }
}
function fiscMonth(S) {
  const E = S.ec, b = burden(S), tot = E.tax + E.levy + E.fees + E.prop;
  for (const c of S.cit) { const x = b[c.cls] - 0.13; if (x > 0) c.anger = cl(c.anger + x * 0.05); if (c.cls === 0 && b[0] > b[2] + 0.04) c.trust = cl(c.trust - 0.002); }
  if (tot > 0.24) { E.evasion = cl(E.evasion + (tot - 0.24) * 0.04); E.smes = Math.max(1, E.smes * (1 - (tot - 0.24) * 0.03)); }
  if (Math.max(b[0], b[1]) > 0.17 && ch(S, 0.06)) { S.fisc.lastRevolt = S.day; const poor = b[0] >= b[1];
    for (const c of S.cit) if (poor ? c.cls === 0 : c.cls === 1) { c.anger = cl(c.anger + 0.06); c.aware = cl(c.aware + 0.03); }
    news(S, 'PROTEST', 4, poor ? `Vendors, tricycle drivers and sari-sari owners strike against new fees` : `Homeowners march on the assessor's office over property tax bills`, poor ? `The Visayas closed for a day. "We pay fees every morning before we sell a single egg," said a fish vendor. "The families in Forbes Park pay less than we do."` : `Teachers, nurses and clerks say their tax is withheld from every payslip while the country's largest landowners settle for amnesties.`, { loc: poor ? locOf(S.civic.market) : locOf(S.civic.hall), src: poor ? 'train' : 'rpvara' }); }
}
function fiscView(S) { const E = S.ec; burden(S);
  return { loans: S.loans.slice(-10).reverse(), total: loanTotal(S) + E.debt, loanBal: loanTotal(S), due: E.loanDue || 0, service: E.debtService || 0, arrears: E.arrears || 0, burden: E.burden, fees: E.fees, prop: E.prop, levy: E.levy, tax: E.tax, exempt: E.exempt, evasion: E.evasion, perRes: (loanTotal(S) + E.debt) * MSCALE * 1e6 / Math.max(1, S.cit.length * PPL) }; }
const FSCHEME = { loanpad: (S, sc, a) => [`Padded loan: the ${sc.extra.proj} cost ${peso(sc.amt)} more than comparable work`, `Auditors compared the ${peso(sc.extra.total)} project, funded by ${sc.extra.lender}, with similar works elsewhere. ${a} signed the loan; ${sc.firm} won the contract ${sc.extra.tied ? 'without bidding, a condition set by the lender' : 'as the only bidder'}. Residents will be repaying it until Year ${sc.extra.endY}.`] };
Object.assign(EXPOSE, FSCHEME); SCHEME_NAME.loanpad = 'padded loan projects';

/* ---------- Islands, trade and local governments (engine 10) ----------
   Luzon, the Visayas and Mindanao produce different things and ship the difference between their ports.
   Storms halt sailings, ferries sink, customs lets smuggled rice through, mayors charge trucks "pass-through"
   fees and governors ban pork from islands with swine fever. What does not arrive raises that island's prices.
   Each city or municipality has its own mayor and each province a governor, elected every three years with a
   three-term limit; they get a share of national taxes, and some steal it. Patterns: EO 41 (2023) on
   pass-through fees, provincial ASF pork bans (2019–2023), the 2008 Princess of the Stars sinking, PIDS on
   cabotage and shipping costs, the Mandanas-Garcia ruling on local tax shares, and Senate probes of rice smuggling. */
const GOODS = ['rice', 'fish', 'pork', 'sugar', 'fruit', 'goods'];
const GLABEL = { rice: 'rice', fish: 'fish', pork: 'pork', sugar: 'sugar', fruit: 'bananas and coconut', goods: 'factory goods and fuel' };
const PROD = [[1.05, 0.8, 1.05, 0.35, 0.35, 1.55], [0.75, 1.3, 1.0, 1.9, 0.75, 0.75], [1.15, 1.35, 0.95, 0.55, 2.1, 0.45]]; // per head, by island group
const CONS = [1, 1, 1, 0.7, 0.6, 1.1];
const BASKET = [0.4, 0.2, 0.15, 0.05, 0.05, 0.15]; // share of a household's spending
const PAIRS = [[0, 1, 0.11, 1.0], [1, 2, 0.1, 0.9], [0, 2, 0.06, 1.5]]; // island a, island b, sailing capacity per head, cost
const LCLANS = ['Lacsamana', 'Magsino', 'Dimayuga', 'Macaraeg', 'Sevilla', 'Montejo', 'Ybañez', 'Escaño', 'Alcantara', 'Buenaflor', 'Dalisay', 'Tumampos', 'Gahaman', 'Dela Plata', 'Villaroyo', 'Tongco'];
const LSCHEME = {
  ghost: { n: 'ghost barangay health stations', src: 'flood', h: (l, o, a) => [`COA flags ${a} in "completed" barangay health stations in ${l.name} that no one can find`, `Auditors visited 14 sites listed as finished in ${l.prov}. Nine were empty lots; five were the same building photographed from different sides. ${o} says the report is "politically motivated."`] },
  quarry: { n: 'quarry permits', src: 'flood', h: (l, o, a) => [`Quarry operators in ${l.prov} paid ${o} for permits, ex-aide says`, `The former aide says ${a} in "facilitation" went to ${o.startsWith('Governor') ? 'the provincial capitol' : 'city hall'} while riverbanks were stripped of gravel. Residents downstream blame the quarries for worse floods.`] },
  jueteng: { n: 'illegal numbers protection', src: 'jueteng', h: (l, o, a) => [`Jueteng collectors name ${o} as protector in ${o.startsWith('Governor') ? l.prov : l.name}`, `A collector's ledger lists monthly payments totalling ${a} to "the office." Bets are still taken openly in the public market.`] },
  passfee: { n: 'pass-through fees', src: 'eo41', h: (l, o, a) => [`Truckers pay ${a} a year in "pass-through" fees on national roads in ${l.prov}`, `${o}'s ordinance charges every cargo truck that crosses the ${o.startsWith('Governor') ? 'province' : 'city'}, though the roads were built with national funds. Truckers say the cost ends up in the price of vegetables.`] },
  payroll: { n: 'ghost job orders', src: 'flood', h: (l, o, a) => [`${l.name.endsWith(' City') ? l.name : l.name + ' city'} hall payroll swells with "job order" workers before the election`, `COA found ${a} paid to casual workers, many of them campaign volunteers and some who say they never worked a day. ${o} calls them "frontliners."`] },
  relief: { n: 'local relief packs', src: 'yolanda', h: (l, o, a) => [`${l.name} relief packs priced at double, suppliers linked to ${o}'s relatives`, `The city bought ${a} in rice, noodles and canned goods without bidding after the disaster. Two suppliers share an address with the mayor's sister.`] }
};
const offName = o => o.first + ' ' + o.fam;
function mkOff(S, l, o) { // a local official (not one of the national agents)
  const dyn = o && o.dyn != null ? o.dyn : ch(S, 0.72), fam = o && o.fam ? o.fam : dyn ? pick(S, LCLANS) : pick(S, SUR);
  const ref = o && o.ref != null ? o.ref : !dyn && ch(S, 0.35);
  return { first: pick(S, FIRST), fam, dyn, ref, party: ref ? 'BL' : pick(S, ['KBA', 'UNA', 'KBA', 'UNA', 'IND']), greed: ref ? 0.15 + R(S) * 0.25 : 0.35 + R(S) * 0.5, terms: 1, st: 'office', since: S.day, wealth: 1 };
}
function lguFor(S, d) { const L = S.lgu.filter(l => l.d === d); if (!L.length) return 0; let w = 0; for (const l of L) w += l.r * l.r; let r = R(S) * w; for (const l of L) { r -= l.r * l.r; if (r <= 0) return l.id; } return L[0].id; }
const groupOf = d => DGROUP[d];
function islesInit(S) {
  for (const l of S.lgu) { l.mayor = mkOff(S, l); l.svc = 0.5 + R(S) * 0.15; l.leak = 0; l.scandals = 0; l.pop = 0; }
  S.prov = {}; for (const l of S.lgu) if (l.prov !== 'Metro Manila' && !S.prov[l.prov]) S.prov[l.prov] = { gov: mkOff(S, l), seat: l.id };
  S.lsch = []; S.lstolen = 0;
  S.trade = { rp: [1, 1, 1], vol: ROUTES.map(() => 0), flow: [0, 0, 0], unmet: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]], cost: [1, 1, 1], halt: 0, haltSeen: -1, fee: [0, 0, 0], cap: 1, bridge: 0, cabo: 0, asf: null, ban: [false, false, false], smug: 0, sank: null, lastGap: -999, lastCabo: -999, eo: 0, farm0: S.ec.farm };
  for (const c of S.cit) if (c.lg == null) c.lg = lguFor(S, c.d);
}
const pres = S => byRole(S, 'mayor');
const allied = (S, o) => { const p = pres(S); return !!p && o.party === p.party; };
// ---- trade ----
function tradeDaily(S) {
  const T2 = S.trade;
  if (S.storm) { T2.halt++; if (T2.haltSeen !== S.stormN) { T2.haltSeen = S.stormN; if (S.storm.pow < 0.7 && !ch(S, 0.15)) return; const n = ri(S, 3, 40) * 1000;
    news(S, 'TRADE', 2, `Coast Guard halts sea trips as Typhoon ${S.storm.name} nears; ${n.toLocaleString('en-US')} passengers stranded`, `Ferries and cargo ships stayed in port at Batangas, Matnog and Cebu. Trucks of rice and vegetables bound for the Visayas and Mindanao are queued for kilometers.`, { loc: locOf(S.lgu.find(l => l.name === 'Batangas City').pier), src: 'ferry' }); } }
  const sk = T2.sank; if (sk && S.day === sk.verdict) {
    T2.sank = null;
    if (S.impunity > 0.55 || ch(S, 0.3)) news(S, 'TRADE', 3, `Board of Marine Inquiry fines ${sk.line}; its other ships keep sailing`, `The board blamed the captain, who died in the sinking. Families of the ${sk.dead} dead are still waiting for compensation. The owner is a known campaign donor.`, { loc: sk.loc, src: 'ferry' });
    else { T2.cap = Math.max(0.6, T2.cap - 0.05); news(S, 'TRADE', 3, `${sk.line} loses its franchise after the ${sk.ship} sinking`, `The Board of Marine Inquiry found the ship should never have sailed into the storm. Fares on the route rose as rivals took over.`, { loc: sk.loc, src: 'ferry' }); }
  }
}
function tradeMonth(S) {
  const T2 = S.trade, E = S.ec, popG = [0, 0, 0]; for (const c of S.cit) popG[groupOf(c.d)]++;
  const tot = Math.max(1, popG[0] + popG[1] + popG[2]), farmF = cl(E.farm / (T2.farm0 || 55), 0.4, 1.3);
  const stormy = cl(T2.halt / 30); T2.halt = 0;
  // production and need, by island
  const sur = [0, 1, 2].map(g => GOODS.map((gd, j) => {
    let m = PROD[g][j];
    if (j <= 1 || j === 3 || j === 4) m *= j === 1 ? 1 : farmF;
    if (S.drought > 0 && g === 2 && (j === 0 || j === 4)) m *= 0.7; if (S.drought > 0 && g === 1 && j === 3) m *= 0.8;
    if (S.ash > 0 && g === 0 && j <= 1) m *= 0.82;
    if (stormy > 0 && g <= 1 && (j === 1 || j === 0)) m *= 1 - 0.35 * stormy;
    if (T2.asf && T2.asf.g === g && j === 2) m *= 0.55;
    if (T2.smug > 0 && (j === 0 || j === 3)) m *= 1.08; // smuggled imports land in every port
    return popG[g] * (m - CONS[j]);
  }));
  // shipping between islands: capacity, cost, bans
  const capOf = p => tot * p[2] * T2.cap * (1 - stormy) * (p[0] === 0 && p[1] === 1 ? 1 + 0.4 * T2.bridge : 1);
  const costOf = p => p[3] * (0.7 + 0.3 * S.prices) * (1 + T2.fee[p[0]] + T2.fee[p[1]] + 0.15 * S.impunity) * (p[0] === 0 && p[1] === 1 ? 1 - 0.25 * T2.bridge : 1) * (1 - 0.15 * T2.cabo);
  const left = PAIRS.map(capOf), flow = [0, 0, 0], inCost = [0, 0, 0], inVol = [0, 0, 0];
  const unmet = [0, 1, 2].map(() => GOODS.map(() => 0));
  for (let j = 0; j < GOODS.length; j++) for (let g = 0; g < 3; g++) {
    let need = -sur[g][j]; if (need <= 0) continue;
    for (let k = 0; k < PAIRS.length && need > 0; k++) { const p = PAIRS[k]; if (p[0] !== g && p[1] !== g) continue; const o = p[0] === g ? p[1] : p[0];
      if (j === 2 && T2.asf && T2.asf.g === o && T2.ban[g]) continue; // provinces refuse pork from the infected island
      const q = Math.min(need, Math.max(0, sur[o][j]), left[k]); if (q <= 0) continue;
      need -= q; sur[o][j] -= q; left[k] -= q; flow[k] += q; inCost[g] += q * costOf(p); inVol[g] += q; }
    unmet[g][j] = need / Math.max(1, popG[g] * CONS[j]);
  }
  T2.flow = flow; T2.unmet = unmet.map(u => u.map(v => Math.round(v * 1000) / 1000));
  for (let g = 0; g < 3; g++) {
    T2.cost[g] = inVol[g] ? inCost[g] / inVol[g] : 1;
    const gap = GOODS.reduce((a, gd, j) => a + BASKET[j] * unmet[g][j], 0);
    const target = cl(1 + 0.9 * gap + 0.12 * (T2.cost[g] - 1) * Math.min(1, inVol[g] / Math.max(1, popG[g] * 0.3)), 0.85, 1.8);
    T2.rp[g] += (target - T2.rp[g]) * 0.35;
  }
  // which routes carry the flow (drives the ships on the map)
  T2.vol = ROUTES.map(r => { const a = groupOf(S.lgu.find(l => l.name === r[0]).d), b = groupOf(S.lgu.find(l => l.name === r[1]).d); if (a === b) return stormy > 0.5 ? 0 : 1; const k = PAIRS.findIndex(p => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a)); const n = ROUTES.filter(r2 => { const a2 = groupOf(S.lgu.find(l => l.name === r2[0]).d), b2 = groupOf(S.lgu.find(l => l.name === r2[1]).d); return (a2 === PAIRS[k][0] && b2 === PAIRS[k][1]) || (a2 === PAIRS[k][1] && b2 === PAIRS[k][0]); }).length; return Math.round(flow[k] / n / Math.max(1, tot * 0.012) * 10) / 10; });
  const used = flow.reduce((a, b) => a + b, 0) / Math.max(1, PAIRS.reduce((a, p) => a + capOf(p), 0) || 1);
  E.smes += (Math.min(1, used) - 0.5) * 0.3 - (T2.rp[1] + T2.rp[2] - 2) * 0.6;
  if (T2.smug > 0) { T2.smug--; E.farm = Math.max(25, E.farm - 0.35); S.treasury -= 0.8; }
  if (T2.asf) { T2.asf.left--; if (T2.asf.left <= 0) { news(S, 'TRADE', 2, `Pork bans lifted as swine fever recedes in ${GN(T2.asf.g)}`, `Hog raisers who lost their herds are still waiting for the promised indemnity. Pork prices remain above pre-outbreak levels.`, { loc: DCENTER[T2.asf.g === 0 ? 1 : T2.asf.g === 1 ? 2 : 3], src: 'asf' }); T2.asf = null; T2.ban = [false, false, false]; } }
  for (let g = 0; g < 3; g++) T2.fee[g] = Math.max(0, T2.fee[g] - 0.002);
  tradeEvents(S, popG);
}
function tradeEvents(S, popG) {
  const T2 = S.trade, rice = g => Math.round(50 * S.prices * T2.rp[g]);
  // inter-island price gaps
  const hi = [0, 1, 2].reduce((a, g) => T2.rp[g] > T2.rp[a] ? g : a, 0);
  if (S.day - T2.lastGap > 330 && T2.rp[hi] - Math.min(...T2.rp) > 0.12 && ch(S, 0.35)) { T2.lastGap = S.day; const lo = [0, 1, 2].reduce((a, g) => T2.rp[g] < T2.rp[a] ? g : a, 0);
    const short = GOODS.map((g, j) => [g, T2.unmet[hi][j]]).filter(x => x[1] > 0.05).sort((a, b) => b[1] - a[1]).map(x => GLABEL[x[0]]);
    news(S, 'TRADE', 3, `Rice costs ₱${rice(hi)} a kilo in ${GN(hi)}, ₱${rice(lo)} in ${GN(lo)}`, `Ships cannot carry enough ${short.length ? short.slice(0, 2).join(' and ') : 'cargo'} between the islands. ${T2.fee[hi] > 0.05 ? 'Truckers add the pass-through fees charged by local governments. ' : ''}${T2.cost[hi] > 1.4 ? 'Freight rates are among the highest in the region.' : 'Traders blame port delays.'}`, { loc: DCENTER[hi === 0 ? 1 : hi === 1 ? 2 : 3], src: T2.fee[hi] > 0.05 ? 'eo41' : 'cabotage' }); }
  // cabotage: domestic shipping costs more than going through a foreign port
  if (!T2.cabo && S.day - T2.lastCabo > 1500 && Math.max(...T2.cost) > 1.35 && ch(S, 0.08)) { T2.lastCabo = S.day;
    news(S, 'TRADE', 3, `Study: shipping a container from Manila to Cagayan de Oro costs more than sending it via Kaohsiung`, `Economists blame the cabotage rule that keeps foreign ships off domestic routes and lets a few local lines set rates. Shipowners say the problem is old ports.`, { loc: locOf(S.lgu.find(l => l.name === 'Cagayan de Oro').pier), src: 'cabotage' });
    if (councilControl(S) === 'reform' && ch(S, 0.6)) { T2.cabo = 1; news(S, 'COUNCIL', 3, `Congress lets foreign ships carry cargo between Philippine ports`, `Shipowners' groups warned of job losses; exporters in Mindanao welcomed the vote.`, { loc: locOf(S.civic.hall), src: 'cabotage' }); } }
  // pass-through fees pile up until the President bans them
  const fee = (T2.fee[0] + T2.fee[1] + T2.fee[2]) / 3, m = pres(S);
  if (fee > 0.06 && S.day - T2.eo > 1500 && m && (bloc(m) === 'reform' || S.prices > 1.15 || ch(S, 0.15)) && ch(S, 0.3)) { T2.eo = S.day; T2.fee = T2.fee.map(f => f * 0.35);
    const defy = S.lgu.filter(l => l.mayor.greed > 0.7).slice(0, 3).map(l => l.name);
    news(S, 'TRADE', 3, `President ${pname(m)} orders local governments to stop charging trucks "pass-through" fees`, `The order bars fees on vehicles carrying goods over national roads. ${defy.length ? `City halls in ${defy.join(', ')} say they will keep collecting until a court says otherwise.` : 'Truckers expect vegetable prices to ease.'}`, { loc: locOf(S.civic.hall), src: 'eo41' }); }
  // African swine fever: provinces ban pork from the infected island
  if (!T2.asf && ch(S, 0.012)) { const g = pick(S, [0, 0, 1, 2]), l = pick(S, S.lgu.filter(x => groupOf(x.d) === g)); T2.asf = { g, left: ri(S, 8, 22) };
    news(S, 'TRADE', 3, `African swine fever confirmed in ${l.prov} hog farms`, `Quarantine teams are culling pigs within a kilometer of the farms. Backyard raisers say the indemnity does not cover a sow.`, { loc: [l.x, l.z], src: 'asf' });
    for (let o = 0; o < 3; o++) if (o !== g && ch(S, 0.75)) { T2.ban[o] = true; const govs = Object.keys(S.prov).filter(p => groupOf(S.lgu[S.prov[p].seat].d) === o); const pv = pick(S, govs), gv = S.prov[pv].gov;
      news(S, 'LOCAL', 3, `Governor ${offName(gv)} bans pork from ${GN(g)}; checkpoints at the ${pv} border`, `Trucks and ferries are searched for pork and processed meat. ${ch(S, 0.5) ? 'The national government asked provinces to allow inspected meat; several governors refused, citing local autonomy.' : 'Pork prices rose overnight.'}`, { loc: [S.lgu[S.prov[pv].seat].x, S.lgu[S.prov[pv].seat].z], src: 'asf' }); } }
  // smuggling through ports
  if (!T2.smug && ch(S, 0.006 * (0.5 + S.impunity))) { T2.smug = ri(S, 6, 18); const l = pick(S, S.lgu.filter(x => x.port));
    news(S, 'TRADE', 3, `Smuggled rice and sugar flood ${GN(groupOf(l.d))} markets; farmers cannot sell their harvest`, `Containers declared as "construction materials" cleared the ${l.name} port in hours. Farmgate prices for palay fell below production cost.`, { loc: locOf(l.pier), src: 'smuggle' });
    if (ch(S, 0.5)) news(S, 'INQUIRY', 3, `Senate hearing on agricultural smuggling: customs officials cannot say who imported the rice`, `Senators asked why no smuggler has been jailed under the anti-agricultural smuggling law. A customs collector was reassigned, not charged.`, { loc: locOf(S.civic.hall), src: 'smuggle' }); }
  // a ferry sinks
  const stormy = !!S.storm || S.day % 365 > 170 && S.day % 365 < 300;
  if (!T2.sank && ch(S, 0.0018 * (0.6 + S.impunity) * (stormy ? 2.5 : 1) * (1.2 - S.audit))) {
    const r = pick(S, ROUTES), a = S.lgu.find(l => l.name === r[0]), b = S.lgu.find(l => l.name === r[1]), line = pick(S, ['Bagong Dagat Lines', 'Mabuhay Sea Transport', 'Estrella del Mar Shipping', 'Tres Islas Ferries']), ship = 'MV ' + pick(S, ['Reina del Sur', 'Doña Pilar', 'Princess of the Islands', 'Star of the South', 'San Lorenzo']);
    const dead = ri(S, 40, 900), ws = locOf(a.pier), we = locOf(b.pier), loc = [Math.round((ws[0] + we[0]) / 2), Math.round((ws[1] + we[1]) / 2)];
    T2.sank = { line, ship, dead, loc, verdict: S.day + ri(S, 120, 400) };
    news(S, 'TRADE', 5, `${ship} capsizes between ${a.name} and ${b.name}; ${dead} feared dead`, `The ferry left port ${S.storm ? `as Typhoon ${S.storm.name} approached` : 'overloaded, with more passengers than its manifest listed'}. Coast Guard divers are searching the hull. Relatives crowd the ${line} office for a list of names.`, { loc, src: 'ferry' });
    for (const c of S.cit) if (groupOf(c.d) === groupOf(b.d)) { c.anger = cl(c.anger + 0.05); c.trust = cl(c.trust - 0.03); }
  }
}
// ---- local governments ----
function lguMonth(S) {
  const p = pres(S), anger = new Array(S.lgu.length).fill(0), n = new Array(S.lgu.length).fill(0);
  for (const c of S.cit) { const k = c.lg != null ? c.lg : 0; anger[k] += c.anger; n[k]++; }
  for (const l of S.lgu) {
    const o = l.mayor; l.pop = n[l.id]; l.anger = n[l.id] ? anger[l.id] / n[l.id] : 0.3;
    if (o.st === 'susp' && S.day >= o.back) { o.st = 'office'; news(S, 'LOCAL', 1, `Mayor ${offName(o)} returns to ${l.name} city hall after suspension`, `Supporters lined the road with tarpaulins.`, { loc: locOf(l.hall) }); }
    const ally = p && o.party === p.party;
    l.svc += (cl(0.3 + 0.4 * S.services + 0.3 * (1 - o.greed) + (ally ? 0.05 : -0.04) - Math.min(0.2, l.leak * 0.04)) - l.svc) * 0.05; l.leak *= 0.97;
    if (o.st === 'office' && ch(S, 0.006 * Math.pow(o.greed, 1.5) * (0.4 + S.impunity))) lguScheme(S, l, o, 'mayor');
    if (o.ref && o.st === 'office' && ch(S, 0.0015)) news(S, 'LOCAL', 2, pick(S, [`${l.name} posts every contract and receipt online`, `${l.name} opens its budget hearings to the public`, `${l.name} city hall bans tarpaulins with officials' faces`]), `Mayor ${offName(o)} says residents can check each peso. The city's audit has come back clean for ${o.terms > 1 ? o.terms + ' terms' : 'the first time in years'}.`, { loc: locOf(l.hall), src: 'march' });
  }
  for (const pv in S.prov) { const g = S.prov[pv].gov, l = S.lgu[S.prov[pv].seat]; if (g.st === 'office' && ch(S, 0.004 * Math.pow(g.greed, 1.5) * (0.4 + S.impunity))) lguScheme(S, l, g, 'gov'); else if (g.st === 'susp' && S.day >= g.back) g.st = 'office'; }
  // exposure of local schemes
  for (const s of S.lsch) {
    if (s.found || S.day - s.day < 30) continue;
    if (!ch(S, 0.025 * (0.3 + S.audit + S.press))) continue;
    s.found = true; const l = S.lgu[s.l], o = s.who === 'gov' ? (S.prov[l.prov] || {}).gov : l.mayor; if (!o) continue;
    const t = (s.who === 'gov' ? 'Governor ' : 'Mayor ') + offName(o), [h, b] = LSCHEME[s.k].h(l, t, peso(s.amt));
    news(S, 'LOCAL', 3, h, b, { loc: locOf(l.hall), src: LSCHEME[s.k].src }); l.scandals++; for (const c of S.cit) if (c.lg === l.id) c.anger = cl(c.anger + 0.04);
    const r = R(S);
    if (r < S.ombud * 0.45) { o.st = 'susp'; o.back = S.day + 180; news(S, 'LOCAL', 2, `Ombudsman suspends ${t} for six months`, `The preventive suspension lets investigators review the records. ${o.dyn ? `The ${o.fam} family's allies on the ${t.startsWith('Governor') ? 'provincial board' : 'city council'} called it harassment.` : `Supporters held a prayer rally outside the ${t.startsWith('Governor') ? 'provincial capitol' : 'city hall'}.`}`, { loc: locOf(l.hall) }); }
    else if (r < S.ombud * 0.6) { const old = offName(o); const nw = mkOff(S, l, { dyn: false }); nw.terms = 0; if (s.who === 'gov') S.prov[l.prov].gov = nw; else l.mayor = nw; S.impunity = cl(S.impunity - 0.005);
      news(S, 'LOCAL', 3, `${old} dismissed from service and barred from office for life`, `The Ombudsman found grave misconduct in the ${LSCHEME[s.k].n} case. ${offName(nw)}, the vice ${s.who === 'gov' ? 'governor' : 'mayor'}, took the oath the same afternoon.`, { loc: locOf(l.hall) }); }
  }
  if (S.lsch.length > 400) S.lsch = S.lsch.filter(s => !s.found || S.day - s.day < 2000);
}
function lguScheme(S, l, o, who) {
  const crisis = S.dis && S.dis.find(d => d.d === l.d && S.day - d.day < 90);
  const k = crisis && ch(S, 0.6) ? 'relief' : pick(S, ['ghost', 'ghost', 'quarry', 'jueteng', 'payroll', l.port || ch(S, 0.5) ? 'passfee' : 'ghost']);
  const amt = (0.02 + R(S) * 0.2) * (who === 'gov' ? 1.4 : 1) * (0.6 + l.r / 4);
  S.lsch.push({ l: l.id, k, amt, day: S.day, found: false, who }); S.lstolen += amt; l.leak += amt; o.wealth += amt;
  if (k === 'passfee') S.trade.fee[groupOf(l.d)] = cl(S.trade.fee[groupOf(l.d)] + 0.03, 0, 0.4);
}
function lguYear(S, y) {
  const p = pres(S); if (!p) return;
  const al = S.lgu.filter(l => l.mayor.party === p.party).length;
  if (y === 2 || y % 6 === 2) news(S, 'LOCAL', 2, `Local governments get their share of national taxes; ${al} of ${S.lgu.length} city halls are run by the President's party`, `Since the Supreme Court's Mandanas ruling, cities and provinces receive a larger share of national taxes. Mayors outside the President's party say their projects still wait longest for release.`, { loc: locOf(S.civic.hall), src: 'mandanas' });
}
function localElection(S) {
  const p = pres(S); let dyn = 0, ref = 0, swaps = [], upsets = [], kept = 0;
  const run = (l, o, set, title) => {
    const limited = o.terms >= 3, scandal = S.lsch.some(s => s.l === l.id && s.found && S.day - s.day < 1100 && s.who === (title === 'Mayor' ? 'mayor' : 'gov'));
    let heir = null; if (limited) heir = o.dyn && ch(S, 0.75) ? Object.assign(mkOff(S, l, { dyn: true, fam: o.fam, ref: false }), { terms: 0 }) : null;
    const side = limited ? heir : o;
    const aw = S.cit.filter(c => c.lg === l.id).reduce((a, c) => a + c.aware, 0) / Math.max(1, l.pop || 1);
    const sInc = side ? 0.7 + (side.dyn ? 0.22 : 0) + S.impunity * 0.25 - (l.anger || 0.3) * 0.35 - (scandal ? 0.2 : 0) + (side.ref ? 0.2 : 0) : 0;
    const sRef = 0.1 + (l.anger || 0.3) * aw * 0.7 + S.press * 0.1;
    if (side && R(S) < sInc / (sInc + sRef)) { const w = side; w.terms = (w.terms || 0) + 1; set(w); if (heir) swaps.push(`${title.toLowerCase()} ${offName(o)} in ${title === 'Mayor' ? l.name : l.prov} hands the seat to ${offName(heir)}`); else kept++; }
    else { const rf = ch(S, side ? 0.6 : 0.3), w = mkOff(S, l, { dyn: !rf && ch(S, 0.7), ref: rf }); w.terms = 1; set(w); if (w.ref) upsets.push(title === 'Mayor' ? l.name : l.prov); }
  };
  for (const l of S.lgu) { run(l, l.mayor, w => { l.mayor = w; }, 'Mayor'); if (l.mayor.dyn) dyn++; if (l.mayor.ref) ref++; }
  for (const pv in S.prov) { const P = S.prov[pv]; run(S.lgu[P.seat], P.gov, w => { P.gov = w; }, 'Governor'); }
  const govDyn = Object.values(S.prov).filter(P => P.gov.dyn).length, nG = Object.keys(S.prov).length;
  news(S, 'LOCAL', 4, `Local elections: political families keep ${dyn} of ${S.lgu.length} city halls and ${govDyn} of ${nG} provinces`, `${upsets.length ? `Reform candidates won in ${upsets.slice(0, 4).join(', ')}${upsets.length > 4 ? ' and ' + (upsets.length - 4) + ' more' : ''}. ` : 'No incumbent family lost a major city. '}${swaps.length ? `In ${swaps.length} ${swaps.length === 1 ? 'place' : 'places'} a term-limited official was succeeded by a spouse or child.` : ''}`, { loc: locOf(S.civic.hall), src: 'dynasty' });
  if (swaps.length) news(S, 'LOCAL', 2, `Term limits, family style: ${swaps[0][0].toUpperCase() + swaps[0].slice(1)}`, `The outgoing ${swaps[0].startsWith('governor') ? 'governor will run for the provincial board' : 'mayor will run for vice mayor'} instead. "The people asked for continuity," a family spokesman said.`, { loc: locOf(S.civic.hall), src: 'dynasty' });
  if (ch(S, 0.45)) { const l = pick(S, S.lgu.filter(x => x.d === 3 || x.d === 4 || x.d === 1)), dead = ri(S, 1, 6);
    news(S, 'CRIME', 4, `Election violence: convoy of a mayoral candidate ambushed in ${l.prov}; ${dead} dead`, `Police blame a rival clan's private army. The town has been placed under Comelec control.`, { loc: [l.x, l.z] }); }
  // after a national election, mayors move to the winner's party
  if (p && S.day % TERM === 0) { let k = 0; for (const l of S.lgu) if (l.mayor.party !== p.party && !l.mayor.ref && ch(S, 0.55)) { l.mayor.party = p.party; k++; } for (const pv in S.prov) { const g = S.prov[pv].gov; if (g.party !== p.party && !g.ref && ch(S, 0.5)) { g.party = p.party; k++; } }
    if (k) news(S, 'LOCAL', 3, `${k} mayors and governors join President ${pname(p)}'s party within a month of the election`, `Party-switching after an election is so common the word for it is "balimbing" — a fruit with many sides. Allied local officials expect faster release of projects.`, { loc: locOf(S.civic.hall), src: 'dynasty' }); }
}
function islesView(S) {
  const p = pres(S), T2 = S.trade, popG = [0, 0, 0]; for (const c of S.cit) popG[groupOf(c.d)]++;
  return {
    groups: GROUPS.map((n, g) => ({ n, pop: popG[g], rp: T2.rp[g], rice: Math.round(50 * S.prices * T2.rp[g]), cost: T2.cost[g], fee: T2.fee[g], short: GOODS.filter((gd, j) => T2.unmet[g][j] > 0.05).map(gd => GLABEL[gd]), ban: T2.ban[g] && T2.asf ? GROUPS[T2.asf.g] : null })),
    flow: T2.flow, halt: !!S.storm, asf: T2.asf ? GROUPS[T2.asf.g] : null, smug: T2.smug > 0, bridge: T2.bridge, cabo: T2.cabo, lstolen: S.lstolen,
    lgus: S.lgu.map(l => ({ id: l.id, name: l.name, prov: l.prov, g: groupOf(l.d), mayor: offName(l.mayor), party: l.mayor.party, dyn: l.mayor.dyn, ref: l.mayor.ref, terms: l.mayor.terms, st: l.mayor.st, ally: !!p && l.mayor.party === p.party, svc: l.svc, scandals: l.scandals, gov: S.prov[l.prov] && S.prov[l.prov].seat === l.id ? offName(S.prov[l.prov].gov) : null }))
  };
}
const POPCAP = 1500;
function houseCount(S) { let n = 0; for (const i in S.b) { const b = S.b[i]; if (b.k === 'house' && b.st === 'ok') n++; } return n; }
function mkCit(S, d, age, o) {
  const cls = d === 0 ? 2 : d === 4 || d === 3 ? 0 : (ch(S, 0.5) ? 1 : 0);
  const c = Object.assign({ id: S.nid++, first: pick(S, FIRST), fam: pick(S, SUR), age, gen: 0, pname: null, grudge: null, job: null, d, cls, anger: 0.2, trust: 0.45, mem: 0,
    aware: cl([0.25, 0.5, 0.75][cls] + (R(S) - 0.5) * 0.4), buy: cl([0.7, 0.35, 0.1][cls] + (R(S) - 0.5) * 0.3), th: cl(0.45 + R(S) * 0.5), act: false, loyal: null, bought: null, home: -1, eff: 0.5, help: 0.3, faith: S.faiths ? pickFaith(S, cls === 0) : -1 }, o || {});
  if (c.lg == null && S.lgu) c.lg = lguFor(S, c.d);
  S.cit.push(c); return c;
}
/* Country growth: new homes follow population; when lots run out the country sprawls onto farmland. */
function playbook(S, y) {
  if (y % 2) return;
  const ks = Object.keys(S.lrn).filter(k => !k.startsWith('p') && S.lrn[k].n >= 4); if (!ks.length) return;
  const k = ks.reduce((a, b) => S.lrn[a].n > S.lrn[b].n ? a : b), o = fwd(S.lrn[k].net, polX(S, null)).o, q = {}; SKEYS.forEach((sk, i) => q[sk] = o[i]); const sk = Object.keys(S.lrn[k].tried || {}); if (sk.length < 2) return;
  const best = sk.reduce((a, b) => q[a] > q[b] ? a : b), worst = sk.reduce((a, b) => q[a] < q[b] ? a : b);
  const eff = avg(S.cit, 'eff');
  news(S, 'POLITICS', 2, `Analysis: the ${k} playbook has learned to favor ${SCHEME_NAME[best]}`, `After ${S.lrn[k].n} lessons, the family's neural playbook has drifted away from ${SCHEME_NAME[worst]}, which got its people caught.${S.lrn[k].bold < -0.3 ? ' Insiders say the clan is lying low.' : S.lrn[k].bold > 0.3 ? ' Insiders say the clan has never felt bolder.' : ''} On the street, ${Math.round(eff * 100)}% of residents now believe protest changes anything.`, { hr: 10, loc: locOf(S.civic.hall) });
}
function grow(S) {
  const E = S.ec, pop = S.cit.length;
  E.tfr += (cl(3.5 - 1.3 * E.edu - 0.4 * Math.max(0, S.prices - 1) - 0.3 * E.hunger, 1.6, 3.5) - E.tfr) * 0.15;
  // migration: jobs pull families in, joblessness pushes them out
  const pull = Math.round(pop * cl((0.09 - E.unemp) * 0.25 + (S.services - 0.5) * 0.02, -0.02, 0.03));
  if (pull > 0 && pop < POPCAP) { for (let k = 0; k < pull; k++) mkCit(S, pick(S, [1, 2, 2, 3, 4, 4]), ri(S, 18, 40)); S.migIn += pull;
    if (pull >= 6) news(S, 'TOWN', 2, `${(pull * PPL / 10).toLocaleString('en-US')} newcomers come home from abroad for work`, `Boarding houses in the Visayas are full. New arrivals say they followed relatives who found jobs ${S.inv.some(i => i.st === 'ok') ? 'at the AI-run plants' : 'in the market'}.`, { loc: DCENTER[2] }); }
  else if (pull < 0) { const out = -pull; for (let k = 0; k < out; k++) { const c = S.cit.find(c => c.age > 20 && c.age < 45 && !c.away && hsh(c.id, S.day + k) < 0.3); if (c) S.cit.splice(S.cit.indexOf(c), 1); } S.migOut += out;
    if (out >= 5) news(S, 'TOWN', 2, `${(out * PPL / 10).toLocaleString('en-US')} Filipinos leave for jobs abroad as work dries up`, `Lines at the POEA and NAIA stretched around the block as workers left for jobs abroad. "There is nothing left here but tarpaulins," one father said at the airport.`, { loc: DCENTER[1] }); }
  // housing
  const need = Math.ceil(S.cit.length / S.perHouse) - houseCount(S); let built = 0, sprawl = 0;
  for (let k = 0; k < Math.min(14, need); k++) {
    const d = pick(S, [1, 2, 2, 3, 4, 4]); let lot = emptyLot(S, d);
    if (lot < 0) { const c = []; for (let i = 0; i < N * N; i++) if (S.T[i] === 3 && !S.b[i] && S.D[i] !== 0 && [1, -1, N, -N].some(o => S.T[i + o] === 1 || S.T[i + o] === 5)) c.push(i); if (!c.length) break; lot = pick(S, c); S.T[lot] = 5; E.farm = Math.max(42, E.farm - 0.08); sprawl++; }
    S.b[lot] = { k: 'house', v: S.D[lot] === 0 ? 2 : E.hunger > 0.25 || S.D[lot] === 4 ? 0 : 1, w: 1, d: 1, st: 'ok', c: ri(S, 0, 5) }; built++;
  }
  if (built) S.mapVer++;
  if (sprawl >= 3) news(S, 'ENVIRONMENT', 2, `Subdivision eats ${sprawl} hectares of rice land`, `Farmers in Mindanao sold their fields to a developer as the country ran out of lots. The land-use plan was amended "to accommodate growth."`, { loc: DCENTER[3] });
}
function life(S) {
  const pop = S.cit.length, room = houseCount(S) * S.perHouse;
  const bp = S.ec.tfr / 30 * cl(1.5 - 0.5 * pop / room, 0.25, 1.2) * cl((POPCAP - pop) / 300, 0, 1) / 365;
  for (let i = S.cit.length - 1; i >= 0; i--) {
    const c = S.cit[i];
    const acc = S.ec.health[c.d], dp = (c.age < 1 ? 0.008 : c.age < 55 ? 0.002 : c.age < 70 ? 0.015 : c.age < 82 ? 0.05 : 0.18) * (0.6 + (1 - acc) * [1.3, 0.7, 0.15][c.cls] + S.ec.hunger * (c.cls === 0 ? 1 : 0.2)) / 365;
    if (ch(S, dp)) { die(S, c, 'natural'); continue; }
    if (c.age >= 20 && c.age <= 42 && ch(S, bp)) newborn(S, c);
    if (c.age >= 18 && ch(S, 0.000012 * (1.6 - S.services) * S.prices)) { die(S, c, 'crime'); if (ch(S, 0.25)) news(S, 'CRIME', 2, `${c.first} ${c.fam}, ${c.age}, killed in robbery in ${DISTRICTS[c.d]}`, `Neighbors blame the dark streets: the barangay's lighting budget was "realigned" two years ago.`, { loc: DCENTER[c.d] }); }
    if (c.job === 'press' && c.age > 62) c.job = null;
  }
  if (S.cit.filter(c => c.job === 'press').length < 4) { const y = S.cit.find(c => !c.job && c.age > 22 && c.age < 40 && c.aware > 0.6); if (y) y.job = 'press'; }
}
function polYear(S, p) {
  const dp = p.age < 60 ? 0.004 : p.age < 75 ? 0.03 : p.age < 85 ? 0.09 : 0.25;
  if (['free', 'office', 'susp', 'jail', 'exile'].includes(p.status) && ch(S, dp * (p.status === 'jail' ? 1.5 : 1))) { polDie(S, p, 'natural'); return; }
  if (p.status === 'child' && p.age >= 25) comeOfAge(S, p);
  if (['free', 'office', 'susp'].includes(p.status) && p.age >= 26 && p.age <= 48 && p.kids < 3 && ch(S, 0.14)) {
    p.kids++; const k = mkPol(S, { fam: p.fam, clan: p.clan, party: p.party, age: 0, status: 'child', parent: p.id, heir: true, wealth: 0, first: pick(S, FIRST) }); k.pmem = { name: pname(p), known: p.known, greed: p.greed, reform: p.reform };
  }
}
function comeOfAge(S, k) {
  const par = pol(S, k.parent), m = k.pmem; k.status = 'free'; k.wealth = par ? par.wealth * 0.3 : 5; if (par) par.wealth *= 0.85;
  const parDisgraced = m.known > 0 || (par && ['jail', 'exile'].includes(par.status));
  if (!m.reform && m.greed > 0.5) {
    const cont = cl(0.78 - m.known * 0.09 - (parDisgraced ? 0.18 : 0) - S.press * 0.15 + S.impunity * 0.2);
    if (ch(S, cont)) { if (!k.clan && par && S.lrn[brainKey(par)]) S.lrn[brainKey(k)] = JSON.parse(JSON.stringify(S.lrn[brainKey(par)])); k.greed = cl(m.greed + (R(S) - 0.4) * 0.25); k.honesty = R(S) * 0.25; k.charisma = 0.45 + R(S) * 0.5; k.legacy = 'continue';
      if (k.clan) news(S, 'POLITICS', 2, `${pname(k)} (25) "ready to serve," says family of ${m.name}`, `The heir of the ${k.fam} clan returned from abroad and joined the family's foundation. Tarpaulins with ${pname(k)}'s face appeared at every waiting shed.`, { loc: locOf(S.civic.hall), src: 'dynasty' }); }
    else { k.reform = true; k.party = 'BL'; k.clan = null; k.greed = 0.05 + R(S) * 0.15; k.honesty = 0.7 + R(S) * 0.3; k.charisma = 0.5 + R(S) * 0.45; k.legacy = 'end';
      news(S, 'POLITICS', 4, `"The name ends with me": ${pname(k)} breaks with father's dynasty`, `The child of ${m.name} renounced the family machine in an open letter. "I grew up in a house paid for by flood walls that were never built," it reads.`, { loc: locOf(S.civic.hall) }); }
  } else {
    const keep = ch(S, 0.65 - S.impunity * 0.3); k.greed = keep ? 0.1 + R(S) * 0.2 : 0.45 + R(S) * 0.3; k.honesty = keep ? 0.6 + R(S) * 0.3 : R(S) * 0.4; k.reform = keep && m.reform; if (k.reform) k.party = 'BL'; k.legacy = keep ? 'continue' : 'betray'; k.charisma = 0.4 + R(S) * 0.5;
  }
}
function polDie(S, p, how, killer) {
  const role = p.role, wasStatus = p.status; p.status = 'dead'; p.role = null; p.deadHow = how; p.deathDay = S.day;
  if (p.everOffice || role) {
    const kid = S.pols.find(q => q.parent === p.id && q.status !== 'dead');
    const h = how === 'natural' ? `${wasStatus === 'jail' ? 'Jailed ex-official' : 'Former official'} ${pname(p)} dies at ${p.age}` : `${ptitle(Object.assign({}, p, { role }))} shot dead${killer ? '; suspect is ' + killer : ''}`;
    news(S, how === 'natural' ? 'OBITUARY' : 'CRIME', how === 'natural' ? (role ? 3 : 2) : 5, h, `${how === 'natural' ? `${pname(p)} died of natural causes.` : 'The attack happened in broad daylight near EDSA.'} ${p.known ? `${pname(p)} leaves behind ${p.known} unresolved scandal${p.known > 1 ? 's' : ''}.` : ''} ${kid ? `${kid.first} ${kid.fam}, ${kid.age}, will carry the family's memory.` : 'There is no heir.'}`, { loc: p.mansion >= 0 ? locOf(p.mansion) : locOf(S.civic.hall) });
  }
  for (const q of S.pols) if (q.parent === p.id && q.status !== 'dead' && how !== 'natural') { q.vendetta = true; q.fear = cl(q.fear + 0.3); }
  if (role) succeed(S, role, p);
  if (S.cands) for (const r in S.cands) S.cands[r] = S.cands[r].filter(id => id !== p.id);
  S.mapVer++;
}
function violence(S) {
  if (!S.cit.length) return;
  // officials under threat hire killers
  for (const p of inOffice(S)) {
    if (p.greed < 0.6) continue;
    const threatened = S.cases.some(c => c.stage !== 'closed' && c.who.includes(p.id)) || S.campaign || p.vendetta;
    if (!threatened) continue;
    if (!ch(S, 0.0006 * p.greed * (0.3 + S.impunity) * (1 - 0.6 * p.fear))) continue;
    const pool = S.cit.filter(c => c.age >= 18 && (c.job === 'press' || c.act || c.grudge != null));
    const rivals = S.campaign ? S.cands && S.cands.coun.concat(S.cands.mayor).map(id => pol(S, id)).filter(q => q && q.reform && q.status !== 'dead') : [];
    if (rivals && rivals.length && ch(S, 0.3)) {
      const t = pick(S, rivals); if (ch(S, 0.7)) { polDie(S, t, 'hit'); S.murders.push({ by: p.id, day: S.day, solveDay: S.day + ri(S, 20, 200), v: pname(t), kind: 'candidate' }); shock(S, 0.15); }
      continue;
    }
    if (!pool.length) continue;
    const v = pick(S, pool);
    if (ch(S, 0.75)) {
      v.killer = p.id; die(S, v, 'hit');
      const who = v.job === 'press' ? 'Herald reporter' : v.grudge != null ? 'activist' : 'community organizer';
      news(S, 'CRIME', 5, `${who[0].toUpperCase() + who.slice(1)} ${v.first} ${v.fam} shot dead by motorcycle-riding gunmen`, `${v.first} ${v.fam}, ${v.age}, was ${v.job === 'press' ? 'working on a story about country contracts' : 'organizing residents to testify in a graft case'}. Police have "no leads yet." ${v.job === 'press' ? 'Press groups say the killing is meant to silence the Herald.' : ''}`, { loc: DCENTER[v.d] });
      shock(S, 0.12, v.d); if (v.job === 'press') S.press = cl(S.press - 0.03);
      S.murders.push({ by: p.id, day: S.day, solveDay: S.day + ri(S, 20, 300), v: v.first + ' ' + v.fam, kind: who });
    } else news(S, 'CRIME', 3, `${v.first} ${v.fam} survives ambush in ${DISTRICTS[v.d]}`, `The ${v.job === 'press' ? 'journalist' : 'organizer'} was wounded but is expected to recover. "I will not stop," ${v.first} said from hospital.`, { loc: DCENTER[v.d] });
  }
  // investigations of killings
  for (const m of S.murders) {
    if (m.done || S.day < m.solveDay) continue; m.done = true;
    const p = pol(S, m.by); if (!p) continue;
    if (ch(S, 0.12 + S.press * 0.25 + S.ombud * 0.2)) {
      news(S, 'COURT', 5, `Gunman confesses: ${pname(p)} paid for killing of ${m.v}`, `The hired gunman told prosecutors he was paid ₱150,000 through a barangay aide. ${pname(p)} called the confession "coerced."`, { loc: locOf(S.civic.hall) });
      p.known += 2; shock(S, 0.2); S.cases.push({ id: S.nid++, sc: -1, who: [p.id], stage: 'trial', next: S.day + ri(S, 120, 500), firm: null });
    } else if (ch(S, 0.5)) news(S, 'CRIME', 2, `${m.v} case goes cold; gunman found dead in jail`, `Investigators say the suspected gunman died "of a heart attack" before he could name who hired him.`, {});
  }
  // citizens who carry a grudge strike back
  for (const c of S.cit) {
    if (c.grudge == null || c.anger < 0.75 || c.age < 18 || c.age > 65) continue;
    if (!ch(S, 0.00035)) continue;
    const t = pol(S, c.grudge); if (!t || ['dead', 'jail', 'exile', 'child'].includes(t.status)) { c.grudge = null; continue; }
    if (ch(S, 0.4)) { polDie(S, t, 'revenge', `${c.first} ${c.fam}, whose parent ${c.pname} was killed`); for (const ci of S.cit) if (ci.aware > 0.6) ci.mem = cl(ci.mem + 0.03); }
    else news(S, 'CRIME', 4, `${pname(t)} survives attack; assailant is child of slain ${c.pname}`, `${c.first} ${c.fam}, ${c.age}, was arrested at the scene. "I only wanted justice," ${c.first} told reporters as police led them away.`, { loc: locOf(S.civic.hall) });
    die(S, c, 'jailed'); S.deaths--; S.killed--;
  }
}


/* ---------- Economy, investors, world problems ---------- */
const ISSUES = (typeof module !== 'undefined' && module.exports) ? (function () { try { return require('./data/issues.js'); } catch (e) { return []; } })() : (root.HP_ISSUES || []);
for (const is of ISSUES) if (is.src) SOURCES['x_' + is.id] = is.src; // register every issue's source up front
const INVESTORS = [['Synthetica Holdings', 'dc'], ['NeuralForge Manufacturing', 'plant'], ['Lumen Data Centers', 'dc'], ['Ka-Bot BPO Solutions', 'bpo'], ['Aurora Agritech AI', 'plant'], ['Datastream Pacific', 'dc'], ['Helix Semiconductor', 'plant'], ['Cognita Voice AI', 'bpo'], ['OrbitPay Fintech', 'bpo'], ['Tidewater Robotics', 'plant']];
const SECT = { dc: { jobs: [2, 4], power: 0.09, cap: [300, 900], label: 'AI data center' }, bpo: { jobs: [8, 15], power: 0.02, cap: [60, 200], label: 'AI-assisted call center' }, plant: { jobs: [5, 12], power: 0.045, cap: [150, 500], label: 'automated factory' } };
const hsh = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
function econInit(S) {
  S.lrn = {}; S.migIn = 0; S.migOut = 0; S.dis = []; S.mutual = 0.3;
  for (const c of S.cit) c.help = 0.15 + hsh(c.id, 5) * 0.3;
  S.ec = { gdp: 2400, growth: 0.04, tax: 0.12, levy: 0.06, evasion: 0.3, debt: 250, rate: 0.065, unemp: 0.1, infl: 0.04, cpi: 1, wage: 1, boost: 1,
    power: 1, outage: 0, outDays: 0, hunger: 0.16, health: [0.9, 0.75, 0.6, 0.35, 0.45], oop: 0.44, edu: 0.5, conf: 0.55, remit: 0, ofw: 0,
    smes: 95, farm: 55, deficit: false, revenue: 0, housing: 0.2, cool: {}, lastEx: [] , gdpY: 2400, nurse: 1, tfr: 2.6 };
  S.inv = []; fiscInit(S);
}
function adults(S) { return S.cit.filter(c => c.age >= 18 && c.age < 65 && !c.away); }
function econMonth(S) {
  const E = S.ec, LF = adults(S), lf = Math.max(1, LF.length);
  const invJobs = S.inv.filter(i => i.st === 'ok').reduce((a, i) => a + i.jobs, 0);
  const real = E.wage / E.cpi;
  const demand = lf * 0.46 * (0.85 + 0.3 * S.services) * (1 - 1.6 * Math.max(0, E.tax + E.levy + E.fees + E.prop * 0.5 - 0.2)) * (0.8 + 0.25 * real) * (1 + E.remit * 0.004) * (1 - S.protest.share * 0.6) * (1 - E.outage * 0.25) * (S.lockdown ? 0.75 : 1);
  if (!S.drought && !S.ash) E.farm = Math.min(50, E.farm + 0.2);
  E.smes += (demand - E.smes) * 0.06;
  const gov = 20 + S.budget / 60;
  if (!E.lf0) E.lf0 = lf;
  const jobs = E.farm * cl(Math.sqrt(lf / E.lf0), 1, 1.5) + E.smes + gov * cl(lf / E.lf0, 1, 2) + invJobs;
  E.unemp = cl((lf - jobs) / lf, 0.02, 0.6);
  // employment status is stable per person, reshuffled yearly
  const yr = Math.floor(S.day / YEAR);
  for (const c of LF) c.emp = hsh(c.id, yr) > E.unemp * (1 + 0.8 * Math.min(1.5, (S.fbias && S.fbias[c.faith]) || 0) * (S.flaw < 0 ? 0.5 : 1));
  // overseas work: unemployed and skilled people leave, remit, return
  for (const c of S.cit) {
    if (c.away) { if (S.day >= c.awayUntil) { c.away = false; c.emp = false; } continue; }
    if (c.age >= 22 && c.age <= 50 && (!c.emp || c.aware > 0.75) && ch(S, 0.004 * (1 + E.unemp * 4) * (c.aware > 0.75 ? 1.5 : 1))) {
      c.away = true; c.awayUntil = S.day + ri(S, 700, 3000); if (c.aware > 0.75) E.nurse = Math.max(0.5, E.nurse - 0.01);
    }
  }
  const away = S.cit.filter(c => c.away).length; E.ofw = away / Math.max(1, S.cit.length); E.remit = away * 0.9;
  // prices and wages
  if (S.cartel > 0) E.boost = 1.3; else E.boost = Math.max(1, E.boost - 0.012);
  const pw = S.inv.filter(i => i.st === 'ok').reduce((a, i) => a + SECT[i.s].power, 0);
  E.power = Math.max(0.9, E.power + (1 + pw * 1.4 - E.power) * 0.05);
  E.infl = cl(0.03 + (E.boost - 1) * 0.12 + (E.power - 1) * 0.05 + E.levy * 0.15 + (R(S) - 0.5) * 0.01, -0.01, 0.2);
  E.cpi *= 1 + E.infl / 12;
  E.wage *= 1 + (E.infl * 0.55 + Math.max(0, E.growth) * 0.5 + (councilControl(S) === 'reform' ? 0.01 : 0)) / 12;
  S.prices = cl(E.boost * E.cpi / E.wage, 0.9, 1.8);
  // power supply stress
  E.outage = cl(E.outage * 0.7 + (pw * 1.2 + (S.storm ? 0.25 : 0) - 0.05 * S.services) * 0.3);
  // hunger and uneven health access
  E.hunger = cl(0.06 + E.unemp * 0.8 + (S.prices - 1) * 0.55 - E.ofw * 0.4 - S.services * 0.08);
  const base = [0.92, 0.78, 0.62, 0.32, 0.42], fund = S.healthFund > 0 ? 1 : 0.8;
  E.health = base.map((b, d) => cl(b * (0.55 + 0.7 * S.services) * fund * (d === 0 ? 1 : E.nurse)));
  E.oop = cl(0.6 - S.services * 0.35);
  E.edu = cl(E.edu + (S.services - 0.5) * 0.004);
  E.nurse = Math.min(1, E.nurse + 0.003 * S.services);
  E.evasion += (0.12 + 0.45 * S.impunity - E.evasion) * 0.03;
  // investor confidence and AI investors entering or leaving
  const recentEx = S.news.filter(n => n.cat === 'EXPOSÉ' && S.day - n.day < 180).length;
  E.conf = cl(0.3 + 0.2 * (1 - S.impunity) + 0.15 * S.services + 0.1 * (1 - E.outage) + cl(E.growth * 3, -0.2, 0.15) - 1.4 * Math.max(0, E.tax - 0.12) - 0.04 * recentEx - 0.5 * S.protest.share + 0.05 * S.audit + 0.08 * (1.3 - real));
  for (const iv of S.inv) {
    if (iv.st !== 'ok' && iv.st !== 'build') continue;
    if (iv.st === 'build' && S.day >= iv.ready) { iv.st = 'ok'; S.mapVer++; }
    iv.conf = iv.conf * 0.8 + (E.conf + (iv.tol - 0.5) * S.impunity * 0.3 - iv.squeezed * 0.08) * 0.2;
    if (iv.conf < 0.42 && ch(S, (0.42 - iv.conf) * 0.5)) investorLeave(S, iv, 'confidence');
  }
  const live = S.inv.filter(i => i.st === 'ok' || i.st === 'build').length;
  if (live < 7 && E.conf > 0.5 && ch(S, (E.conf - 0.5) * 0.55)) investorEnter(S);
  issuesMonth(S);
}
function investorEnter(S) {
  const used = new Set(S.inv.filter(i => i.st !== 'gone').map(i => i.name));
  const opts = INVESTORS.filter(o => !used.has(o[0])); if (!opts.length) return;
  const [name, s] = pick(S, opts), sc = SECT[s];
  let lot = emptyLot(S, pick(S, [2, 4, 1]));
  if (lot < 0) { const f = []; for (let i = 0; i < N * N; i++) if (S.T[i] === 3 && !S.b[i]) f.push(i); if (f.length) { lot = pick(S, f); S.T[lot] = 5; S.ec.farm = Math.max(20, S.ec.farm - 2); } }
  if (lot < 0) return;
  const iv = { id: S.nid++, name, s, cap: sc.cap[0] + R(S) * (sc.cap[1] - sc.cap[0]), jobs: ri(S, sc.jobs[0], sc.jobs[1]), conf: S.ec.conf, tol: R(S), squeezed: 0, lot, day: S.day, ready: S.day + ri(S, 120, 300), st: 'build' };
  S.inv.push(iv); S.b[lot] = { k: 'inv', s, own: iv.id, w: 1, d: 1, st: 'build' }; S.mapVer++;
  news(S, 'ECONOMY', 3, `${name} to build ${peso(iv.cap)} ${sc.label} in ${DISTRICTS[S.D[lot]]}, promising ${(iv.jobs * 1000).toLocaleString("en-US")} jobs`, `The foreign AI-run company cited "a young workforce, improving services and a stable Senate." Its algorithms, a spokesperson said, rate the Philippines' investment climate at ${Math.round(S.ec.conf * 100)}/100.`, { loc: locOf(lot) });
}
function investorLeave(S, iv, why) {
  iv.st = 'gone'; if (S.b[iv.lot]) S.b[iv.lot].st = 'closed'; S.mapVer++;
  const reason = { confidence: 'citing "governance risk, unstable policy and rising costs"', squeeze: 'after its permits were held up for "facilitation fees"', issue: 'as graft scandals chill new investment' }[why];
  news(S, 'ECONOMY', 4, `${iv.name} pulls out of the Philippines; ${(iv.jobs * 1000).toLocaleString("en-US")} workers laid off`, `The AI firm shut its ${SECT[iv.s].label} ${reason}. Its gate in ${DISTRICTS[S.D[iv.lot]]} is padlocked; former workers gathered outside asking for final pay.`, { loc: locOf(iv.lot), src: 'fdi' });
  for (const c of S.cit) if (c.d === S.D[iv.lot] && c.age >= 18) c.anger = cl(c.anger + 0.04);
}
function econYear(S) {
  const E = S.ec, invGdp = S.inv.filter(i => i.st === 'ok').reduce((a, i) => a + i.jobs * 16 + i.cap * 0.05, 0);
  const gdp = E.farm * 7 * (1 + 0.2 * (S.services - 0.5)) + E.smes * 11 + (20 + S.budget / 60) * 9 + invGdp + E.remit * 10;
  E.growth = cl((gdp - E.gdpY) / E.gdpY, -0.25, 0.3); E.gdpY = gdp; E.gdp = gdp;
  E.revenue = gdp * (E.tax + E.levy + E.fees * 0.8 + E.prop * (1 - 0.6 * E.exempt)) * (1 - E.evasion) * 0.5 * (1 - S.fisc.seized);
  const allot = 700 * (S.cit.length / 360), service = E.debt * (E.rate + 0.05), loanDue = loanService(S), pre = E.revenue + allot - service;
  const back = Math.max(0, Math.min(E.arrears, pre)); E.arrears -= back; // overdue amounts are collected first
  const pay = Math.max(0, Math.min(loanDue, pre - back)); payLoans(S, pay, loanDue);
  E.arrears += loanDue - pay; E.loanDue = loanDue; E.loanPaid = pay + back;
  E.debtService = service; E.debtRatio = (service + loanDue) / Math.max(1, E.revenue + allot);
  return Math.max(0, pre - pay - back);
}
function evalWhen(S, w) {
  const E = S.ec, m = byRole(S, 'mayor');
  const F = { unemp: E.unemp, prices: S.prices, hunger: E.hunger, impunity: S.impunity, debtRatio: E.debtRatio || 0, conf: E.conf, tax: E.tax + E.levy, outage: E.outage, services: S.services,
    healthGap: E.health[0] - Math.min(E.health[3], E.health[4]), anger: avg(S.cit, 'anger'), ofw: E.ofw, protest: S.protest.share, power: E.power };
  if (w.trapo != null && (!m || (bloc(m) === 'trapo') !== w.trapo)) return false;
  if (w.deficit && !E.deficit) return false;
  if (w.season === 'typhoon') { const d = cal(S.day).doy; if (d < 152 || d > 334) return false; }
  if (w.campaign && !S.campaign) return false;
  const live = S.inv.filter(i => i.st === 'ok');
  if (w.sector && !live.some(i => i.s === w.sector)) return false;
  if (w.investors && !live.length) return false;
  for (const k in (w.gt || {})) if (!(F[k] > w.gt[k])) return false;
  for (const k in (w.lt || {})) if (!(F[k] < w.lt[k])) return false;
  return true;
}
function fill(S, t, v) { return t.replace(/\{(\w+)\}/g, (_, k) => v[k] != null ? v[k] : ''); }
function issuesMonth(S) {
  for (const is of ISSUES) {
    if (!is._d) is._d = Math.floor((Date.parse(is.since) - EPOCH) / 60000 / DAY_MIN);
    if (S.day < is._d) continue;
    if (S.ec.cool[is.id] && S.day - S.ec.cool[is.id] < (is.cooldown || 365)) continue;
    if (!evalWhen(S, is.when || {})) continue;
    if (!ch(S, 0.035 * (is.weight || 1))) continue;
    fireIssue(S, is);
  }
}
function fireIssue(S, is) {
  const E = S.ec, f = is.effects || {}, d = is.district != null ? is.district : 4, m = byRole(S, 'mayor');
  const live = S.inv.filter(i => i.st === 'ok' && (!is.when || !is.when.sector || i.s === is.when.sector));
  const iv = live.length ? pick(S, live) : null;
  E.cool[is.id] = S.day;
  const add = (k, v) => { if (f[k]) S[k] = cl(S[k] + f[k]); };
  ['press', 'audit', 'impunity', 'services'].forEach(k => add(k));
  if (f.tax) E.tax = cl(E.tax + f.tax, 0, 0.9); if (f.levy) E.levy = cl(E.levy + f.levy, 0, 0.9); if (f.evasion) E.evasion = cl(E.evasion + f.evasion);
  if (f.prices) E.boost = Math.max(1, E.boost + f.prices); if (f.power) E.power += f.power; if (f.conf) E.conf = cl(E.conf + f.conf);
  if (f.health) E.nurse = cl(E.nurse + f.health * 2, 0.4, 1); if (f.edu) E.edu = cl(E.edu + f.edu); if (f.housing) E.housing = cl(E.housing + f.housing);
  if (f.dikes) for (const dk of S.dikes) dk.q = cl(dk.q + f.dikes);
  if (f.anger || f.trust) for (const c of S.cit) { if (f.anger) c.anger = cl(c.anger + f.anger[c.cls] * (c.d === d ? 1.3 : 1)); if (f.trust) c.trust = cl(c.trust + f.trust); }
  let n = f.deaths || f.displaced || f.emigrate || ri(S, 3, 9);
  if (f.deaths) { const v = S.cit.filter(c => c.d === d && c.cls === 0 && c.age >= 15 && !c.away); for (let k = 0; k < Math.min(f.deaths, v.length); k++) die(S, pick(S, v.filter(c => S.cit.includes(c))) || v[k], 'issue'); }
  if (f.displaced) { let k = 0; for (let i = 0; i < N * N && k < f.displaced; i++) { const b = S.b[i]; if (b && b.k === 'house' && S.D[i] === d && b.st === 'ok' && ch(S, 0.4)) { b.st = 'ruin'; k++; } } S.mapVer++; }
  if (f.emigrate) { const v = S.cit.filter(c => !c.away && c.age >= 22 && c.age <= 50); for (let k = 0; k < f.emigrate && v.length; k++) { const c = pick(S, v); c.away = true; c.awayUntil = S.day + ri(S, 700, 2500); } }
  if (f.investorExit && iv) investorLeave(S, S.inv.filter(i => i.st === 'ok').sort((a, b) => a.conf - b.conf)[0], 'issue');
  const pct = { 'power-rates': Math.round((E.power - 1) * 100), 'hunger': Math.round(E.hunger * 100), 'hospital-deposit': Math.round(E.oop * 100), 'debt-burden': Math.round((E.debtRatio || 0) * 100) }[is.id];
  const v = { mayor: m ? ptitle(m) : 'the president', district: DISTRICTS[d], investor: iv ? iv.name : 'a foreign AI firm', n: is.id === 'remittances' ? Math.max(2, Math.round(1 / Math.max(0.05, E.ofw))) : n, pct: pct != null ? pct : Math.round(R(S) * 20 + 10), amount: peso(10 + R(S) * 50) };
  const key = 'x_' + is.id; if (is.src) SOURCES[key] = is.src;
  news(S, is.cat, is.imp || 2, fill(S, is.h, v), fill(S, is.b, v), { loc: iv && /investor/.test(is.h + is.b) ? locOf(iv.lot) : DCENTER[d], src: is.src ? key : null });
}

/* ---------- Daily step ---------- */
function step(S) {
  S.day++; const day = S.day, c = cal(day);
  if (c.doy === 0 && day > 0) newYear(S, c.y);
  weather(S, c.doy); rollDisasters(S, c.doy); crisisStep(S);
  if (S.outbreak > 0) S.outbreak--; else if (ch(S, 0.00035)) { S.outbreak = 160; news(S, 'HEALTH', 4, `Outbreak declared: public hospitals overwhelmed by fever cases`, `The country declared a health emergency. Emergency procurement rules now allow purchases without public bidding.`, { loc: locOf(S.civic.clinic) }); for (const c2 of S.cit) c2.anger = cl(c2.anger + 0.04);  crisisVictims(S, ri(S, 0, 1), c2 => c2.age < 12 || c2.age > 65, 'illness'); startCrisis(S, 'epidemic', { sev: 0.5, len: 120 }); }
  if (S.cartel > 0) S.cartel--;
  if (day % 30 === 0) { econMonth(S); fiscMonth(S); tradeMonth(S); }
  if (day % 30 === 10) lguMonth(S);
  tradeDaily(S);
  if (S.loans.length) loansDaily(S);
  if (day % 30 === 15) faithMonth(S);
  if (S.ec.outage > 0.3 && ch(S, 0.05)) S.ec.outDays = 3; else if (S.ec.outDays) S.ec.outDays--;
  for (const s of S.susp) if (s.until === day) { const p = pol(S, s.id); if (p && p.status === 'susp') { p.status = 'office'; news(S, 'TOWN', 2, `${pname(p)} returns to office after suspension`, `Supporters welcomed ${pname(p)} with a marching band.`, { loc: locOf(S.civic.hall) }); } }
  // officials scheme
  for (const p of inOffice(S)) {
    const rw = { mayor: 1.4, vm: 0.9, coun: 0.75, eng: 1.1, treas: 0.9 }[p.role] || 0.5;
    const pr = 0.0032 * Math.pow(p.greed, 1.6) * (0.35 + S.impunity) * (1 - 0.7 * p.fear) * rw * boldness(S, p);
    if (ch(S, pr)) startScheme(S, p);
  }
  // ongoing rackets keep paying
  for (const sc of S.schemes) if (sc.extra.ongoing && day % 30 === 0) { const t = sc.amt / 24; sc.take += t; S.stolen += t; S.leakYear += t; const p = pol(S, sc.who[0]); if (p) p.wealth += t; }
  // exposure by audit / press
  for (const sc of S.schemes) {
    if (sc.found) continue;
    const age = day - sc.day; if (age === 730) for (const id of sc.who) learn(S, pol(S, id), sc.k, cl(sc.take / 30, 0.2, 1.5), sc.x);
    if (age < 20) continue;
    const pr = 0.0011 * (0.25 + S.audit * 0.9 + S.press * 0.8) * sc.sloppy * (1 + sc.amt / 120) * (age > 1500 ? 0.4 : 1);
    if (ch(S, pr)) expose(S, sc, ch(S, S.audit / (S.audit + S.press)) ? 'audit' : 'press');
  }
  // building progress
  for (const k in S.b) { const b = S.b[k]; if (b.k === 'tower' && b.st === 'build') { b.prog += 1 / 400; if (b.prog >= 1) { b.st = 'ok'; S.mapVer++; } else if (day % 40 === 0) S.mapVer++; } }
  // mystery candidate unmasked
  if (S.mysteryDay && day === S.mysteryDay) { const m = pol(S, S.flags.mystery); if (m) { news(S, 'EXPOSÉ', 5, `Fingerprints match: ${pname(m)} is a foreign national, investigators say`, `Records show her birth was registered at age 17. Police raided the "offshore services" compound, finding hundreds of workers who say they could not leave. ${m.role === 'mayor' ? 'She has not been seen at Malacañang for a week.' : ''}`, { loc: m.hub != null ? locOf(m.hub) : null, src: 'pogo' }); shock(S, 0.22); if (m.hub != null && S.b[m.hub]) S.b[m.hub].st = 'raided'; m.known += 3; if (m.status === 'office') { const r = m.role; m.status = 'exile'; m.role = null; succeed(S, r, m); } S.mapVer++; } }
  stepCases(S);
  // citizens
  const svc = S.services, pr = S.prices;
  for (const ci of S.cit) {
    const rp = S.trade ? S.trade.rp[DGROUP[ci.d]] : 1, base = (1 - (svc * 0.65 + (S.lgu && ci.lg != null ? S.lgu[ci.lg].svc : svc) * 0.35)) * 0.24 + (pr * rp - 1) * (ci.cls === 0 ? 0.55 : 0.28) + (ci.flooded ? 0.15 : 0) + ci.mem * 0.25 + (ci.emp === false ? 0.12 : 0) + (ci.cls === 0 ? S.ec.hunger * 0.25 * rp : 0) + (S.fbias && S.fbias[ci.faith] ? Math.min(0.15, S.fbias[ci.faith] * 0.08) : 0);
    ci.anger = cl(ci.anger + (base - ci.anger) * 0.012);
    ci.mem *= 0.9993; if (ci.flooded) ci.flooded--;
    ci.trust = cl(ci.trust + ((0.75 - ci.mem * 0.7 - ci.anger * 0.35) - ci.trust) * 0.004);
  }
  S.audit += (0.42 - S.audit) / 1400; S.press += (0.5 - S.press) / 1400; S.ombud += (0.4 - S.ombud) / 1800; S.impunity += (0.52 - S.impunity) / 1600; S.police += (0.7 - S.police) / 1200;
  life(S); violence(S);
  if (day % 2 === 0) stepUnrest(S);
  if (day % 30 === 0) mansions(S);
  // elections
  const t = day % TERM;
  if (t === TERM - CAMPAIGN) fileCandidacies(S);
  if (t === TERM - 14 && S.cands) voteBuying(S);
  if (t === 0 && day > 0 && S.cands) runElection(S);
  if (day > 0 && day % (3 * YEAR) === 0) localElection(S);
}

/* ---------- Setup & public API ---------- */
function create(seed) {
  const S = { seed, r: seed | 0, day: -1, nid: 1, pols: [], news: [], chron: [], schemes: [], cases: [], witness: [], susp: [], waitlist: [], elections: [], hist: [],
    budget: 900, treasury: 900, leakYear: 0, stolen: 0, stolenTerm: 0, recovered: 0, healthFund: 120, services: 0.62, prices: 1, cartel: 0, outbreak: 0,
    impunity: 0.55, audit: 0.42, press: 0.55, ombud: 0.4, police: 0.7, flood: 0, storm: null, stormN: 0, term: 1, campaign: false, cands: null,
    protest: { share: 0, lvl: 0, days: 0 }, uprisingDay: -9999, uprisings: 0, flags: {}, murders: [], births: 0, deaths: 0, killed: 0 };
  buildMap(S); mkCitizens(S); econInit(S); initFaiths(S); islesInit(S);
  const seatClan = (role, clan) => { const p = clanPol(S, clan); p.role = role; p.status = 'office'; p.terms = 1; if (role === 'mayor') p.mayorTerms = 1; return p; };
  seatClan('mayor', CLANS[0]); seatClan('vm', CLANS[1]);
  [CLANS[0], CLANS[2], CLANS[3], CLANS[1]].forEach(c => seatClan('coun', c));
  for (let k = 0; k < 2; k++) { const p = k ? reformer(S) : mkPol(S, {}); p.role = 'coun'; p.status = 'office'; p.terms = 1; }
  appoint(S, 'eng'); appoint(S, 'treas');
  S.day = 0;
  const m = byRole(S, 'mayor');
  news(S, 'TOWN', 4, `${pname(m)} sworn in as President of the Philippines`, `The ${m.fam} family has held national power, in one form or another, for three generations. ${pname(m)} promised "zero floods, zero corruption" in an inaugural speech at the Quirino Grandstand.`, { hr: 10, loc: locOf(S.civic.hall), src: 'dynasty' });
  return S;
}
function gameNow(t) { const hrs = (t - EPOCH) / 60000; return { hours: hrs, day: Math.floor(hrs / 24), hr: Math.floor(hrs % 24), frac: hrs % 24 }; }
function advance(S, toDay) { while (S.day < toDay) step(S); return S; }
function nextElectionDay(day) { return (Math.floor(day / TERM) + 1) * TERM; }
function indicators(S) {
  const seats = inOffice(S).filter(p => ['mayor', 'vm', 'coun'].includes(p.role));
  const recent = S.hist.slice(-1)[0];
  const corr = cl(((recent ? recent.corr : 0) * 0.5 + S.leakYear / S.budget * 0.5) * 3);
  const anger = avg(S.cit, 'anger'), trust = avg(S.cit, 'trust');
  const ref = seats.filter(p => bloc(p) === 'reform').length / Math.max(1, seats.length);
  const power = { corrupt: cl(0.45 * S.impunity + 0.35 * corr + 0.2 * (1 - ref)), people: cl(0.35 * anger + 0.3 * ref + 0.35 * (S.audit + S.press) / 2) };
  let era = 'Business as usual';
  if (S.day - S.uprisingDay < 240) era = 'People Power';
  else if (S.protest.lvl >= 2) era = 'Streets on fire';
  else if (ref > 0.5 && S.impunity < 0.4) era = 'Reform spring';
  else if (S.impunity > 0.7 && corr > 0.45) era = 'Age of impunity';
  else if (anger > 0.45) era = 'Simmering discontent';
  else if (S.impunity > 0.6) era = 'Comfortable impunity';
  return { anger, trust, corr, ref, dyn: seats.filter(p => p.clan).length / Math.max(1, seats.length), power, era, protest: S.protest.share };
}
function snapshot(S) { const o = Object.assign({}, S); delete o._pi; return JSON.stringify({ engine: ENGINE, seed: S.seed, day: S.day, state: o }); }
function restore(txt) {
  const j = typeof txt === 'string' ? JSON.parse(txt) : txt; const S = j.state; S._pi = null;
  // migrate engine 2 -> 3: learning tables, protest belief, population growth
  if (!S.lrn) S.lrn = {}; if (S.migIn == null) { S.migIn = 0; S.migOut = 0; }
  for (const c of S.cit) if (c.eff == null) c.eff = 0.5;
  if (S.ec.tfr == null) S.ec.tfr = 2.6;
  if (!S.faiths) initFaiths(S);
  if (S.ec && S.ec.fees == null) fiscInit(S);
  if (!S.dis) { S.dis = []; for (const c of S.cit) c.help = 0.15 + hsh(c.id, 5) * 0.3; S.mutual = avg(S.cit, 'help'); }
  if (!S.perHouse) S.perHouse = S.cit.length / Math.max(1, houseCount(S));
  return S;
}
const ENGINE = 10;
function minds(S) {
  const X = polX(S, null), clans = Object.keys(S.lrn).filter(k => !k.startsWith('p') && S.lrn[k].net && S.lrn[k].n > 0).map(k => { const b = S.lrn[k], o = fwd(b.net, X).o, q = {}; SKEYS.forEach((sk, i) => q[sk] = o[i]); const ks = Object.keys(b.tried || {});
    const best = ks.length ? ks.reduce((x, y) => q[x] > q[y] ? x : y) : null, worst = ks.length > 1 ? ks.reduce((x, y) => q[x] < q[y] ? x : y) : null;
    return { clan: k, n: b.n, bold: b.bold, best: best && SCHEME_NAME[best], worst: worst && SCHEME_NAME[worst] }; });
  return { clans, street: cl(fwd(street(S), streetX(S)).o[0]), params: Object.values(S.lrn).filter(b => b.net).length * (12 * 10 + 10 + 10 * 14 + 14) + 55, belief: avg(S.cit, 'eff'), solo: Object.keys(S.lrn).filter(k => k.startsWith('p')).length };
}
function faithsView(S) { return { list: liveFaiths(S).map(f => ({ id: f.id, name: f.name, kind: FKIND[f.kind], n: members(S, f).length, tol: f.tol, zeal: f.zeal, col: f.col, bloc: f.bloc, leader: f.leader != null ? (S.cit.find(c => c.id === f.leader) || {}).first : null, exposed: f.exposed, born: f.born })).sort((a, b) => b.n - a.n), none: S.cit.filter(c => c.faith < 0).length, heat: Object.values(S.heat).reduce((a, b) => a + b, 0), law: S.flaw, total: S.faiths.length }; }
const API = { PPL, EVT, islesView, GROUPS, DGROUP, ROUTES, GX, GZ, TAAL, GOODS, fiscView, disView, faithsView, minds, houseCount, snapshot, restore, ENGINE, SECT, ISSUES, N, TERM, YEAR, DAY_MIN, EPOCH, DISTRICTS, DCENTER, PARTIES, SOURCES, create, step, advance, gameNow, fmt, cal, peso, pname, ptitle, inOffice, byRole, indicators, nextElectionDay, bloc, idx, pol };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.HP = API;
})(this);
