// Booking request form: validates, then sends to the form service (business.booking.formEndpoint),
// or opens an email, or WhatsApp, in that order. ?tour=<slug> or ?what=airport preselects the trip.
const fmtDate = (v) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

export function initBookingForm(form) {
  const status = form.querySelector('[data-breq-status]');
  const what = form.querySelector('[data-breq-what]');
  const q = new URLSearchParams(location.search);
  if (q.get('tour')) what.value = `tour:${q.get('tour')}`;
  else if (q.get('what')) what.value = q.get('what');
  const t = (k) => form.dataset[k] || '';

  const lines = () => {
    const f = new FormData(form);
    const label = what.selectedOptions[0]?.dataset.label ?? what.value;
    return [
      `Booking request: ${label}`,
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
