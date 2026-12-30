/**
 * Round 291 (DATA-1's step 1): the list sources' shards, built from the files on disk for the bucket, never into a
 * species file (src/lib/dossier/lists.ts says what a list source is and how a page reads it).
 *
 *   node --import tsx scripts/list-build.ts <bulk dir> <corpus dir: static/s/v3> <out dir> [--trial <id>[,<id>]] [--day YYYY-MM-DD]
 *
 * It takes every card marked shown (src/lib/dossier/list-cards.ts) with its reader (scripts/lists/descriptions.ts), or,
 * with --trial, the cards named, shown or not: a trial's shards draw nothing on a page whose code does not show the card.
 * For each source: the checksum guard (a file that is not the one described stops the build), the name rule, the four
 * states. Writes <out>/s/lists/open/<read>/<00..ff>.json and then <out>/s/lists/open/now.json, and beside them
 * <out>/lists-open-report.md and one <id>-refused.tsv a source. To serve a build, upload <out>/s/lists/ to the bucket's
 * s/lists/ (the coordinator's step). To take a source off, build without it and upload: now.json then names the new read.
 *
 * Asks no one and reads no token: the files are already on disk. Prints counts only.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { LIST_CARDS } from '../src/lib/dossier/list-cards';
import { LIST_BUDGET, LIST_ROW_CEILING, LIST_WHY, listState, pagesOverCeiling, rowsOverCeiling } from '../src/lib/dossier/lists';
import { LIST_READERS } from './lists/descriptions';
import { loadKewAll, loadPlaces, type Places } from './lists/list-lib';
import { buildSet, describe, listedByGrin, loadSource, writeSet, type PageEntry } from './lists/loader';
import { GROUND_IDS, loadGround } from './ground/shards';

const args = process.argv.slice(2);
const flag = (name: string): string | null => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] ?? null) : null; };
const [bulk, corpus, out] = args.filter((a: string, i: number) => !a.startsWith('--') && !['--trial', '--day', '--ground'].includes(args[i - 1] ?? ''));
if (!bulk || !corpus || !out) { console.error('usage: node --import tsx scripts/list-build.ts <bulk dir> <corpus dir> <out dir> [--trial <id>[,<id>]] [--day YYYY-MM-DD]'); process.exit(2); }
// The shards are built beside a corpus, never into one: a worktree's static\s is the project's own corpus.
if (existsSync(join(out, 's', 'v3')) || resolve(out).startsWith(resolve(corpus, '..'))) { console.error(`${out} holds or is inside a corpus: build the lists into a folder of their own and upload its s/lists/`); process.exit(2); }
const trial = flag('--trial')?.split(',').map((s) => s.trim()).filter(Boolean) ?? null;
const day = flag('--day') ?? new Date().toISOString().slice(0, 10);
const n = (x: number) => x.toLocaleString('en-GB');

// Round 301: the maps under a page's places are read by place, by --fill ground; --ground <its tally file> gives them.
const groundTally = flag('--ground');
const ds = describe(LIST_CARDS, LIST_READERS, 'open', trial);
const isGround = (id: string) => (GROUND_IDS as readonly string[]).includes(id);
if (ds.some((d) => isGround(d.card.id)) && !groundTally) { console.error(`list-build: ${ds.filter((d) => isGround(d.card.id)).map((d) => d.card.id).join(', ')} come from --fill ground's tally: give it with --ground <file>`); process.exit(2); }
if (!ds.length) { console.log('list-build: no card is marked shown, so there is nothing to build (name one with --trial to try it)'); process.exit(0); }
const index = JSON.parse(readFileSync(join(corpus, 'index.json'), 'utf8')) as PageEntry[];
console.log(`list-build: ${ds.map((d) => d.card.id).join(', ')}${trial ? ' (a trial)' : ''}; ${n(index.length)} pages; day read ${day}`);
const kew = await loadKewAll(bulk);
const places: Map<string, Places> = ds.some((d) => d.reader.scope || d.reader.places) ? await loadPlaces(bulk, new Set(index.filter((e) => e.key.startsWith('k')).map((e) => e.key.slice(1)))) : new Map();
mkdirSync(out, { recursive: true });
const loaded = [];
// Round 446: the pages the second species list took for a use GRIN records (their record says so), from the list beside bulk/.
const grinListed = listedByGrin(readFileSync(join(bulk, '..', 'scripts', 'species-added.txt'), 'utf8'));
const ground = groundTally ? loadGround(ds.filter((d) => isGround(d.card.id)), groundTally, join(bulk, 'data1'), index) : null;
const report: string[] = [`# The list sources' build of ${day}${trial ? ' (a trial: not for upload)' : ''}`, '', `${n(index.length)} pages of the index. Kew's names: ${n(kew.rows)} rows.`, ''];
for (const d of ds) {
  const l = isGround(d.card.id) ? ground!.loaded.find((x) => x.id === d.card.id)! : await loadSource(d, bulk, kew, index, places, d.card.id === 'grin-uses' ? grinListed : undefined);
  loaded.push(l);
  const c = l.count;
  const line = `${d.card.id}: ${n(c.rows)} rows, ${n(c.names)} names; taken ${n(c.taken)}, none ${n(c.none)}, not matched ${n(c.notMatched)}, not shown ${n(c.notShown)}${c.notWorded ? ` (${n(c.notWorded)} of them not worded, or under two names that differ)` : ''}, not asked ${n(c.notAsked)}${c.heldOutside ? ` (${n(c.heldOutside)} of them held by the source, which is shown only for the pages it covers)` : ''}${c.byAccepted ? `; matched by the page's accepted name where the words are also a synonym of another species: ${n(c.byAccepted)} pages` : ''}`;
  console.log(`list-build: ${line}`);
  report.push(`## ${d.card.label} (${d.card.credit}, ${d.card.version})`, '', `- ${line}.`, `- Names taken: ${n(c.how.ipni)} by IPNI number, ${n(c.how.exact)} by the exact name, ${n(c.how.author)} by the name with Kew's author, ${n(c.how.homotypic)} by a homotypic synonym${d.reader.bare ? `, ${n(c.how.accepted)} by the accepted name of two species' words (the list writes no author)` : ''}${c.how.listed ? `, ${n(c.how.listed)} by a synonym, for a page the second species list took by it` : ''}.`, `- Names not taken: ${Object.entries(c.refused).sort((a, b) => b[1] - a[1]).map(([w, x]) => `${n(x)} ${w}`).join('; ') || 'none'}.`, '');
  // Round 301b (the reviewer's reply 16, part 3): a map's pages left, each reason counted apart, in its closed list's words.
  const why = ground?.byWhy[d.card.id];
  if (why) for (const [code, pages] of Object.entries(why).sort((x, y) => Number(x[0]) - Number(y[0]))) {
    const c2 = Number(code), w = c2 === 1 ? 'not read in this pass' : (LIST_WHY[c2] ?? '').replace('{covers}', d.card.asked?.covers ?? 'outside what it covers');
    const st = listState({ x: c2 }, 'x').state; // round 323: 50 to 59 are no entry, and said so
    const said = `${d.card.id}: ${n(pages)} pages ${st === 'not-shown' ? 'not shown' : st === 'none' ? 'no entry' : 'not asked'}, ${c2}: ${w}`;
    console.log(`list-build: ${said}`);
    report.push(`- ${said}.`);
  }
  // Round 323: the no entries stored with no code, in the card's own words (the ultramafic map's "fewer than a tenth").
  if (why && d.card.asked?.none) {
    const coded = Object.entries(why).filter(([c]) => listState({ x: Number(c) }, 'x').state === 'none').reduce((a, [, k]) => a + k, 0);
    const said = `${d.card.id}: ${n(c.none - coded)} pages no entry, no code: ${d.card.asked.none}`;
    console.log(`list-build: ${said}`);
    report.push(`- ${said}.`);
  }
  writeFileSync(join(out, `${d.card.id}-refused.tsv`), ['name\twhy\tdetail', ...l.refusedNames.map((r) => [r.name, r.why, r.detail].map((x) => x.replace(/[\t\r\n]+/g, ' ')).join('\t'))].join('\n') + '\n');
}
const built = buildSet('open', day, ds, loaded, index);
// Round 346 (the reviewer's reply 56): no page's rows together over the page's ceiling, every card of the read as shown.
const builtPages = [...built.shards.values()].flatMap((s) => Object.entries(s.pages));
const overPage = pagesOverCeiling(LIST_CARDS, built.now, builtPages);
if (overPage.length) { console.error(`list-build: ${overPage.length} pages' rows over the page's ceiling of ${LIST_BUDGET.page} B (LIST_BUDGET.page), nothing written: ${overPage.slice(0, 10).join(', ')}`); process.exit(1); }
// D154: and no row over its own ceiling (the Brazil row's, 900 B).
const overRow = rowsOverCeiling(LIST_CARDS, built.now, builtPages);
if (overRow.length) { console.error(`list-build: ${overRow.length} rows over their own ceiling (LIST_ROW_CEILING ${JSON.stringify(LIST_ROW_CEILING)}), nothing written: ${overRow.slice(0, 10).join(', ')}`); process.exit(1); }
const w = writeSet(out, built);
report.push(`Read ${built.now.read}: ${n(w.files)} files, ${n(w.bytes)} B of shards, the largest ${n(w.largest)} B.`, '');
writeFileSync(join(out, 'lists-open-report.md'), report.join('\n'));
console.log(`list-build: read ${built.now.read}: ${n(w.files)} files under ${join(out, 's', 'lists', 'open')}, ${n(w.bytes)} B of shards, the largest ${n(w.largest)} B`);
