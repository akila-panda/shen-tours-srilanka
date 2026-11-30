import { gsap, ScrollTrigger, lenis, MQ } from '../motion.js';
import * as trip from '../lib/trip.js';
import { t, tn, lang } from '../lib/i18n.js';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const TICK = 55;

export function init(section) {
  initBoard(section);
  initSlip(section);
}

// Flip-letter board: letters shuffle into place once, as the board scrolls into view. The text is
// plain in the HTML; this only runs with motion allowed, and the real text stays for screen readers.
function initBoard(section) {
  const board = section.querySelector('[data-board]');
  if (!board) return;
  const mm = gsap.matchMedia();
  mm.add(`${MQ.desktop}, ${MQ.mobile}`, () => {
    const rows = [...board.querySelectorAll('.board-rows li')];
    const flaps = [...board.querySelectorAll('[data-flap]')].map((el) => {
      const row = rows.indexOf(el.closest('li'));
      const col = [...el.parentElement.children].indexOf(el);
      return build(el, row * 2 + col * 6);
    });
    const chars = flaps.flatMap((f) => f.chars);
    let timer;
    const st = ScrollTrigger.create({
      trigger: board,
      start: 'top 85%',
      once: true,
      onEnter() {
        let tick = 0;
        timer = setInterval(() => {
          let live = false;
          for (const c of chars) {
            if (c.done) continue;
            live = true;
            if (tick < c.start) continue;
            c.n += 1;
            if (c.n >= c.cycles || !/[a-z0-9]/i.test(c.final)) {
              c.el.textContent = c.final;
              c.done = true;
            } else {
              c.el.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0];
            }
          }
          tick += 1;
          if (!live) clearInterval(timer);
        }, TICK);
      },
    });
    return () => {
      st.kill();
      clearInterval(timer);
      flaps.forEach((f) => (f.el.textContent = f.text));
    };
  });
}

function build(el, base) {
  const text = el.textContent.trim();
  el.textContent = '';
  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = text;
  const vis = document.createElement('span');
  vis.setAttribute('aria-hidden', 'true');
  const chars = [];
  text.split(' ').forEach((word, w, all) => {
    const wordEl = document.createElement('span');
    wordEl.className = 'flap-word';
    [...word].forEach((final) => {
      const c = document.createElement('span');
      c.className = 'flap-ch';
      wordEl.append(c);
      chars.push({ el: c, final, start: base + chars.length * 0.7, cycles: 5 + ((Math.random() * 5) | 0), n: 0, done: false });
    });
    vis.append(wordEl);
    if (w < all.length - 1) vis.append(' ');
  });
  el.append(sr, vis);
  return { el, text, chars };
}

// Transfer slip: pick a road on the board, say when and where, add it to the trip slip.
function initSlip(section) {
  const form = section.querySelector('[data-transfer-form]');
  const picks = [...section.querySelectorAll('[data-arrival-pick]')];
  if (!form || !picks.length) return;
  const routeEl = form.querySelector('[data-slip-route]');
  const status = form.querySelector('[data-slip-status]');
  const openBtn = form.querySelector('[data-slip-open]');
  const f = (name) => form.elements[name];
  const today = new Date();
  f('date').min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  let chosen = null;

  const dir = () => form.elements.dir.value;
  // English text goes into the WhatsApp message Shen reads; the on-page text is in the visitor's language.
  const routeText = () => (dir() === 'arrival' ? `Colombo airport to ${chosen.dataset.to}` : `${chosen.dataset.to} to Colombo airport`);
  const routeUi = () =>
    dir() === 'arrival'
      ? t('arr.routeArr', 'Colombo airport to {to}', { to: chosen.dataset.to })
      : t('arr.routeDep', '{to} to Colombo airport', { to: chosen.dataset.to });
  const refresh = () => {
    routeEl.textContent = chosen ? routeUi() : t('arr.pick', 'Pick a road on the board.');
    form.querySelector('[data-label-hotel]').textContent = dir() === 'arrival' ? t('arr.hotelArr', 'Your hotel or town') : t('arr.hotelDep', 'Pickup hotel or town');
    form.querySelector('[data-label-time]').textContent = dir() === 'arrival' ? t('arr.timeArr', 'Flight lands at') : t('arr.timeDep', 'Pickup time');
  };

  picks.forEach((btn) =>
    btn.addEventListener('click', () => {
      chosen = btn;
      picks.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      status.textContent = '';
      openBtn.hidden = true;
      refresh();
      // On a phone the slip sits below the board: bring it into view, then ask for the hotel.
      if (matchMedia('(max-width: 767.98px)').matches) {
        if (lenis) lenis.scrollTo(form, { offset: -90 });
        else form.scrollIntoView({ block: 'start' });
      }
      f('hotel').focus({ preventScroll: true });
    }),
  );
  form.addEventListener('change', (e) => e.target.name === 'dir' && refresh());

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!chosen) {
      status.textContent = t('arr.pickFirst', 'Pick a road on the board first.');
      return;
    }
    const people = Math.min(50, Math.max(1, parseInt(f('people').value, 10) || 1));
    const bags = Math.min(30, Math.max(0, parseInt(f('bags').value, 10) || 0));
    const date = f('date').value;
    const time = f('time').value;
    const hotel = f('hotel').value.trim();
    const flight = f('flight').value.trim();
    const d = dir();

    const car = parseInt(chosen.dataset.car, 10);
    const van = parseInt(chosen.dataset.van, 10);
    const carMax = parseInt(form.dataset.carMax, 10) || 3;
    const price = people <= carMax ? (Number.isFinite(car) ? car : null) : Number.isFinite(van) ? van : null;
    const when = date ? new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

    const whenUi = date ? new Date(`${date}T00:00:00`).toLocaleDateString(lang() === 'pl' ? 'pl-PL' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
    const item = {
      id: `transfer:${chosen.dataset.route}:${d}:${date || 'any'}`,
      kind: 'transfer',
      title: routeText(),
      uiTitle: routeUi(),
      detail: [d === 'arrival' ? 'Arrival' : 'Departure', [when, time].filter(Boolean).join(' '), hotel, flight && `flight ${flight}`, `${people} ${people === 1 ? 'person' : 'people'}`, `${bags} ${bags === 1 ? 'bag' : 'bags'}`].filter(Boolean).join(', '),
      uiDetail: [d === 'arrival' ? t('arr.arrival', 'Arrival') : t('arr.departure', 'Departure'), [whenUi, time].filter(Boolean).join(' '), hotel, flight && t('arr.flightN', 'flight {n}', { n: flight }), tn('arr.peopleN', people, { one: '{n} person', other: '{n} people' }, { n: people }), tn('arr.bagsN', bags, { one: '{n} bag', other: '{n} bags' }, { n: bags })].filter(Boolean).join(', '),
      price,
      basis: 'per_vehicle',
    };
    if (trip.has(item.id)) trip.remove(item.id);
    trip.toggle(item);

    // Fill the trip slip's shared fields only where they are still empty.
    const cur = trip.getState().details;
    const patch = {};
    if (!cur.date && date) patch.date = date;
    if (!cur.hotel && hotel) patch.hotel = hotel;
    if (!cur.flight && flight) patch.flight = flight;
    if (cur.people === '1' && people > 1) patch.people = String(people);
    if (Object.keys(patch).length) trip.setDetails(patch);

    status.textContent = t('arr.added', 'Added to your trip.');
    openBtn.hidden = false;
  });
}
