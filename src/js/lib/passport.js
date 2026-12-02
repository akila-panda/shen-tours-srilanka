// Trip passport (homepage "Plan your Sri Lanka"): pick a month, stamp up to four places, and the
// passport finds the tour that already stops there, or offers a custom route. The tour cards below
// re-order (best match first, otherwise best weather first) and the WhatsApp message is written
// from the picks. The message is in English: it goes to Shen, not to the visitor.
import { gsap, MQ } from '../motion.js';
import { Flip } from 'gsap/Flip';
import { t, tn } from './i18n.js';

gsap.registerPlugin(Flip);

const MAX = 4;
const KEY = 'shen-passport';
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function initPassport(section) {
  const root = section.querySelector('[data-passport]');
  const dataEl = section.querySelector('[data-pass-data]');
  if (!root || !dataEl) return;
  const data = JSON.parse(dataEl.textContent);
  const tours = data.tours;
  const name = (k) => data.names[k] ?? k;

  const months = [...root.querySelectorAll('[data-pass-month]')];
  const places = [...root.querySelectorAll('[data-pass-place]')];
  const cards = [...root.querySelectorAll('[data-tour-item]')];
  const grid = root.querySelector('[data-tours-list]');
  const slots = [...root.querySelectorAll('[data-pass-slot]')];
  const suggest = root.querySelector('[data-pass-suggest]');
  const placeGrid = root.querySelector('.pass-places');
  const msg = root.querySelector('[data-pass-msg]');
  const match = root.querySelector('[data-pass-match]');
  const q3 = root.querySelector('[data-pass-q3]');
  const q3Base = q3?.textContent ?? '';
  const inSeason = root.querySelector('[data-pass-inseason]');
  const pins = [...root.querySelectorAll('[data-pass-pin]')];
  const roads = [...root.querySelectorAll('[data-pass-road]')];
  const done = [...root.querySelectorAll('[data-pass-done]')];
  const placeMonths = Object.fromEntries(places.map((p) => [p.dataset.passPlace, (p.dataset.months || '').split(' ').filter(Boolean).map(Number)]));
  const photoOf = Object.fromEntries(places.map((p) => [p.dataset.passPlace, p.querySelector('img')?.currentSrc || p.querySelector('img')?.src]));
  const monthLong = (m) => months[m - 1]?.dataset.long ?? '';
  const monthShort = (m) => months[m - 1]?.textContent ?? '';
  const reduced = () => matchMedia(MQ.reduced).matches;

  let saved = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(KEY) || '{}');
  } catch {}
  const st = {
    month: Number(saved.month) || new Date().getMonth() + 1,
    stamped: (saved.stamped || []).filter((k) => placeMonths[k]).slice(0, MAX),
    hintDone: !!saved.hintDone,
  };
  const save = () => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(st));
    } catch {}
  };

  // Share of a tour's places (with season data) that are at their best in the month.
  const fit = (tour, m) => {
    const s = tour.stops.filter((k) => placeMonths[k]);
    return { good: s.filter((k) => placeMonths[k].includes(m)).length, n: s.length };
  };
  const matches = () => {
    if (!st.stamped.length) return [];
    return tours
      .map((tour) => {
        const hit = st.stamped.filter((k) => tour.stops.includes(k));
        return { tour, hit, miss: st.stamped.filter((k) => !tour.stops.includes(k)), score: hit.length / st.stamped.length - tour.days / 1000 };
      })
      .filter((x) => x.hit.length)
      .sort((a, b) => b.score - a.score);
  };
  const message = (best) => {
    const lines = ["Hi Shen, I'm planning a trip to Sri Lanka.", `When: ${EN_MONTHS[st.month - 1]}`];
    if (st.stamped.length) lines.push(`Places I'd like to see: ${st.stamped.map((k) => data.namesEn[k] ?? k).join(', ')}`);
    if (best && !best.miss.length) lines.push(`Closest tour: ${tours.find((x) => x.slug === best.tour.slug)?.title} (${best.tour.days} days)`);
    else if (st.stamped.length) lines.push('A custom route, please.');
    lines.push('Could you suggest a route and confirm the price?');
    return lines.join('\n');
  };

  // Fit line on each tour card (added once, updated per month).
  cards.forEach((c) => {
    const body = c.querySelector('.tcard-body');
    if (!body || body.querySelector('.tcard-fit')) return;
    const p = document.createElement('p');
    p.className = 'tcard-fit';
    p.innerHTML = '<span class="tcard-fit-bar"><i></i></span><span class="tcard-fit-text"></span>';
    body.querySelector('.tcard-sum')?.after(p) ?? body.prepend(p);
  });

  const draw = (animate = false) => {
    const m = st.month;
    months.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.passMonth) === m)));

    // Places: season badge, stamped state.
    let good = 0;
    places.forEach((p) => {
      const k = p.dataset.passPlace;
      const ok = placeMonths[k].includes(m);
      good += ok ? 1 : 0;
      const badge = p.querySelector('[data-pass-season]');
      badge.hidden = false;
      badge.textContent = ok ? t('pass.goodIn', 'Good in {month}', { month: monthShort(m) }) : t('pass.offSeason', 'Off season');
      badge.classList.toggle('is-off', !ok);
      const on = st.stamped.includes(k);
      p.classList.toggle('is-stamped', on);
      p.classList.toggle('is-off', !ok);
      p.querySelector('[data-pass-stamp]').setAttribute('aria-pressed', String(on));
    });
    // First-time hint on the first card, until something is stamped.
    const firstMedia = places[0]?.querySelector('.pcard-media');
    let hint = root.querySelector('.pass-hint');
    if (!st.stamped.length && !st.hintDone) {
      if (!hint && firstMedia) {
        hint = document.createElement('span');
        hint.className = 'pass-hint';
        hint.setAttribute('aria-hidden', 'true');
        hint.innerHTML = `<svg viewBox="0 0 40 34" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 32C10 16 20 8 32 5"/><path d="M24 3l9 1.5L28 12"/></svg><span>${t('pass.hint', 'tap to stamp the places you like')}</span>`;
        firstMedia.append(hint);
      }
    } else hint?.remove();

    // Suggestion: up to three places at their best this month, one per area.
    if (suggest) {
      const areas = new Set();
      const pick = places.filter((p) => placeMonths[p.dataset.passPlace].includes(m) && !areas.has(p.dataset.area) && areas.add(p.dataset.area)).slice(0, 3).map((p) => p.dataset.passPlace);
      suggest.hidden = !pick.length || pick.every((k) => st.stamped.includes(k));
      suggest.querySelector('[data-pass-sg-label]').textContent = t('pass.bestIn', 'Best in {month}:', { month: monthLong(m) });
      suggest.querySelector('[data-pass-sg-names]').textContent = pick.map(name).join(' · ');
      const all = suggest.querySelector('[data-pass-sg-all]');
      all.textContent = t('pass.stampAll', 'Stamp all {n}', { n: pick.length });
      all.dataset.keys = pick.join(' ');
    }
    if (inSeason) inSeason.textContent = t('pass.inSeason', '{n} of {total} at their best in {month}', { n: good, total: places.length, month: monthLong(m) });

    // Tray
    slots.forEach((s, i) => {
      const k = st.stamped[i];
      s.classList.toggle('is-on', !!k);
      s.classList.toggle('is-add', !st.stamped.length);
      s.disabled = !!st.stamped.length;
      s.style.backgroundImage = k && photoOf[k] ? `url("${photoOf[k]}")` : '';
    });
    const res = matches();
    const best = res[0];
    if (!st.stamped.length) {
      msg.innerHTML = `<span class="hand">${t('pass.trayHand', 'Your trip passport is empty.')}</span> ${t('pass.empty', 'Tap <b>+ Stamp it</b> on any place, or pick the suggestion above, and we find the tour that goes there.')}`;
    } else {
      let line;
      if (best && !best.miss.length) line = tn('pass.all', st.stamped.length, { one: 'Your place is on <b>{tour}</b>.', other: 'All {n} of your places are on <b>{tour}</b>.' }, { n: st.stamped.length, tour: best.tour.title });
      else if (best) line = t('pass.some', '<b>{hit} of {n}</b> are on {tour}. Shen can add {miss}.', { hit: best.hit.length, n: st.stamped.length, tour: best.tour.title, miss: best.miss.map(name).join(', ') });
      else line = t('pass.none', 'No tour covers these yet. Shen will plan your own route.');
      const off = st.stamped.filter((k) => !placeMonths[k].includes(m)).map(name);
      if (off.length) line += ` <span class="hand">${t('pass.offNote', '{places}: off season in {month}.', { places: off.join(', '), month: monthLong(m) })}</span>`;
      msg.innerHTML = line;
    }
    match.hidden = !st.stamped.length;
    if (st.stamped.length) {
      const img = match.querySelector('[data-pass-match-img]');
      const title = match.querySelector('[data-pass-match-title]');
      const meta = match.querySelector('[data-pass-match-meta]');
      const see = match.querySelector('[data-pass-see]');
      const ask = match.querySelector('[data-pass-ask]');
      if (best) {
        const f = fit(best.tour, m);
        img.hidden = !best.tour.photo;
        if (best.tour.photo) img.src = best.tour.photo;
        title.textContent = best.tour.title;
        meta.textContent = `${tn('pass.days', best.tour.days, { one: '{n} day', other: '{n} days' }, { n: best.tour.days })} · ${t('pass.fitShort', '{good} of {n} stops good in {month}', { good: f.good, n: f.n, month: monthShort(m) })}`;
        see.hidden = false;
        see.href = best.tour.url;
        if (best.tour.url === '#tours') see.dataset.qvOpen = best.tour.slug;
        ask.textContent = t('pass.ask', 'Ask Shen about this');
      } else {
        img.hidden = true;
        title.textContent = t('pass.own', 'Your own route');
        meta.textContent = st.stamped.map(name).join(' · ');
        see.hidden = true;
        ask.textContent = t('pass.askOwn', 'Ask Shen to plan it');
      }
      const book = match.querySelector('[data-pass-book]');
      if (book) {
        const qs = new URLSearchParams({ places: st.stamped.join(','), month: String(m) });
        if (best && !best.miss.length) qs.set('tour', best.tour.slug);
        book.href = `${book.getAttribute('href').split('?')[0]}?${qs}`;
      }
      if (root.dataset.wa) ask.href = `https://wa.me/${root.dataset.wa}?text=${encodeURIComponent(message(best && !best.miss.length ? best : null))}`;
    }

    // Tours: order, highlight, fit line.
    const state = animate && !reduced() ? Flip.getState(cards) : null;
    const order = st.stamped.length
      ? [...res.map((r) => r.tour.slug), ...tours.map((x) => x.slug).filter((s) => !res.some((r) => r.tour.slug === s))]
      : [...tours].sort((a, b) => fit(b, m).good / (fit(b, m).n || 1) - fit(a, m).good / (fit(a, m).n || 1)).map((x) => x.slug);
    order.forEach((slug) => {
      const c = cards.find((x) => x.dataset.slug === slug);
      if (c) grid.append(c);
    });
    cards.forEach((c) => {
      const tour = tours.find((x) => x.slug === c.dataset.slug);
      if (!tour) return;
      c.classList.toggle('is-best', !!best && best.tour.slug === tour.slug);
      c.classList.toggle('is-dim', st.stamped.length > 0 && !res.some((r) => r.tour.slug === tour.slug));
      const f = fit(tour, m);
      const bar = c.querySelector('.tcard-fit-bar i');
      if (bar) bar.style.width = `${f.n ? (f.good / f.n) * 100 : 0}%`;
      const txt = c.querySelector('.tcard-fit-text');
      if (txt) txt.textContent = t('pass.fitLong', '{good} of {n} stops at their best in {month}', { good: f.good, n: f.n, month: monthLong(m) });
    });
    if (q3) q3.textContent = st.stamped.length ? q3.dataset.match : q3Base;
    if (state) Flip.from(state, { duration: 0.6, ease: 'power3.inOut' });

    // Map
    suggest?.querySelector('[data-pass-sg-all]').addEventListener('click', (e) => {
    (e.currentTarget.dataset.keys || '').split(' ').filter(Boolean).forEach((k) => {
      if (!st.stamped.includes(k)) st.stamped.push(k);
    });
    st.stamped = st.stamped.slice(-MAX);
    st.hintDone = true;
    save();
    draw(true);
  });
  // The one-time demo: the first card presses its own stamp once when the grid comes into view.
  const demo = () => {
    if (reduced() || st.stamped.length || st.hintDone) return;
    const c = places[0];
    c.classList.remove('is-demo');
    void c.offsetWidth;
    c.classList.add('is-demo');
    setTimeout(() => c.classList.remove('is-demo'), 1700);
  };
  slots.forEach((s) =>
    s.addEventListener('click', () => {
      placeGrid?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
      setTimeout(demo, 600);
    }),
  );
  if (placeGrid && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((en) => {
      if (!en.some((x) => x.isIntersecting)) return;
      io.disconnect();
      setTimeout(demo, 500);
    }, { threshold: 0.35 });
    io.observe(placeGrid);
  }
  pins.forEach((g) => {
      const k = g.dataset.passPin;
      g.classList.toggle('is-on', st.stamped.includes(k));
      g.classList.toggle('is-good', !st.stamped.includes(k) && placeMonths[k]?.includes(m));
    });
    roads.forEach((r) => r.classList.toggle('is-on', !!best && r.dataset.passRoad === best.tour.slug));

    const steps = [true, st.stamped.length > 0, !!best, st.stamped.length > 0];
    done.forEach((li, i) => li.classList.toggle('is-done', steps[i]));
  };

  months.forEach((b) =>
    b.addEventListener('click', () => {
      st.month = Number(b.dataset.passMonth);
      save();
      draw(true);
    }),
  );
  places.forEach((p) =>
    p.querySelector('[data-pass-stamp]').addEventListener('click', (e) => {
      const k = p.dataset.passPlace;
      const on = st.stamped.includes(k);
      st.stamped = on ? st.stamped.filter((x) => x !== k) : [...st.stamped, k].slice(-MAX);
      st.hintDone = true;
      save();
      draw(true);
      if (!on && !reduced()) gsap.fromTo(e.currentTarget, { scale: 1.35 }, { scale: 1, duration: 0.5, ease: 'back.out(2)', clearProps: 'transform' });
    }),
  );
  pins.forEach((g) => g.addEventListener('click', () => root.querySelector(`[data-pass-place="${g.dataset.passPin}"] [data-pass-stamp]`)?.click()));

  draw(false);
}
