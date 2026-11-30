// The trip slip store (doc 11, R3.5). One list shared by the whole page, saved in this browser only
// (localStorage, no account). Anything bookable is a button with data-trip-add; see
// src/js/sections/trip.js. All visitor-facing strings are in STR so the Polish version can swap them.

import { t } from './i18n.js';

const KEY = 'shen-trip-v1';
const MAX_ITEMS = 20;
const KINDS = ['tour', 'transfer', 'stop', 'safari'];
const BASES = ['per_person', 'per_vehicle'];

export const STR = {
  greeting: "Hi Shen, I'd like to book this trip:",
  greetingEmpty: "Hi Shen, I'd like a free quote for a private Sri Lanka tour.",
  askPrice: 'ask for a price',
  routeStop: 'route stop',
  perPerson: 'per person',
  perVehicle: 'per vehicle',
  from: 'from',
  date: 'Date',
  people: 'People',
  hotel: 'Hotel or pickup',
  flight: 'Flight',
  name: 'Name',
  estimate: 'Estimated from',
  toPrice: 'to price',
  closing: 'Please confirm availability and the price. Thank you!',
};

const state = { items: [], details: { name: '', date: '', people: '1', hotel: '', flight: '' } };
const listeners = new Set();

const clean = (s, n = 120) =>
  String(s ?? '')
    .replace(/[\u0000-\u001f]/g, ' ')
    .trim()
    .slice(0, n);

const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Math.max(0, Math.round(Number(v))));

function cleanItem(raw) {
  const id = clean(raw?.id, 60);
  const title = clean(raw?.title, 80);
  if (!id || !title) return null;
  const price = num(raw.price);
  const detail = clean(raw.detail, 200);
  // title / detail stay English: they go into the WhatsApp message Shen reads. uiTitle / uiDetail
  // are what the visitor sees in their own language (kept only when different).
  const uiTitle = clean(raw.uiTitle, 80);
  const uiDetail = clean(raw.uiDetail, 200);
  return {
    id,
    kind: KINDS.includes(raw.kind) ? raw.kind : 'tour',
    title,
    detail,
    ...(uiTitle && uiTitle !== title ? { uiTitle } : {}),
    ...(uiDetail && uiDetail !== detail ? { uiDetail } : {}),
    price,
    basis: price !== null && BASES.includes(raw.basis) ? raw.basis : null,
    // Fixed totals for a party of 1 or 2 (cents), when the owner has set them.
    tiers: { 1: num(raw.tiers?.[1]), 2: num(raw.tiers?.[2]) },
  };
}

function cleanDetails(raw = {}) {
  const people = Math.min(50, Math.max(1, parseInt(raw.people, 10) || 1));
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw.date ?? '') ? raw.date : '';
  return {
    name: clean(raw.name, 60),
    date,
    people: String(people),
    hotel: clean(raw.hotel, 100),
    flight: clean(raw.flight, 20),
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!saved) return;
    state.items = (Array.isArray(saved.items) ? saved.items : []).map(cleanItem).filter(Boolean).slice(0, MAX_ITEMS);
    state.details = cleanDetails(saved.details);
  } catch {
    /* storage blocked or corrupt: start empty */
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode: the slip still works until the page closes */
  }
}

function emit() {
  listeners.forEach((fn) => fn(state));
}

export const onChange = (fn) => {
  listeners.add(fn);
  fn(state);
};
export const getState = () => state;
export const has = (id) => state.items.some((i) => i.id === id);

// Adds the item, or removes it if it is already on the slip. Returns true when it is now on it.
export function toggle(raw) {
  const item = cleanItem(raw);
  if (!item) return false;
  if (has(item.id)) {
    remove(item.id);
    return false;
  }
  if (state.items.length >= MAX_ITEMS) return false;
  state.items.push(item);
  save();
  emit();
  return true;
}

export function remove(id) {
  state.items = state.items.filter((i) => i.id !== id);
  save();
  emit();
}

export function clear() {
  state.items = [];
  save();
  emit();
}

export function setDetails(patch) {
  state.details = cleanDetails({ ...state.details, ...patch });
  save();
  emit();
}

// Another tab changed the slip.
export function init() {
  load();
  addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    load();
    emit();
  });
}

export function config() {
  try {
    return JSON.parse(document.querySelector('[data-trip-config]')?.textContent ?? '{}');
  } catch {
    return {};
  }
}

export function money(cents) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: config().currency || 'USD', maximumFractionDigits: 0 }).format(cents / 100);
}

export function peopleCount() {
  return parseInt(state.details.people, 10) || 1;
}

// "From" prices only: per-person items times the party size (or the fixed total for 1 or 2 people
// when set), per-vehicle items once.
export function totals() {
  const people = peopleCount();
  let sum = 0;
  let unpriced = 0;
  for (const i of state.items) {
    if (i.kind === 'stop') continue;
    if (i.price === null) unpriced += 1;
    else sum += i.basis === 'per_person' ? (i.tiers?.[people] ?? i.price * people) : i.price;
  }
  return { sum, unpriced, people };
}

// ui = true on the page (visitor's language); false in the WhatsApp message (always English, so
// Shen can read it).
export function priceLabel(item, ui = false) {
  const s = (k) => (ui ? t(`trip.${k}`, STR[k]) : STR[k]);
  if (item.price === null) return item.kind === 'stop' ? s('routeStop') : s('askPrice');
  const basis = item.basis === 'per_person' ? ` ${s('perPerson')}` : item.basis === 'per_vehicle' ? ` ${s('perVehicle')}` : '';
  return `${s('from')} ${money(item.price)}${basis}`;
}

export function message() {
  if (!state.items.length) return STR.greetingEmpty;
  const d = state.details;
  const lines = [STR.greeting];
  for (const i of state.items) lines.push(`- ${i.title}${i.detail ? ` (${i.detail})` : ''}: ${priceLabel(i)}`);
  if (d.date) {
    const when = new Date(`${d.date}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    lines.push(`${STR.date}: ${when}`);
  }
  lines.push(`${STR.people}: ${peopleCount()}`);
  if (d.hotel) lines.push(`${STR.hotel}: ${d.hotel}`);
  if (d.flight) lines.push(`${STR.flight}: ${d.flight}`);
  if (d.name) lines.push(`${STR.name}: ${d.name}`);
  const t = totals();
  if (t.sum > 0) lines.push(`${STR.estimate} ${money(t.sum)}${t.unpriced ? ` (+${t.unpriced} ${STR.toPrice})` : ''}`);
  lines.push(STR.closing);
  return lines.join('\n');
}

export function waUrl() {
  const digits = String(config().whatsapp ?? '').replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message())}` : null;
}
