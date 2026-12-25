/**
 * `--fill genus [--force]`: what one genus's record becomes, given the record on disk and Wikipedia's answer. Pure: the
 * step (`fillGenera` in scripts/build-dossiers.ts) reads and writes the files.
 *
 * Round eighty-six (final review S3): `--force` wrote every answer, so a request refused or not answered (a 429, the
 * network gone) wrote `status: 'refused'` over a genus's `ok` lead, and the genus page lost its quotation for a request
 * that said nothing about the article. Now an answer that is not Wikipedia's (`ok`, or `none`: no article, or a
 * disambiguation) leaves an earlier `ok` or `none` record as it is, and is counted, so the step's last line says how many
 * were not answered and how many kept their record; a genus with no settled record before is written `refused` as before,
 * which the step's next run asks again. Without `--force` a settled record is passed by unasked, as before.
 */
import type { JsonFetcher, SourceResult } from './fetch';
import { aboutGenus } from './quote-about';
import { articleUrl, LEAD_TITLES, readLeads, SUMMARY_MAX, type Lead as WikiLead } from './sources/wikipedia';
import { sentenceCut, upToSentence } from '../core/text';
import type { GenusRecord } from './schema';

type Lead = { text: string; url: string; title: string; cut?: true; revision?: number; from: 'lead' };
/** What Wikipedia's answer does to one genus: `write` the record to write, if any; `keptOnFailure` when the earlier record stands. */
export type GenusStep = { outcome: 'ok' | 'none' | 'refused'; write?: GenusRecord; keptOnFailure?: boolean };

/** Whether a record on disk is settled (Wikipedia answered it: `ok` or `none`). A file that cannot be read is not. */
export function settledGenus(text: string | undefined): { status: 'ok' | 'none' } | undefined {
  if (text == null) return undefined;
  try {
    const prev = JSON.parse(text) as { status?: string };
    return prev.status === 'ok' || prev.status === 'none' ? { status: prev.status } : undefined;
  } catch {
    return undefined;
  }
}

/** What the reference holds of a genus, for reading whether an article is about it. */
export type GenusKnown = { family?: string | null; epithets: ReadonlySet<string> };
/** Where a genus's article may stand: under its name, or, where that name is better known for something else, with "(plant)" or "(genus)" after it. */
export const genusTitles = (g: string): string[] => [g, `${g} (plant)`, `${g} (genus)`];
/** A genus asked under all three titles with no article about it: the record says so, and is settled. */
export const NO_GENUS_ARTICLE = 'no article that opens on the plant genus under its name, with "(plant)" or with "(genus)"'; // round 400's words: a "no article" of round 399's reader, which stopped at a note on another use of the name, is asked once more

/**
 * Before asking: a settled record is passed by unless `--force`. Round 399: a quotation that is not about the plant genus
 * (Dracula's was the novel's) is asked again, and so is a "no article" from before the two other titles were asked.
 */
export function genusPassedBy(prev: string | undefined, force: boolean, known?: GenusKnown): boolean {
  const s = settledGenus(prev);
  if (force || !s) return false;
  if (!known) return true;
  const r = JSON.parse(prev!) as GenusRecord;
  if (s.status === 'ok' && r.summary?.text.trimEnd().endsWith('…') && r.at < CUTS_READ) return false;
  // A last sentence that announces a list by "including these", kept by round 401's reader (Drymaria), is read once more (round 402).
  if (s.status === 'ok' && /\bincluding these\b[^.]*\.$/u.test(r.summary?.text ?? '')) return false;
  return s.status === 'none' ? r.detail === NO_GENUS_ARTICLE : !!r.summary && aboutGenus(r.summary.text, r.genus, known.family, known.epithets);
}

/**
 * Quotations that end in "…" are read once more (round 401; the reviewer's reply 104): 107 were read on 8 November by a reader
 * that stopped at a line break ("… endemic to Southern Africa" / "(Mozambique, …)"), and most of the rest ended on a list's
 * heading. One that still ends so, read after this hour, is as its article gives it.
 */
const CUTS_READ = '2026-12-25T12:20';
/** How many genera one request asks for: three titles each, of the twenty a request may name (`LEAD_TITLES`). */
export const GENERA_PER_ASK = Math.floor(LEAD_TITLES / 3);
/** Each genus's article, by its name; one request for up to `GENERA_PER_ASK` of them. One that does not answer is that answer for each. */
export async function genusLeads(f: JsonFetcher, genera: ReadonlyArray<{ g: string; known: GenusKnown }>): Promise<Map<string, SourceResult<Lead>>> {
  const r = await readLeads(f, genera.flatMap((x) => genusTitles(x.g)));
  return new Map(genera.map(({ g, known }) => [g, r.status === 'ok' ? leadOf(g, known, r.data) : r]));
}

/** The first of `genusTitles` whose own words are about the genus (`aboutGenus`). */
function leadOf(g: string, known: GenusKnown, answers: ReadonlyMap<string, WikiLead>): SourceResult<Lead> {
  for (const t of genusTitles(g)) {
    const l = answers.get(t);
    if (!l) return { status: 'error', detail: `wikipedia: no answer for ${t}` };
    if (l.status !== 'ok' || !l.text || l.disambiguation) continue;
    const kept = sentenceCut(upToSentence(l.text, SUMMARY_MAX));
    if (!aboutGenus(kept.text, g, known.family, known.epithets)) continue;
    return { status: 'ok', data: { text: kept.text, ...(l.text.trim().length > SUMMARY_MAX || kept.cut ? { cut: true as const } : {}), url: articleUrl(l.title), title: l.title, ...(l.revision ? { revision: l.revision } : {}), from: 'lead' } };
  }
  return { status: 'none', detail: NO_GENUS_ARTICLE };
}

/** After asking: the record to write, or none when an earlier settled record stands over an answer that is not Wikipedia's. */
export function genusAnswer(g: string, slug: string, prev: string | undefined, r: SourceResult<Lead>, now: Date): GenusStep {
  const at = now.toISOString();
  if (r.status === 'ok') return { outcome: 'ok', write: { genus: g, slug, status: 'ok', summary: { text: r.data.text, source: 'wikipedia', url: r.data.url, licence: 'CC BY-SA 4.0', title: r.data.title, ...(r.data.cut ? { cut: true as const } : {}), ...(r.data.revision ? { revision: r.data.revision, read: at.slice(0, 10) } : {}), from: r.data.from }, at } };
  if (r.status === 'none') return { outcome: 'none', write: { genus: g, slug, status: 'none', ...(r.detail ? { detail: r.detail } : {}), at } };
  if (settledGenus(prev)) return { outcome: 'refused', keptOnFailure: true };
  return { outcome: 'refused', write: { genus: g, slug, status: 'refused', detail: `${r.status}: ${r.detail}`, at } };
}
