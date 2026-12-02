// Travel info: the current month's column in the chart is highlighted.
export function init(root) {
  initSeasonMap(root);
  const m = String(new Date().getMonth());
  root.querySelectorAll(`[data-chart-month="${m}"]`).forEach((el) => el.classList.add('is-now'));
}

// Season map: pick a month and the regions with their best weather then are filled.
export function initSeasonMap(root) {
  const box = root.querySelector('[data-smap]');
  if (!box) return;
  const btns = [...box.querySelectorAll('[data-smap-month]')];
  const regions = [...box.querySelectorAll('.smap-region')];
  const status = box.querySelector('[data-smap-status]');
  const list = box.querySelector('[data-smap-list]');
  const labels = [...box.querySelectorAll('[data-smap-label]')];
  const plan = box.querySelector('[data-smap-plan]');
  // "Plan a <month> trip" opens the homepage passport on that month.
  plan?.addEventListener('click', () => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('shen-passport') || '{}');
      sessionStorage.setItem('shen-passport', JSON.stringify({ ...saved, month: Number(plan.dataset.month) }));
    } catch {}
  });
  const set = (m) => {
    btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.smapMonth === String(m))));
    let any = false;
    regions.forEach((r) => {
      const ok = r.dataset.months.split(' ').includes(String(m));
      r.classList.toggle('is-good', ok);
      any ||= ok;
    });
    const good = labels.filter((l) => l.dataset.smapLabel.split(' ').includes(String(m)));
    labels.forEach((l) => l.classList.toggle('is-good', good.includes(l)));
    if (list) list.replaceChildren(...good.map((l) => Object.assign(document.createElement('li'), { textContent: l.dataset.name || l.textContent })));
    if (plan) {
      plan.textContent = plan.dataset.tpl.replace('{month}', btns[m - 1]?.dataset.long || btns[m - 1]?.textContent || '');
      plan.dataset.month = String(m);
    }
    const name = btns[m - 1]?.textContent ?? '';
    status.textContent = any ? status.dataset.good.replace('{month}', name) : status.dataset.none;
  };
  btns.forEach((b) => b.addEventListener('click', () => set(Number(b.dataset.smapMonth))));
  set(new Date().getMonth() + 1);
}
