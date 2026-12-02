import { lenis } from '../motion.js';
import * as trip from '../lib/trip.js';
import { t, tn } from '../lib/i18n.js';

// Trip slip UI: the pinned "My trip" tab, the slip dialog, and every [data-trip-add] button on
// the page (delegated, so later sections only add markup). Needs JS; without it the header's
// "Plan my tour" link still opens WhatsApp.
export function init(root) {
  const $ = (s) => root.querySelector(s);
  const dialog = $('[data-trip-dialog]');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const tab = $('[data-trip-tab]');
  const status = $('[data-trip-status]');
  const empty = $('[data-trip-empty]');
  const filled = $('[data-trip-filled]');
  const list = $('[data-trip-items]');
  const total = $('[data-trip-total]');
  const send = $('[data-trip-send]');
  const form = $('[data-trip-form]');
  const rootEl = document.documentElement;

  trip.init();

  const fields = Object.fromEntries([...form.elements].filter((el) => el.name).map((el) => [el.name, el]));
  const today = new Date();
  fields.date.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', (e) => {
    if (e.target.name) trip.setDetails({ [e.target.name]: e.target.value });
  });

  // Add buttons anywhere on the page.
  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-trip-add]');
    if (add) {
      const d = add.dataset;
      const on = trip.toggle({ id: d.tripId, kind: d.tripKind, title: d.tripTitle, detail: d.tripDetail, uiTitle: d.tripUiTitle, uiDetail: d.tripUiDetail, price: d.tripPrice, basis: d.tripBasis, tiers: { 1: d.tripTier1, 2: d.tripTier2 } });
      status.textContent = on ? t('trip.added', '{title} added to your trip', { title: d.tripUiTitle || d.tripTitle }) : t('trip.removed', '{title} removed from your trip', { title: d.tripUiTitle || d.tripTitle });
      return;
    }
    const open = e.target.closest('[data-trip-open]');
    if (open) {
      e.preventDefault();
      openSlip();
    }
  });

  function openSlip() {
    if (dialog.open) return;
    dialog.showModal();
    rootEl.style.overflow = 'hidden';
    lenis?.stop();
  }
  dialog.addEventListener('close', () => {
    rootEl.style.overflow = '';
    lenis?.start();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  $('[data-trip-close]').addEventListener('click', () => dialog.close());
  $('[data-trip-clear]').addEventListener('click', () => {
    trip.clear();
    status.textContent = t('trip.cleared', 'Your trip is empty');
  });
  list.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-trip-remove]');
    if (btn) trip.remove(btn.dataset.tripRemove);
  });

  // Every add button on the page mirrors the slip (also those added later, like the route stop card).
  const syncButtons = () =>
    document.querySelectorAll('[data-trip-add]').forEach((b) => {
      const on = trip.has(b.dataset.tripId);
      b.setAttribute('aria-pressed', String(on));
      b.textContent = on ? t('trip.onTrip', 'On my trip · remove') : t('trip.add', 'Add to my trip');
    });
  document.addEventListener('trip:sync', syncButtons);

  let shown = 0;
  trip.onChange(({ items, details }) => {
    const n = items.length;

    // Slip contents.
    const bookLink = $('[data-trip-book]');
    if (bookLink) {
      const tour = items.find((i) => String(i.id).startsWith('tour:'));
      const base = bookLink.getAttribute('href').split('?')[0];
      bookLink.href = tour ? `${base}?tour=${String(tour.id).slice(5)}` : `${base}?what=${items.some((i) => String(i.id).startsWith('transfer') || i.kind === 'transfer') ? 'airport' : 'tailor'}`;
    }
    empty.hidden = n > 0;
    filled.hidden = n === 0;
    list.replaceChildren(
      ...items.map((item) => {
        const li = document.createElement('li');
        li.className = 'trip-item';
        const text = document.createElement('div');
        const title = document.createElement('h3');
        title.textContent = item.uiTitle || item.title;
        text.append(title);
        if (item.uiDetail || item.detail) {
          const sub = document.createElement('p');
          sub.className = 'trip-item-detail';
          sub.textContent = item.uiDetail || item.detail;
          text.append(sub);
        }
        const price = document.createElement('p');
        price.className = 'trip-item-price';
        price.textContent = trip.priceLabel(item, true);
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'trip-remove';
        rm.dataset.tripRemove = item.id;
        rm.textContent = t('trip.remove', 'Remove');
        rm.setAttribute('aria-label', t('trip.removeLabel', 'Remove {title}', { title: item.uiTitle || item.title }));
        li.append(text, price, rm);
        return li;
      }),
    );
    const tot = trip.totals();
    total.textContent =
      tot.sum > 0
        ? t('trip.total', 'From {sum} for {people}', { sum: trip.money(tot.sum), people: `${tot.people} ${tn('trip.peopleFor', tot.people, { one: 'person', other: 'people' })}` }) +
          (tot.unpriced ? t('trip.unpriced', ', plus {n} to price', { n: tot.unpriced }) : '')
        : '';
    total.hidden = tot.sum === 0;
    for (const [name, el] of Object.entries(fields)) if (document.activeElement !== el) el.value = details[name] ?? '';
    const url = trip.waUrl();
    send.hidden = !url;
    if (url) send.href = url;
    const ask = $('[data-trip-ask]');
    if (ask) ask.hidden = !url;

    // Pinned tab.
    tab.hidden = n === 0;
    tab.querySelector('[data-trip-count]').textContent = String(n);
    tab.querySelector('[data-trip-from]').textContent = tot.sum > 0 ? t('trip.fromSum', 'from {sum}', { sum: trip.money(tot.sum) }) : '';
    tab.setAttribute('aria-label', t('trip.tabLabel', 'My trip, {n} {items}. Open', { n, items: tn('trip.items', n, { one: 'item', other: 'items' }) }));
    if (n > shown && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tab.classList.remove('is-bump');
      void tab.offsetWidth;
      tab.classList.add('is-bump');
    }
    shown = n;
    syncButtons();

  });
}
