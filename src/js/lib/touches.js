// R5.4 small touches, shared by every "Add to my trip" button and the timetable tickets:
//  - petals puff from the button when something is added (not on page load or removal)
//  - the ticket's punch hole goes dark while its tour is on the trip
//  - tickets tilt a few degrees toward the mouse (desktop, fine pointer)
// All of it is skipped with reduced motion; the content never depends on it.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const PETALS = ['var(--color-ticket-pink)', 'var(--color-ticket-yellow)', 'var(--color-laterite)'];

function petals(from) {
  if (calm.matches || !from.animate) return;
  const r = from.getBoundingClientRect();
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden';
  const n = 9;
  let done = 0;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    const size = 7 + Math.random() * 6;
    p.style.cssText = `position:absolute;left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;width:${size}px;height:${size * 1.4}px;background:${PETALS[i % 3]};border-radius:50% 0 50% 0`;
    layer.append(p);
    const dx = (Math.random() - 0.5) * 150;
    const rise = 30 + Math.random() * 40;
    const fall = 50 + Math.random() * 60;
    const spin = (Math.random() - 0.5) * 540;
    p.animate(
      [
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx * 0.5}px,${-rise}px) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.35 },
        { transform: `translate(${dx}px,${fall}px) rotate(${spin}deg)`, opacity: 0 },
      ],
      { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(0.22, 0.6, 0.36, 1)', fill: 'forwards' },
    ).onfinish = () => ++done === n && layer.remove();
  }
  document.body.append(layer);
}

let ready = false;
export function initTouches() {
  if (ready) return;
  ready = true;

  document.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-trip-add]');
    if (!btn) return;
    const was = btn.getAttribute('aria-pressed');
    requestAnimationFrame(() => btn.getAttribute('aria-pressed') === 'true' && was === 'false' && petals(btn));
  });

  // Punch hole follows the button state, wherever the change comes from (slip, reload, another button).
  const punch = (btn) => btn.closest('.ticket')?.classList.toggle('is-punched', btn.getAttribute('aria-pressed') === 'true');
  document.querySelectorAll('.ticket [data-trip-add]').forEach(punch);
  new MutationObserver((list) => list.forEach((m) => punch(m.target))).observe(document.body, {
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-pressed'],
  });

  // Ticket tilt.
  const fine = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)');
  document.querySelectorAll('.ticket').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      if (calm.matches || !fine.matches || e.pointerType !== 'mouse') return;
      const b = el.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - 0.5;
      const y = (e.clientY - b.top) / b.height - 0.5;
      el.style.setProperty('--tilt-y', `${(x * 5).toFixed(2)}deg`);
      el.style.setProperty('--tilt-x', `${(-y * 4).toFixed(2)}deg`);
    });
    el.addEventListener('pointerleave', () => {
      el.style.removeProperty('--tilt-x');
      el.style.removeProperty('--tilt-y');
    });
  });
}
