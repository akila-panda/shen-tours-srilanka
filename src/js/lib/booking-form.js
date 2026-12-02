// Booking request form: validates, then sends to the form service (business.booking.formEndpoint),
// or opens an email, or WhatsApp, in that order. Every flow on the site ends here, carrying what the
// visitor already picked:
//   ?tour=<slug> | ?what=airport|day|tailor   the trip
//   ?places=sigiriya,kandy&nights=2,3         places (and nights) from the passport or the planner
//   ?month=12 &date=2027-01-10 &adults=2 &kids=1
// The picks show as a summary card above the form and go into the message to Shen (in English).
import { t as tr, tn } from './i18n.js';
const fmtDate = (v) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

export function initBookingForm(form) {
  const status = form.querySelector('[data-breq-status]');
  const what = form.querySelector('[data-breq-what]');
  const q = new URLSearchParams(location.search);
  const parse = (k) => {
    try {
      return JSON.parse(form.dataset[k] || '{}');
    } catch {
      return {};
    }
  };
  const names = parse('names');
  const namesEn = parse('namesEn');
  const places = (q.get('places') || '').split(',').filter((k) => names[k]).slice(0, 12);
  const nights = (q.get('nights') || '').split(',').map(Number);
  const month = Number(q.get('month')) || 0;
  const hasTour = q.get('tour') && [...what.options].some((o) => o.value === `tour:${q.get('tour')}`);
  if (hasTour) what.value = `tour:${q.get('tour')}`;
  else if (q.get('what') && [...what.options].some((o) => o.value === q.get('what'))) what.value = q.get('what');
  else if (places.length) what.value = 'tailor';
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('date') || '')) form.elements.date.value = q.get('date');
  if (Number(q.get('adults')) > 0) form.elements.adults.value = Math.min(30, Number(q.get('adults')));
  if (Number(q.get('kids')) >= 0 && q.get('kids') !== null) form.elements.children.value = Math.min(20, Number(q.get('kids')));
  form.elements.places.value = places.map((k, i) => `${namesEn[k] ?? k}${nights[i] ? ` (${nights[i]} nights)` : ''}`).join(', ');
  form.elements.month.value = month ? new Date(2026, month - 1, 1).toLocaleString('en-GB', { month: 'long' }) : '';
  const t = (k) => form.dataset[k] || '';

  // Summary card: what the visitor picked elsewhere on the site, with a way back to change it.
  const card = form.querySelector('[data-breq-trip]');
  if (card && (places.length || month || hasTour)) {
    const lang = document.documentElement.lang || 'en';
    const rows = [];
    if (hasTour) rows.push([tr('bk.rowTour', 'Tour'), what.selectedOptions[0]?.textContent ?? '']);
    if (places.length) rows.push([tr('bk.rowPlaces', 'Places'), places.map((k, i) => `${names[k]}${nights[i] ? ` · ${tn('bk.nights', nights[i], { one: '{n} night', other: '{n} nights' }, { n: nights[i] })}` : ''}`).join(', ')]);
    if (month) {
      const m = new Date(2026, month - 1, 1).toLocaleString(lang, { month: 'long' });
      rows.push([tr('bk.rowMonth', 'Month'), m.charAt(0).toUpperCase() + m.slice(1)]);
    }
    const dl = card.querySelector('[data-breq-trip-list]');
    rows.forEach(([k, v]) => {
      const dt = document.createElement('dt');
      dt.textContent = k;
      const dd = document.createElement('dd');
      dd.textContent = v;
      dl.append(dt, dd);
    });
    const edit = card.querySelector('[data-breq-edit]');
    try {
      const ref = document.referrer && new URL(document.referrer);
      if (ref && ref.origin === location.origin && ref.pathname !== location.pathname) edit.href = ref.pathname + ref.hash;
    } catch {}
    card.hidden = false;
  }
  const done = form.parentElement?.querySelector('[data-breq-done]');
  done?.querySelector('[data-breq-again]')?.addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    form.querySelector('input:not([type=hidden])')?.focus();
  });

  const lines = () => {
    const f = new FormData(form);
    const label = what.selectedOptions[0]?.dataset.label ?? what.value;
    return [
      `Booking request: ${label}`,
      f.get('places') ? `Places: ${f.get('places')}` : null,
      f.get('month') ? `Travel month: ${f.get('month')}` : null,
      `Date: ${fmtDate(f.get('date'))}`,
      `Pickup: ${f.get('pickup')}`,
      `Adults: ${f.get('adults')}${Number(f.get('children')) ? `, children under 12: ${f.get('children')}` : ''}`,
      f.get('flight') ? `Flight: ${f.get('flight')}` : null,
      `Name: ${f.get('name')}`,
      `Email: ${f.get('email')}`,
      f.get('phone') ? `Phone / WhatsApp: ${f.get('phone')}` : null,
      f.get('country') ? `Country: ${f.get('country')}` : null,
      f.get('message') ? `Message: ${f.get('message')}` : null,
    ].filter(Boolean);
  };
  const say = (msg, ok) => {
    status.textContent = msg;
    status.dataset.state = ok ? 'ok' : 'error';
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.elements.company.value) return; // honeypot
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const body = lines().join('\n');
    if (t('endpoint')) {
      const data = new FormData();
      if (t('key')) data.append('access_key', t('key'));
      data.append('subject', `Booking request from ${form.elements.name.value}`);
      data.append('from_name', 'Shen Tours website');
      data.append('replyto', form.elements.email.value);
      data.append('email', form.elements.email.value);
      data.append('message', body);
      const btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      try {
        const res = await fetch(t('endpoint'), { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(String(res.status));
        say(form.dataset.ok || 'Thank you, your request has been sent. We will reply soon.', true);
        form.reset();
        if (done) {
          form.hidden = true;
          done.hidden = false;
          done.focus();
          done.scrollIntoView({ block: 'start', behavior: 'smooth' });
        }
      } catch {
        say(form.dataset.fail || 'Sorry, that did not go through. Please send it on WhatsApp instead.', false);
      } finally {
        btn.disabled = false;
      }
      return;
    }
    if (t('email')) {
      location.href = `mailto:${t('email')}?subject=${encodeURIComponent(`Booking request from ${form.elements.name.value}`)}&body=${encodeURIComponent(body)}`;
      return;
    }
    window.open(`https://wa.me/${t('whatsapp')}?text=${encodeURIComponent(`Hi Shen,\n${body}`)}`, '_blank', 'noopener');
  });

  form.querySelector('[data-breq-wa]')?.addEventListener('click', () => {
    window.open(`https://wa.me/${t('whatsapp')}?text=${encodeURIComponent(`Hi Shen,\n${lines().join('\n')}`)}`, '_blank', 'noopener');
  });
}
