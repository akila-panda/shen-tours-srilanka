import { gsap, ScrollTrigger, MQ } from '../motion.js';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

gsap.registerPlugin(DrawSVGPlugin);

// Airport transfers page: "when you land" steps (the road draws and the counter turns as each
// step reaches the middle), and "Book" links in the route table that fill the booking form.
export function init(page) {
  const steps = [...page.querySelectorAll('[data-land-step]')];
  const n = page.querySelector('[data-land-n]');
  const road = page.querySelector('[data-land-road]');
  // The last step whose top passed 60% of the screen is the current one (no gaps between steps).
  const set = (i) => {
    steps.forEach((x, k) => x.classList.toggle('is-on', k === i));
    if (n) n.textContent = String(Math.max(1, i + 1));
  };
  set(0);
  steps.forEach((st, i) =>
    ScrollTrigger.create({ trigger: st, start: 'top 60%', onEnter: () => set(i), onLeaveBack: () => set(Math.max(0, i - 1)) }),
  );
  const mm = gsap.matchMedia();
  mm.add(`${MQ.desktop}, ${MQ.mobile}`, () => {
    if (road) gsap.fromTo(road, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', scrollTrigger: { trigger: '[data-land]', start: 'top 60%', end: 'bottom 70%', scrub: 0.6 } });
  });

  page.querySelectorAll('[data-book-route-link]').forEach((a) =>
    a.addEventListener('click', () => {
      document.dispatchEvent(new CustomEvent('need:open', { detail: { key: 'airport' } }));
      const place = document.querySelector('[data-book-place]');
      if (place) place.value = a.dataset.bookRouteLink;
    }),
  );
}
