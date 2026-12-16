/**
 * Round 290 (DATA-1's step 0): the counts batch. For each list source held in <bulk>\data1 it reads the files (after the
 * checksum guard), matches each name to the reference's pages by the name rule, and writes what the hand-off's part 2
 * asks: pages matched in the whole index, in the 1,000 most grown and in each of the front page's six groups, the names
 * that fit two species or none, the four states, and 40 pages to read with the line as it would read.
 *
 * Read-only. Nothing is built, no page changes, and it asks nothing of the internet. The downloaded files are data:
 * they are read from where they lie and nothing in them is run.
 *
 *   npx tsx scripts/dev/r290-data1-counts.ts --bulk "..\Cultifolio v3\bulk" --index "..\Cultifolio v3\static\s\v3\index.json" \
 *     --out "..\Cultifolio v3\bulk\data1-counts" [--only 6,7] [--list]
 *
 * Writes, for each source, <out>/<nn>-<id>.md (the figures), <nn>-<id>-examples.md (the 40), <nn>-<id>-pages.tsv (every
 * page with its line, how it was matched and the name as the source writes it) and <nn>-<id>-refused.tsv (every name
 * not taken, with the reason). A source whose file is not there, or is not the file its description states, is
 * reported as held and not counted (rule 2: not asked, never none).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { countMarkdown, countSource, examplesMarkdown, guard, loadKewAll, loadPlaces, matchRow, siteOf, type Entry } from './r290-data1-lib';
import { SOURCES } from './r290-data1-sources';

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const BULK = arg('--bulk') ?? 'bulk', INDEX = arg('--index') ?? 'static/s/v3/index.json', OUT = arg('--out') ?? join(BULK, 'data1-counts');
const only = arg('--only')?.split(',').map((x: string) => Number(x));

async function main() {
  if (process.argv.includes('--list')) { for (const s of SOURCES) console.log(`${s.n}\t${s.id}\t${s.folder}\t${s.files.map((f) => f.file).join(', ')}`); return; }
  mkdirSync(OUT, { recursive: true });
  const index = JSON.parse(readFileSync(INDEX, 'utf8')) as Entry[];
  const site = siteOf(index);
  console.log(`r290 counts: the index ${INDEX}, ${index.length} pages (${index.filter((e) => e.key.startsWith('k')).length} with a Kew number); the 1,000 most grown end at ${index.filter((e) => site.top.has(e.key)).reduce((m, e) => Math.min(m, e.grown ?? 0), Infinity)} observations in cultivation`);
  for (const g of site.groups) console.log(`  ${g.label}: ${g.keys.size} pages`);
  const k = await loadKewAll(BULK);
  console.log(`r290 counts: Kew's names ${join(BULK, 'wcvp_names.csv')}, ${k.rows} rows, ${k.byIpni.size} with an IPNI number`);
  const places = await loadPlaces(BULK, new Set(index.filter((e) => e.key.startsWith('k')).map((e) => e.key.slice(1))));
  console.log(`r290 counts: Kew's distribution, ${places.size} of the pages' species with a place`);
  for (const s of SOURCES) {
    if (only && !only.includes(s.n)) continue;
    const dir = join(BULK, 'data1', s.folder);
    const stem = `${String(s.n).padStart(2, '0')}-${s.id}`;
    const g = await guard(dir, s);
    for (const l of g.lines) console.log(`  ${s.n} ${s.id}: ${l}`);
    if (!g.ok) { console.log(`  ${s.n} ${s.id}: HELD, not counted: a file is missing or is not the file its description states`); writeFileSync(join(OUT, `${stem}.md`), `### ${s.n}. ${s.title}\n\n- Held, not counted: ${g.lines.join('; ')}.\n`); continue; }
    const { rows, notes } = await s.read(dir);
    for (const x of notes) console.log(`  ${s.n} ${s.id}: ${x}`);
    const c = countSource(s, rows, k, site, places);
    const extra = s.after ? s.after({ rows, count: c, site, kew: k, places, dir }) : [];
    for (const x of extra) console.log(`  ${s.n} ${s.id}: ${x}`);
    writeFileSync(join(OUT, `${stem}.md`), countMarkdown(s, c, site, g, [...notes, ...extra]));
    writeFileSync(join(OUT, `${stem}-examples.md`), examplesMarkdown(s, c));
    writeFileSync(join(OUT, `${stem}-pages.tsv`), ['key\tpage\tgrown\thow\tas_given\tfacts\tline', ...[...c.lines].map(([key, v]) => { const e = site.byKey.get(key)!; return [key, e.name, e.grown ?? '', v.how, v.asGiven, v.facts.join(' ; '), v.line ?? ''].join('\t').replace(/[\r\n]+/g, ' '); })].join('\n') + '\n');
    const seen = new Set<string>();
    const refused: string[] = ['name\tauthor\twhy\tdetail'];
    for (const r of rows) { const id = `${r.name}\u0000${r.author ?? ''}`; if (seen.has(id)) continue; seen.add(id); const m = matchRow(k, site, r); if (m.key === null) refused.push([r.name, r.author ?? '', m.why, m.detail].join('\t').replace(/[\r\n]+/g, ' ')); }
    writeFileSync(join(OUT, `${stem}-refused.tsv`), refused.join('\n') + '\n');
    console.log(`  ${s.n} ${s.id}: ${c.pages.matched} pages matched (${c.pages.top} of the 1,000 most grown), ${c.pages.withLine} with a line; ${c.cut.words} → ${join(OUT, stem)}.md`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
