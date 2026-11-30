import { gsap, lenis } from '../motion.js';

// Photo / clip viewer for contact sheets (tour and destination pages): a full-screen <dialog>
// with previous / next, arrow keys, swipe, and clips that play inside.
export function initViewer(page) {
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
