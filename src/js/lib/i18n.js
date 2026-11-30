// Browser-side strings. The page embeds the current language's `js.*` strings as JSON
// (<script data-i18n>, built from src/i18n/<lang>.json); English is the default in the code, so a
// missing key or a missing script just shows English.
let dict = null;
const load = () => {
  if (dict) return dict;
  try {
    dict = JSON.parse(document.querySelector('[data-i18n]')?.textContent ?? '{}');
  } catch {
    dict = {};
  }
  return dict;
};
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => vars?.[k] ?? m);

export const lang = () => (document.documentElement.lang || 'en').slice(0, 2);

export function t(key, fallback, vars) {
  return fill(load()[key] ?? fallback, vars);
}

// Plural forms: English one/other; Polish one (1), few (2-4, 22-24 ...), many (the rest).
export function tn(key, n, fallback, vars) {
  const cat = lang() === 'pl' ? (n === 1 ? 'one' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'few' : 'many') : n === 1 ? 'one' : 'other';
  return fill(load()[`${key}.${cat}`] ?? (n === 1 ? fallback.one : fallback.other), vars);
}
