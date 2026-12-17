/**
 * Round 311 (the owner's D52; the coordinator's conditions of 17 December): the day or days a species' habitat figures
 * were read, as the index holds them (`rd` on an index entry), so a list of many species can say the span of days its
 * rows were read without reading a dossier a row.
 *
 * One definition (C1): `rd` is the days of the line the species' own pages draw, `sourceLineOf(sixPropsOf(d).src)`, over
 * `upstream['climate'].at` and `upstream['climate.extremes'].at`. Where the line's sources were read on one day it is one
 * number; where they differ, the pair [earliest, latest], so a span is never narrower than a row's own days.
 *
 * The numbers are days since 1 January 2026 (`RD_EPOCH`), not since 1970: three digits a row, not five. The epoch is a
 * constant, not a figure of the index, so each product that carries `rd` reads on its own (an entries file, a rows file,
 * a card), with nothing else to fetch. A day before it is a negative number, read the same way.
 *
 * A page with no ok habitat climate has no `rd` and is in no span (C2). A list whose shown rows include one with a habitat
 * climate and no `rd` (an index written before this round) is "not held": its line says so and gives no span (C4).
 */
import { sourceLineOf, type SourceSrc } from '../core/source-days';
import { sixPropsOf } from '../ui/ref/six-props';
import type { Dossier } from './schema';

/** Days since 1970 of 1 January 2026. */
export const RD_EPOCH = 20_454;
export type Rd = number | [number, number];

const DAY_MS = 86_400_000;
const dayNo = (iso: string) => Math.round(Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) / DAY_MS) - RD_EPOCH;
/** An `rd` number as an ISO day. */
export const rdIso = (n: number) => new Date((n + RD_EPOCH) * DAY_MS).toISOString().slice(0, 10);

/** The entry's `rd`, from the species' own source line; none without a climate or a day. */
export function rdOf(d: Pick<Dossier, 'climate' | 'upstream'>): Rd | undefined {
  return rdOfSrc(sixPropsOf(d)?.src);
}

/** The same from the line's fields alone: a species' sheet's `src` (round 309), for the lists of a reader's own plants. */
export function rdOfSrc(src: SourceSrc | null | undefined): Rd | undefined {
  const l = sourceLineOf(src);
  const days = (l?.parts ?? []).flatMap((p) => (p.day ? [dayNo(p.day)] : [])).filter((n) => Number.isFinite(n));
  if (!days.length) return undefined;
  const lo = Math.min(...days), hi = Math.max(...days);
  return lo === hi ? lo : [lo, hi];
}

/**
 * The one reader of an `rd` (the coordinator's condition 2): its first and last day, ISO. Every product's `rd` (an
 * entries file, a rows file, a card, a show block, the browse table through `readRowAt`) is decoded here and nowhere else.
 */
export const rdDays = (rd: Rd): ReadSpan => (Array.isArray(rd) ? { from: rdIso(rd[0]), to: rdIso(rd[1]) } : { from: rdIso(rd), to: rdIso(rd) });

/** The index step's check (condition 1): the keys of entries with a habitat climate and no `rd`. Any is a fault: the step writes nothing. */
export const rdFaults = (index: Iterable<{ key: string; climate?: string; rd?: unknown }>): string[] =>
  [...index].flatMap((e) => (e.climate === 'ok' && !isRd(e.rd) ? [e.key] : []));
const isRd = (x: unknown): x is Rd => typeof x === 'number' || (Array.isArray(x) && x.length === 2 && x.every((n) => typeof n === 'number'));

export type ReadSpan = { from: string; to: string };
/**
 * The span of the rows' days read. `any`: a row has a habitat climate (else the list draws no line); `held`: every such
 * row carries `rd` (else the line says the day is not held, and `span` is null).
 */
export function spanOf(rows: Iterable<{ climate?: string; rd?: unknown }>): { any: boolean; held: boolean; span: ReadSpan | null } {
  let any = false, held = true, lo = '9999', hi = '';
  for (const r of rows) {
    if (r.climate !== 'ok') continue;
    any = true;
    if (!isRd(r.rd)) { held = false; continue; }
    const d = rdDays(r.rd);
    if (d.from < lo) lo = d.from;
    if (d.to > hi) hi = d.to;
  }
  // A list with one row not held says the interim form for every row, never a span that leaves that row out.
  return { any, held: any && held, span: any && held && hi ? { from: lo, to: hi } : null };
}

/** A span over many spans (a whole list's, from its parts'); null where any part is not held. */
export function joinSpans(spans: ReadonlyArray<ReadSpan | null | undefined>): ReadSpan | null {
  if (!spans.length || spans.some((s) => !s)) return null;
  const s = spans as ReadSpan[];
  return { from: s.map((x) => x.from).sort()[0], to: s.map((x) => x.to).sort().at(-1)! };
}

/**
 * A reader's plant list read from the species' sheets (Today, Frost, labels): a sheet as the row `spanOf` reads, its `rd`
 * from its `src` (round 309), so the list says the span of its species' days read. A sheet written before its `src` is
 * "not held".
 */
export const sheetReadRow = (sh: { climate: { status: string }; src?: SourceSrc | null } | null | undefined): { climate?: string; rd?: Rd } =>
  sh ? { climate: sh.climate.status, ...(rdOfSrc(sh.src) !== undefined ? { rd: rdOfSrc(sh.src) } : {}) } : {};
