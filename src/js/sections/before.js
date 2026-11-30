// Before you land: the "this month" line uses the visitor's own month (the page may be built
// weeks earlier). The month names and regions come from seasons.json via data-months.
export function init(section) {
  const box = section.querySelector('[data-before-month]');
  if (!box) return;
  let months = [];
  try {
    months = JSON.parse(box.dataset.months || '[]');
  } catch {
    return;
  }
  const m = months[new Date().getMonth()];
  if (!m) return;
  section.querySelector('[data-before-name]').textContent = m.long;
  section.querySelector('[data-before-text]').textContent = m.regions
    ? box.dataset.tplGood.replace('{regions}', m.regions)
    : box.dataset.tplNone;
}
