/**
 * Round 308: the names rule (`$core/names-rule`) over a page's own data. A row of `name.vernacular` whose name holds a
 * word on the rule's list is taken out, in every language and with no language, whatever source gave it, and the
 * record of that source says how many were left out, never which (D43). The builder runs it on every page it writes
 * (`buildDossier`, `buildKewDossier`, the names step); `--fill names-rule` runs it once over the page files already
 * built. A page with no such row is not touched, so a second run changes nothing.
 *
 * Which record: a row from a page's Wikidata item (source "Wikidata") is counted on `wikidata.names`; every other row is
 * GBIF's, counted on `gbif.vernacular`. A count already on the record is added to, so a page rebuilt from a page already
 * cleaned keeps its count (`carriedLeftOut`).
 */
import { slurName, leftOutOf, withLeftOut } from '../core/names-rule';

/** The source a row taken from Wikidata names (`WIKIDATA_SOURCE` of `wikidata-names.ts`, which imports this module's neighbours; r308a holds the two to one). */
export const WIKIDATA_ROW_SOURCE = 'Wikidata';
type Row = { name?: unknown; source?: string };
type Up = { status: string; at?: string; detail?: string };
type Page = { name: { vernacular?: Row[] }; upstream?: Record<string, Up> };

/** What `leaveOutNames` took out of one page: rows, by the record that counts them. */
export interface LeftOut { gbif: number; wikidata: number }

/**
 * The rule over one page, in place. Returns what it took out; a page holding none is left exactly as it was (the same
 * objects, nothing written). `at` is the day a record created for the count says, where the page has none for that source.
 */
export function leaveOutNames(d: Page, at: string): LeftOut {
  const out: LeftOut = { gbif: 0, wikidata: 0 };
  const rows = d.name?.vernacular;
  if (!Array.isArray(rows) || !rows.some((v) => slurName(v?.name))) return out;
  d.name.vernacular = rows.filter((v) => {
    if (!slurName(v?.name)) return true;
    if (v.source === WIKIDATA_ROW_SOURCE) out.wikidata++;
    else out.gbif++;
    return false;
  });
  const up = (d.upstream ??= {});
  for (const [src, n] of [['gbif.vernacular', out.gbif], ['wikidata.names', out.wikidata]] as const) {
    if (!n) continue;
    const r = up[src];
    up[src] = r ? { ...r, detail: withLeftOut(r.detail, leftOutOf(r.detail) + n) } : { status: 'ok', at, detail: withLeftOut(undefined, n) };
  }
  return out;
}

/** The count a page's record of GBIF's names says the rule left out, for a build that carries that page's names without asking GBIF again. */
export const carriedLeftOut = (u: { detail?: string } | undefined | null): number => leftOutOf(u?.detail);

/** How many names a page's records say the rule left out, all sources together (the index step's line). */
export const leftOutOnPage = (upstream: Record<string, { detail?: string } | undefined> | undefined): number =>
  leftOutOf(upstream?.['gbif.vernacular']?.detail) + leftOutOf(upstream?.['wikidata.names']?.detail) + leftOutOf(upstream?.['gbif.older-names']?.detail);

/** What `--fill names-rule` read and did. */
export interface NamesRuleCounts { read: number; pages: number; rows: number; gbif: number; wikidata: number; unreadable: string[] }

/**
 * The fill's loop over a store of page files: only a file whose text holds a word on the list is parsed, and only a page
 * that loses a row is written (`write` false: nothing is). Every file is read once.
 */
export function fillNamesRule(store: { files(): string[]; text(file: string): string; write(file: string, d: unknown): void }, at: string, write: boolean): NamesRuleCounts {
  const c: NamesRuleCounts = { read: 0, pages: 0, rows: 0, gbif: 0, wikidata: 0, unreadable: [] };
  for (const file of store.files()) {
    c.read++;
    let text: string;
    try { text = store.text(file); } catch { c.unreadable.push(file); continue; }
    if (!slurName(text)) continue; // the text holds no listed word anywhere, so no row does
    let d: Page;
    try { d = JSON.parse(text) as Page; } catch { c.unreadable.push(file); continue; }
    const r = leaveOutNames(d, at);
    if (!r.gbif && !r.wikidata) continue;
    c.pages++; c.rows += r.gbif + r.wikidata; c.gbif += r.gbif; c.wikidata += r.wikidata;
    if (write) store.write(file, d);
  }
  return c;
}

const n = (x: number) => x.toLocaleString('en-GB');
/** The fill's line (rule 6): what a plan's review stop reads. */
export function namesRuleLine(c: NamesRuleCounts, write: boolean): string {
  return `  --fill names-rule${write ? '' : ' (dry run: nothing written)'}: ${n(c.read)} page files read; ${n(c.rows)} common name${c.rows === 1 ? '' : 's'} holding a word on the names rule's list ${write ? 'left out' : 'would be left out'} on ${n(c.pages)} page${c.pages === 1 ? '' : 's'} (${n(c.gbif)} of GBIF's, ${n(c.wikidata)} of Wikidata's); ${n(c.pages)} file${c.pages === 1 ? '' : 's'} ${write ? 'written' : 'would be written'}${c.unreadable.length ? `; ${c.unreadable.length} not read: ${c.unreadable.slice(0, 5).join(', ')}` : ''}`;
}
