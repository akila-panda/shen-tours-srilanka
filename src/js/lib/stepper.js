import { gsap } from '../motion.js';

// −/+ steppers: [data-stepper data-min data-max] with [data-step] buttons and an <output data-step-value>.
export function initSteppers(root, onChange = () => {}) {
  root.querySelectorAll('[data-stepper]').forEach((st) => {
    const out = st.querySelector('[data-step-value]');
    const min = Number(st.dataset.min);
    const max = Number(st.dataset.max);
    st.querySelectorAll('[data-step]').forEach((b) =>
      b.addEventListener('click', () => {
        const v = Math.min(max, Math.max(min, Number(out.value || out.textContent) + Number(b.dataset.step)));
        out.value = String(v);
        out.textContent = String(v);
        gsap.fromTo(out, { y: Number(b.dataset.step) * -8, opacity: 0.3 }, { y: 0, opacity: 1, duration: 0.3, ease: 'expo.out' });
        onChange(st, v);
      }),
    );
  });
}
export const stepValue = (el) => Number(el?.querySelector('[data-step-value]')?.textContent || 0);
