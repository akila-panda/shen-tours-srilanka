import { gsap, ScrollTrigger, MQ } from '../motion.js';

// About: the numbers count up once when they come into view (the real values are in the HTML).
export function init(root) {
  const nums = [...root.querySelectorAll('[data-count]:not([data-nocount])')];
  const mm = gsap.matchMedia();
  mm.add(`${MQ.desktop}, ${MQ.mobile}`, () => {
    nums.forEach((el) => {
      const end = Number(el.dataset.count);
      const o = { v: 0 };
      ScrollTrigger.create({
        trigger: el,
        start: 'top 85%',
        once: true,
        onEnter: () => gsap.to(o, { v: end, duration: 1.4, ease: 'power3.out', onUpdate: () => (el.textContent = `${Math.round(o.v)}${el.dataset.suffix}`) }),
      });
    });
  });
}
