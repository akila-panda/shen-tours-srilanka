// Travel info: the current month's column in the chart is highlighted.
export function init(root) {
  const m = String(new Date().getMonth());
  root.querySelectorAll(`[data-chart-month="${m}"]`).forEach((el) => el.classList.add('is-now'));
}
