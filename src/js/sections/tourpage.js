import { gsap, ScrollTrigger, MQ, lenis } from '../motion.js';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { initViewer } from '../lib/viewer.js';

gsap.registerPlugin(DrawSVGPlugin, MotionPathPlugin);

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
  const svg = page.querySelector('[data-route-svg]');
  if (!svg) return;
  const frame = svg.closest('.routemap-frame') ?? svg;
  const whole = svg.dataset.vb;
  const legs = [...svg.querySelectorAll('[data-route-leg]')];
  const tags = [...svg.querySelectorAll('[data-route-tag]')];
  const legendBtns = [...page.querySelectorAll('[data-route-day]')];
  const stops = [...svg.querySelectorAll('[data-route-stop]')];
  const items = [...page.querySelectorAll('[data-route-item]')];
  const van = svg.querySelector('[data-route-van]');
  const full = svg.querySelector('[data-route-full]');
  const resetBtn = page.querySelector('[data-route-reset]');
  const reduced = () => matchMedia(MQ.reduced).matches;
  let current = 0;

  const zoom = (vb) => (reduced() ? svg.setAttribute('viewBox', vb) : gsap.to(svg, { attr: { viewBox: vb }, duration: 0.9, ease: 'power3.inOut' }));
  const focusDay = (day, point) => {
    if (day === current) return;
    current = day;
    frame.classList.toggle('is-focus', !!day);
    legs.forEach((l) => l.classList.toggle('is-on', Number(l.dataset.routeLeg) === day));
    tags.forEach((t) => t.classList.toggle('is-on', Number(t.dataset.routeTag) === day));
    legendBtns.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.routeDay) === day)));
    stops.forEach((s) => s.classList.toggle('is-on', !!point && s.dataset.routeStop === point));
    items.forEach((s) => s.classList.toggle('is-on', !!point && s.dataset.routeItem === point));
    if (resetBtn) resetBtn.hidden = !day;
    const leg = legs.find((l) => Number(l.dataset.routeLeg) === day);
    zoom(day && leg ? leg.dataset.vb : whole);
  };

  // Legs draw in, one after another, when the map first comes into view.
  const mm = gsap.matchMedia();
  mm.add(`${MQ.desktop}, ${MQ.mobile}`, () => {
    const paths = legs.filter((l) => l.tagName === 'path');
    gsap.set(paths, { drawSVG: '0%' });
    gsap.set(tags, { scale: 0, transformOrigin: '50% 50%' });
    ScrollTrigger.create({
      trigger: frame,
      start: 'top 70%',
      once: true,
      onEnter: () => {
        const tl = gsap.timeline();
        paths.forEach((p, i) => tl.to(p, { drawSVG: '100%', duration: 0.6, ease: 'power2.inOut' }, i * 0.45));
        tl.to(tags, { scale: 1, duration: 0.4, stagger: 0.45, ease: 'back.out(2)' }, 0.4);
      },
    });
  });

  legendBtns.forEach((b) => b.addEventListener('click', () => {
    const d = Number(b.dataset.routeDay);
    const dayEl = page.querySelectorAll('[data-day]')[d - 1];
    if (b.hasAttribute('data-route-scroll')) {
      // Day number in the timeline: jump up to the map, then show that day.
      const target = page.querySelector('#route');
      if (lenis) lenis.scrollTo(target, { offset: -130 });
      else target?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' });
      current = -1;
      setTimeout(() => focusDay(d, dayEl?.dataset.point), 600);
      return;
    }
    current === d ? focusDay(0) : focusDay(d, dayEl?.dataset.point);
  }));
  resetBtn?.addEventListener('click', () => focusDay(0));
  items.forEach((it) => it.addEventListener('pointerenter', () => stops.forEach((s) => s.classList.toggle('is-on', s.dataset.routeStop === it.dataset.routeItem))));

  // Replay: the van drives the whole route.
  page.querySelector('[data-route-replay]')?.addEventListener('click', () => {
    if (!van || !full || reduced()) return;
    focusDay(0);
    van.classList.add('is-on');
    const len = full.getTotalLength();
    gsap.fromTo(van, { motionPath: { path: full, align: full, alignOrigin: [0.5, 0.5], autoRotate: true, start: 0, end: 0 } }, {
      motionPath: { path: full, align: full, alignOrigin: [0.5, 0.5], autoRotate: true, start: 0, end: 1 },
      duration: Math.min(14, Math.max(6, len / 40)),
      ease: 'power1.inOut',
      overwrite: true,
      onComplete: () => gsap.delayedCall(1.2, () => van.classList.remove('is-on')),
    });
  });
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

