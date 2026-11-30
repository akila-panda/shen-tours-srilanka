import { gsap, ScrollTrigger, MQ, lenis } from '../motion.js';
import { Flip } from 'gsap/Flip';
import { tn } from '../lib/i18n.js';

gsap.registerPlugin(Flip);

// Tour packages: filter chips (cards re-flow with Flip), and the itinerary quick view (<dialog>).
// Without JS the Itinerary links open WhatsApp and every card shows.
// Other sections filter the grid with:
//   document.dispatchEvent(new CustomEvent('tours:filter', { detail: { key: 'culture' } }))
//   key "stop-kandy" = tours that stop at a place (detail.label = the place name)
export function init(section) {
  const grid = section.querySelector('[data-tours-list]');
  const items = [...section.querySelectorAll('[data-tour-item]')];
  const chips = [...section.querySelectorAll('[data-tour-filter]')];
  const count = section.querySelector('[data-tour-count]');
  if (!items.length) return;
  const animate = () => !matchMedia(MQ.reduced).matches;

  const apply = (requested, label) => {
    const isChip = chips.some((c) => c.dataset.tourFilter === requested);
    const isStop = !isChip && items.some((el) => el.dataset.filters.split(' ').includes(requested));
    const key = isChip || isStop ? requested : 'all';
    const state = animate() ? Flip.getState(items) : null;
    items.forEach((el) => {
      el.hidden = key !== 'all' && !el.dataset.filters.split(' ').includes(key);
    });
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.tourFilter === key)));
    const n = items.filter((el) => !el.hidden).length;
    if (count) {
      count.textContent = isStop && label
        ? tn('tours.countAt', n, { one: '{n} tour stopping at {place}', other: '{n} tours stopping at {place}' }, { n, place: label })
        : tn('tours.count', n, { one: '{n} tour', other: '{n} tours' }, { n });
    }
    if (state) {
      Flip.from(state, {
        duration: 0.6,
        ease: 'power3.inOut',
        absolute: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.5 }),
        onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.94, duration: 0.3 }),
        onComplete: () => ScrollTrigger.refresh(),
      });
    } else {
      ScrollTrigger.refresh();
    }
  };
  chips.forEach((c) => c.addEventListener('click', () => apply(c.dataset.tourFilter)));
  document.addEventListener('tours:filter', (e) => apply(e.detail?.key ?? 'all', e.detail?.label));

  // Cards rise in, a row at a time.
  const mm = gsap.matchMedia();
  mm.add(`${MQ.desktop}, ${MQ.mobile}`, () => {
    ScrollTrigger.batch(items, {
      start: 'top 88%',
      once: true,
      onEnter: (els) => gsap.from(els, { y: 40, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, clearProps: 'transform,opacity' }),
    });
  });

  // Quick view
  const dialogs = Object.fromEntries([...section.querySelectorAll('[data-qv]')].map((d) => [d.dataset.qv, d]));
  let opener = null;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-qv-open]');
    if (!a) return;
    const d = dialogs[a.dataset.qvOpen];
    if (!d?.showModal) return;
    e.preventDefault();
    opener = a;
    d.showModal();
    lenis?.stop();
    document.documentElement.classList.add('qv-open');
  });
  Object.values(dialogs).forEach((d) => {
    d.addEventListener('close', () => {
      document.documentElement.classList.remove('qv-open');
      lenis?.start();
      opener?.focus();
    });
    d.addEventListener('click', (e) => {
      if (e.target === d || e.target.closest('[data-qv-close]')) d.close();
    });
  });
}
