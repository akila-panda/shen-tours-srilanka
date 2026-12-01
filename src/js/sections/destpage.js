import { gsap, ScrollTrigger, MQ } from '../motion.js';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { initViewer } from '../lib/viewer.js';

gsap.registerPlugin(DrawSVGPlugin, MotionPathPlugin);

// Destination page: the contact sheet opens in the viewer; on the map the road from the airport
// draws in and the van arrives.
export function init(page) {
  initViewer(page);
  const road = page.querySelector('[data-dest-road]');
  const van = page.querySelector('[data-dest-van]');
  if (!road || !van) return;
  const mm = gsap.matchMedia();
  mm.add(`${MQ.desktop}, ${MQ.mobile}`, () => {
    gsap.set(road, { drawSVG: '0%' });
    ScrollTrigger.create({
      trigger: road.closest('svg'),
      start: 'top 80%',
      once: true,
      onEnter: () => {
        van.classList.add('is-on');
        gsap.timeline()
          .to(road, { drawSVG: '100%', duration: 2.2, ease: 'power2.inOut' }, 0)
          .to(van, { motionPath: { path: road, align: road, alignOrigin: [0.5, 0.5], autoRotate: true }, duration: 2.2, ease: 'power2.inOut' }, 0);
      },
    });
  });
}
