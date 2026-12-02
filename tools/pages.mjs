// GitHub Pages preview build, run after `vite build` with PAGES_BASE set (npm run build:pages).
// The site lives at https://<user>.github.io/<repo>/, so every root-relative URL the templates and
// scripts write ("/media/…", "/tours/…", "/pl/", "/#tours") gets the base in front. Vite already
// prefixes its own bundles (`base`). It also marks the preview noindex and blocks crawlers, so the
// demo (draft legal text, demo prices) never competes with the real domain in search.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const base = process.env.PAGES_BASE;
if (!base || base === '/') throw new Error('Set PAGES_BASE, e.g. /shen-tours-srilanka/');
const b = base.replace(/\/$/, '');

// Top-level names in dist: only URLs that start with one of these are site paths.
const tops = readdirSync(dist).filter((n) => n !== b.slice(1)).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const seg = new RegExp(`(["'\`(\\s,=])/(${tops.join('|')})(?=[/"'\`?#)\\s,]|$)`, 'g');
// The homepage itself ("/", "/#tours"), only in HTML link attributes: a bare "/" in a script is
// usually a path separator, not a link.
const home = /(\s(?:href|action)=["'])\/(?=["'#?])/g;

const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

let files = 0;
for (const file of walk(dist)) {
  const ext = extname(file);
  if (!['.html', '.js', '.css', '.json', '.webmanifest'].includes(ext)) continue;
  let s = readFileSync(file, 'utf8');
  const before = s;
  s = s.replace(seg, `$1${b}/$2`);
  if (ext === '.html') s = s.replace(home, `$1${b}/`);
  if (ext === '.html') {
    s = s.replace(/<head>/i, '<head><meta name="robots" content="noindex, nofollow" />');
  }
  if (s !== before) {
    writeFileSync(file, s);
    files++;
  }
}
writeFileSync(join(dist, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
writeFileSync(join(dist, '.nojekyll'), '');
console.log(`pages: rewrote ${files} files for ${base}`);
