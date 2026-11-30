import { canLoadFrames } from './frames.js';

// Short silent loops (tools/make_loops.py) over card photos and the destinations panel.
//   data-loop="card"  → plays while the card is hovered (desktop, fine pointer)
//   data-loop="panel" → plays while it is the active photo and on screen (desktop)
// Never on phones, Save-Data / 2G or reduced motion: the photo underneath stays.
export function initLoops(root = document) {
  // Reel tiles: play while mostly on screen, on any screen size (still never on Save-Data / 2G /
  // reduced motion).
  const views = [...root.querySelectorAll('video[data-loop="view"]')];
  if (views.length && canLoadFrames() && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const v = e.target;
          if (e.isIntersecting) {
            v.classList.add('is-on');
            v.play().catch(() => v.classList.remove('is-on'));
          } else {
            v.classList.remove('is-on');
            v.pause();
          }
        }),
      { threshold: 0.6 },
    );
    views.forEach((v) => io.observe(v));
  }

  const ok = matchMedia('(min-width: 900px) and (hover: hover) and (prefers-reduced-motion: no-preference)').matches && canLoadFrames();
  if (!ok) return;
  const play = (v) => {
    v.classList.add('is-on');
    v.play().catch(() => v.classList.remove('is-on'));
  };
  const stop = (v) => {
    v.classList.remove('is-on');
    v.pause();
  };

  root.querySelectorAll('video[data-loop="card"]').forEach((v) => {
    const card = v.closest('.tcard-in') ?? v.parentElement;
    card.addEventListener('pointerenter', () => play(v));
    card.addEventListener('pointerleave', () => stop(v));
  });

  const panels = [...root.querySelectorAll('video[data-loop="panel"]')];
  if (!panels.length) return;
  let visible = false;
  const sync = () => panels.forEach((v) => (visible && v.closest('.is-active') && !v.dataset.hold ? play(v) : stop(v)));
  new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    sync();
  }).observe(panels[0].closest('.tours-frame') ?? panels[0]);
  panels.forEach((v) => {
    const fig = v.closest('figure');
    if (fig) new MutationObserver(sync).observe(fig, { attributes: true, attributeFilter: ['class'] });
  });
}
