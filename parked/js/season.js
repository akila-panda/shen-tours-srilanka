import { gsap, MQ } from '../motion.js';

// When to go: the plain month list (in the HTML) becomes a 12-month dial. Picking a month shows the
// regions listed for it. Starts on the current month. No JS: the list stays.
export function init(section) {
  const body = section.querySelector('[data-season-body]');
  const items = [...section.querySelectorAll('[data-season-list] li')];
  if (!body || items.length !== 12) return;

  const dial = document.createElement('div');
  dial.className = 'season-dial';
  const panel = document.createElement('div');
  panel.className = 'season-panel';
  panel.setAttribute('aria-live', 'polite');

  const buttons = items.map((li, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'season-month';
    b.textContent = li.dataset.short;
    b.setAttribute('aria-label', `${li.dataset.short}, ${li.querySelector('strong').textContent}`);
    b.setAttribute('aria-pressed', 'false');
    b.style.left = `${li.dataset.x}%`;
    b.style.top = `${li.dataset.y}%`;
    b.addEventListener('click', () => select(i));
    dial.append(b);
    return b;
  });

  const select = (i) => {
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    const li = items[i];
    panel.innerHTML = `<h3>${li.querySelector('strong').innerHTML}</h3><p>${li.querySelector('span').innerHTML}</p>`;
    gsap.fromTo(panel, { opacity: 0.2, y: 8 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'all' });
  };

  body.classList.add('is-dial');
  body.append(dial, panel);
  select(new Date().getMonth());

  const mm = gsap.matchMedia();
  mm.add(`${MQ.desktop}, ${MQ.mobile}`, () => {
    gsap.from(buttons, {
      scale: 0.4, autoAlpha: 0, duration: 0.6, stagger: 0.04, ease: 'back.out(2)',
      scrollTrigger: { trigger: dial, start: 'top 80%', once: true },
    });
  });
}
