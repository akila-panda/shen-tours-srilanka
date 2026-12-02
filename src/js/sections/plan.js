import { gsap, MQ } from '../motion.js';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

gsap.registerPlugin(MotionPathPlugin);
import { initSteppers, stepValue } from '../lib/stepper.js';

// Plan my trip: places toggle on (in the order picked), each with nights; the route line runs
// from the airport through them and back; the estimate uses the confirmed rate (from $X per
// person per day on trips of 7 days or more, children under 12 free). Sends one WhatsApp message.
export function init(root) {
  const places = [...root.querySelectorAll('[data-plan-place]')];
  const pins = Object.fromEntries([...root.querySelectorAll('[data-plan-pin]')].map((p) => [p.dataset.planPin, p]));
  const line = root.querySelector('[data-plan-line]');
  const order = [];
  const ax = Number(root.dataset.ax);
  const ay = Number(root.dataset.ay);
  const perDay = Number(root.dataset.perday);
  const fmt = (c) => new Intl.NumberFormat('en-US', { style: 'currency', currency: root.dataset.currency || 'USD', maximumFractionDigits: 0 }).format(c / 100);
  const daysEl = root.querySelector('[data-plan-days]');
  const daysLabel = root.querySelector('[data-plan-days-label]');
  const est = root.querySelector('[data-plan-est]');
  const list = root.querySelector('[data-plan-order]');
  const adults = root.querySelector('[data-plan-adults]');
  const kids = root.querySelector('[data-plan-kids]');

  const path = (pts) => {
    if (pts.length < 2) return '';
    const P = [pts[0], ...pts, pts[pts.length - 1]];
    let d = `M${P[1][0]},${P[1][1]}`;
    for (let i = 1; i < P.length - 2; i++) {
      const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
      d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
    }
    return d;
  };
  const nights = (el) => stepValue(el.querySelector('[data-stepper]'));

  // Real road legs between places (src/data/geo, embedded by the page); a curve where one is missing.
  let legs = {};
  try {
    legs = JSON.parse(document.querySelector('[data-plan-legs]')?.textContent || '{}');
  } catch {}
  const kmEl = root.querySelector('[data-plan-km]');
  const roadLeg = (a, b) => {
    const L = legs[a < b ? `${a}>${b}` : `${b}>${a}`];
    if (!L) return null;
    return { km: L.km, p: a < b ? L.p : [...L.p].reverse() };
  };
  const van = root.querySelector('[data-plan-van]');
  const warn = root.querySelector('[data-plan-warn]');
  let drive = null;
  const render = () => {
    const keys = ['cmb', ...order.map((el) => el.dataset.key), ...(order.length ? ['cmb'] : [])];
    const xy = (k) => (k === 'cmb' ? [ax, ay] : [Number(order.find((el) => el.dataset.key === k).dataset.x), Number(order.find((el) => el.dataset.key === k).dataset.y)]);
    // One continuous line (road legs where we have them, straight otherwise) so the van can drive it.
    const pts = [];
    let km = 0;
    const long = [];
    for (let i = 1; i < keys.length; i++) {
      const L = roadLeg(keys[i - 1], keys[i]);
      const seg = L ? L.p : [xy(keys[i - 1]), xy(keys[i])];
      pts.push(...(pts.length ? seg.slice(1) : seg));
      if (L) {
        km += L.km;
        if (L.km > 250) long.push([keys[i - 1], keys[i], L.km]);
      }
    }
    line.setAttribute('d', pts.length > 1 ? `M${pts.map((p) => p.join(',')).join('L')}` : '');
    if (kmEl) kmEl.textContent = km ? kmEl.dataset.tpl.replace('{km}', km) : '';
    const nameOf = (k) => (k === 'cmb' ? 'CMB' : order.find((el) => el.dataset.key === k)?.dataset.name ?? k);
    if (warn) {
      warn.hidden = !long.length;
      warn.querySelector('[data-plan-warn-list]').textContent = long.map(([a, b2, k]) => `${nameOf(a)} → ${nameOf(b2)} (${k} km)`).join(' · ');
    }
    drive?.kill();
    van?.classList.remove('is-on');
    if (order.length && pts.length > 1 && !matchMedia(MQ.reduced).matches) {
      const len = line.getTotalLength();
      gsap.fromTo(line, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', onComplete: () => gsap.set(line, { clearProps: 'strokeDasharray,strokeDashoffset' }) });
      if (van) {
        van.classList.add('is-on');
        drive = gsap.to(van, { motionPath: { path: line, align: line, alignOrigin: [0.5, 0.5], autoRotate: true }, duration: Math.max(8, len / 35), ease: 'none', repeat: -1, delay: 0.9 });
      }
    }
    Object.values(pins).forEach((p) => {
      const k = order.findIndex((el) => el.dataset.planPlace === p.dataset.planPin);
      p.classList.toggle('is-on', k >= 0);
      p.querySelector('[data-plan-n]').textContent = k >= 0 ? String(k + 1) : '';
    });
    const total = order.reduce((n, el) => n + nights(el), 0) + (order.length ? 1 : 0);
    daysEl.textContent = String(total);
    daysLabel.textContent = total === 1 ? daysLabel.dataset.one : daysLabel.dataset.many;
    // Order list with move up / down (keyboard-friendly reordering).
    list.innerHTML = '';
    order.forEach((el, i) => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${el.dataset.name} · ${nights(el)}</span>`;
      const mk = (dir, label, glyph) => {
        const b2 = document.createElement('button');
        b2.type = 'button';
        b2.className = 'plan-move';
        b2.setAttribute('aria-label', `${label}: ${el.dataset.name}`);
        b2.textContent = glyph;
        b2.disabled = (dir < 0 && i === 0) || (dir > 0 && i === order.length - 1);
        b2.addEventListener('click', () => {
          const j = i + dir;
          [order[i], order[j]] = [order[j], order[i]];
          render();
          list.querySelectorAll('.plan-move')[j * 2 + (dir < 0 ? 0 : 1)]?.focus();
        });
        return b2;
      };
      li.append(mk(-1, list.dataset.up || 'Move earlier', '↑'), mk(1, list.dataset.down || 'Move later', '↓'));
      list.append(li);
    });
    const a = stepValue(adults);
    const book = root.querySelector('[data-plan-book]');
    if (book) {
      const qs = new URLSearchParams({ adults: String(a), kids: String(stepValue(kids)) });
      if (order.length) {
        qs.set('places', order.map((el) => el.dataset.planPlace).join(','));
        qs.set('nights', order.map((el) => nights(el)).join(','));
      }
      const date = root.querySelector('[data-plan-form] [name="date"]')?.value;
      if (date) qs.set('date', date);
      else {
        try {
          const { month } = JSON.parse(sessionStorage.getItem('shen-passport') || '{}');
          if (month) qs.set('month', String(month));
        } catch {}
      }
      book.href = `${book.getAttribute('href').split('?')[0]}?${qs}`;
    }
    if (!order.length) est.textContent = est.dataset.short;
    else if (total >= 7) est.textContent = est.dataset.tpl.replace('{price}', fmt(perDay)).replace('{days}', total).replace('{n}', a) + ` = ${fmt(perDay * total * a)}`;
    else est.textContent = est.dataset.short;
  };

  places.forEach((el) => {
    const btn = el.querySelector('[data-plan-toggle]');
    const step = el.querySelector('[data-stepper]');
    btn.addEventListener('click', () => {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on));
      step.hidden = !on;
      if (on) order.push(el);
      else order.splice(order.indexOf(el), 1);
      render();
    });
  });
  Object.values(pins).forEach((p) => p.addEventListener('click', () => places.find((el) => el.dataset.planPlace === p.dataset.planPin)?.querySelector('[data-plan-toggle]').click()));
  initSteppers(root, render);
  root.querySelector('[data-plan-form] [name="date"]')?.addEventListener('change', render);
  render();

  // Places stamped in the homepage passport arrive already picked, in the same order.
  try {
    const { stamped = [] } = JSON.parse(sessionStorage.getItem('shen-passport') || '{}');
    if (!order.length) stamped.forEach((k) => places.find((el) => el.dataset.planPlace === k)?.querySelector('[data-plan-toggle]').click());
  } catch {}

  root.querySelector('[data-plan-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const date = e.target.querySelector('[name="date"]').value;
    const lines = [
      "Hi Shen, I'd like a tailor-made tour.",
      order.length ? `Places: ${order.map((el) => `${el.dataset.name} (${nights(el)} nights)`).join(', ')}` : 'Places: please suggest a route',
      `About ${daysEl.textContent} days`,
      date ? `Start date: ${new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}` : null,
      `Adults: ${stepValue(adults)}`,
      stepValue(kids) ? `Children under 12: ${stepValue(kids)}` : null,
      'Could you send me a route and price?',
    ].filter(Boolean);
    window.open(`https://wa.me/${root.dataset.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
  });
}
