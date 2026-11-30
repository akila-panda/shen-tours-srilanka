import { gsap } from '../motion.js';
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
  const render = () => {
    const keys = ['cmb', ...order.map((el) => el.dataset.key), ...(order.length ? ['cmb'] : [])];
    const xy = (k) => (k === 'cmb' ? [ax, ay] : [Number(order.find((el) => el.dataset.key === k).dataset.x), Number(order.find((el) => el.dataset.key === k).dataset.y)]);
    let d = '';
    let km = 0;
    for (let i = 1; i < keys.length; i++) {
      const L = roadLeg(keys[i - 1], keys[i]);
      if (L) {
        d += `M${L.p.map((p) => p.join(',')).join('L')}`;
        km += L.km;
      } else d += path([xy(keys[i - 1]), xy(keys[i])]);
    }
    line.setAttribute('d', d);
    if (kmEl) kmEl.textContent = km ? kmEl.dataset.tpl.replace('{km}', km) : '';
    if (order.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const len = line.getTotalLength();
      gsap.fromTo(line, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' });
    }
    Object.values(pins).forEach((p) => {
      const k = order.findIndex((el) => el.dataset.planPlace === p.dataset.planPin);
      p.classList.toggle('is-on', k >= 0);
      p.querySelector('[data-plan-n]').textContent = k >= 0 ? String(k + 1) : '';
    });
    const total = order.reduce((n, el) => n + nights(el), 0) + (order.length ? 1 : 0);
    daysEl.textContent = String(total);
    daysLabel.textContent = total === 1 ? daysLabel.dataset.one : daysLabel.dataset.many;
    list.innerHTML = order.map((el) => `<li>${el.dataset.name} · ${nights(el)}</li>`).join('');
    const a = stepValue(adults);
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
  render();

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
