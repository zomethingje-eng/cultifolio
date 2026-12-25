/**
 * What a rebuild lost that the build before it had (round sixty-seven; triage-66 N4, S-B4, S-B5): a species whose
 * photographs dropped to none, or a source (or the climate) that turned refused. An offline re-derivation left 120
 * species with no photograph and 44 with a refusal that never happened, and nothing said so; the builder and the index
 * audit now fail on either. Pure, so both read one rule.
 *
 * Round sixty-nine (triage-68 M9, S-A2) added what the rule did not see: Bisnaga glaucescens lost its Wikidata item, its
 * POWO, IPNI and WFO links and its Wikipedia summary in one run, and nothing was flagged. Now also:
 *   - an identifier, the summary or the native range lost, or the range no longer verified;
 *   - Wikidata, Wikipedia, iNaturalist's taxon or WCVP's range answering ok before and nothing (or two answers) now;
 *   - photographs falling by more than half;
 *   - the previous build's identifiers kept for a second build in a row (Wikidata lagged twice).
 * Round seventy's second pass (triage-69 B6, R47-5): a Wikidata item that changed, and an IPNI identifier that newly
 * disagrees with the POWO one.
 * Round 397: the count of a key's records in GBIF's download (`occurrences.sample`), where the page still reads as many of
 * them as a build reads of one key and nothing on it says of how many. 7,677 pages lost it on 24 December and no build said so.
 */
import type { PageId } from '../core/page-id';
import { shownPhotos, kindNamesOf, type HeldNames } from './photo-kind';

type Row = { status?: string; detail?: string } | undefined;
export interface Dossierish {
  key?: PageId;
  name?: { scientific: string; synonyms?: string[]; kew?: { synonyms?: string[]; acceptedElsewhere?: string[] } };
  photos?: unknown[];
  climate?: { status?: string };
  upstream?: Record<string, Row>;
  ids?: Record<string, unknown>;
  summary?: unknown;
  distribution?: { native?: unknown[]; verified?: boolean };
  occurrences?: { sample?: { cap: number; keys: ReadonlyArray<{ key: number; n: number }> } };
}
const refusedish = (s?: string) => s === 'refused' || s === 'error';
/** The identifiers whose loss is flagged: every link the page gives besides GBIF's own. */
const IDS = ['wikidata', 'powo', 'ipni', 'wfo', 'inat', 'wikipedia'] as const;
/** The sources whose "ok" turning to nothing is flagged: each carries what the page links or quotes. */
const SETTLED = ['wikidata', 'wikipedia', 'inat.taxon', 'wcvp.distribution'] as const;
/** A Wikidata row that kept the previous build's identifiers, in round sixty-eight's words or sixty-nine's. */
export const keptIds = (u: Row) => !!u && u.status !== 'ok' && /identifiers of the build of .* are kept|identifiers of an earlier build, of a day not known, are kept|previous build's identifiers are kept/.test(u.detail ?? '');

function photoDrops(had: number, has: number): string[] {
  if (had > 0 && has === 0) return [`photographs dropped to none (${had} before)`];
  return has * 2 < had ? [`photographs fell by more than half (${had} before, ${has} now)`] : [];
}

/**
 * An IPNI identifier that is not the number in the POWO identifier, which is an IPNI address too (round seventy, second
 * pass; triage-69 B6, R47-5): one of them is another name's, as on Convolvulus cneorum (IPNI 266048-1, Spruner ex Nyman's;
 * POWO 266046-1, Linnaeus's). Null when they agree or either is missing.
 */
export function ipniPowoDisagree(ids?: Record<string, unknown>): string | null {
  const ipni = typeof ids?.ipni === 'string' ? ids.ipni : undefined;
  const powo = typeof ids?.powo === 'string' ? /names:([\w-]+)$/.exec(ids.powo)?.[1] : undefined;
  if (!ipni || !powo || ipni === powo) return null;
  // A POWO number of Kew's own ("-4") is a name IPNI holds no record of (round eighty-five, H): any IPNI beside it is
  // another name's record, never this one's (Drimia densiflora's 77188032-1 is its basionym Austronea densiflora's).
  return /-4$/.test(powo) ? `IPNI ${ipni} is not POWO's ${powo}, Kew's own number for a name IPNI does not hold: another name's record` : `IPNI ${ipni} is not POWO's ${powo}`;
}

function lostParts(prev: Dossierish, next: Dossierish): string[] {
  const out: string[] = [];
  // An IPNI that was another name's record, beside Kew's own POWO number, is not lost when it goes (round eighty-five, H):
  // the page links Kew's IPNI record of its name or none, and its record says which number the item gave.
  const corrected = (k: string) => k === 'ipni' && /-4$/.test(String(prev.ids?.powo ?? '')) && prev.ids?.powo === next.ids?.powo && !!ipniPowoDisagree(prev.ids);
  for (const k of IDS) if (prev.ids?.[k] != null && next.ids?.[k] == null && !corrected(k)) out.push(`identifier ${k} lost (${String(prev.ids[k])} before)`);
  // A changed item is a changed set of identifiers, which the drops audit never read (R47-5: Prunus persica's item was
  // Amygdalus persica's, Oenothera fruticosa's Kneiffia fruticosa's).
  if (prev.ids?.wikidata != null && next.ids?.wikidata != null && prev.ids.wikidata !== next.ids.wikidata) out.push(`identifier wikidata changed (${String(prev.ids.wikidata)} before, ${String(next.ids.wikidata)} now)`);
  const disagree = ipniPowoDisagree(next.ids);
  if (disagree && disagree !== ipniPowoDisagree(prev.ids)) out.push(disagree);
  if (prev.summary && !next.summary) out.push('Wikipedia summary lost');
  const native = (d: Dossierish) => d.distribution?.native?.length ?? 0;
  if (native(prev) > 0 && native(next) === 0) out.push(`native range lost (${native(prev)} regions before)`);
  else if (prev.distribution?.verified === true && next.distribution?.verified !== true) out.push('native range no longer verified');
  return out;
}

/**
 * The photographs a page shows of a dossier, as the Worker reads it (round seventy-two): the stored count said Adenia
 * tisserantii "dropped to none (2 before)" when its two stored photographs were Coimbra herbarium sheets the page never
 * showed, and a page whose every shown photograph went while hidden ones stayed would not be flagged at all.
 */
const shownCount = (d: Dossierish, held?: HeldNames | null): number => {
  const ps = (d.photos ?? []) as Parameters<typeof shownPhotos>[0];
  return d.name ? shownPhotos(ps.filter((p) => p && typeof p.url === 'string'), kindNamesOf({ key: d.key, name: d.name }, held)).length : ps.length;
};

/**
 * Round 397: the counts lost with the page still reading a sample. `uncounted` is the build's own (`BuildResult.uncounted`):
 * the keys it read to the cap with no count to say. Said for a key the page had a count of, and for any where the page had
 * counts and has none now. A page that now reads fewer than the cap of a key lost nothing.
 */
function countDrops(prev: Dossierish, next: Dossierish, uncounted: readonly number[]): string[] {
  const had = prev.occurrences?.sample, has = next.occurrences?.sample;
  if (!had?.keys.length) return [];
  return uncounted.filter((k) => !has?.keys.some((x) => x.key === k)).flatMap((k) => {
    const n = had.keys.find((x) => x.key === k)?.n;
    return n != null || !has ? [`the count of GBIF's records under key ${k} lost (${n ?? had.keys.map((x) => `${x.n} under key ${x.key}`).join(', ')} before): the page read ${had.cap} of them and does not say of how many`] : [];
  });
}

/** The losses from `prev` to `next`, as lines to print; empty when nothing was lost. `held` is the reference's names, as the page reads them; `uncounted`, as `countDrops` reads it. */
export function dropsBetween(prev: Dossierish, next: Dossierish, held?: HeldNames | null, uncounted: readonly number[] = []): string[] {
  const out: string[] = [...photoDrops(shownCount(prev, held), shownCount(next, held)), ...lostParts(prev, next), ...countDrops(prev, next, uncounted)];
  if (refusedish(next.climate?.status) && !refusedish(prev.climate?.status)) out.push(`climate turned ${next.climate?.status} (${prev.climate?.status ?? 'none'} before)`);
  for (const [k, u] of Object.entries(next.upstream ?? {})) {
    if (k === 'climate') continue;
    const was = prev.upstream?.[k]?.status;
    if (refusedish(u?.status) && was && !refusedish(was)) out.push(`${k} turned ${u?.status} (${was} before)`);
  }
  for (const k of SETTLED) {
    const now = next.upstream?.[k];
    if (prev.upstream?.[k]?.status === 'ok' && (now?.status === 'none' || now?.status === 'ambiguous')) out.push(`${k} turned ${now.status} (ok before)${now.detail ? `: ${now.detail}` : ''}`);
  }
  if (keptIds(prev.upstream?.wikidata) && keptIds(next.upstream?.wikidata)) out.push('the identifiers of an earlier build kept for a second build in a row (Wikidata did not answer twice)');
  return out;
}

/** A page this build lost something on, held with the build before until the page is written whole (round eighty-seven). */
export interface PendingDrop { key: PageId; gbif?: number; name: string; prev: Dossierish; lines: string[]; /** Round 397: the keys read to the cap with no count, which the written page does not say. */ uncounted?: readonly number[] }

/** What a page just built lost (`dropsBetween`), kept to be read again as written; null where it lost nothing. */
export function pendingDropOf(prev: Dossierish, next: Dossierish & { key: PageId; name: { scientific: string } }, held?: HeldNames | null, uncounted?: readonly number[]): PendingDrop | null {
  const lines = dropsBetween(prev, next, held, uncounted), gbif = next.ids?.gbif as number | null | undefined;
  return lines.length ? { key: next.key, ...(gbif != null ? { gbif } : {}), name: next.name.scientific, prev, lines, ...(uncounted ? { uncounted } : {}) } : null;
}

/**
 * The losses read again on each page as written (round eighty-seven; the --keys stop of 8 November): a build compared the
 * page it derived with the build before, but Kew's names are read for the pages built only after every page is derived
 * (`--fill kew-names`, then the ids by the rule), and they give a renamed page back what GBIF's name did not: Delphinium ×
 * barlowii [k2759463] was said to have lost its IPNI identifier, while its written page holds 710426-1. `written` gives the
 * page as it is on disk now (null where it cannot be read: the build's own lines stand).
 */
export function dropsAsWritten(pending: readonly PendingDrop[], written: (p: PendingDrop) => Dossierish | null, held?: HeldNames | null): string[] {
  const out: string[] = [];
  for (const p of pending) {
    const w = written(p);
    for (const why of w ? dropsBetween(p.prev, w, held, p.uncounted) : p.lines) out.push(`${w?.name?.scientific ?? p.name} [${w?.key ?? p.key}]: ${why}`);
  }
  return out;
}

type IndexRow = { key: number; name: string; photos?: number; climate?: string; origin?: string[] };
/** The same rule over two indexes (photographs, climate and native range per entry, by key): what `audit-common-names --before` fails on. */
export function indexDrops(before: IndexRow[], after: IndexRow[]): string[] {
  const old = new Map(before.map((e) => [e.key, e]));
  const out: string[] = [];
  for (const e of after) {
    const b = old.get(e.key);
    if (!b) continue;
    for (const why of photoDrops(b.photos ?? 0, e.photos ?? 0)) out.push(`${e.name}: ${why}`);
    if (e.climate === 'refused' && b.climate !== 'refused') out.push(`${e.name}: climate turned refused (${b.climate ?? 'none'} before)`);
    if ((b.origin?.length ?? 0) > 0 && !(e.origin?.length ?? 0)) out.push(`${e.name}: native range lost (${b.origin!.length} regions before)`);
  }
  return out;
}
