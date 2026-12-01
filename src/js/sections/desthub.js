import { gsap, ScrollTrigger, MQ } from '../motion.js';

// Destinations hub: area chips and a "good in" month filter dim the places that don't match, on
// the map and in the list; hovering a card lights its pin, and the other way round.
export function init(root) {
  const items = [...root.querySelectorAll('[data-dh-item]')];
  const pins = [...root.querySelectorAll('[data-pin]')];
  const chips = [...root.querySelectorAll('[data-dh-area]')];
  const month = root.querySelector('[data-dh-month]');
  let area = 'all';
  const apply = () => {
    const m = month?.value;
    items.forEach((el) => {
      const ok = (area === 'all' || el.dataset.area === area) && (!m || el.dataset.months.split(' ').includes(m));
      el.classList.toggle('is-dim', !ok);
      pins.find((p) => p.dataset.pin === el.dataset.dhItem)?.classList.toggle('is-dim', !ok);
    });
    ScrollTrigger.refresh();
  };
  // Choosing an area zooms the map to it; hovering a place draws its road from the airport.
  const svg = root.querySelector('[data-dh-svg]');
  let areas = {};
  try {
    areas = JSON.parse(svg?.dataset.areas || '{}');
  } catch {}
  const zoom = (vb) => svg && (matchMedia(MQ.reduced).matches ? svg.setAttribute('viewBox', vb) : gsap.to(svg, { attr: { viewBox: vb }, duration: 0.9, ease: 'power3.inOut' }));
  const roads = [...root.querySelectorAll('[data-dh-road]')];
  const road = (slug, on) => roads.forEach((r) => r.classList.toggle('is-on', on && r.dataset.dhRoad === slug));
  chips.forEach((c) =>
    c.addEventListener('click', () => {
      zoom(areas[c.dataset.dhArea] ?? svg?.dataset.vb);
      area = c.dataset.dhArea;
      chips.forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
      apply();
    }),
  );
  month?.addEventListener('change', apply);
  const light = (slug, on) => {
    road(slug, on);
    pins.find((p) => p.dataset.pin === slug)?.classList.toggle('is-on', on);
    items.find((p) => p.dataset.dhItem === slug)?.classList.toggle('is-on', on);
  };
  items.forEach((el) => {
    el.addEventListener('pointerenter', () => light(el.dataset.dhItem, true));
    el.addEventListener('pointerleave', () => light(el.dataset.dhItem, false));
  });
  pins.forEach((p) => {
    p.addEventListener('pointerenter', () => light(p.dataset.pin, true));
    p.addEventListener('pointerleave', () => light(p.dataset.pin, false));
  });
}
