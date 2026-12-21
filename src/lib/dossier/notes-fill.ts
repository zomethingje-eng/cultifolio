/**
 * Round 349: `--fill notes-left-out` (D165; `notes-left-out.ts`), as round 283's fill: each page derived again as the dry
 * run derives it (offline, from the download, the climate grid and the POWER cache, sending nothing), and only the parts
 * that rest on the page's records written back, onto the page as it is on disk.
 *
 * A page is written only where the derivation is the page's. Where the notes file takes no record from it, the derivation
 * with the file must give the page's records, marker and climate, and the page takes only the clause that says so. Where
 * the file takes records, the page is derived again without the file, and that derivation must give the page's records,
 * marker and climate; then the page takes the records, the marker, the climate (its ecoregion tally with it) and the
 * clause of the derivation with the file, and its hardiness and Köppen figures are worked out again from that climate.
 * Anywhere else (the download has moved on, a POWER cell is not cached) the page is left as it is, counted by why.
 *
 * Reply 64: a page the dry run could not read offline (the download leaves it to GBIF's search, and no answer is kept)
 * keeps its records, marker and climate, which no notes rule has checked, and says so: its occurrence record takes
 * "its records from GBIF's search not checked for such notes", or, where it also holds records from the download (none of
 * them checked either, as the page was not derived), "its records not checked for such notes". The first build that reads
 * its records replaces the whole record.
 */
import type { Dossier } from './schema';
import { deriveFigures } from './habitat-figures';
import { notesLeftOut, NOT_CHECKED_ALL, NOT_CHECKED_SEARCH } from './notes-left-out';
import { carriedParts } from './schema';

export type NotesFillWhy = 'written' | 'said' | 'not checked' | 'recounted' | 'unchanged' | 'not derived' | 'records differ' | 'marker differs' | 'climate differs';

/** The reasons a page is left as it is, in the order the fill's line gives them. */
export const NOTES_FILL_LEFT: readonly NotesFillWhy[] = ['not derived', 'records differ', 'marker differs', 'climate differs'];

type Page = Pick<Dossier, 'occurrences' | 'centroid' | 'climate' | 'upstream'> & { hardiness?: Dossier['hardiness']; koppen?: Dossier['koppen'] };

const json = (v: unknown) => JSON.stringify(v ?? null);

/** Why `d` is not `prev` in what rests on the records, or null where it is. */
export function sameRecords(prev: Page, d: Page): Exclude<NotesFillWhy, 'written' | 'said' | 'not checked' | 'recounted' | 'unchanged' | 'not derived'> | null {
  const a = prev.occurrences, b = d.occurrences;
  if (a.nOpenInRange !== b.nOpenInRange || a.nRestrictedInRange !== b.nRestrictedInRange || a.nOutsideRange !== b.nOutsideRange || a.nVague !== b.nVague || json(a.admitted) !== json(b.admitted) || json(a.open) !== json(b.open)) return 'records differ';
  if (json(prev.centroid && [prev.centroid.lat, prev.centroid.lon, prev.centroid.n]) !== json(d.centroid && [d.centroid.lat, d.centroid.lon, d.centroid.n])) return 'marker differs';
  const p = prev.climate, c = d.climate;
  if (p.status !== c.status) return 'climate differs';
  if (p.status === 'ok' && c.status === 'ok' && (p.cells !== c.cells || p.records !== c.records || p.cell !== c.cell || json(p.months) !== json(c.months))) return 'climate differs';
  return null;
}

/**
 * The page with the rule's parts, or why it is left: `prev` is the page on disk, `withNotes` the page derived with the
 * notes file, `withoutNotes` the same derived without it (given only where the file took a record).
 */
export function notesFillOf<D extends Page>(prev: D, withNotes: Page, withoutNotes?: Page): { why: NotesFillWhy; page?: D } {
  // Reply 64: the occurrence source not read offline (GBIF's search, no answer kept; the offline fetcher sends nothing, so
  // whatever status it gives): the page keeps records no notes rule checked, and says so. With or without a derivation
  // without the file: a species the search download asked is derived twice, and neither derivation reads its records
  // offline (the trial of 20 December left 21,995 such pages saying nothing while the test asked for no second one).
  // Read is "ok" and not carried: a build that cannot read a page's records carries its records and their row from the
  // build before as one snapshot (`carriesCore`), status "ok" and all, its detail "carried from build of …; this build:
  // gbif.occurrences skipped (not asked: offline …)"; the live fill of 21 December left the 21,995 again on that.
  const got = withNotes.upstream['gbif.occurrences'];
  const read = got?.status === 'ok' && !carriedParts(got.detail);
  const row = prev.upstream['gbif.occurrences'];
  if (!read && row?.status === 'ok') {
    const said = (row.detail ?? '').split('; ');
    if (said.includes(NOT_CHECKED_SEARCH) || said.includes(NOT_CHECKED_ALL)) return { why: 'unchanged' };
    const clause = /GBIF occurrence download/.test(row.detail ?? '') ? NOT_CHECKED_ALL : NOT_CHECKED_SEARCH;
    return { why: 'not checked', page: { ...prev, upstream: { ...prev.upstream, 'gbif.occurrences': { ...row, detail: [row.detail, clause].filter(Boolean).join('; ') } } } };
  }
  if (withNotes.upstream['gbif.occurrences']?.status !== 'ok' || (withoutNotes && withoutNotes.upstream['gbif.occurrences']?.status !== 'ok')) return { why: 'not derived' };
  const clause = withNotes.upstream['gbif.occurrences']?.detail;
  const taken = notesLeftOut(clause);
  if (taken == null && !/from GBIF's search not checked for such notes/.test(clause ?? '')) return { why: 'not derived' };
  // A page this fill has written already: the derivation with the file is the page, clause and all (a second run writes nothing).
  const row0 = prev.upstream['gbif.occurrences'];
  if (row0?.detail === clause && !sameRecords(prev, withNotes)) return { why: 'unchanged' };
  // Reply 66 (round 349c): a page this rule wrote before, its records the derivation's, takes the clause as now counted
  // (in the page's units), and a climate not shown its reason; nothing else.
  if (notesLeftOut(row0?.detail) != null && !sameRecords(prev, withNotes)) {
    const page: D = { ...prev, upstream: { ...prev.upstream, 'gbif.occurrences': { ...row0!, detail: clause }, ...(prev.upstream.climate && withNotes.upstream.climate ? { climate: { ...prev.upstream.climate, detail: withNotes.upstream.climate.detail } } : {}) } };
    if (prev.climate.status !== 'ok' && 'detail' in withNotes.climate) page.climate = { ...prev.climate, detail: withNotes.climate.detail } as D['climate'];
    return { why: 'recounted', page };
  }
  const differs = sameRecords(prev, withoutNotes ?? withNotes);
  if (differs) return { why: differs };
  const said = { ...prev.upstream, 'gbif.occurrences': { ...row0!, detail: clause } };
  if (!withoutNotes) return { why: 'said', page: { ...prev, upstream: said } };
  const page: D = { ...prev, occurrences: withNotes.occurrences, climate: withNotes.climate, upstream: { ...said, ...(prev.upstream.climate && withNotes.upstream.climate ? { climate: { ...prev.upstream.climate, detail: withNotes.upstream.climate.detail } } : {}) } };
  if (withNotes.centroid) page.centroid = withNotes.centroid; else delete page.centroid;
  deriveFigures(page);
  return { why: 'written', page };
}

export type NotesFillCounts = Record<NotesFillWhy, number> & { read: number };
export const notesFillCounts = (): NotesFillCounts => ({ read: 0, written: 0, said: 0, 'not checked': 0, recounted: 0, unchanged: 0, 'not derived': 0, 'records differ': 0, 'marker differs': 0, 'climate differs': 0 });

/**
 * `--fill notes-not-checked` (round 349, the live fill of 21 December): the not-checked clause from the page file alone,
 * for the pages the derived fill left "not derived" because the offline build carried their records as one snapshot.
 * The derived path gives such a page `notesFillOf(prev, <prev with its occurrence row carried>)`, which reads only the
 * page's own row; this gives the same with a row marked carried here, so the page written is byte for byte the derived
 * path's (r349a holds both on a live page's row). It does not know whether the offline build could have read the records:
 * the key file says which pages (those the derived fill left), and a page whose row is not "ok", or already says notes, is
 * left and counted.
 */
export const CARRIED_HERE = 'carried from build of ? as one snapshot; this build: gbif.occurrences skipped (the page file alone)';
export function notesNotCheckedOf<D extends Page>(prev: D): { why: NotesFillWhy; page?: D } {
  const row = prev.upstream['gbif.occurrences'];
  if (row?.status !== 'ok') return { why: 'not derived' };
  if (notesLeftOut(row.detail) != null || /no record's notes say/.test(row.detail ?? '')) return { why: 'unchanged' };
  const carried = { ...prev, upstream: { ...prev.upstream, 'gbif.occurrences': { ...row, detail: CARRIED_HERE } } } as Page;
  return notesFillOf(prev, carried);
}

/** The fill's last line. */
export function notesFillLine(c: NotesFillCounts, sha256: string): string {
  const left = NOTES_FILL_LEFT.filter((w) => c[w]).map((w) => `${c[w]} ${w}`);
  return `--fill notes-left-out (sha256 ${sha256}): ${c.read} pages read, ${c.written} written with records left out, ${c.said} with the clause alone, ${c['not checked']} not derived offline and said not checked, ${c.recounted} recounted in the page's units, ${c.unchanged} already holding it; left as they are: ${left.length ? left.join(', ') : 'none'}.`;
}
