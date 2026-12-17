/**
 * Round 297: the list sources' rows as they would read on real pages, from a trial build's shards: for the owner's and
 * the reviewer's read of the lines (the data hand-off's send-back 3; the reviewer's reply 11) and for the reviewer's
 * budget (no row over 600 bytes of markup, one page's rows together under 3,000).
 *
 *   npx tsx scripts/dev/r297-lines.ts <out dir of scripts/list-build.ts> <corpus dir: static/s/v3> [--pages "Name one,Name two"] [--pick <n>] [--md <file>] [--pages-md <file>] [--bulk <bulk dir>]
 *
 * It reads <out>/s/lists/open/now.json and every shard of that read, takes every card as shown and every spot as drawn
 * (the cards as committed show none, and the page on main draws two spots), and draws each page's rows with the page's
 * own code (`listSpots`, src/lib/dossier/lists.ts). It prints:
 * - each source's pages by state, with why a name is not matched or a page not asked;
 * - each row's pages, and how many of them are among the 1,000 most grown (iNaturalist's observations in cultivation,
 *   as scripts/dev/r290-data1-lib.ts orders them);
 * - the budget: each row's heaviest page and the heaviest page of all, in bytes of markup, and how many are over;
 * - for the pages named, the page with the most rows and the heaviest page: every row as words, each with its bytes,
 *   and the page's "Lists asked for this page". For these the page's life form is read from its species file, since
 *   the growth form is drawn inside that row.
 * With --bulk: the terms of Flora e Funga do Brasil's file, counted by field, with those the tables have no word for,
 * and GloNAF's regions that carry no code of one of Kew's areas.
 * With --pick n: n pages chosen by what they show and not by hand, so that between them they draw every row some page
 * draws: each time the page that draws the most rows not yet seen, the more grown first; among the 1,000 most grown
 * while one of them adds a row, then among all pages.
 * With --md the same is written as a file; with --pages-md the pages alone, as a file of their own (the owner's
 * reading file is put together from several rounds' pages). Read-only but for those files. It ends with exit code 1
 * where a row or a page is over the budget.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LIST_CARDS } from '../../src/lib/dossier/list-cards';
import { BR_SUBSTRATE, BR_VEGETATION } from '../../src/lib/dossier/list-terms';
import {
  askedLines, isListNow, isListShard, listNowPath, listRowHtml, listRows, listShardPath, listSpots, listState, rowSpecs,
  LIST_BUDGET, LIST_SECTIONS_ALL, LIST_WHY, type ListEntry, type ListNow, type ListPage, type ListShown
} from '../../src/lib/dossier/lists';
import { LIST_READERS, countryName } from '../lists/descriptions';

const args = process.argv.slice(2);
const FLAGS = ['--pages', '--pick', '--md', '--pages-md', '--bulk'];
const flag = (name: string): string | null => { const i = args.indexOf(name); return i >= 0 ? (args[i + 1] ?? null) : null; };
const [out, corpus] = args.filter((a: string, i: number) => !a.startsWith('--') && !FLAGS.includes(args[i - 1] ?? ''));
if (!out || !corpus) { console.error('usage: npx tsx scripts/dev/r297-lines.ts <out dir> <corpus dir> [--pages "Name one,Name two"] [--pick <n>] [--md <file>] [--pages-md <file>] [--bulk <bulk dir>]'); process.exit(2); }
const n = (x: number) => x.toLocaleString('en-GB');
const size = (s: string) => Buffer.byteLength(s, 'utf8');

const raw: unknown = JSON.parse(readFileSync(join(out, listNowPath('open')), 'utf8'));
if (!isListNow(raw, 'open')) throw new Error('now.json is not a read of the open set');
const now: ListNow = raw;
type Entry = { key: string; name: string; grown?: number | null };
const index = JSON.parse(readFileSync(join(corpus, 'index.json'), 'utf8')) as Entry[];
const nameOf = new Map(index.map((e) => [e.key, e.name] as const));
const keyOf = new Map(index.map((e) => [e.name.toLowerCase(), e.key] as const));
// The 1,000 most grown, as scripts/dev/r290-data1-lib.ts's siteOf orders them.
const top = new Set(index.filter((e) => e.grown != null).sort((a, b) => (b.grown ?? 0) - (a.grown ?? 0) || (a.name < b.name ? -1 : 1)).slice(0, 1000).map((e) => e.key));
const cards = LIST_CARDS.map((c) => ({ ...c, shown: true }));
const drawn = LIST_SECTIONS_ALL;

const pages = new Map<string, Record<string, ListEntry>>();
for (let i = 0; i < now.shards; i++) {
  const s: unknown = JSON.parse(readFileSync(join(out, listShardPath('open', now.read, i.toString(16).padStart(2, '0'))), 'utf8'));
  if (!isListShard(s, now)) throw new Error(`shard ${i} is not of the read ${now.read}`);
  for (const [k, e] of Object.entries(s.pages)) pages.set(k, e);
}
const shown = (key: string): ListShown => ({ cards, now, entries: pages.get(key) ?? null });
/** Kew's life form as the species file holds it; null where the file is not there or holds none. */
function lifeformOf(key: string): string | null {
  try { return (JSON.parse(readFileSync(join(corpus, `${key}.json`), 'utf8')) as { distribution?: { kew?: { lifeform?: string | null } } }).distribution?.kew?.lifeform?.trim() || null; } catch { return null; }
}
// For the count over every page the life form is not read (72,000 files): a phrase no source's word is a word of, so
// the growth form's row is at its longest (its word on a line of its own under Kew's).
const ANY: ListPage = { lifeform: '-', wildPhoto: false };

const states: Record<string, Record<string, number>> = {}, topTaken: Record<string, number> = {};
const byRow: Record<string, { pages: number; top: number; heaviest: number; heaviestKey: string; over: number }> = {};
const byCount: Record<number, number> = {};
let most = { key: '', rows: 0 }, heaviest = { key: '', bytes: 0 }, withRow = 0, pagesOver = 0;
const topRule: Record<number, Record<string, Set<string>>> = {};
for (const [key, entries] of pages) {
  for (const s of now.sources) {
    const { state, why } = listState(entries, s.id);
    const covers = cards.find((c) => c.id === s.id)?.asked?.covers ?? 'the page is outside what the list covers';
    const st = state === 'taken' ? 'taken' : state === 'quiet' ? 'held, not drawn' : state === 'none' ? 'no entry' : `${state === 'not-matched' ? 'name not matched' : 'not asked'}${why === 20 ? `: ${covers}` : why && LIST_WHY[why] ? `: ${LIST_WHY[why]}` : state === 'not-matched' ? ': the list has it under a name the name rule does not take as a species (below species rank, not a species name, or one Kew gives no species)' : ''}`;
    (states[s.id] ??= {})[st] = (states[s.id][st] ?? 0) + 1;
    if (state === 'taken' && top.has(key)) topTaken[s.id] = (topTaken[s.id] ?? 0) + 1;
    // What the strict name rule costs among the most grown: a page the list's name might have meant and did not take.
    if (state === 'not-matched' && top.has(key) && (why === 10 || why === 11)) { ((topRule[why] ??= {})[s.id] ??= new Set()).add(key); }
  }
  const rows = listRows({ cards, now, entries }, drawn);
  byCount[rows.length] = (byCount[rows.length] ?? 0) + 1;
  if (!rows.length) continue;
  withRow++;
  let total = 0;
  for (const r of rows) {
    const b = size(listRowHtml(r, ANY));
    total += b;
    const x = (byRow[r.id] ??= { pages: 0, top: 0, heaviest: 0, heaviestKey: '', over: 0 });
    x.pages++;
    if (top.has(key)) x.top++;
    if (b > x.heaviest) { x.heaviest = b; x.heaviestKey = key; }
    if (b > LIST_BUDGET.row) x.over++;
  }
  if (total >= LIST_BUDGET.page) pagesOver++;
  if (rows.length > most.rows) most = { key, rows: rows.length };
  if (total > heaviest.bytes) heaviest = { key, bytes: total };
}

/** Markup as the words a reader sees: a label, its value, its credit. */
// One form for every row's label: "Label: value". The colon is this file's (on the page a label stands above or beside
// its value, with none), but for the line under the four figures, whose markup has it.
const asWords = (html: string) => html.replace(/^(<(?:div|p)[^>]*>)<b>([^<]*?):?<\/b>/, '$1$2: ').replace(/<\/dt>/g, ': ').replace(/<br>/g, ' / ').replace(/<\/li>/g, '; ').replace(/<\/?b>/g, ' ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
// The spots in the order a reader meets them on the page (reply 11, part 1).
const SPOT: Record<string, string> = { life: 'What it is, inside the Life form row', traits: 'What it is, under Life form', what: 'What it is, after Ecoregion', wild: 'Where it grows wild', ground: 'What it grows on', cold: 'How cold it gets, under the four figures', names: 'Names & registers' };
const SPOTS = Object.keys(SPOT);
function pageOut(key: string, why: string): string[] {
  if (!pages.has(key)) return [`### ${nameOf.get(key) ?? key}`, '', `Not in the read (${why}).`, ''];
  const lifeform = lifeformOf(key), page: ListPage = { lifeform, wildPhoto: false };
  // By spot, then by the rows' own order (the sort is stable).
  const rows = listRows(shown(key), drawn).sort((a, b) => SPOTS.indexOf(a.section) - SPOTS.indexOf(b.section));
  const sized = rows.map((r) => ({ r, html: listRowHtml(r, page) }));
  const total = sized.reduce((a, x) => a + size(x.html), 0);
  const o = [`### ${nameOf.get(key) ?? key} (${why}${top.has(key) ? '; among the 1,000 most grown' : ''})`, '', `${rows.length} rows; their markup ${n(total)} B.${lifeform ? ` Kew's life form on the page: "${lifeform}".` : ' The page has no life form from Kew.'}`, ''];
  let at = '';
  for (const { r, html } of sized) {
    if (r.section !== at) { if (at) o.push(''); at = r.section; o.push(`In "${SPOT[at] ?? at}":`, ''); }
    o.push(`- ${r.form === 'under' ? `Life form: ${lifeform ? `"${lifeform}" · in Kew's words ` : ''}${asWords(html)}` : asWords(html)} [${n(size(html))} B]`);
  }
  o.push('', 'Lists asked for this page:', '', ...askedLines(shown(key), drawn).map((l) => `- ${l.name}: ${l.says}`), '');
  // What the page's spots hold is the rows and nothing more: a wrapper a spot, and the closed list.
  const spots = listSpots([shown(key)], page, drawn);
  o.push(`With the lists the spots stand in and the closed list: ${n(size(spots.what + spots.wild + spots.life + spots.traits + spots.cold + spots.names + (spots.ground?.html ?? '')))} B of rows, ${n(size(spots.asked))} B of "Lists asked for this page".`, '');
  return o;
}

const rowIds = cards.flatMap((c) => rowSpecs(c).map((r) => c.id + (r.key ? `-${r.key}` : '')));
const stateNames = [...new Set(Object.values(states).flatMap((s) => Object.keys(s)))].sort((a, b) => (a === 'taken' ? -1 : b === 'taken' ? 1 : a < b ? -1 : 1));
const md: string[] = [`# The list sources' rows on real pages: the read ${now.read}`, '',
  `Sources in the read: ${now.sources.map((s) => `${s.id} (${s.version})`).join(', ')}. ${n(pages.size)} pages in the shards; ${n(withRow)} draw at least one row.`, '',
  '## Each source\'s pages by state', '',
  ...now.sources.flatMap((s) => [`- ${s.id}: ${stateNames.filter((k) => states[s.id]?.[k]).map((k) => `${k} ${n(states[s.id][k])}${k === 'taken' ? ` (${n(topTaken[s.id] ?? 0)} of the 1,000 most grown)` : ''}`).join('; ')}.`]), '',
  '## Each row', '', '| Row | Pages that draw it | Of the 1,000 most grown | Heaviest, B | On | Over 600 B |', '|---|---:|---:|---:|---|---:|',
  ...rowIds.map((id) => { const x = byRow[id]; return x ? `| ${id} | ${n(x.pages)} | ${n(x.top)} | ${n(x.heaviest)} | ${nameOf.get(x.heaviestKey) ?? x.heaviestKey} | ${n(x.over)} |` : `| ${id} | 0 | 0 | | | 0 |`; }), '',
  `Pages by how many rows they draw: ${Object.entries(byCount).map(([k, v]) => `${k} rows ${n(v)}`).join('; ')}.`, '',
  `The budget: ${LIST_BUDGET.row} B a row, under ${n(LIST_BUDGET.page)} B a page. The heaviest page is ${nameOf.get(heaviest.key) ?? heaviest.key} at ${n(heaviest.bytes)} B; ${n(pagesOver)} pages are at or over the page's budget; ${n(Object.values(byRow).reduce((a, x) => a + x.over, 0))} rows are over the row's. (Counted with the growth form on a line of its own, its longest.)`, ''];

{
  const all = (why: number) => new Set(Object.values(topRule[why] ?? {}).flatMap((x) => [...x]));
  const line = (why: number) => now.sources.map((s) => `${s.id} ${n(topRule[why]?.[s.id]?.size ?? 0)}`).join('; ');
  const two = all(10), syn = all(11);
  md.push('## The strict name rule among the 1,000 most grown', '',
    `Pages a list's name might have meant and that took nothing from it. A name that fits two species counts each of the two that has a page here, so at most one of a pair would have taken the row.`, '',
    `- The name fits two species in Kew's list: ${n(two.size)} pages, in at least one list (${line(10)}). ${[...two].slice(0, 40).map((k) => nameOf.get(k) ?? k).sort().join(', ')}${two.size > 40 ? ', …' : ''}.`,
    `- The list has it under a name Kew gives as a synonym: ${n(syn.size)} pages, in at least one list (${line(11)}).`,
    `- Either: ${n(new Set([...two, ...syn]).size)} pages.`, '');
}
const bulk = flag('--bulk');
if (bulk) {
  const reader = LIST_READERS.find((r) => r.id === 'brazil-flora')!;
  const rows = await reader.rows(join(bulk, 'data1', reader.folder));
  const by: Record<string, Map<string, number>> = { origin: new Map(), substrate: new Map(), vegetation: new Map() };
  for (const r of rows) { const i = r.fact.indexOf(': '), kind = r.fact.slice(0, i), term = r.fact.slice(i + 2); by[kind]?.set(term, (by[kind].get(term) ?? 0) + 1); }
  const list = (m: Map<string, number>, table: Readonly<Record<string, string>> | null) => [...m].sort((a, b) => b[1] - a[1]).map(([t, k]) => `${t} ${n(k)}${table ? (table[t] ? ` ("${table[t]}")` : ' (NO WORD)') : ''}`).join('; ');
  md.push('## Flora e Funga do Brasil: the terms of its file', '', `Accepted species of plants with a substrate or a vegetation type, a row a term (${n(rows.length)} rows).`, '',
    `- The origin field (establishmentMeans), ${by.origin.size} values: ${list(by.origin, null)}.`,
    `- Substrate (the list's "habitat"), ${by.substrate.size} terms: ${list(by.substrate, BR_SUBSTRATE)}.`,
    `- Vegetation type, ${by.vegetation.size} terms: ${list(by.vegetation, BR_VEGETATION)}.`, '');
  // GloNAF's regions that lie in no Kew area: the countries said by the site's name, and those said by no name.
  const g = LIST_READERS.find((r) => r.id === 'glonaf')!;
  const whole = new Map<string, number>(), other = new Map<string, number>();
  for (const r of await g.rows(join(bulk, 'data1', g.folder))) {
    const w = r.fact.split('\u0001')[1] ?? '';
    if (w.startsWith('c:')) { const k = `${countryName(w.slice(2))} [${w.slice(2)}]`; whole.set(k, (whole.get(k) ?? 0) + 1); } else if (w.startsWith('x:')) other.set(w.slice(2), (other.get(w.slice(2)) ?? 0) + 1);
  }
  md.push('## GloNAF: regions that lie in no Kew area', '',
    `${whole.size} countries, said by the site's own name after the areas, and only where none of the country's areas is on the row (rows of the file in each): ${list(whole, null)}.`, '',
    `${other.size} regions said by no name and counted among the "more areas", by GloNAF's code (rows in each): ${list(other, null)}.`, '');
}

/** n pages that between them draw every row some page draws: the page with the most rows not yet seen, the more grown first. */
function pick(count: number): string[] {
  const grownOf = new Map(index.map((e) => [e.key, e.grown ?? -1] as const));
  const order = [...pages.keys()].sort((a, b) => (grownOf.get(b) ?? -1) - (grownOf.get(a) ?? -1) || ((nameOf.get(a) ?? a) < (nameOf.get(b) ?? b) ? -1 : 1));
  const rowsOf = new Map(order.map((k) => [k, listRows({ cards, now, entries: pages.get(k)! }, drawn).map((r) => r.id)] as const));
  const seen = new Set<string>(), chosen: string[] = [];
  while (chosen.length < count) {
    let best = '', gain = 0;
    for (const among of [order.filter((k) => top.has(k)), order]) {
      for (const k of among) { if (chosen.includes(k)) continue; const g = rowsOf.get(k)!.filter((id) => !seen.has(id)).length; if (g > gain) { best = k; gain = g; } }
      if (best) break;
    }
    if (!best) break; // every row some page draws is on a page chosen
    chosen.push(best);
    for (const id of rowsOf.get(best)!) seen.add(id);
  }
  byRows = chosen.length;
  // Then, to the count asked for: the pages among the 1,000 most grown that say the most states no page chosen says
  // ("held, not drawn", "name not matched: ...", "not asked: ..."), since a reader meets those lines too.
  const statesOf = (k: string) => now.sources.map((s) => { const { state, why } = listState(pages.get(k)!, s.id); return `${s.id} ${state} ${why ?? ''}`; }).filter((x) => !/ (taken|none) /.test(x));
  const said = new Set(chosen.flatMap(statesOf));
  while (chosen.length < count) {
    let best = '', gain = 0;
    for (const k of order) { if (!top.has(k) || chosen.includes(k)) continue; const g = statesOf(k).filter((x) => !said.has(x)).length; if (g > gain) { best = k; gain = g; } }
    if (!best) break;
    chosen.push(best);
    for (const x of statesOf(best)) said.add(x);
  }
  return chosen;
}
let byRows = 0;

const pagesMd: string[] = [];
const named = (flag('--pages') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
for (const name of named) { const key = keyOf.get(name.toLowerCase()); pagesMd.push(...(key ? pageOut(key, 'named') : [`### ${name}`, '', 'No page of that name in the index.', ''])); }
const picked = pick(Number(flag('--pick')) || 0).filter((k) => !named.some((name) => keyOf.get(name.toLowerCase()) === k));
picked.forEach((key, i) => pagesMd.push(...pageOut(key, i < byRows ? 'picked for the rows it draws' : 'picked for what its closed list says')));
if (most.key && !picked.includes(most.key)) pagesMd.push(...pageOut(most.key, 'the page with the most rows'));
if (heaviest.key && heaviest.key !== most.key && !picked.includes(heaviest.key)) pagesMd.push(...pageOut(heaviest.key, 'the heaviest page'));
md.push('## The pages', '', ...pagesMd);
const text = md.join('\n');
console.log(text);
const file = flag('--md');
if (file) { writeFileSync(file, text + '\n'); console.log(`\nr297-lines: written to ${file}`); }
const pagesFile = flag('--pages-md');
if (pagesFile) {
  const head = [`# The list sources' lines on real pages (round 297; the read ${now.read}, read ${now.day})`, '',
    'Each line as it would read: the label, the value, then the credit after the middle dot. The colon after a label is this file\'s: on the page a label stands above or beside its value. The bytes are the line\'s markup. No source is shown on the site yet.', ''];
  writeFileSync(pagesFile, [...head, ...pagesMd].join('\n') + '\n');
  console.log(`r297-lines: the pages written to ${pagesFile}`);
}
const over = pagesOver + Object.values(byRow).reduce((a, x) => a + x.over, 0);
if (over) { console.error(`r297-lines: OVER THE BUDGET: ${n(pagesOver)} pages, ${n(Object.values(byRow).reduce((a, x) => a + x.over, 0))} rows`); process.exit(1); }
