import { gsap, MQ } from '../motion.js';

// Pages from the road: native sideways scroller (touch, trackpad, keyboard). Prints rise in once,
// tilt toward the cursor on desktop, and play their short loop (if one exists) while in view or hovered.
// "Tour: ..." fires the same filter event as "N tours stop here" (docs/11).
export function init(section) {
  const strip = section.querySelector('[data-exp-strip]');
  const prints = [...section.querySelectorAll('[data-exp-print]')];

  section.querySelectorAll('[data-exp-filter]').forEach((a) => {
    a.addEventListener('click', () => {
      document.dispatchEvent(new CustomEvent('tours:filter', { detail: { key: a.dataset.expFilter } }));
    });
  });

  // Loops: load the file only when the print first scrolls into view; play while visible.
  const videos = [...section.querySelectorAll('video[data-src]')];
  if (videos.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const v = e.target;
        if (e.isIntersecting) {
          if (!v.src) v.src = v.dataset.src;
          v.play().catch(() => {});
        } else v.pause();
      });
    }, { root: strip, threshold: 0.6 });
    videos.forEach((v) => io.observe(v));
  }

  const mm = gsap.matchMedia();
  mm.add(`${MQ.desktop}, ${MQ.mobile}`, () => {
    gsap.from(prints, {
      y: 60, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: strip, start: 'top 85%', once: true },
    });
  });

  mm.add(MQ.desktop, () => {
    const cleanups = prints.map((p) => {
      const rx = gsap.quickTo(p, 'rotationX', { duration: 0.5, ease: 'power3.out' });
      const ry = gsap.quickTo(p, 'rotationY', { duration: 0.5, ease: 'power3.out' });
      gsap.set(p, { transformPerspective: 900 });
      const move = (e) => {
        const r = p.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 14);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
      };
      const leave = () => { rx(0); ry(0); };
      p.addEventListener('pointermove', move);
      p.addEventListener('pointerleave', leave);
      return () => { p.removeEventListener('pointermove', move); p.removeEventListener('pointerleave', leave); };
    });
    return () => { cleanups.forEach((c) => c()); gsap.set(prints, { clearProps: 'rotationX,rotationY,transformPerspective' }); };
  });
}
