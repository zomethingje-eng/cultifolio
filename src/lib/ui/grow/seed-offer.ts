/**
 * Round 211 (the review hand-off's 85.7): "Seed I can offer", the plain list a donor sends a seed exchange. One line for
 * each plant with a "Set seed" line in the year chosen: the name, the grower's number, the year, and the origin as the
 * record states it. Seed set on a plant in cultivation is garden seed; the parent's provenance and field number say
 * where its line came from, and nothing more is claimed (rule 3). Where the parent was collected goes only when the
 * grower asks for it.
 */
import { accNo, PROV_LABEL, type Accession, type Provenance } from '$lib/db/types';
import { collectedAtOf } from '$core/collected-at';

export type OfferRow = { no: string; name: string; year: string; origin: string; fieldNumber: string | null; locality: string | null };

/** The years with a seed line on a growing plant, newest first. */
export function offerYears(plants: Accession[], lines: (acc: string) => ReadonlyArray<{ t: string; d: string }>): string[] {
  const ys = new Set<string>();
  for (const a of plants) if (a.status === 'growing') for (const e of lines(a.id)) if (e.t === 'seed' && /^\d{4}/.test(e.d)) ys.add(e.d.slice(0, 4));
  return [...ys].sort().reverse();
}

const originOf = (a: Accession) => {
  const p = (a.provenance ?? 'unknown') as Provenance;
  return p === 'unknown' ? 'garden seed; the parent\'s provenance not stated' : `garden seed; parent ${PROV_LABEL[p] ?? p}`;
};

/** The list for a year, by name then number. */
export function offerRows(plants: Accession[], lines: (acc: string) => ReadonlyArray<{ t: string; d: string }>, year: string, withLocality = false): OfferRow[] {
  return plants
    .filter((a) => a.status === 'growing' && lines(a.id).some((e) => e.t === 'seed' && e.d.startsWith(year)))
    .map((a) => ({ no: accNo(a), name: [a.taxonName, a.cultivar ? `'${a.cultivar}'` : null].filter(Boolean).join(' '), year, origin: originOf(a), fieldNumber: a.fieldNumber?.trim() || null, locality: withLocality ? collectedAtOf(a as unknown as Record<string, unknown>).locality : null }))
    .sort((x, y) => x.name.localeCompare(y.name) || x.no.localeCompare(y.no));
}

/** As plain text, one line a plant, for an email to the exchange. */
export const offerText = (rows: OfferRow[]): string =>
  rows.map((r) => [r.name, r.fieldNumber, r.origin, r.locality ? `collected at ${r.locality}` : null, `seed of ${r.year}`, `my number ${r.no}`].filter(Boolean).join(', ')).join('\n');

const cell = (v: string | null) => { const s = v ?? ''; const t = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
/** As a sheet: the same columns, a header first. */
export const offerCsv = (rows: OfferRow[], withLocality = false): string =>
  '﻿' + [['name', 'field number', 'origin', ...(withLocality ? ['locality'] : []), 'year', 'my number'], ...rows.map((r) => [r.name, r.fieldNumber, r.origin, ...(withLocality ? [r.locality] : []), r.year, r.no])].map((l) => l.map(cell).join(',')).join('\r\n');
