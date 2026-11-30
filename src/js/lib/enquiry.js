// Enquiry forms (hero booking box, booking board): tabs + fields that become one WhatsApp
// message to Shen. Without JS the form still submits to wa.me (GET), which opens the chat empty.
//
//   <form data-enquiry action="https://wa.me/94…"> with [role=tab][data-tab] buttons and
//   [data-panel] panels; only the visible panel's fields are read.
//
// Messages are written in English: they go to Shen, not to the visitor.

const LABELS = {
  airport: 'Airport transfer',
  tour: 'Tour',
  day: 'Car and driver for a day',
  city: 'Town-to-town transfer',
};

const fmtDate = (v) => {
  if (!v) return null;
  const d = new Date(`${v}T00:00:00`);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

export function buildMessage(kind, data) {
  const lines = [`Hi Shen, I'd like to book: ${LABELS[kind] ?? kind}.`];
  if (kind === 'airport') {
    const dir = data.direction === 'departure' ? 'From my hotel to Colombo airport (CMB)' : 'From Colombo airport (CMB) to my hotel';
    lines.push(dir + (data.place ? `: ${data.place}` : ''));
    if (data.flight) lines.push(`Flight: ${data.flight}`);
  }
  if (kind === 'tour') lines.push(data.tour === 'tailor-made' ? 'A tailor-made route' : `Tour: ${data.tour}`);
  if (kind === 'day') {
    lines.push(`Where to: ${data.place || 'not sure yet, please suggest'}`);
    if (data.from) lines.push(`Pickup: ${data.from}`);
  }
  if (kind === 'city') lines.push(`From ${data.from || '?'} to ${data.to || '?'}`);
  const date = fmtDate(data.date);
  if (date) lines.push(`${kind === 'tour' ? 'Start date' : 'Date'}: ${date}${data.time ? `, ${data.time}` : ''}`);
  if (data.people) lines.push(`People: ${data.people}`);
  if (data.bags) lines.push(`Bags: ${data.bags}`);
  lines.push('Could you confirm the price?');
  return lines.join('\n');
}

export function initEnquiry(form) {
  const tabs = [...form.querySelectorAll('[role="tab"][data-tab]')];
  const panels = [...form.querySelectorAll('[data-panel]')];
  const hint = form.querySelector('[data-enquiry-hint]');
  const hints = JSON.parse(form.dataset.hints || '{}');
  const number = form.action.replace(/\D/g, '');
  let current = tabs.find((t) => t.getAttribute('aria-selected') === 'true')?.dataset.tab ?? panels[0]?.dataset.panel;

  const select = (key, focus = false) => {
    if (!panels.some((p) => p.dataset.panel === key)) return;
    current = key;
    tabs.forEach((t) => {
      const on = t.dataset.tab === key;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    panels.forEach((p) => {
      p.hidden = p.dataset.panel !== key;
    });
    if (hint && hints[key]) hint.textContent = hints[key];
    form.dispatchEvent(new CustomEvent('enquiry:tab', { detail: { key } }));
  };

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t.dataset.tab));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      select(tabs[(i + d + tabs.length) % tabs.length].dataset.tab, true);
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const panel = panels.find((p) => p.dataset.panel === current) ?? form;
    const data = {};
    panel.querySelectorAll('input, select').forEach((el) => {
      if (el.name) data[el.name] = el.value.trim();
    });
    const url = `https://wa.me/${number}?text=${encodeURIComponent(buildMessage(current, data))}`;
    window.open(url, '_blank', 'noopener');
  });

  return { select };
}
