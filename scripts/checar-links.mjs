// Verifica links internos em dist/**/*.html (Node puro, sem dependências).
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import { base as BASE } from '../site.config.mjs';
const DIST = resolve(process.argv[2] ?? 'dist');

const decodeEntities = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const decodeUri = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const files = walk(DIST);
const htmls = files.filter((f) => f.endsWith('.html'));
if (htmls.length === 0) {
  console.error(`FAIL: nenhum arquivo HTML encontrado em ${DIST}`);
  process.exit(1);
}
const idCache = new Map();
const idsOf = (file) => {
  if (!idCache.has(file)) {
    const html = readFileSync(file, 'utf8');
    const ids = new Set();
    for (const m of html.matchAll(/\s(?:id|name)=(?:"([^"]*)"|'([^']*)')/g))
      ids.add(decodeEntities(m[1] ?? m[2]));
    idCache.set(file, ids);
  }
  return idCache.get(file);
};

const broken = [];
let total = 0;
for (const file of htmls) {
  const page = '/' + relative(DIST, file).replace(/index\.html$/, '');
  const html = readFileSync(file, 'utf8').replace(/<pre[\s\S]*?<\/pre>/g, '');
  const hrefs = [...html.matchAll(/\s(?:href|src)=(?:"([^"]*)"|'([^']*)')/g)].map((m) =>
    decodeEntities(m[1] ?? m[2]),
  );
  for (const raw of hrefs) {
    if (/^(https?:|mailto:|tel:|data:|javascript:)/i.test(raw) || raw.startsWith('//')) continue;
    let href = raw;
    let hash = '';
    const i = href.indexOf('#');
    if (i >= 0) { hash = decodeUri(href.slice(i + 1)); href = href.slice(0, i); }
    href = href.split('?')[0];
    if (/\.md$/i.test(href)) { broken.push([page, raw, 'link .md não reescrito']); total++; continue; }
    if (href === '') { // âncora na própria página
      total++;
      if (hash && !idsOf(file).has(hash)) broken.push([page, raw, 'âncora inexistente']);
      continue;
    }
    if (!href.startsWith('/')) { broken.push([page, raw, 'href relativo (deveria usar a base)']); total++; continue; }
    if (!(href === BASE || href.startsWith(BASE + '/'))) { broken.push([page, raw, 'fora da base']); total++; continue; }
    total++;
    const path = decodeUri(href.slice(BASE.length));
    let target = join(DIST, path);
    if (path.endsWith('/') || path === '') target = join(target, 'index.html');
    if (!existsSync(target) || statSync(target).isDirectory()) {
      broken.push([page, raw, 'arquivo não existe']);
      continue;
    }
    if (hash && target.endsWith('.html') && !idsOf(target).has(hash))
      broken.push([page, raw, 'âncora inexistente']);
  }
}

if (broken.length) {
  console.error(`FAIL: ${broken.length} link(s) quebrado(s) de ${total} verificados em ${htmls.length} páginas:\n`);
  for (const [p, h, why] of broken) console.error(`  ${p} -> ${h}  (${why})`);
  process.exit(1);
}
console.log(`PASS: ${total} links verificados em ${htmls.length} páginas, 0 quebrados.`);
