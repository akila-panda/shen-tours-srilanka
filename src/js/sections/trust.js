import { gsap, MQ } from '../motion.js';

// Trust strip: the list is duplicated once and slides left forever (pauses on hover/focus).
// Reduced motion: the plain wrapped list from the HTML.
export function init(section) {
  const track = section.querySelector('[data-trust-track]');
  const list = track?.querySelector('.trust-list');
  if (!list) return;
  const mm = gsap.matchMedia();
  mm.add(`${MQ.desktop}, ${MQ.mobile}`, () => {
    const copy = list.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('a').forEach((a) => (a.tabIndex = -1));
    track.append(copy);
    section.classList.add('is-moving');
    const tween = gsap.to(track, { xPercent: -50, duration: 40, ease: 'none', repeat: -1 });
    const pause = () => tween.pause();
    const play = () => tween.play();
    section.addEventListener('pointerenter', pause);
    section.addEventListener('pointerleave', play);
    section.addEventListener('focusin', pause);
    section.addEventListener('focusout', play);
    return () => {
      tween.kill();
      copy.remove();
      section.classList.remove('is-moving');
      gsap.set(track, { clearProps: 'all' });
    };
  });
}
