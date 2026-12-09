// WordPress export (npm run build:wp): turns the SHEN_WP build in dist-wp/ into the plugin's
// prepared pages, assets and photo list, then zips the plugin and the media pack.
//   fragments/<lang>/<path>.html       page body (header, trip slip, main, footer, curtain)
//   fragments/<lang>/<path>.head.html  the page's inline <style> and <script> for <head>
//   assets/dist/                       Vite output; entry.json names the JS and CSS to enqueue
//   data/photos.json                   key, alt, bundled file, pages that use it
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { execSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const src = join(root, 'dist-wp');
const plugin = join(root, 'wordpress/shen-tours');
const out = join(root, 'wordpress/build');
const frag = join(plugin, 'fragments');

rmSync(frag, { recursive: true, force: true });
rmSync(join(plugin, 'assets/dist'), { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const usage = {};
let pages = 0;

for (const file of walk(src).filter((f) => f.endsWith('.html'))) {
  let rel = relative(src, file).replace(/\\/g, '/');
  if (rel.startsWith('directions/')) continue;
  const html = readFileSync(file, 'utf8');
  const lang = rel.startsWith('pl/') ? 'pl' : 'en';
  if (lang === 'pl') rel = rel.slice(3);
  const key = rel === 'index.html' ? 'home' : rel === '404.html' ? '404' : rel.replace(/\/index\.html$/, '');
  const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1] ?? '';
  const inline = [...head.matchAll(/<(style)>[\s\S]*?<\/style>|<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>[\s\S]*?<\/script>/g)].map((m) => m[0]).join('\n');
  const body = (html.match(/<body[^>]*>([\s\S]*)<\/body>/)?.[1] ?? '')
    .replace(/<script type="module"[^>]*src=[^>]*><\/script>/g, '')
    .replace(/<link rel="(modulepreload|stylesheet)"[^>]*>/g, '');
  const dest = join(frag, lang, `${key}.html`);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, body.trim());
  writeFileSync(dest.replace(/\.html$/, '.head.html'), inline);
  // SEO: title, description, robots, share image and JSON-LD for the plugin's <head> output.
  const attr = (re) => head.match(re)?.[1]?.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'") ?? '';
  writeFileSync(dest.replace(/\.html$/, '.meta.json'), JSON.stringify({
    title: attr(/<title>([^<]*)<\/title>/),
    description: attr(/<meta name="description" content="([^"]*)"/),
    noindex: /<meta name="robots" content="noindex/.test(head),
    og: attr(/<meta property="og:image" content="([^"]*)"/).replace(/^https?:\/\/[^/]+/, '').replace(/^(\.\.?\/)+/, '/'),
    ld: [...head.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]),
  }));
  // Homepage sections for the section shortcodes, plus the site chrome around <main> for pages
  // that use only sections.
  if (key === 'home') {
    const b = body.trim();
    const open = b.indexOf('<main');
    const inner = b.indexOf('>', open) + 1;
    const close = b.lastIndexOf('</main>');
    const dir = join(frag, lang, '_sections');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, '_top.html'), b.slice(0, open));
    writeFileSync(join(dir, '_bottom.html'), b.slice(close + 7));
    const main = b.slice(inner, close);
    let depth = 0, start = -1;
    for (const m of main.matchAll(/<section\b[^>]*>|<\/section>/g)) {
      if (m[0] !== '</section>') {
        if (depth++ === 0) start = m.index;
      } else if (--depth === 0) {
        const html = main.slice(start, m.index + m[0].length);
        const name = html.match(/data-section="([a-z0-9]+)"/)?.[1];
        if (name) writeFileSync(join(dir, `${name}.html`), html);
      }
    }
  }
  if (lang === 'en') for (const m of body.matchAll(/\/__shen\/photo\/([A-Za-z0-9]+)/g)) (usage[m[1]] ??= new Set()).add(key);
  pages++;
}

// Assets: everything Vite emitted, plus the entry the plugin enqueues.
cpSync(join(src, 'assets'), join(plugin, 'assets/dist/assets'), { recursive: true });
const manifest = JSON.parse(readFileSync(join(src, '.vite/manifest.json'), 'utf8'));
// Every page's own entry is a stub that imports the shared main chunk, so the plugin loads that chunk.
const pick = (re) => Object.entries(manifest).filter(([k]) => re.test(k)).map(([, v]) => v.file);
const js = pick(/^_main-.*\.js$/)[0];
if (!js) throw new Error('wp-export: main chunk not found in the Vite manifest');
writeFileSync(join(plugin, 'assets/dist/entry.json'), JSON.stringify({ js, css: pick(/^_main-.*\.css$/) }));
cpSync(join(root, 'public/brand'), join(plugin, 'assets/brand'), { recursive: true });

// Photo list with the pages that use each photo (Images admin page).
const photosFile = join(plugin, 'data/photos.json');
const photos = JSON.parse(readFileSync(photosFile, 'utf8')).map((p) => ({ ...p, pages: [...(usage[p.key] ?? [])].sort() })).filter((p) => p.pages.length);
writeFileSync(photosFile, JSON.stringify(photos, null, 1));

// Business facts as built, so the plugin can swap in what the Settings page changes.
cpSync(join(root, 'src/data/business.json'), join(plugin, 'data/business.json'));

// Media pack: frames and loops (photos go to the Media Library instead). One sample file for the Check button.
writeFileSync(join(plugin, 'data/media-pack.json'), JSON.stringify({ sample: 'sig/d/0001.webp', folders: ['img', 'loops', 'sig', 'road', 'hills', 'og'] }));

const v = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
execSync(`cd "${join(root, 'wordpress')}" && rm -f build/shen-tours.zip && zip -qr build/shen-tours.zip shen-tours -x '*.DS_Store'`);
if (!existsSync(join(out, 'shen-media.zip'))) {
  execSync(`cd "${join(root, 'public/media')}" && zip -qr "${join(out, 'shen-media.zip')}" img loops sig road hills -x '*.DS_Store'`);
  execSync(`cd "${join(root, 'public')}" && zip -qr "${join(out, 'shen-media.zip')}" og -x '*.DS_Store'`);
}
console.log(`wp: ${pages} pages, ${photos.length} photos, version ${v}`);
