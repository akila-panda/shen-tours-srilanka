import { gsap, ScrollTrigger, MQ } from '../motion.js';

// The road strip: the list is doubled and drives left forever. Scrolling speeds it up (and
// scrolling back up reverses it, like reversing the car); the lane dashes move with it.
// Hover or focus parks it. Reduced motion: the still, wrapped strip from the HTML.
export function init(section) {
  const track = section.querySelector('[data-trust-track]');
  const lane = section.querySelector('[data-road-lane]');
  const list = track?.querySelector('.road-list');
  if (!list) return;
  const mm = gsap.matchMedia();
  mm.add(`${MQ.desktop}, ${MQ.mobile}`, () => {
    const copy = list.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('a').forEach((a) => (a.tabIndex = -1));
    track.append(copy);
    section.classList.add('is-moving');
    const drive = gsap.to(track, { xPercent: -50, duration: 55, ease: 'none', repeat: -1 });
    const dash = gsap.to(lane, { backgroundPositionX: '-=240px', duration: 3, ease: 'none', repeat: -1 });
    let parked = false;
    let settle = null;
    const speed = gsap.quickTo([drive, dash], 'timeScale', { duration: 0.6, ease: 'power3.out' });
    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate(self) {
        if (parked) return;
        const v = self.getVelocity();
        const dir = self.direction;
        speed(dir * Math.min(6, 1 + Math.abs(v) / 400));
        settle?.kill();
        settle = gsap.delayedCall(0.3, () => !parked && speed(1));
      },
      onToggle: (self) => {
        drive.paused(!self.isActive);
        dash.paused(!self.isActive);
      },
    });
    const park = () => {
      parked = true;
      speed(0);
    };
    const go = () => {
      parked = false;
      speed(1);
    };
    section.addEventListener('pointerenter', park);
    section.addEventListener('pointerleave', go);
    section.addEventListener('focusin', park);
    section.addEventListener('focusout', go);
    return () => {
      drive.kill();
      dash.kill();
      st.kill();
      copy.remove();
      section.classList.remove('is-moving');
      gsap.set([track, lane], { clearProps: 'all' });
    };
  });
}
