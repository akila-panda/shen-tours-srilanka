import { ScrollTrigger } from '../motion.js';
import { initTouches } from '../lib/touches.js';

// Destinations: the timetable pattern for places. The photo panel is position: sticky (CSS); JS
// picks the active place (crossing the middle of the screen, hovered or focused) and runs the
// area tabs. "See the tours" links are handled in header.js (tours:filter + scroll).
export function init(section) {
  const items = [...section.querySelectorAll('[data-dest-item]')];
  const photos = [...section.querySelectorAll('[data-dest-photo]')];
  const tabs = [...section.querySelectorAll('[data-dest-filter]')];
  if (!items.length) return;
  initTouches();

  let current = 0;
  const setActive = (i) => {
    if (i === current || i < 0 || items[i].hidden) return;
    current = i;
    items.forEach((el, j) => el.classList.toggle('is-active', j === i));
    photos.forEach((el, j) => el.classList.toggle('is-active', j === i));
  };

  const desktop = matchMedia('(min-width: 900px)');
  items.forEach((item, i) => {
    ScrollTrigger.create({
      trigger: item,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) => self.isActive && desktop.matches && setActive(i),
    });
    item.addEventListener('pointerenter', () => desktop.matches && setActive(i));
    item.addEventListener('focusin', () => setActive(i));
  });

  tabs.forEach((tab) =>
    tab.addEventListener('click', () => {
      const key = tab.dataset.destFilter;
      items.forEach((el) => {
        el.hidden = key !== 'all' && el.dataset.area !== key;
      });
      tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      current = -1;
      setActive(items.findIndex((el) => !el.hidden));
      ScrollTrigger.refresh();
    }),
  );
}
