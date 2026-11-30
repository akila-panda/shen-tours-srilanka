import { gsap, MQ } from '../motion.js';
import { SplitText } from 'gsap/SplitText';
import { canLoadFrames } from '../lib/frames.js';

gsap.registerPlugin(SplitText);

// Inner-page opening: the title rises line by line (it's visible without JS and with reduced
// motion), and the full-bleed clip plays over the photo when the connection allows it.
export function init(el) {
  const title = el.querySelector('[data-split]');
  const video = el.querySelector('[data-opening-video]');
  const mm = gsap.matchMedia();
  mm.add(`${MQ.desktop}, ${MQ.mobile}`, () => {
    let split;
    if (title) {
      split = SplitText.create(title, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
      gsap.from(split.lines, { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.08 });
    }
    gsap.from(el.querySelectorAll('.opening-kicker, .opening-lead, .facts, .crumbs'), { y: 18, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.06, delay: 0.15 });
    if (video && canLoadFrames()) {
      video.preload = 'auto';
      video.play().then(() => video.classList.add('is-on')).catch(() => {});
    }
    return () => split?.revert();
  });
}
