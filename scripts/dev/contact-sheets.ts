// Round 176 (the review hand-off's 67, finding 67.8): contact sheets for reading the photographs by eye. Each sheet holds
// ten pages: the page's name and heading, its lead as the page chooses it (heroOf, the hand list read) and its next eight
// photographs as the page shows them (showable), each with its source, id and iNaturalist's mark, so an entry for
// corrections/hand-list.json can be copied from the sheet. It reads the corpus and writes only the sheets (a check, not a
// builder step; it takes no lock).
//
//   npx tsx scripts/dev/contact-sheets.ts                       the 500 most grown pages (the index's `grown`)
//   npx tsx scripts/dev/contact-sheets.ts --top 200
//   npx tsx scripts/dev/contact-sheets.ts --list names.txt      the pages named, one slug or scientific name a line
//   --out <dir>  (default bulk/contact-sheets); --dir <corpus> (default static/s/v3; fixtures/dossiers for a trial)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseDossier, DOSSIER_V } from '../../src/lib/dossier/schema';
import { heroOf } from '../../src/lib/dossier/dedupe';
import { showable } from '../../src/lib/ui/ref/photos';
import { imgUrl } from '../../src/lib/core/img';

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const top = Number(arg('--top') ?? 500);
const listFile = arg('--list');
const out = arg('--out') ?? 'bulk/contact-sheets';
const dir = arg('--dir') ?? `static/s/v${DOSSIER_V}`;
const PER = 10, TILES = 8;

type Entry = { key: string; slug: string; name: string; common?: string; grown?: number };
const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as Entry[] | { species?: Entry[] };
const all: Entry[] = Array.isArray(index) ? index : (index.species ?? []);
let pages: Entry[];
if (listFile) {
  const want = readFileSync(listFile, 'utf8').split(/\r?\n/).map((s) => s.trim().toLowerCase()).filter(Boolean);
  pages = want.map((w) => all.find((e) => e.slug === w || e.name.toLowerCase() === w)).filter((e): e is Entry => !!e);
  const missed = want.length - pages.length;
  console.log(`contact-sheets: ${listFile}: ${want.length} named, ${pages.length} found${missed ? `, ${missed} not in the index` : ''}`);
} else {
  pages = all.filter((e) => (e.grown ?? 0) > 0).sort((a, b) => (b.grown ?? 0) - (a.grown ?? 0)).slice(0, top);
  console.log(`contact-sheets: the ${pages.length} most grown pages of ${all.length} in ${dir}/index.json`);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
type P = { src?: string; id?: string; url: string; thumb?: string; captive?: boolean | null; page?: string };
const mark = (p: P) => (p.captive === true ? 'in cultivation' : p.captive === false ? 'not marked cultivated' : 'no mark');
const tile = (p: P, lead: boolean) =>
  `<figure class="${lead ? 'lead' : ''}"><a href="${esc(p.page ?? p.url)}"><img loading="lazy" src="${esc(imgUrl(lead ? p.url : (p.thumb ?? p.url)))}" alt=""></a><figcaption>${esc(p.src ?? '?')} ${esc(String(p.id ?? ''))} · ${mark(p)}</figcaption></figure>`;

mkdirSync(out, { recursive: true });
let sheets = 0, unread = 0, none = 0;
for (let s = 0; s < pages.length; s += PER) {
  const rows: string[] = [];
  for (const e of pages.slice(s, s + PER)) {
    const f = join(dir, `${e.key}.json`);
    if (!existsSync(f)) { unread++; rows.push(`<section><h2>${esc(e.name)}</h2><p>no dossier ${esc(e.key)}</p></section>`); continue; }
    const d = parseDossier(JSON.parse(readFileSync(f, 'utf8')));
    const photos = (d.photos as unknown as P[]).filter(showable as (p: P) => boolean);
    const hero = heroOf(photos as never) as unknown as P | undefined;
    if (!hero) none++;
    const rest = photos.filter((p) => p !== hero).slice(0, TILES);
    rows.push(`<section><h2><a href="https://cultifolio.com/species/${esc(e.slug)}">${esc(e.name)}</a>${e.common ? ` · ${esc(e.common)}` : ''} <small>${esc(e.slug)} · grown ${e.grown ?? 0} · ${photos.length} photographs</small></h2><div class="row">${hero ? tile(hero, true) : '<p>no photograph</p>'}${rest.map((p) => tile(p, false)).join('')}</div></section>`);
  }
  const n = String(s / PER + 1).padStart(3, '0');
  writeFileSync(join(out, `sheet-${n}.html`), `<!doctype html><meta charset="utf-8"><title>Contact sheet ${n}</title><style>body{font:13px system-ui;margin:16px}section{border-bottom:1px solid #ccc;padding:8px 0}.row{display:flex;flex-wrap:wrap;gap:6px;align-items:flex-start}figure{margin:0;width:150px}figure.lead{width:300px}img{width:100%;height:auto;display:block}figcaption{font:11px ui-monospace,monospace;color:#555;word-break:break-all}h2{font-size:15px;margin:4px 0}</style><h1>Contact sheet ${n}: pages ${s + 1} to ${Math.min(s + PER, pages.length)}</h1>${rows.join('\n')}`);
  sheets++;
}
console.log(`contact-sheets: wrote ${sheets} sheets to ${out} (${PER} pages a sheet, the lead and ${TILES} more); ${unread} pages without a dossier, ${none} without a photograph`);
