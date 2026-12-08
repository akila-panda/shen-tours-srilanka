import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import handlebars from 'vite-plugin-handlebars';
import { defineConfig } from 'vite';

const root = import.meta.dirname;
const readJson = (name) => JSON.parse(readFileSync(resolve(root, 'src/data', `${name}.json`), 'utf8'));

// Per-page SEO. Every HTML entry needs a row here (doc 02: one H1, title ≤ 60, description ≤ 155).
const pages = {
  '/index.html': {
    title: 'Private Sri Lanka Tours with a Driver-Guide | Shen Tours',
    description:
      'Private Sri Lanka tours with a local English-speaking driver-guide. Airport pickup, clear prices from $65 per person per day. Plan your route with Shen.',
    path: '/',
    index: true,
    ogImage: existsSync(resolve(root, 'public/og/index.jpg')) ? '/og/index.jpg' : undefined,
  },
  // Polish version (doc 11, Polish phases): indexable since P3. hreflang pairs and canonicals need
  // business.domain (null until the owner confirms it).
  '/pl/index.html': {
    title: 'Sri Lanka: wycieczki z kierowcą-przewodnikiem | Shen Tours',
    description:
      'Wycieczka na Sri Lankę z lokalnym kierowcą-przewodnikiem. Prywatne wakacje, odbiór z lotniska, jasne ceny od 65 USD za osobę za dzień. Zaplanuj trasę.',
    path: '/pl/',
    index: true,
    lang: 'pl',
    ogImage: existsSync(resolve(root, 'public/og/pl/index.jpg')) ? '/og/pl/index.jpg' : undefined,
  },
  // Design-direction explorations (internal, not indexed).
  '/directions/index.html': { title: 'Design directions | Shen Tours', description: 'Internal design review.', path: '/directions/', index: false },
  '/directions/road-book.html': { title: 'A. The Road Book | Shen Tours', description: 'Internal design review.', path: '/directions/road-book.html', index: false },
  '/directions/window-seat.html': { title: 'B. Window Seat | Shen Tours', description: 'Internal design review.', path: '/directions/window-seat.html', index: false },
  '/directions/painted-roads.html': { title: 'C. Painted Roads | Shen Tours', description: 'Internal design review.', path: '/directions/painted-roads.html', index: false },
};

// TravelAgency (+ WebSite once the domain is known). Only confirmed facts: null fields are left
// out, and there is no AggregateRating until real review counts are supplied (doc 07).
function jsonLd(business, tours = [], faqs = [], lang = 'en', tk = (k) => k, D = (x) => x, tkn = (k) => k) {
  const url = business.domain ? `https://${business.domain}/` : undefined;
  const sameAs = Object.values(business.socials ?? {}).filter(Boolean);
  const agency = {
    '@type': 'TravelAgency',
    '@id': url ? `${url}#agency` : undefined,
    name: business.name,
    alternateName: business.alternateName ?? undefined,
    legalName: business.legalName ?? undefined,
    url,
    email: business.email ?? undefined,
    telephone: business.phone ?? undefined,
    foundingDate: business.foundedYear ? String(business.foundedYear) : undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address.street,
      addressLocality: business.address.locality,
      postalCode: business.address.postalCode,
      addressCountry: business.address.country,
    },
    openingHoursSpecification: business.hours.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: h.schema,
      opens: h.opens,
      closes: h.closes,
    })),
    areaServed: { '@type': 'Country', name: 'Sri Lanka' },
    sameAs: sameAs.length ? sameAs : undefined,
  };
  const graph = [agency];
  if (tours.length) {
    graph.push({
      '@type': 'ItemList',
      name: tk('ld.list'),
      inLanguage: lang,
      itemListElement: tours.map((t, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'TouristTrip',
          name: tk('ld.tourName', { title: D(t.title) }),
          description: tk('ld.tourDesc', { days: tkn('tours.days', t.durationDays), nights: tkn('tours.nights', t.durationDays - 1), months: D(t.bestMonths) }),
          provider: { '@type': 'TravelAgency', name: business.name },
          offers: {
            '@type': 'Offer',
            price: (t.pricing.from / 100).toFixed(2),
            priceCurrency: t.pricing.currency,
            description: tk('ld.offer'),
          },
        },
      })),
    });
  }
  if (faqs.length) {
    graph.push({
      '@type': 'FAQPage',
      inLanguage: lang,
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }
  if (url) graph.push({ '@type': 'WebSite', url, name: business.name, publisher: { '@id': `${url}#agency` } });
  // JSON.stringify drops undefined keys; escape "<" so the JSON can't close the script tag.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

// Route line (homepage section 4): stops sit exactly on the line, which is one S-curve per leg
// in a 1200×420 box. Positions are also given as percentages for the HTML labels.
const ROUTE_BOX = { w: 1200, h: 420 };
// The homepage lays the same route out wider (×2.5) so it can scroll sideways while pinned.
const ROUTE_WIDE = 2.5;
function routeWithSegments(stopsIn, scale = 1) {
  const stops = stopsIn.map((st) => ({ ...st, x: st.x * scale }));
  return stops.map((stop, i) => {
    const prev = stops[i - 1];
    const leg = prev
      ? (() => {
          const dx = (stop.x - prev.x) / 2;
          return `M${prev.x},${prev.y} C${prev.x + dx},${prev.y} ${stop.x - dx},${stop.y} ${stop.x},${stop.y}`;
        })()
      : null;
    return {
      ...stop,
      i,
      index: String(i + 1).padStart(2, '0'),
      leftPct: ((stop.x / (ROUTE_BOX.w * scale)) * 100).toFixed(3),
      topPct: ((stop.y / ROUTE_BOX.h) * 100).toFixed(3),
      // Photo sits inside the empty curve next to the stop: above a valley stop, below a peak.
      // The map's viewBox is 1200×560 with the route shifted down 70 units.
      printTopPct: ((((stop.labelBelow ? stop.y + 70 - 165 : stop.y + 70 + 160)) / 560) * 100).toFixed(3),
      printRot: [-4, 3, -2, 4, -3, 2, -5, 3, -2][i % 9],
      leg,
    };
  });
}

// Unsplash photos for the internal direction tiles (free licence, hotlinked, not downloaded).
const U = (id, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;
// Wikimedia Commons thumbnails (only standard widths such as 1280 / 1920 are served).
const W = (path, w = 1280) => `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${w}px-${path.split('/').pop()}`;
const PHOTOS = {
  sigiriya: { src: U('1612862862126-865765df2ded'), alt: 'Sigiriya rock fortress rising out of the forest, seen from the air' },
  nineArch: { src: U('1566296314736-6eaac1ca0cb9'), alt: 'Blue train crossing the Nine Arch Bridge near Ella' },
  nineArchField: { src: U('1574611122955-5baa61496637'), alt: 'Train on the Nine Arch Bridge above green fields, Ella' },
  stilt: { src: U('1519566335946-e6f65f0f4fdf'), alt: 'Stilt fishermen on the south coast' },
  tea: { src: U('1760532511219-c8b7566f90af'), alt: 'Tea plantation on a misty hillside in the hill country' },
  tooth: { src: U('1665849050430-5e8c16bacf7e'), alt: 'Temple of the Tooth beside the lake in Kandy' },
  colombo: { src: U('1623595289196-007a22dd8560'), alt: 'Train passing the Lotus Tower in Colombo' },
  waterfall: { src: U('1609681980718-340e7f4b11d7'), alt: 'Waterfall falling down a green cliff in the hill country' },
  blueTrain: { src: U('1578517929167-db9ed31cd5c6'), alt: 'Blue train passing houses in the hills' },
  plumeria: { src: U('1781867084471-3c8d5202e86c', 900), alt: 'Pink and yellow frangipani flowers' },
  tuktuk: { src: U('1704797390325-b057758d8c3d'), alt: 'Tuk-tuk parked beside a lighthouse on the coast' },
  polonnaruwa: { src: U('1709729508706-87741ec2d50a'), alt: 'Ancient stone ruins with a Buddha statue at Polonnaruwa' },
  galVihara: { src: U('1656497106972-d056a38ac8ce'), alt: 'Buddha figure carved into the rock at Polonnaruwa' },
  galleFort: { src: U('1783125385922-71933038f814'), alt: 'People sitting on the Galle Fort walls beside the clock tower' },
  galleSteps: { src: U('1770730608218-f05b82d7a1a4'), alt: 'Stone steps up to the clock tower in Galle Fort' },
  minneriya: { src: U('1619183318129-cd95bc882275'), alt: 'Two elephants on the grassland at Minneriya' },
  udawalawe: { src: U('1674556275189-e78fd6223e6d'), alt: 'A herd of elephants crossing green grassland at Udawalawe' },
  yala: { src: U('1661768508643-e260f6f8e06c'), alt: 'A leopard walking along a dirt track in Yala' },
  wmLeopard: { src: W('b/bc/A_watchful_leopard.jpg'), alt: 'A leopard watching from the road in Yala National Park', credit: 'Sachin Kaveesha Fernando, Wikimedia Commons, CC BY-SA 4.0' },
  wmGathering: { src: W('3/39/Minneriya_National_Park,_elephants_gathering.jpg'), alt: 'Elephants gathering on the grassland at Minneriya National Park', credit: 'Walter Gehr, Wikimedia Commons, CC BY-SA 4.0' },
  wmUdaCalf: { src: W('b/be/Sri_Lankan_elephant_with_young%2C_Udawalawe_NP.jpg'), alt: 'A Sri Lankan elephant with her calf beside a waterhole in Udawalawe National Park', credit: 'M.S Dulan De Silva, Wikimedia Commons, CC BY-SA 4.0' },
  wmUdaCalfLarge: { src: W('b/be/Sri_Lankan_elephant_with_young%2C_Udawalawe_NP.jpg', 1920), alt: 'A Sri Lankan elephant with her calf beside a waterhole in Udawalawe National Park', credit: 'M.S Dulan De Silva, Wikimedia Commons, CC BY-SA 4.0' },
  wmUdaElephant: { src: W('7/77/Asian_Elephant_in_Udawalawe_National_Park%2C_Sri_Lanka.jpg'), alt: 'An elephant in the grass at Udawalawe National Park', credit: 'Prasadtharanga, Wikimedia Commons, CC BY-SA 4.0' },
  wmGalVihara: { src: W('6/68/LK-polonnaruwa-gal-vihara-01.jpg'), alt: 'The rock-cut Buddha figures of Gal Vihara, Polonnaruwa', credit: 'Balou46, Wikimedia Commons, CC BY-SA 3.0' },
  wmGalle: { src: W('5/54/SL_Galle_Fort_asv2020-01_img24.jpg'), alt: 'Galle lighthouse inside the old Dutch fort', credit: 'A.Savin, Wikimedia Commons, FAL' },
  wmTooth: { src: W('f/f3/SL_Kandy_asv2020-01_img34_Sacred_Tooth_Temple.jpg'), alt: 'The Temple of the Sacred Tooth Relic in Kandy', credit: 'A.Savin, Wikimedia Commons, FAL' },
  udaHerd: { src: U('1674556275189-e78fd6223e6d'), alt: 'A herd of elephants crossing the green grassland at Udawalawe' },
  udaGrazing: { src: U('1559038241-3b172c11ede9'), alt: 'An elephant pulling up grass at Udawalawe' },
  udaGrass: { src: U('1617867644194-550af3ae2c56'), alt: 'An elephant standing in the green grass at Udawalawe' },
  sigiriyaSunset: { src: U('1751247026229-518bfec9b5e6'), alt: 'Sunset light on Sigiriya, seen from Pidurangala' },
  wmWaterGarden: { alt: 'The water gardens at the foot of Sigiriya rock', credit: 'VINUKR86, Wikimedia Commons, CC BY-SA 4.0' },
  wmLionsPaw: { alt: "The Lion's Paw terrace on Sigiriya rock", credit: 'Venkasub, Wikimedia Commons, CC BY-SA 3.0' },
  wmPidurangala: { alt: 'Sigiriya rock seen from the top of Pidurangala', credit: 'Gayomiw, Wikimedia Commons, CC BY-SA 4.0' },
  wmWorldsEnd: { alt: "Mist over the cliff at World's End, Horton Plains", credit: 'Pamuditha2000, Wikimedia Commons, CC BY-SA 4.0' },
  wmTangalle: { alt: 'Goyambokka Beach near Tangalle on the south coast', credit: 'Satdeep Gill, Wikimedia Commons, CC BY 4.0' },
  wmStilt: { alt: 'Stilt fishermen at Koggala on the south coast', credit: 'Jakub Hałun, Wikimedia Commons, CC BY 4.0' },
  wmNineArch: { alt: 'A train crossing the Nine Arch Bridge near Ella', credit: 'A.Savin, Wikimedia Commons, FAL' },
  wmHaputaleFog: { alt: 'Tea fields in fog near Haputale', credit: 'Vyacheslav Argenberg, Wikimedia Commons, CC BY 4.0' },
  wmSlothBear: { alt: 'A sloth bear in Yala National Park', credit: 'Charles J. Sharp, Wikimedia Commons, CC BY-SA 4.0' },
  yalaLeopard2: { alt: 'A leopard crossing the road in Yala' },
  wmBoulder: { alt: 'The boulder gardens below Sigiriya rock', credit: 'Cherubino, Wikimedia Commons, CC BY-SA 3.0' },
  wmFrescoes: { alt: 'The painted maidens (apsaras) on the Sigiriya rock face', credit: 'Michael Gunther, Wikimedia Commons, CC BY-SA 4.0' },
  bends18: { alt: 'The 18 Bends hairpin road from above' },
  adamsPeakFog: { alt: "The Adam's Peak range in fog" },
  roadPoster: { src: '/media/road/poster-d.webp', srcset: '/media/road/poster-d.webp 1280w, /media/road/poster-hd.webp 1920w', alt: "A white car on a hill road through tea and forest in Sri Lanka's hill country" },
  wmDambulla: { alt: 'Buddha statues inside the Dambulla cave temple', credit: 'Balou46, Wikimedia Commons, CC BY-SA 3.0' },
  wmMinneriyaTank: { alt: 'An elephant walking back to the herd at Minneriya', credit: 'Eli Solidum, Wikimedia Commons, CC BY-SA 4.0' },
  wmBakers: { alt: "Baker's Falls in Horton Plains National Park", credit: 'A.Savin, Wikimedia Commons, FAL' },
  wmRavana: { alt: 'Ravana Falls near Ella', credit: 'A.Savin, Wikimedia Commons, FAL' },
  wmStClairs: { alt: "St Clair's Falls near Talawakelle in the tea country", credit: 'Jakub Hałun, Wikimedia Commons, CC BY 4.0' },
  wmLittleAdams: { alt: "The view from Little Adam's Peak near Ella", credit: 'A.Savin, Wikimedia Commons, FAL' },
  wmHaputaleClouds: { alt: 'Tea plantations in the clouds near Haputale', credit: 'Vyacheslav Argenberg, Wikimedia Commons, CC BY 4.0' },
};

// Self-hosted copies (tools/make_images.py, H13): every photo with a file in public/media/img is
// served from there as WebP at 640 and 1280 wide, instead of hotlinking Unsplash or Wikimedia.
for (const [key, ph] of Object.entries(PHOTOS)) {
  const base = key === 'wmUdaCalfLarge' ? 'wmUdaCalf' : key;
  if (existsSync(resolve(root, 'public/media/img', `${base}-1280.webp`))) {
    ph.src = `/media/img/${base}-1280.webp`;
    ph.srcset = `/media/img/${base}-640.webp 640w, /media/img/${base}-1280.webp 1280w`;
  }
}
// WordPress export (SHEN_WP=1, tools/wp-export.mjs): photos become tokens the plugin swaps for the
// Media Library links set on its Images page. The list of photos is written for that page.
if (process.env.SHEN_WP) {
  const list = Object.entries(PHOTOS).map(([key, ph]) => ({ key, alt: typeof ph.alt === 'string' ? ph.alt : ph.alt?.en ?? '', file: ph.src?.startsWith('/media/') ? ph.src : null }));
  mkdirSync(resolve(root, 'wordpress/shen-tours/data'), { recursive: true });
  writeFileSync(resolve(root, 'wordpress/shen-tours/data/photos.json'), JSON.stringify(list, null, 1));
  for (const [key, ph] of Object.entries(PHOTOS)) {
    ph.src = `/__shen/photo/${key}`;
    ph.srcset = `/__shen/srcset/${key}`;
  }
}

// Picture credits (R6): Wikimedia photos that are actually used on the page need a visible credit
// (author if known, licence, link). Used = the key appears in a partial, data file or section module.
// Authors come only from the `credit` string in PHOTOS; none is invented. Others: see CREDITS.md.
function pictureCredits() {
  const manifest = Object.fromEntries(
    readFileSync(resolve(root, 'src/images/manifest.tsv'), 'utf8')
      .split('\n')
      .slice(1)
      .map((l) => l.split('\t'))
      .map((c) => [c[0], c[3]]),
  );
  const files = ['partials', 'src/data', 'src/js/sections'].flatMap((d) => {
    const dir = resolve(root, d);
    return readdirSync(dir)
      .filter((f) => statSync(resolve(dir, f)).isFile())
      .map((f) => readFileSync(resolve(dir, f), 'utf8'));
  });
  const text = files.join('\n');
  const seen = new Set();
  const out = [];
  for (const [key, ph] of Object.entries(PHOTOS)) {
    if (!ph.credit || !manifest[key] || !new RegExp(`\\b${key}\\b`).test(text)) continue;
    const m = ph.credit.match(/^(?:(.+?), )?Wikimedia Commons, (.+)$/);
    if (!m || seen.has(manifest[key])) continue;
    seen.add(manifest[key]);
    const title = decodeURIComponent(manifest[key].split('File:')[1] ?? key).replace(/\.[a-z]+$/i, '').replace(/_/g, ' ');
    out.push({ title, author: m[1] ?? null, licence: m[2], url: manifest[key] });
  }
  return out;
}

// Udawalawe trail: footprints wandering along a gentle S-curve across a 3200×600 track,
// alternating left and right feet either side of the line.
function herdPrints() {
  const out = [];
  let side = 1;
  for (let x = 60; x <= 3140; x += 72) {
    const y = 300 + 150 * Math.sin(x / 300);
    const dy = (150 / 300) * Math.cos(x / 300);
    const angle = (Math.atan2(dy, 1) * 180) / Math.PI;
    const nx = -Math.sin((angle * Math.PI) / 180);
    const ny = Math.cos((angle * Math.PI) / 180);
    out.push({ x: +(x + nx * 16 * side).toFixed(1), y: +(y + ny * 16 * side).toFixed(1), r: +(angle + 90).toFixed(1), p: +(x / 3200).toFixed(4) });
    side *= -1;
  }
  return out;
}

// "December to April" from [12, 1, 2, 3, 4] (months in travel order, may wrap the year).
function monthRange(months, lang) {
  if (!months?.length) return null;
  const locale = lang === 'pl' ? 'pl-PL' : 'en-GB';
  const name = (m) => {
    const s = new Date(2026, m - 1, 1).toLocaleString(locale, { month: lang === 'pl' ? 'long' : 'long' });
    return lang === 'pl' ? s : s;
  };
  if (months.length >= 12) return lang === 'pl' ? 'cały rok' : 'all year';
  const a = name(months[0]);
  const b = name(months[months.length - 1]);
  return months.length === 1 ? a : lang === 'pl' ? `${a}–${b}` : `${a} to ${b}`;
}
function monthsFromText(text) {
  const names = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const m = String(text ?? '').toLowerCase().match(/(\w+) to (\w+)/);
  if (!m) return [];
  const a = names.indexOf(m[1]);
  const b = names.indexOf(m[2]);
  if (a < 0 || b < 0) return [];
  const out = [];
  for (let i = a; ; i = (i + 1) % 12) {
    out.push(i + 1);
    if (i === b) break;
  }
  return out;
}

// Line icons for the travel basics tiles (24×24 paths).
const BASIC_ICONS = {
  visa: 'M5 3h11l3 3v15H5zM9 9h6M9 13h6M9 17h3',
  when: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  roads: 'M8 3 5 21M16 3l3 18M12 4v3M12 10v3M12 16v3',
  money: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM6 12h.01M18 12h.01',
  temples: 'M12 3 4 9h16zM6 9v9M10 9v9M14 9v9M18 9v9M3 21h18',
  practical: 'M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5',
};
const DEST_AREAS = [
  ['all', 'dest.all'],
  ['culture', 'dest.culture'],
  ['hills', 'dest.hills'],
  ['wildlife', 'dest.wildlife'],
  ['coast', 'dest.coast'],
];


// ---------- Map of Sri Lanka (doc 12: route lines, destination pins) ----------
// Equirectangular projection into a 360×600 box; coastline from ~30 coastal points, smoothed.
const MAP = { w: 360, h: 600, lon0: 79.55, lon1: 82.0, lat0: 5.82, lat1: 9.95 };
const proj = (lat, lon) => [
  +(((lon - MAP.lon0) / (MAP.lon1 - MAP.lon0)) * MAP.w).toFixed(1),
  +(((MAP.lat1 - lat) / (MAP.lat1 - MAP.lat0)) * MAP.h).toFixed(1),
];
// Coastline: geoBoundaries (tools/fetch_geo.py), projected into the box.
const COAST_PATH = (() => {
  const file = resolve(root, 'src/data/geo/coast.json');
  if (!existsSync(file)) return '';
  return JSON.parse(readFileSync(file, 'utf8'))
    .rings.map((r) => `M${r.map(([lon, lat]) => proj(lat, lon).join(',')).join('L')}Z`)
    .join('');
})();
// Catmull-Rom → cubic Bézier through points (fallback when a road leg isn't cached).
function smoothPath(pts, closed) {
  if (pts.length < 2) return '';
  const P = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M${P[1][0]},${P[1][1]}`;
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
  }
  return closed ? `${d} Z` : d;
}
// Road legs (OSRM, tools/fetch_geo.py): { "a>b": { km, line: [[lon, lat], …] } }.
const LEGS = (() => {
  const file = resolve(root, 'src/data/geo/legs.json');
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).legs : {};
})();
function leg(a, b) {
  if (LEGS[`${a}>${b}`]) return LEGS[`${a}>${b}`];
  const r = LEGS[`${b}>${a}`];
  return r ? { km: r.km, line: [...r.line].reverse() } : null;
}
// Google Maps directions for a list of place keys (names read better than coordinates there).
const GMAPS_NAME = { cmb: 'Bandaranaike International Airport', horton: "World's End, Horton Plains National Park", yala: 'Yala National Park', udawalawe: 'Udawalawe National Park', minneriya: 'Minneriya National Park' };
function gmapsDir(keys) {
  const places = readJson('places');
  const q = (k) => GMAPS_NAME[k] ?? `${places[k].name}, Sri Lanka`;
  const list = keys.filter((k, i) => k !== keys[i - 1] && places[k]);
  if (list.length < 2) return null;
  const mid = list.slice(1, -1).slice(0, 9);
  const u = new URLSearchParams({ api: '1', origin: q(list[0]), destination: q(list[list.length - 1]), travelmode: 'driving' });
  if (mid.length) u.set('waypoints', mid.map(q).join('|'));
  return `https://www.google.com/maps/dir/?${u.toString()}`;
}
const gmapsPlace = (key) => {
  const places = readJson('places');
  const p = places[key];
  return p ? `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query: GMAPS_NAME[key] ?? `${p.name}, Sri Lanka` }).toString()}` : null;
};
// Route map for a list of place keys: real road lines, one marker per place (a place visited
// twice keeps one marker), labels placed so they don't collide, sizes scaled to the zoom.
function routeMap(keys, D = (x) => x) {
  const places = readJson('places');
  const seq = keys.filter((k, i) => k !== keys[i - 1] && places[k]);
  const order = [];
  seq.forEach((k) => !order.includes(k) && order.push(k));
  const stops = order.map((k, i) => {
    const [x, y] = proj(places[k].lat, places[k].lon);
    return { key: k, name: D(places[k].name), x, y, n: i + 1, icon: PLACE_ICON[k] ?? 'pin' };
  });
  // Road path and distance per leg.
  let km = 0;
  const segs = [];
  const legsOut = [];
  for (let i = 1; i < seq.length; i++) {
    const L = leg(seq[i - 1], seq[i]);
    const pts = L ? L.line.map(([lon, lat]) => proj(lat, lon)) : [proj(places[seq[i - 1]].lat, places[seq[i - 1]].lon), proj(places[seq[i]].lat, places[seq[i]].lon)];
    segs.push(`M${pts.map((p) => p.join(',')).join('L')}`);
    if (L) km += L.km;
    legsOut.push({ from: seq[i - 1], to: seq[i], km: L?.km ?? null });
  }
  // View box: the route plus room for labels, never tighter than a third of the island.
  const xs = stops.map((s) => s.x);
  const ys = stops.map((s) => s.y);
  let [x0, x1, y0, y1] = [Math.min(...xs) - 40, Math.max(...xs) + 40, Math.min(...ys) - 40, Math.max(...ys) + 40];
  const minW = MAP.w * 0.6;
  const minH = MAP.h * 0.42;
  if (x1 - x0 < minW) [x0, x1] = [(x0 + x1) / 2 - minW / 2, (x0 + x1) / 2 + minW / 2];
  if (y1 - y0 < minH) [y0, y1] = [(y0 + y1) / 2 - minH / 2, (y0 + y1) / 2 + minH / 2];
  const k = Math.min(1, (x1 - x0) / MAP.w);
  const fs = +(11 * Math.max(k, 0.55)).toFixed(2);
  const r = +(6 * Math.max(k, 0.55)).toFixed(2);
  // Labels: try right, left, above, below; keep the first that doesn't hit a placed label or marker.
  const boxes = stops.map((s) => [s.x - r - 1, s.y - r - 1, s.x + r + 1, s.y + r + 1]);
  const hit = (b) => boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  stops.forEach((s) => {
    const w = s.name.length * fs * 0.56 + fs * 0.4;
    const h = fs * 1.1;
    const g = r + fs * 0.35;
    const cands = [
      { lx: s.x + g, ly: s.y + fs * 0.36, anchor: 'start', box: [s.x + g, s.y - h / 2, s.x + g + w, s.y + h / 2] },
      { lx: s.x - g, ly: s.y + fs * 0.36, anchor: 'end', box: [s.x - g - w, s.y - h / 2, s.x - g, s.y + h / 2] },
      { lx: s.x, ly: s.y - g - fs * 0.2, anchor: 'middle', box: [s.x - w / 2, s.y - g - h, s.x + w / 2, s.y - g] },
      { lx: s.x, ly: s.y + g + fs * 0.9, anchor: 'middle', box: [s.x - w / 2, s.y + g, s.x + w / 2, s.y + g + h] },
    ];
    const c = cands.find((cc) => !hit(cc.box)) ?? cands[0];
    boxes.push(c.box);
    Object.assign(s, { lx: +c.lx.toFixed(1), ly: +c.ly.toFixed(1), anchor: c.anchor });
    x0 = Math.min(x0, c.box[0] - 6);
    x1 = Math.max(x1, c.box[2] + 6);
  });
  const vb = [x0, y0, x1 - x0, y1 - y0].map((v) => v.toFixed(0)).join(' ');
  return { w: MAP.w, h: MAP.h, vb, fs, r, coast: COAST_PATH, line: segs.join(''), stops, km, legs: legsOut, gmaps: gmapsDir(keys) };
}

// Breadcrumb trail per page type.
function crumbsFor(page, lang, tk, D) {
  if (!page.type) return [];
  const L = siteLinks(lang);
  const home = { name: tk('crumbs.home'), href: L.home };
  const STATIC = { book: 'bk.title', privacy: 'lg.privacy', tos: 'lg.tos', guides: 'gd.title', daytrips: 'dt.title', tours: 'nav.tours', transfers: 'nav.transfers', destinations: 'nav.destinations', plan: 'nav.plan', info: 'nav.info', about: 'nav.about', reviews: 'crumbs.reviews', contact: 'menu.contact', terms: 'crumbs.terms' };
  if (STATIC[page.type]) return [home, { name: tk(STATIC[page.type]) }];
  if (page.type === 'tour') {
    const t = readJson('tours').find((x) => x.slug === page.slug);
    return [home, { name: tk('nav.tours'), href: L.tours }, { name: D(t?.title ?? '') }];
  }
  if (page.type === 'guide') {
    const g = readJson('articles').find((x) => x.slug === page.slug);
    return [home, { name: tk('gd.title'), href: L.guides }, { name: g?.[lang]?.title ?? '' }];
  }
  if (page.type === 'daytrip') {
    const town = readJson('daytrips').towns.find((x) => x.slug === page.slug);
    return [home, { name: tk('dt.title'), href: L.daytrips }, { name: D(town?.name ?? '') }];
  }
  if (page.type === 'dest') {
    const d = readJson('destinations').find((x) => x.slug === page.slug);
    return [home, { name: tk('nav.destinations'), href: L.destinations }, { name: D(d?.name ?? '') }];
  }
  return [home];
}

// Island-wide maps (planner, destinations hub, passport): which side of its pin each place's label
// sits on, so the Sigiriya / Minneriya / Polonnaruwa cluster and the south coast pairs don't collide.
const LABEL_SIDE = { sigiriya: 'w', dambulla: 'w', minneriya: 'n', polonnaruwa: 'e', kandy: 'e', ella: 'e', udawalawe: 'w', yala: 'e', galle: 'w', mirissa: 'e', colombo: 'w', anuradhapura: 'e' };
const labelAt = (slug, r = 7) => {
  const g = r + 4;
  return { e: { ldx: g, ldy: 4, lanchor: 'start' }, w: { ldx: -g, ldy: 4, lanchor: 'end' }, n: { ldx: 0, ldy: -g, lanchor: 'middle' }, s: { ldx: 0, ldy: g + 8, lanchor: 'middle' } }[LABEL_SIDE[slug] ?? 'e'];
};

// Destinations: every place on one map, and a page per place.
const AREA_LABEL = { culture: 'dest.culture', hills: 'dest.hills', wildlife: 'dest.wildlife', coast: 'dest.coast' };
function destList(D, lang) {
  const places = readJson('places');
  const P = lang === 'pl' ? '/pl' : '';
  return readJson('destinations').map((d) => {
    const pl = places[d.slug];
    const [x, y] = pl ? proj(pl.lat, pl.lon) : [0, 0];
    return { ...d, x, y, ...labelAt(d.slug), url: `${P}/destinations/${d.slug}/`, bestText: monthRange(d.bestMonths, lang), monthList: (d.bestMonths ?? []).join(' ') };
  });
}
function destHubContext(tours, D, lang) {
  const list = destList(D, lang).map((d) => ({ ...d, tourCount: tours.filter((t) => t.stops?.includes(d.slug)).length, icon: PLACE_ICON[d.slug] ?? 'pin', road: roadPath(['cmb', d.slug]) }));
  const areaVb = {};
  for (const a of ['culture', 'hills', 'wildlife', 'coast']) {
    const pts = list.filter((d) => d.area === a);
    const xs = pts.map((d) => d.x);
    const ys = pts.map((d) => d.y);
    const pad = 55;
    let [x0, x1, y0, y1] = [Math.min(...xs) - pad, Math.max(...xs) + pad, Math.min(...ys) - pad, Math.max(...ys) + pad];
    const w = Math.max(x1 - x0, 180);
    const h = Math.max(y1 - y0, w * 1.35);
    areaVb[a] = [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h].map((v) => v.toFixed(0)).join(' ');
  }
  const cmb = proj(readJson('places').cmb.lat, readJson('places').cmb.lon);
  return { list, map: { w: MAP.w, h: MAP.h, coast: COAST_PATH, vb: `0 0 ${MAP.w} ${MAP.h}` }, areaVb: JSON.stringify(areaVb), cmb: { x: cmb[0], y: cmb[1] } };
}
// Trip passport (homepage): pick a month, stamp places, see the tour that goes there.
function passportContext(tours, D, lang) {
  const places = readJson('places');
  const locale = lang === 'pl' ? 'pl-PL' : 'en-GB';
  const list = destList(D, lang).map((d) => ({ ...d, tourCount: tours.filter((t) => t.route?.includes(d.slug)).length }));
  const cmb = proj(places.cmb.lat, places.cmb.lon);
  const routeTours = tours.map((t) => ({ slug: t.slug, road: roadPath(t.route ?? []) }));
  const data = {
    tours: tours.map((t) => ({ slug: t.slug, title: D(t.title), days: t.durationDays, stops: (t.route ?? []).filter((k) => k !== 'cmb'), url: t.url, photo: PHOTOS[t.photo?.key]?.src ?? null })),
    names: Object.fromEntries(Object.entries(places).map(([k, v]) => [k, D(v.name)])),
    namesEn: Object.fromEntries(Object.entries(places).map(([k, v]) => [k, typeof v.name === 'string' ? v.name : v.name?.en ?? k])),
  };
  return {
    months: Array.from({ length: 12 }, (_, i) => {
      const d = new Date(2026, i, 1);
      const long = d.toLocaleString(locale, { month: 'long' });
      return { n: i + 1, short: d.toLocaleString(locale, { month: 'short' }).replace('.', ''), long: long.charAt(0).toUpperCase() + long.slice(1) };
    }),
    places: list,
    roads: routeTours,
    cmb: { x: cmb[0], y: cmb[1] },
    passJson: JSON.stringify(data).replace(/</g, '\\u003c'),
  };
}
function destPageContext(slug, tours, D, lang, waLink) {
  const list = destList(D, lang);
  const d = list.find((x) => x.slug === slug);
  if (!d) return null;
  const route = readJson('transfers').routes.find((r) => r.destination === slug);
  const months = Array.from({ length: 12 }, (_, i) => ({
    n: i + 1,
    short: new Date(2026, i, 1).toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-GB', { month: 'short' }).replace('.', ''),
    good: (d.bestMonths ?? []).includes(i + 1),
  }));
  const photos = [d.photo?.key, ...(d.gallery ?? [])].filter((k, i, a) => k && PHOTOS[k] && a.indexOf(k) === i);
  return {
    ...d,
    months,
    hasMonths: (d.bestMonths ?? []).length > 0,
    areaLabel: AREA_LABEL[d.area],
    tours: tours.filter((t) => t.stops?.includes(slug)),
    nearby: list.filter((x) => x.area === d.area && x.slug !== slug),
    map: routeMap(['cmb', slug], D),
    drive: route?.driveTime ? D(route.driveTime) : null,
    gallery: [...(d.loop ? [{ loop: d.loop }] : []), ...photos.map((k) => ({ photo: k }))],
    openLoop: ['sig8', 'minneriyaHerd', 'kandy3', 'nineArchPx', 'galle2', 'bch2'].includes(d.loop) ? d.loop : null,
    askUrl: waLink(`Hi Shen, I'd like to visit ${d.name}. Could you suggest a plan?`),
    gmapsPlace: gmapsPlace(slug),
    // Best-months ring around the place marker (12 arcs, good months filled).
    monthRing: (() => {
      const [cx, cy] = proj(readJson('places')[slug].lat, readJson('places')[slug].lon);
      const r = 13;
      return Array.from({ length: 12 }, (_, i) => {
        const a0 = ((i * 30 - 90 + 2) * Math.PI) / 180;
        const a1 = (((i + 1) * 30 - 90 - 2) * Math.PI) / 180;
        const p = (a) => `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
        return { d: `M${p(a0)} A${r},${r} 0 0 1 ${p(a1)}`, good: (d.bestMonths ?? []).includes(i + 1) };
      });
    })(),
    nearbyStamps: list.filter((x) => x.area === d.area && x.slug !== slug).map((x) => ({ x: x.x, y: x.y, name: D(x.name), icon: PLACE_ICON[x.slug] ?? 'pin', url: x.url })),
    roadFull: roadPath(['cmb', slug]),
  };
}

// Tour detail: day media, route map, gallery and "pairs well with".
function tourPageContext(tour, tours, D, lang) {
  const tk = (key, vars) => translate(lang, key, vars);
  if (!tour) return null;
  const places = readJson('places');
  const dests = readJson('destinations');
  const days = tour.itinerary.map((d) => ({
    ...d,
    placeName: places[d.point] ? D(places[d.point].name) : null,
    n: String(d.day).padStart(2, '0'),
  }));
  const map = routeMap(tour.route ?? ['cmb', ...days.map((d) => d.point)], D);
  // Day legs: the road driven on each day, its km, a label at its middle, and a view box for zooming.
  const xy = (k) => proj(places[k].lat, places[k].lon);
  const DAY_COLORS = ['laterite', 'ballpoint', 'tea', 'laterite-deep', 'ink-soft'];
  const fit = (pts, pad = 45, minW = 210) => {
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    let [x0, x1, y0, y1] = [Math.min(...xs) - pad, Math.max(...xs) + pad, Math.min(...ys) - pad, Math.max(...ys) + pad];
    if (x1 - x0 < minW) [x0, x1] = [(x0 + x1) / 2 - minW / 2, (x0 + x1) / 2 + minW / 2];
    const minH = minW * 1.25;
    if (y1 - y0 < minH) [y0, y1] = [(y0 + y1) / 2 - minH / 2, (y0 + y1) / 2 + minH / 2];
    return [x0, y0, x1 - x0, y1 - y0].map((v) => v.toFixed(0)).join(' ');
  };
  map.dayLegs = days.map((d, i) => {
    const from = i === 0 ? 'cmb' : days[i - 1].point;
    const to = d.point;
    const color = DAY_COLORS[i % DAY_COLORS.length];
    if (!places[from] || !places[to] || from === to) {
      const p = xy(to);
      return { day: d.day, color, path: null, km: null, mx: p[0], my: p[1], stay: true, vb: fit([p]) };
    }
    const L = leg(from, to);
    const pts = L ? L.line.map(([lon, lat]) => proj(lat, lon)) : [xy(from), xy(to)];
    const mid = pts[Math.floor(pts.length / 2)];
    return { day: d.day, color, path: `M${pts.map((p) => p.join(',')).join('L')}`, km: L?.km ?? null, mx: mid[0], my: mid[1], stay: false, vb: fit(pts) };
  });
  // Overnight stops: where each night is spent (every day's point except the last day).
  const nights = [...new Set(days.slice(0, -1).map((d) => d.point))];
  map.beds = nights.filter((k) => places[k] && k !== 'cmb').map((k) => { const [x, y] = xy(k); return { key: k, x, y }; });
  map.full = roadPath(tour.route ?? []);
  // Each map stop lists the days spent there.
  map.stops = map.stops.map((st) => ({ ...st, days: days.filter((d) => d.point === st.key).map((d) => d.day) }));
  // The stop list beside the map reads in travel order: pickup at the airport, the stops by day,
  // then the drop-off (when the route ends at the airport).
  const lastDay = days.at(-1)?.day;
  const airport = map.stops.find((st) => st.key === 'cmb');
  map.list = [
    ...(airport ? [{ ...airport, isAirport: true, note: tk('tp.cmbStart') }] : []),
    ...map.stops.filter((st) => st.key !== 'cmb').map((st, i) => ({ ...st, n: i + 1 })),
    ...(airport && (tour.route ?? []).at(-1) === 'cmb' ? [{ ...airport, isAirport: true, note: tk('tp.cmbEnd', { n: lastDay }) }] : []),
  ];
  const keys = new Set();
  days.forEach((d) => d.photo && keys.add(d.photo));
  (tour.stops ?? []).forEach((slug) => {
    const dst = dests.find((x) => x.slug === slug);
    if (dst) [dst.photo?.key, ...(dst.gallery ?? [])].forEach((k) => k && keys.add(k));
  });
  const loops = [...new Set(days.map((d) => d.loop).filter(Boolean))];
  const gallery = [
    ...loops.slice(0, 2).map((l) => ({ loop: l })),
    ...[...keys].filter((k) => PHOTOS[k]).slice(0, 10).map((k) => ({ photo: k })),
  ];
  const order = tour.slug === 'south-coast' ? ['cultural-triangle', 'hill-country'] : ['south-coast'];
  const related = [
    ...order.map((sl) => tours.find((t) => t.slug === sl)),
    ...tours.filter((t) => t.slug !== tour.slug && !order.includes(t.slug) && (t.tags ?? []).some((g) => (tour.tags ?? []).includes(g))),
  ].filter((t) => t && t.slug !== tour.slug).slice(0, 3);
  return {
    ...tour,
    days,
    map,
    gallery,
    related,
    openLoop: tour.loop,
    openPhoto: tour.photo?.key,
    jsonLd: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'TouristTrip',
      name: D(tour.title),
      description: D(tour.intro ?? tour.summary),
      touristType: D(tour.suits ?? ''),
      itinerary: { '@type': 'ItemList', itemListElement: days.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: D(d.title) })) },
      offers: { '@type': 'Offer', price: (tour.pricing.from / 100).toFixed(2), priceCurrency: tour.pricing.currency },
      inLanguage: lang,
    }).replace(/</g, '\\u003c'),
  };
}

// Road legs between every pair of planner places, projected into the map box (for plan.js).
function planLegs() {
  const keys = ['cmb', ...readJson('destinations').map((d) => d.slug)];
  const out = {};
  keys.forEach((a) =>
    keys.forEach((b) => {
      const L = a < b ? leg(a, b) : null;
      if (L) out[`${a}>${b}`] = { km: L.km, p: L.line.map(([lon, lat]) => proj(lat, lon)) };
    }),
  );
  return JSON.stringify(out);
}

// Homepage hero (the Living Map): island, photo pins, one continuous road path per tour (the van
// drives it), and the airport lines with confirmed drive times.
const HERO_PINS = [
  { key: 'sigiriya', photo: 'sigiriyaSunset', note: 'hm.n.sigiriya' },
  { key: 'kandy', photo: 'tooth', note: 'hm.n.kandy' },
  { key: 'ella', photo: 'nineArchField', note: 'hm.n.ella' },
  { key: 'yala', photo: 'yalaLeopard2', note: 'hm.n.yala' },
  { key: 'galle', photo: 'galleFort', note: 'hm.n.galle' },
  { key: 'mirissa', photo: 'wmStilt', note: 'hm.n.mirissa' },
];
const HERO_ROUTES = [
  ['loop', 'complete-sri-lanka', 'hm.loop'],
  ['culture', 'cultural-triangle', 'dest.culture'],
  ['hills', 'hill-country', 'dest.hills'],
  ['wildlife', 'wildlife-safari', 'dest.wildlife'],
  ['beach', 'south-coast', 'dest.coast'],
];
function roadPath(keys) {
  const places = readJson('places');
  const seq = keys.filter((k, i) => k !== keys[i - 1] && places[k]);
  const pts = [];
  for (let i = 1; i < seq.length; i++) {
    const L = leg(seq[i - 1], seq[i]);
    const line = L ? L.line.map(([lon, lat]) => proj(lat, lon)) : [proj(places[seq[i - 1]].lat, places[seq[i - 1]].lon), proj(places[seq[i]].lat, places[seq[i]].lon)];
    pts.push(...(i === 1 ? line : line.slice(1)));
  }
  return pts.length ? `M${pts.map((p) => p.join(',')).join('L')}` : '';
}
function heroMapContext(tours, D, tk, lang) {
  const places = readJson('places');
  const dests = readJson('destinations');
  const P = lang === 'pl' ? '/pl' : '';
  const pct = ([x, y]) => ({ left: ((x / MAP.w) * 100).toFixed(2), top: ((y / MAP.h) * 100).toFixed(2) });
  const pins = HERO_PINS.map((p) => {
    const d = dests.find((x) => x.slug === p.key);
    const xy = proj(places[p.key].lat, places[p.key].lon);
    return { ...p, ...pct(xy), x: xy[0], y: xy[1], name: D(places[p.key].name), note: tk(p.note), url: `${P}/destinations/${p.key}/`, best: monthRange(d?.bestMonths, lang), tourCount: tours.filter((t) => t.stops?.includes(p.key)).length };
  });
  const routes = HERO_ROUTES.map(([key, slug, label]) => {
    const t = tours.find((x) => x.slug === slug);
    return { key, label: tk(label), path: roadPath(t?.route ?? []), stops: (t?.route ?? []).join(' '), title: t ? D(t.title) : '', days: t?.durationDays, nights: t ? t.durationDays - 1 : 0, url: t ? `${P}/tours/${t.slug}/` : '#' };
  });
  const cmb = proj(places.cmb.lat, places.cmb.lon);
  const pinKeys = HERO_PINS.map((p) => p.key);
  const airport = readJson('transfers').routes.filter((r) => places[r.destination] && pinKeys.includes(r.destination)).map((r) => {
    const xy = proj(places[r.destination].lat, places[r.destination].lon);
    return { key: r.destination, path: roadPath(['cmb', r.destination]), time: r.driveTime ? D(r.driveTime) : null, x: xy[0], y: xy[1], name: D(places[r.destination].name) };
  });
  return { w: MAP.w, h: MAP.h, coast: COAST_PATH, pins, routes, airport, cmb: { x: cmb[0], y: cmb[1], ...pct(cmb) } };
}


// ---------- Map art shared by every map (illustrative, not survey data) ----------
// Hill country relief as three stylised contour bands, national parks, tea country, and the icon
// each place shows on maps. Drawn from approximate outlines; labelled as illustration in the credit.
const RELIEF = [
  // ~300 m, the foothills
  [[7.56, 80.52], [7.5, 80.8], [7.32, 81.02], [7.05, 81.18], [6.82, 81.2], [6.62, 81.05], [6.52, 80.82], [6.53, 80.45], [6.7, 80.24], [7.0, 80.27], [7.3, 80.38]],
  // ~900 m, the hill country
  [[7.28, 80.6], [7.18, 80.84], [6.98, 81.03], [6.8, 81.0], [6.7, 80.8], [6.73, 80.52], [6.9, 80.44], [7.12, 80.5]],
  // ~1500 m, Nuwara Eliya, Horton Plains, Adam's Peak
  [[7.06, 80.73], [6.99, 80.87], [6.85, 80.9], [6.77, 80.79], [6.8, 80.6], [6.86, 80.47], [6.95, 80.58]],
];
const KNUCKLES = [[7.56, 80.7], [7.51, 80.86], [7.38, 80.9], [7.32, 80.76], [7.42, 80.67]];
const PARKS = [
  { key: 'yala', label: 'Yala NP', pts: [[6.56, 81.28], [6.48, 81.62], [6.28, 81.58], [6.27, 81.32], [6.4, 81.2]] },
  { key: 'udawalawe', label: 'Udawalawe NP', pts: [[6.57, 80.8], [6.55, 80.97], [6.42, 81.0], [6.39, 80.83]] },
  { key: 'minneriya', label: 'Minneriya NP', pts: [[8.1, 80.79], [8.07, 80.94], [7.97, 80.95], [7.95, 80.82]] },
  { key: 'wilpattu', label: 'Wilpattu NP', pts: [[8.62, 79.9], [8.57, 80.18], [8.28, 80.17], [8.26, 79.94]] },
];
const PLACE_ICON = {
  cmb: 'plane', colombo: 'city', negombo: 'boat', sigiriya: 'rock', dambulla: 'cave', polonnaruwa: 'ruins', anuradhapura: 'stupa',
  minneriya: 'elephant', kandy: 'temple', 'nuwara-eliya': 'tea', horton: 'peak', ella: 'train', udawalawe: 'elephant', yala: 'leopard',
  galle: 'lighthouse', unawatuna: 'palm', koggala: 'fish', mirissa: 'whale', bentota: 'palm',
};
const MAP_ART = (() => {
  const ring = (pts) => smoothPath(pts.map(([a, b]) => proj(a, b)), true);
  const centre = (pts) => proj(pts.reduce((n, p) => n + p[0], 0) / pts.length, pts.reduce((n, p) => n + p[1], 0) / pts.length);
  return {
    coast: COAST_PATH,
    relief: RELIEF.map(ring),
    knuckles: ring(KNUCKLES),
    parks: PARKS.map((pk) => {
      const [x, y] = centre(pk.pts);
      return { ...pk, d: ring(pk.pts), x, y };
    }),
    tea: (() => { const [x, y] = proj(6.97, 80.78); return { x, y }; })(),
    peaks: [
      { name: "Adam's Peak", ...(([x, y]) => ({ x, y }))(proj(6.81, 80.5)) },
      { name: 'Pidurutalagala', ...(([x, y]) => ({ x, y }))(proj(6.99, 80.77)) },
    ],
  };
})();

// Header / footer link targets for a language. A page that isn't built yet points at the homepage.
function siteLinks(lang) {
  const P = lang === 'pl' ? '/pl' : '';
  const home = `${P}/`;
  const at = (type, seg, anchor) => (hasPartial(type) ? `${P}/${seg}/` : `${home}#${anchor}`);
  return {
    home,
    tours: at('tours', 'tours', 'tours'),
    transfers: at('transfers', 'airport-transfers', 'book'),
    destinations: at('destinations', 'destinations', 'destinations'),
    plan: at('plan', 'plan-my-trip', 'how'),
    info: at('info', 'travel-info', 'before'),
    about: at('about', 'about', 'guide'),
    reviews: at('reviews', 'reviews', 'guide'),
    contact: at('contact', 'contact', 'contact'),
    terms: at('terms', 'payment-terms', 'how'),
    book: at('book', 'book', 'book'),
    privacy: at('privacy', 'privacy-policy', 'contact'),
    tos: at('tos', 'terms-of-service', 'contact'),
    guides: at('guides', 'guides', 'before'),
    daytrips: at('daytrips', 'day-trips', 'book'),
  };
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

// Numbers section (homepage section 8). "100+" → { value: 100, suffix: '+' } for the count-up.
function statTiles(business, tk) {
  const split = (v) => {
    const m = String(v).match(/^(\d+)(.*)$/);
    return m ? { value: Number(m[1]), suffix: m[2] } : { value: null, suffix: String(v) };
  };
  return [
    { ...split(business.stats.travellers), label: tk('stats.travellers') },
    { ...split(business.stats.tours), label: tk('stats.tours') },
    { ...split(business.stats.guides), label: tk('stats.guides') },
    { value: business.foundedYear, suffix: '', label: tk('stats.since'), noCount: true },
  ].filter((s) => s.value !== null);
}

// Data is re-read on every page render so edits to src/data/*.json show up on reload.
// Timetable filters (doc 11): duration comes from durationDays, themes from the tour's tags.
const TOUR_FILTERS = [
  ['day', 'Day trips', (t) => t.durationDays === 1],
  ['short', 'Up to 5 days', (t) => t.durationDays <= 5],
  ['long', '6 days or more', (t) => t.durationDays >= 6],
  ['culture', 'Culture', (t) => t.tags?.includes('culture')],
  ['hills', 'Hills', (t) => t.tags?.includes('hills')],
  ['wildlife', 'Wildlife', (t) => t.tags?.includes('wildlife')],
  ['beach', 'Beach', (t) => t.tags?.includes('beach')],
];
// Card badge: the tour's theme, or "Island highlights" when it covers several.
const TOUR_BADGE = { culture: 'Culture', hills: 'Hills', wildlife: 'Wildlife', beach: 'Beach' };

// Airport transfer board (doc 11). Prices show only for confirmed routes; everything else is
// "Ask for a price" and an unknown drive time is "On request". Nothing is ever filled in.
function transfersContext(tk, D) {
  const t = readJson('transfers');
  const fmt = (c) => helpers.money(c, t.currency);
  return {
    extras: t.extras,
    vehicles: t.vehicles ?? [],
    rows: t.routes.map((r) => {
      const car = r.confirmed ? r.prices?.car ?? null : null;
      const van = r.confirmed ? r.prices?.van ?? null : null;
      return {
        ...r,
        carCents: car,
        vanCents: van,
        driveText: r.driveTime ? D(r.driveTime) : tk('common.onRequest'),
        priceText: car || van ? [car && `${tk('common.car')} ${fmt(car)}`, van && `${tk('common.van')} ${fmt(van)}`].filter(Boolean).join(', ') : tk('common.askPrice'),
      };
    }),
  };
}

// "When to go" (src/data/seasons.json, taken from the FAQ answer). A month with no listed region
// says so and offers a WhatsApp question; nothing is filled in.
function seasonsContext(lang, D, waLink) {
  const data = readJson('seasons');
  const locale = lang === 'pl' ? 'pl-PL' : 'en-GB';
  return Array.from({ length: 12 }, (_, i) => {
    const n = i + 1;
    const date = new Date(2026, i, 1);
    const long = date.toLocaleString(locale, { month: 'long' });
    const angle = (i * Math.PI) / 6;
    return {
      n,
      long: long.charAt(0).toUpperCase() + long.slice(1),
      short: date.toLocaleString(locale, { month: 'short' }).replace('.', ''),
      x: (50 + 42 * Math.sin(angle)).toFixed(2),
      y: (50 - 42 * Math.cos(angle)).toFixed(2),
      regions: data.regions.filter((r) => r.months.includes(n)).map((r) => D(r.name)).join(', '),
      askUrl: waLink(`Hi Shen, which parts of Sri Lanka have the best weather in ${new Date(2026, i, 1).toLocaleString('en-GB', { month: 'long' })}?`),
    };
  });
}

// ---------- Inner pages (doc 12): generated from data, en + pl ----------
// Every page type has a partial `partials/page-<type>.hbs`; a type without a partial yet is skipped.
// Each page gets a tiny HTML entry (written below, committed) and a row in `pages`.
const LANGS = [
  { lang: 'en', prefix: '' },
  { lang: 'pl', prefix: '/pl' },
];
const STATIC_PAGES = [
  // [type, path segment]
  ['tours', 'tours'],
  ['transfers', 'airport-transfers'],
  ['destinations', 'destinations'],
  ['plan', 'plan-my-trip'],
  ['info', 'travel-info'],
  ['about', 'about'],
  ['reviews', 'reviews'],
  ['contact', 'contact'],
  ['terms', 'payment-terms'],
  ['book', 'book'],
  ['privacy', 'privacy-policy'],
  ['tos', 'terms-of-service'],
  ['guides', 'guides'],
  ['daytrips', 'day-trips'],
];
const hasPartial = (type) => existsSync(resolve(root, 'partials', `page-${type}.hbs`));
const clip = (str, n) => (str.length <= n ? str : `${str.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);

function innerPages() {
  const out = [];
  const tours = readJson('tours').filter((t) => t.status === 'published');
  const dests = readJson('destinations');
  for (const { lang, prefix } of LANGS) {
    const tk = (key, vars) => translate(lang, key, vars);
    const D = (text) => translateData(lang, text);
    const add = (type, seg, extra = {}) => {
      if (!hasPartial(type)) return;
      const path = `${prefix}/${seg}/`;
      out.push({ type, lang, path, file: `${path.slice(1)}index.html`, altPath: `${prefix ? '' : '/pl'}/${seg}/`, ...extra });
    };
    for (const [type, seg] of STATIC_PAGES) {
      add(type, seg, { title: tk(`seo.${type}.title`), description: tk(`seo.${type}.desc`) });
    }
    for (const t of tours) {
      add('tour', `tours/${t.slug}`, {
        slug: t.slug,
        title: clip(tk('seo.tour.title', { title: D(t.title), days: t.durationDays }), 60),
        description: clip(tk('seo.tour.desc', { summary: D(t.summary ?? t.title), price: helpers.money(t.pricing.from, t.pricing.currency) }), 155),
      });
    }
    for (const g of readJson('articles')) {
      add('guide', `guides/${g.slug}`, { slug: g.slug, title: clip(`${g[lang].title} | Shen Tours`, 60), description: clip(g[lang].lead, 155) });
    }
    for (const town of readJson('daytrips').towns) {
      add('daytrip', `day-trips/${town.slug}`, {
        slug: town.slug,
        title: clip(tk('seo.daytrip.title', { town: D(town.name) }), 60),
        description: clip(tk('seo.daytrip.desc', { town: D(town.name), price: helpers.money(readJson('business').dayTripsFromPerDay, 'USD') }), 155),
      });
    }
    for (const d of dests) {
      add('dest', `destinations/${d.slug}`, {
        slug: d.slug,
        title: clip(tk('seo.dest.title', { name: D(d.name) }), 60),
        description: clip(tk('seo.dest.desc', { name: D(d.name), text: D(d.text ?? d.tagline ?? d.region) }), 155),
      });
    }
  }
  return out;
}

const PAGE_SHELL = (type) => `<!doctype html>
<html lang="{{htmlLang}}" class="{{#if page.dark}}has-hero{{/if}}">
  <head>
    {{> head-seo}}
    <script type="module" src="/src/js/main.js"></script>
  </head>
  <body class="page-inner page-${type}">
    {{> curtain}}
    {{> header}}
    {{> trip-slip}}
    <main id="main">
{{> page-${type}}}
    </main>
    {{> footer}}
  </body>
</html>
`;

// The photo behind a page's share image.
function ogPhoto(pg) {
  const t = readJson('tours').find((x) => x.slug === pg.slug && pg.type === 'tour');
  if (t) return t.photo?.key;
  const d = readJson('destinations').find((x) => x.slug === pg.slug && pg.type === 'dest');
  if (d) return d.photo?.key;
  const g = pg.type === 'guide' ? readJson('articles').find((x) => x.slug === pg.slug) : null;
  if (g) return g.photo;
  const town = pg.type === 'daytrip' ? readJson('daytrips').towns.find((x) => x.slug === pg.slug) : null;
  if (town) return town.photo;
  return { tours: 'nineArch', transfers: 'roadPoster', destinations: 'tea', plan: 'wmNineArch', info: 'wmHaputaleFog', about: 'tuktuk', reviews: 'wmLittleAdams', contact: 'colombo', terms: 'wmStClairs', book: 'wmLittleAdams', privacy: 'wmHaputaleClouds', tos: 'wmBakers', guides: 'adamsPeakFog', daytrips: 'tuktuk' }[pg.type] ?? 'sigiriya';
}

// Write (or refresh) the HTML entries, and register their SEO rows. Called once, below `helpers`.
function writeInner() {
const INNER = innerPages();
for (const pg of INNER) {
  const file = resolve(root, pg.file);
  const html = PAGE_SHELL(pg.type);
  mkdirSync(dirname(file), { recursive: true });
  if (!existsSync(file) || readFileSync(file, 'utf8') !== html) writeFileSync(file, html);
  const og = `/og${pg.path}index.jpg`;
  pages[`/${pg.file}`] = { ogImage: existsSync(resolve(root, `public${og}`)) ? og : undefined, title: pg.title, description: pg.description, path: pg.path, index: true, lang: pg.lang === 'pl' ? 'pl' : undefined, type: pg.type, slug: pg.slug, altPath: pg.altPath, dark: true };
}

// sitemap.xml (needs business.domain; until then a relative list is still useful for checks).
{
  const domain = readJson('business').domain;
  const base = domain ? `https://${domain}` : '';
  const urls = ['/', '/pl/', ...INNER.map((p) => p.path)].map((u) => `  <url><loc>${base}${u}</loc></url>`).join('\n');
  mkdirSync(resolve(root, 'public'), { recursive: true });
  writeFileSync(resolve(root, 'public/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
}
// 404 pages: /404.html and /pl/404.html (hosts such as Cloudflare Pages serve the nearest one).
for (const [lang, f] of [['en', '404.html'], ['pl', 'pl/404.html']]) {
  const file = resolve(root, f);
  const html = PAGE_SHELL('notfound');
  if (!existsSync(file) || readFileSync(file, 'utf8') !== html) writeFileSync(file, html);
  pages[`/${f}`] = { title: translate(lang, 'seo.notfound.title'), description: translate(lang, 'nf.lead'), path: `/${f}`, index: false, type: 'notfound', dark: true, lang: lang === 'pl' ? 'pl' : undefined, altPath: lang === 'pl' ? '/404.html' : '/pl/404.html' };
}
// Share images (tools/make_og.py renders public/og/<path>.jpg from this list).
writeFileSync(
  resolve(root, 'tools/og-pages.json'),
  JSON.stringify(
    [
      { path: '/', lang: 'en', title: translate('en', 'hero.h1a'), kicker: translate('en', 'hero.h1b'), photo: 'roadPoster' },
      { path: '/pl/', lang: 'pl', title: translate('pl', 'hero.h1a'), kicker: translate('pl', 'hero.h1b'), photo: 'roadPoster' },
      ...INNER.map((pg) => ({ path: pg.path, lang: pg.lang, title: pg.title.split(' | ')[0], kicker: translate(pg.lang, 'og.kicker'), photo: ogPhoto(pg) })),
    ],
    null,
    1,
  ),
);
return INNER;
}

function context(pagePath) {
  const page = pages[pagePath] ?? pages['/index.html'];
  const lang = page.lang ?? 'en';
  const tk = (key, vars) => translate(lang, key, vars);
  const tkn = (key, n, vars) => translatePlural(lang, key, n, vars);
  const D = (text) => translateData(lang, text);
  const business = readJson('business');
  const today = new Date().toISOString().slice(0, 10);
  const offers = readJson('offers').filter(
    (o) => (!o.validFrom || o.validFrom <= today) && (!o.validTo || o.validTo >= today),
  );
  // offers.js re-checks validTo in the browser, so a page built before an offer ended still hides it.
  const guides = readJson('guides');
  const waLink = (text) => {
    const d = String(business.whatsapp ?? '').replace(/\D/g, '');
    return d ? `https://wa.me/${d}?text=${encodeURIComponent(text)}` : null;
  };
  const safariUrl = waLink("Hi Shen, I'd like to add an Udawalawe elephant safari to my tour.");
  const destNames = Object.fromEntries(readJson('destinations').map((d) => [d.slug, d.name]));
  const tours = readJson('tours')
    .filter((t) => t.status === 'published')
    .sort((a, b) => a.order - b.order)
    .map((t, i) => ({
      ...t,
      index: String(i + 1).padStart(2, '0'),
      nights: t.durationDays - 1,
      filterKeys: [...TOUR_FILTERS.filter(([, , test]) => test(t)).map(([key]) => key), ...(t.stops ?? []).map((s) => `stop-${s}`)].join(' '),
      tier1: t.pricing.tiers?.find((x) => x.people === 1)?.total ?? null,
      tier2: t.pricing.tiers?.find((x) => x.people === 2)?.total ?? null,
      stopNames: (t.stops ?? []).map((s) => destNames[s]).filter(Boolean),
      badge: (t.tags ?? []).length > 1 ? 'Island highlights' : TOUR_BADGE[t.tags?.[0]] ?? null,
      topHighlights: (t.highlights ?? []).slice(0, 3),
      // "January to September" → [1..9] for the travel-month filter on /tours/.
      monthList: monthsFromText(t.bestMonths).join(' '),
      hotelsText: t.hotelsIncluded === true ? tk('tours.hotelsIn') : t.hotelsIncluded === false ? tk('tours.hotelsOut') : null,
      itineraryUrl: waLink(`Hi Shen, could you send me the itinerary for the ${t.title} tour?`),
      url: hasPartial('tour') ? `${lang === 'pl' ? '/pl' : ''}/tours/${t.slug}/` : '#tours',
      // Until tour pages exist (Draft 2), each tour opens a WhatsApp quote request for it.
      quoteUrl: waLink(`Hi Shen, I'd like a quote for the ${t.title} tour.`),
    }));
  const both = pages['/index.html'].index && pages['/pl/index.html'].index;
  const jsDict = lang === 'en' ? {} : Object.fromEntries(Object.entries(dict(lang)).filter(([k]) => k.startsWith('js.')).map(([k, x]) => [k.slice(3), x]));
  const waDigits = String(business.whatsapp ?? '').replace(/\D/g, '');
  // Price confidence (doc 11): a worked example from the confirmed from-price, and booking terms
  // that show only when the owner has confirmed them.
  const perDay = business.fromPricePerPersonPerDay;
  const priceExample = perDay ? { people: 2, days: 7, perDay, total: perDay * 2 * 7 } : null;
  const bk = business.booking ?? {};
  const bookingTerms = {
    payment: bk.depositPercent != null && bk.balanceDueDaysBefore != null ? tk('price.payTerms', { pct: bk.depositPercent, days: bk.balanceDueDaysBefore }) : null,
    cancellation: bk.cancellation ?? null,
    replyTime: bk.replyTime ?? null,
    askUrl: waLink('Hi Shen, could you send me your payment and cancellation terms?'),
  };
  return {
    page,
    lang,
    htmlLang: lang === 'pl' ? 'pl' : 'en-GB',
    ogLocale: lang === 'pl' ? 'pl_PL' : 'en_GB',
    langSwitch: lang === 'pl' ? { href: page.altPath ?? '/', code: 'en', text: 'EN', name: 'English' } : { href: page.altPath ?? '/pl/', code: 'pl', text: 'PL', name: 'Polski' },
    // Site links (doc 12). Inner pages exist only once their partial exists; until then the link
    // falls back to the homepage section.
    links: siteLinks(lang),
    isHome: !page.type,
    pageType: page.type ?? 'home',
    // hreflang pairs only once both versions are indexable.
    alternates: both
      ? (() => {
          const en = lang === 'pl' ? page.altPath ?? '/' : page.path;
          const pl = lang === 'pl' ? page.path : page.altPath ?? '/pl/';
          return [{ hreflang: 'en', path: en }, { hreflang: 'pl', path: pl }, { hreflang: 'x-default', path: en }];
        })()
      : [],
    i18nJs: JSON.stringify(jsDict).replace(/</g, '\\u003c'),
    jsonLd: page.index && !page.type ? jsonLd(business, tours, readJson('faqs').map((f) => ({ q: D(f.q), a: D(f.a) })), lang, tk, D, tkn) : null,
    // "Get a free quote" / "Plan my tour" open WhatsApp until the booking page exists (Draft 2).
    quoteUrl: waDigits
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent("Hi Shen, I'd like a free quote for a private Sri Lanka tour.")}`
      : null,
    business,
    tours,
    // "Pages from the road": each print links to the published tour carrying its tag.
    experiences: readJson('experiences').map((e, i) => {
      const tour = tours.find((t) => (t.tags ?? []).includes(e.tag));
      return { ...e, photo: PHOTOS[e.photoKey], tilt: [-2.5, 1.8, -1.2, 2.6, -2, 1.4][i % 6], tourTitle: tour?.title ?? null };
    }),
    hillTour: tours.find((x) => x.slug === 'hill-country') ?? null,
    peopleOptions: Array.from({ length: 12 }, (_, i) => i + 1),
    dayPlaces: ['Colombo', 'Galle', 'Kandy', 'Sigiriya'],
    // Booking box hint line per tab (enquiry.js swaps it when the tab changes).
    bboxHints: JSON.stringify({
      airport: tk('bbox.hintAirport', { price: helpers.money(business.transfersFrom, business.currency) }),
      tour: tk('bbox.hintTour', { price: helpers.money(Math.min(...tours.map((t) => t.pricing.from)), 'USD') }),
      day: tk('bbox.hintDay', { price: helpers.money(business.dayTripsFromPerDay, business.currency) }),
      city: tk('bbox.hintCity', { price: helpers.money(business.cityTransfersFrom, business.currency) }),
    }),
    // Sigiriya chapter 3: the path up, stop by stop (photos where we have a credited one).
    climbStops: [
      { n: 1, label: 'climb.s1', key: 'wmWaterGarden' },
      { n: 2, label: 'climb.s2', key: 'wmBoulder' },
      { n: 3, label: 'climb.s3', key: 'wmFrescoes' },
      { n: 4, label: 'climb.s4', key: 'wmLionsPaw' },
      { n: 5, label: 'climb.s5', key: 'sigiriya' },
    ],
    climbTour: tours.find((x) => x.slug === 'cultural-triangle') ?? null,
    // Before you land: month names + good regions for the client-side "this month" line.
    seasonsLite: seasonsContext(lang, D, waLink).map((m) => ({ long: m.long, regions: m.regions })),
    travelBasics: readJson('travel-basics').map((b) => ({ ...b, icon: BASIC_ICONS[b.slug] ?? '' })),
    // Homepage reel: clips and photos from the road, each linked to the tour that goes there.
    reel: readJson('reel').map((r) => {
      const tour = tours.find((t) => t.slug === r.tour);
      return { ...r, tourTitle: tour?.title ?? null };
    }),
    // Breadcrumbs for inner pages (rendered by partials/opening.hbs, plus BreadcrumbList JSON-LD).
    crumbs: crumbsFor(page, lang, tk, D),
    crumbsLd: (() => {
      const c = crumbsFor(page, lang, tk, D);
      if (!c.length) return null;
      const base = business.domain ? `https://${business.domain}` : '';
      return JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: c.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, item: `${base}${x.href ?? page.path}` })) }).replace(/</g, '\\u003c');
    })(),
    // Destinations hub and place pages (doc 12, P4).
    destHub: page.type === 'destinations' ? destHubContext(tours, D, lang) : null,
    passport: !page.type ? passportContext(tours, D, lang) : null,
    // Booking form: place names for the trip summary (?places=sigiriya,kandy).
    placeNamesJson: JSON.stringify(Object.fromEntries(Object.entries(readJson('places')).map(([k, v]) => [k, D(v.name)]))).replace(/</g, '\\u003c'),
    placeNamesEnJson: JSON.stringify(Object.fromEntries(Object.entries(readJson('places')).map(([k, v]) => [k, typeof v.name === 'string' ? v.name : v.name?.en ?? k]))).replace(/</g, '\\u003c'),
    destPage: page.type === 'dest' ? destPageContext(page.slug, tours, D, lang, waLink) : null,
    // Plan my trip, travel info (doc 12, P5–P6).
    planPlaces: page.type === 'plan' ? { list: destList(D, lang), map: { w: MAP.w, h: MAP.h, coast: COAST_PATH }, airport: proj(7.18, 79.88), legsJson: planLegs() } : null,
    seasonChart: page.type === 'info' ? (() => {
      const data = readJson('seasons');
      const locale = lang === 'pl' ? 'pl-PL' : 'en-GB';
      return {
        months: Array.from({ length: 12 }, (_, i) => new Date(2026, i, 1).toLocaleString(locale, { month: 'short' }).replace('.', '')),
        rows: data.regions.map((r) => ({ name: D(r.name), cells: Array.from({ length: 12 }, (_, i) => r.months.includes(i + 1)) })),
      };
    })() : null,
    seasonMap: page.type === 'info' ? (() => {
      const data = readJson('seasons');
      // Soft outlines that follow each area (lat, lon), with a label spot clear of the others.
      const R = {
        'West and south coasts': { pts: [[7.45, 79.78], [7.45, 79.98], [6.95, 79.98], [6.5, 80.12], [6.18, 80.4], [6.08, 80.8], [6.0, 81.0], [5.88, 80.85], [5.92, 80.3], [6.4, 79.92], [7.0, 79.78]], label: [6.32, 79.62], anchor: 'start' },
        Colombo: { pts: [[7.02, 79.82], [7.0, 79.95], [6.86, 79.97], [6.84, 79.84]], label: [7.05, 79.6], anchor: 'start' },
        Kandy: { pts: [[7.42, 80.5], [7.4, 80.78], [7.2, 80.82], [7.12, 80.55], [7.22, 80.45]], label: [7.5, 80.64], anchor: 'middle' },
        'Hill Country': { pts: [[7.08, 80.62], [7.02, 81.12], [6.72, 81.2], [6.62, 80.9], [6.75, 80.58]], label: [6.88, 80.9], anchor: 'middle' },
        'East coast (Trincomalee, Arugam Bay)': { pts: [[8.8, 81.05], [8.75, 81.3], [7.9, 81.72], [7.2, 81.9], [6.75, 81.85], [6.72, 81.65], [7.3, 81.62], [8.1, 81.35], [8.6, 80.98]], label: [7.75, 81.45], anchor: 'middle' },
        'Cultural Triangle': { pts: [[8.55, 80.25], [8.5, 80.75], [8.05, 81.1], [7.75, 80.95], [7.72, 80.55], [8.05, 80.3]], label: [8.2, 80.62], anchor: 'middle' },
      };
      const regions = data.regions.filter((r) => R[r.name]).map((r) => {
        const def = R[r.name];
        const pts = def.pts.map(([la, lo]) => proj(la, lo));
        const [lx, ly] = proj(...def.label);
        const name = D(r.name);
        const [l1, l2] = name.split(/ (?=\()/);
        return { name, l1, l2, months: r.months.join(' '), d: smoothPath(pts, true), cx: lx, cy: ly, anchor: def.anchor };
      });
      const locale = lang === 'pl' ? 'pl-PL' : 'en-GB';
      return { regions, months: Array.from({ length: 12 }, (_, i) => { const dt = new Date(2026, i, 1); const long = dt.toLocaleString(locale, { month: 'long' }); return { n: i + 1, short: dt.toLocaleString(locale, { month: 'short' }).replace('.', ''), long: long.charAt(0).toUpperCase() + long.slice(1) }; }) };
    })() : null,
    tripadvisorWrite: 'https://www.tripadvisor.co.uk/UserReviewEdit-g293962-d33357940-Ceylon_Shen_Tours-Colombo_Western_Province.html',
    mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${business.address.street}, ${business.address.locality} ${business.address.postalCode}, Sri Lanka`)}`,
    // Privacy policy and terms of service (src/data/legal.json, drafts for the owner's approval).
    legalPage: page.type === 'privacy' || page.type === 'tos' ? (() => {
      const L = readJson('legal');
      return { updated: L.updated, draft: L.draft, sections: L[page.type][lang], title: tk(page.type === 'privacy' ? 'lg.privacy' : 'lg.tos'), photo: page.type === 'privacy' ? 'wmHaputaleClouds' : 'wmBakers' };
    })() : null,
    // Guides (doc 12): hub and article pages, content per language in src/data/articles.json.
    guidesHub: page.type === 'guides' ? readJson('articles').map((g) => ({ ...g[lang], slug: g.slug, photo: g.photo, url: `${lang === 'pl' ? '/pl' : ''}/guides/${g.slug}/` })) : null,
    guidePage: page.type === 'guide' ? (() => {
      const g = readJson('articles').find((x) => x.slug === page.slug);
      if (!g) return null;
      const others = readJson('articles').filter((x) => x.slug !== g.slug).map((x) => ({ ...x[lang], photo: x.photo, url: `${lang === 'pl' ? '/pl' : ''}/guides/${x.slug}/` }));
      return { ...g[lang], slug: g.slug, photo: g.photo, loop: g.loop, months: g.months, others, tours: tours.filter((t) => g.tours.includes(t.slug)),
        jsonLd: JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: g[lang].title, description: g[lang].lead, inLanguage: lang, dateModified: '2026-11-30', author: { '@type': 'Organization', name: business.name } }).replace(/</g, '\\u003c') };
    })() : null,
    // Day trips from a town (doc 12): demo data in src/data/daytrips.json.
    dayTripsHub: page.type === 'daytrips' ? readJson('daytrips').towns.map((t) => ({ ...t, url: `${lang === 'pl' ? '/pl' : ''}/day-trips/${t.slug}/` })) : null,
    dayTripPage: page.type === 'daytrip' ? (() => {
      const town = readJson('daytrips').towns.find((x) => x.slug === page.slug);
      if (!town) return null;
      const places = readJson('places');
      const dests = readJson('destinations');
      return {
        ...town,
        trips: town.trips.map((tr) => {
          const L = leg(town.slug, tr.to);
          const dest = dests.find((d) => d.slug === tr.to);
          return { ...tr, icon: PLACE_ICON[tr.to] ?? 'pin', km: L?.km ?? null, placeName: places[tr.to]?.name ?? tr.to, destUrl: dest ? `${lang === 'pl' ? '/pl' : ''}/destinations/${dest.slug}/` : null, gmaps: gmapsDir([town.slug, tr.to]), map: routeMap([town.slug, tr.to], D), askUrl: waLink(`Hi Shen, I'm staying in ${town.name} and I'd like a day trip: ${tr.title}.`) };
        }),
        // Distance rings around the pickup town (straight-line km).
        rings: (() => {
          const [x, y] = proj(places[town.slug].lat, places[town.slug].lon);
          const unit = MAP.h / ((MAP.lat1 - MAP.lat0) * 111);
          return { x, y, r: [50, 100, 150].map((km) => ({ km, r: +(km * unit).toFixed(1) })) };
        })(),
        others: readJson('daytrips').towns.filter((x) => x.slug !== town.slug).map((x) => ({ ...x, url: `${lang === 'pl' ? '/pl' : ''}/day-trips/${x.slug}/` })),
      };
    })() : null,
    mapArt: MAP_ART,
    heroMap: !page.type ? heroMapContext(tours, D, tk, lang) : null,
    // Trust strip ("the road"): roadside kilometre posts with real road distances from the airport.
    roadPosts: !page.type ? HERO_PINS.map((p) => ({ name: D(readJson('places')[p.key].name), km: leg('cmb', p.key)?.km ?? null })).filter((p) => p.km) : [],
    // Hero quotes: short exact sentences from real reviews (reviews.json → quotes), interleaved by guest.
    heroQuotes: (() => {
      const rs = readJson('reviews').filter((r) => r.quotes?.length);
      const out = [];
      for (let i = 0; i < Math.max(0, ...rs.map((r) => r.quotes.length)); i++) rs.forEach((r) => r.quotes[i] && out.push({ text: r.quotes[i], author: r.author, url: r.sourceUrl }));
      return out;
    })(),
    // Tour detail page (doc 12, P1).
    tourPage: page.type === 'tour' ? tourPageContext(tours.find((t) => t.slug === page.slug), tours, D, lang) : null,
    monthOptions: Array.from({ length: 12 }, (_, i) => {
      const n = new Date(2026, i, 1).toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-GB', { month: 'long' });
      return { n: i + 1, name: n.charAt(0).toUpperCase() + n.slice(1) };
    }),
    // Header Tours panel: three featured routes.
    navTours: tours.filter((t) => t.featured).slice(0, 3),
    destinations: readJson('destinations').map((d, i) => {
      const n = tours.filter((t) => t.stops?.includes(d.slug)).length;
      return {
        ...d,
        index: String(i + 1).padStart(2, '0'),
        tourCount: n,
        tourLabel: tkn('where.toursStop', n),
        bestText: monthRange(d.bestMonths, lang),
        askUrl: waLink(`Hi Shen, I'd like to visit ${d.name}. Could you suggest a plan?`),
      };
    }),
    destAreas: DEST_AREAS.map(([key, label]) => ({ key, label: tk(label) })),
    priceExample,
    bookingTerms,
    guides,
    guideYearsMin: Math.min(...guides.map((g) => g.years)),
    route: routeWithSegments(readJson('route')).map((st) => ({
      ...st,
      // "Add this stop to my route" opens WhatsApp until the booking page exists.
      addUrl: st.slug === 'cmb' ? null : waLink(`Hi Shen, I'd like to include ${st.name} in my tour.`),
    })),
    routeWide: routeWithSegments(readJson('route'), ROUTE_WIDE).map((st) => ({
      ...st,
      addUrl: st.slug === 'cmb' ? null : waLink(`Hi Shen, I'd like to include ${st.name} in my tour.`),
    })),
    routeWidePath: readJson('route').map((s0) => ({ ...s0, x: s0.x * ROUTE_WIDE })).map((st, i, a) => (i === 0 ? `M${st.x},${st.y}` : `C${a[i - 1].x + (st.x - a[i - 1].x) / 2},${a[i - 1].y} ${st.x - (st.x - a[i - 1].x) / 2},${st.y} ${st.x},${st.y}`)).join(' '),
    routePath: readJson('route').map((st, i, a) => (i === 0 ? `M${st.x},${st.y}` : `C${a[i - 1].x + (st.x - a[i - 1].x) / 2},${a[i - 1].y} ${st.x - (st.x - a[i - 1].x) / 2},${st.y} ${st.x},${st.y}`)).join(' '),
    offers,
    transfers: transfersContext(tk, D),
    seasons: seasonsContext(lang, D, waLink),
    // Drive time on the Sigiriya climb's second chapter; null (nothing shown) until confirmed.
    sigiriyaDrive: (() => { const r = readJson('transfers').routes.find((x) => x.destination === 'sigiriya'); return r?.driveTime ? D(r.driveTime) : null; })(),
    // Timetable filter tags: only those that match at least one published tour.
    tourFilters: TOUR_FILTERS.map(([key, label, test]) => ({ key, label: D(label), count: tours.filter(test).length })).filter((f) => f.count > 0),
    faqs: readJson('faqs').map((f) => ({ q: D(f.q), a: D(f.a) })),
    safariUrl,
    herdPrints: herdPrints(),
    founder: guides[0],
    photos: PHOTOS,
    credits: pictureCredits(),
    stats: statTiles(business, tk),
    // The five guest videos from the current site; files are added in Phase 6 (src stays null until then).
    videos: readJson('videos').map((v, i) => ({ ...v, numeral: ROMAN[i] })),
    // Only real, attributable reviews (doc 05). Empty until the owner supplies them.
    reviews: readJson('reviews'),
    year: new Date().getFullYear(),
  };
}

// Strings: src/i18n/<lang>.json. English is the fallback and the source of truth; a missing
// Polish key falls back to English and warns once at build time. The files are re-read when they
// change on disk (dev server reloads pick up edits).
const dictCache = new Map();
const dict = (lang) => {
  const file = resolve(root, 'src/i18n', `${lang}.json`);
  const mtime = statSync(file).mtimeMs;
  const hit = dictCache.get(lang);
  if (hit?.mtime === mtime) return hit.data;
  const data = JSON.parse(readFileSync(file, 'utf8'));
  dictCache.set(lang, { mtime, data });
  return data;
};
const warned = new Set();
const warn = (msg) => !warned.has(msg) && (warned.add(msg), console.warn(`[i18n] ${msg}`));
const fill = (value, vars = {}) => value.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);

// translate('pl', 'hero.lead', { price }): {name} placeholders are filled from vars.
function translate(lang, key, vars) {
  let value = lang === 'en' ? undefined : dict(lang)[key];
  if (value === undefined) {
    if (lang !== 'en') warn(`missing ${lang} string: ${key}`);
    value = dict('en')[key];
  }
  if (value === undefined) return (warn(`unknown key: ${key}`), key);
  return fill(value, vars);
}

// Plural forms: English one/other; Polish one (1), few (2-4, 22-24 ...), many (the rest).
const pluralCategory = (lang, n) =>
  lang === 'pl' ? (n === 1 ? 'one' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'few' : 'many') : n === 1 ? 'one' : 'other';
function translatePlural(lang, key, n, vars) {
  return translate(lang, `${key}.${pluralCategory(lang, Number(n))}`, { ...vars, n });
}

// Data strings (src/data/*.json) are translated by their English text: key "data.<text>".
function translateData(lang, text) {
  if (lang === 'en' || text === undefined || text === null || text === '') return text;
  const value = dict(lang)[`data.${text}`];
  if (value === undefined) return (warn(`missing ${lang} string: data.${text}`), text);
  return value;
}

const helpers = {
  // {{t 'key' name=value}}: {name} placeholders are filled from the hash.
  t: (key, options) => translate(options.data.root.lang, key, options.hash),
  // {{tn 'key' count name=value}}: picks key.one / key.few / key.many (pl) or key.one / key.other (en);
  // {n} is the count.
  tn: (key, n, options) => translatePlural(options.data.root.lang, key, n, options.hash),
  // {{tr business.closed}}: translate a data string (business.json, tours.json ...) if the language has one.
  tr: (text, options) => translateData(options.data.root.lang, text),
  // Single price formatter (doc 05): cents → "$375".
  money: (cents, currency) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: typeof currency === 'string' ? currency : 'USD',
      maximumFractionDigits: 0,
    }).format(cents / 100),
  eq: (a, b) => a === b,
  gt: (a, b) => a > b,
  inc: (n) => Number(n) + 1,
  pctX: (x) => ((x / 360) * 100).toFixed(2),
  pctY: (y) => ((y / 600) * 100).toFixed(2),
  odd: (n) => n % 2 === 1,
  initials: (name) => String(name ?? '').split(/\s+/).map((w) => w[0]).slice(0, 2).join(''),
  firstName: (name) => String(name ?? '').split(/\s+/)[0],
  // "+94 743 717 419" → "94743717419" for tel:/wa.me links.
  digits: (s) => String(s ?? '').replace(/\D/g, ''),
  json: (value) => JSON.stringify(value),
  // {{#with (photo photos key)}} → the photo object for a key, or nothing.
  photo: (photos, key, options) => {
    const p = key && photos ? photos[key] : null;
    return p ? { ...p, alt: translateData(options.data.root.lang, p.alt) } : null;
  },
};

const INNER = writeInner();

export default defineConfig({
  // GitHub Pages preview (npm run build:pages): the site is served from /<repo>/, not the domain root.
  // tools/pages.mjs then prefixes the root-relative links the templates write.
  base: process.env.SHEN_WP ? './' : process.env.PAGES_BASE || '/',
  plugins: [
    tailwindcss(),
    handlebars({
      partialDirectory: resolve(root, 'partials'),
      context,
      helpers,
      reloadOnPartialChange: true,
    }),
  ],
  build: {
    ...(process.env.SHEN_WP ? { outDir: 'dist-wp', manifest: true } : {}),
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        mainPl: resolve(root, 'pl/index.html'),
        directions: resolve(root, 'directions/index.html'),
        roadBook: resolve(root, 'directions/road-book.html'),
        windowSeat: resolve(root, 'directions/window-seat.html'),
        paintedRoads: resolve(root, 'directions/painted-roads.html'),
        notFound: resolve(root, '404.html'),
        notFoundPl: resolve(root, 'pl/404.html'),
        ...Object.fromEntries(INNER.map((p) => [p.file.replace(/\/index\.html$/, '').replace(/[^a-z0-9]+/gi, '_'), resolve(root, p.file)])),
      },
    },
  },
});
