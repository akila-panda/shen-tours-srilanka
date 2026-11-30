import { gsap, ScrollTrigger, MQ, lenis } from '../motion.js';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

gsap.registerPlugin(DrawSVGPlugin);

// Tour detail page: sticky sub-nav with a sliding underline, the route line that draws as you
// scroll (stops light up with their days), the fare ticket (steppers, estimate, WhatsApp), the
// phone price bar, and the photo / clip viewer.
export function init(page) {
  initSubnav(page);
  initRoute(page);
  initFare(page);
  initViewer(page);
  initFarebar(page);
}

function initSubnav(page) {
  const nav = page.querySelector('[data-subnav]');
  if (!nav) return;
  const links = [...nav.querySelectorAll('[data-subnav-link]')];
  const bar = nav.querySelector('[data-subnav-bar]');
  const move = (a) => {
    links.forEach((l) => l.toggleAttribute('aria-current', l === a));
    if (!bar || !a) return;
    gsap.to(bar, { x: a.offsetLeft, width: a.offsetWidth, duration: 0.45, ease: 'expo.out' });
    a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  links.forEach((a) => {
    const sec = page.querySelector(a.getAttribute('href'));
    if (!sec) return;
    ScrollTrigger.create({ trigger: sec, start: 'top 40%', end: 'bottom 40%', onToggle: (s) => s.isActive && move(a) });
    a.addEventListener('click', (e) => {
      e.preventDefault();
      if (lenis) lenis.scrollTo(sec, { offset: -130 });
      else sec.scrollIntoView();
    });
  });
}

function initRoute(page) {
  const line = page.querySelector('[data-route-line]');
  if (!line) return;
  const stops = [...page.querySelectorAll('[data-route-stop]')];
  const items = [...page.querySelectorAll('[data-route-item]')];
  const mm = gsap.matchMedia();
  mm.add(`${MQ.desktop}, ${MQ.mobile}`, () => {
    gsap.fromTo(line, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', scrollTrigger: { trigger: '[data-routemap]', start: 'top 75%', end: 'bottom 55%', scrub: 0.6 } });
  });
  // Days light up their stop on the map and in the list.
  const light = (key) => {
    stops.forEach((s) => s.classList.toggle('is-on', s.dataset.routeStop === key));
    items.forEach((s) => s.classList.toggle('is-on', s.dataset.routeItem === key));
  };
  page.querySelectorAll('[data-day]').forEach((day) => {
    ScrollTrigger.create({ trigger: day, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => s.isActive && light(day.dataset.point) });
  });
  items.forEach((it) => it.addEventListener('pointerenter', () => light(it.dataset.routeItem)));
}

function initFare(page) {
  const form = page.querySelector('[data-fare]');
  if (!form) return;
  const est = form.querySelector('[data-fare-est]');
  const from = Number(page.dataset.from);
  const cur = page.dataset.currency || 'USD';
  const fmt = (c) => new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(c / 100);
  const val = (name) => Number(form.querySelector(`output[name="${name}"]`)?.value || 0);
  const update = () => {
    const n = val('adults');
    if (est) est.textContent = est.dataset.tpl.replace('{price}', fmt(from)).replace('{n}', n) + ` = ${fmt(from * n)}`;
  };
  form.querySelectorAll('[data-stepper]').forEach((st) => {
    const out = st.querySelector('[data-step-value]');
    const min = Number(st.dataset.min);
    const max = Number(st.dataset.max);
    st.querySelectorAll('[data-step]').forEach((b) =>
      b.addEventListener('click', () => {
        const v = Math.min(max, Math.max(min, Number(out.value) + Number(b.dataset.step)));
        out.value = String(v);
        out.textContent = String(v);
        gsap.fromTo(out, { y: Number(b.dataset.step) * -8, opacity: 0.3 }, { y: 0, opacity: 1, duration: 0.3, ease: 'expo.out' });
        update();
      }),
    );
  });
  update();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const date = form.querySelector('[name="date"]').value;
    const lines = [
      `Hi Shen, I'd like to book the ${page.dataset.title} tour.`,
      date ? `Start date: ${new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Dates: flexible',
      `Adults: ${val('adults')}`,
      val('children') ? `Children under 12: ${val('children')}` : null,
      'Could you confirm the price?',
    ].filter(Boolean);
    window.open(`https://wa.me/${page.dataset.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
  });
}

function initFarebar(page) {
  const bar = page.querySelector('[data-farebar]');
  const fare = page.querySelector('[data-fare]');
  if (!bar || !fare) return;
  document.documentElement.classList.add('has-farebar');
  new IntersectionObserver((e) => bar.classList.toggle('is-hidden', e[0].isIntersecting)).observe(fare);
}

function initViewer(page) {
  const dlg = page.querySelector('[data-viewer]');
  const btns = [...page.querySelectorAll('[data-sheet-open]')];
  if (!dlg || !btns.length || !dlg.showModal) return;
  const stage = dlg.querySelector('[data-viewer-stage]');
  const count = dlg.querySelector('[data-viewer-count]');
  let i = 0;
  let opener = null;
  const show = (k) => {
    i = (k + btns.length) % btns.length;
    const b = btns[i].dataset;
    stage.innerHTML = '';
    let el;
    if (b.kind === 'video') {
      el = Object.assign(document.createElement('video'), { src: b.src, poster: b.poster, muted: true, loop: true, playsInline: true, autoplay: true, controls: true });
    } else {
      el = Object.assign(document.createElement('img'), { src: b.src, alt: b.alt || '' });
    }
    stage.append(el);
    gsap.fromTo(el, { opacity: 0, scale: 0.98 }, { opacity: 1, scale: 1, duration: 0.4, ease: 'expo.out' });
    count.textContent = `${i + 1} / ${btns.length}`;
  };
  btns.forEach((b, k) =>
    b.addEventListener('click', () => {
      opener = b;
      show(k);
      dlg.showModal();
      lenis?.stop();
    }),
  );
  dlg.querySelector('[data-viewer-prev]').addEventListener('click', () => show(i - 1));
  dlg.querySelector('[data-viewer-next]').addEventListener('click', () => show(i + 1));
  dlg.querySelector('[data-viewer-close]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(i - 1);
    if (e.key === 'ArrowRight') show(i + 1);
  });
  let x0 = null;
  stage.addEventListener('pointerdown', (e) => (x0 = e.clientX));
  stage.addEventListener('pointerup', (e) => {
    if (x0 !== null && Math.abs(e.clientX - x0) > 40) show(i + (e.clientX < x0 ? 1 : -1));
    x0 = null;
  });
  dlg.addEventListener('close', () => {
    stage.innerHTML = '';
    lenis?.start();
    opener?.focus();
  });
}
