// Booking board (#book). enquiry.js (main.js) runs the tabs and the WhatsApp message; this module
// adds the extras: other links can open a tab (need:open), route chips fill the place field, and
// the group size suggests a vehicle.
export function init(section) {
  const form = section.querySelector('[data-book-form]');
  if (!form) return;
  const vehicle = section.querySelector('[data-book-vehicle]');
  const place = section.querySelector('[data-book-place]');

  const select = (key) => form._enquiry?.select(key);
  // /airport-transfers/?tab=day opens that tab.
  const tab = new URLSearchParams(location.search).get('tab');
  if (tab) queueMicrotask(() => select(tab));
  document.addEventListener('need:open', (e) => {
    const key = e.detail?.key;
    if (key === 'airport' || key === 'day' || key === 'city') select(key);
  });

  // The three sentences are rendered in the page language as data attributes.
  const suggest = () => {
    const panel = form.querySelector('[data-panel]:not([hidden])');
    const n = Number(panel?.querySelector('[data-book-people]')?.value || 2);
    if (vehicle) vehicle.textContent = vehicle.dataset[n <= 3 ? 'car' : n <= 8 ? 'van' : 'big'];
  };
  form.addEventListener('change', (e) => {
    if (e.target.matches('[data-book-people]')) suggest();
  });
  form.addEventListener('enquiry:tab', suggest);

  section.querySelectorAll('[data-book-route]').forEach((btn) => {
    btn.addEventListener('click', () => {
      select('airport');
      if (place) {
        place.value = btn.dataset.bookRoute;
        place.focus();
      }
      section.querySelectorAll('[data-book-route]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    });
  });
}
