/**
 * What a species page says beside its map where its points are rounded. Apart from the rounding itself (`cites-points.ts`) since round 433:
 * that reads a list kept for the server alone, and this is in the page's script.
 */
type CitesLike = { status?: string; appendix?: string; detail?: string; atLeast?: boolean; scoped?: string } | null | undefined;

/** Why a page's points are rounded, as it says beside its map (the reviewer's reply 94, 2; the few places' words, replies 120 and 123). */
export function roundedWords(r: { deg: number; appendix?: string; few?: true; scoped?: true; taken?: string }, c: CitesLike): string {
  if (r.few) return `This reference holds few wild places for this plant, so the points and the marker are shown rounded to ${r.deg}° (about 10\u00a0km), here and in this page's own data file.`;
  if (r.taken) return `The points and the marker are shown rounded to ${r.deg}° (about 10\u00a0km), here and in this page's own data file, because the plant is known to be taken illegally from the wild (${r.taken}).`;
  if (r.scoped) return `The points and the marker are shown rounded to ${r.deg}° (about 10\u00a0km), here and in this page's own data file. CITES lists ${c?.scoped ?? 'some populations of its genus'}, and it is not settled that no record of this plant stands there.`;
  if (r.appendix) return `The points and the marker are shown rounded to ${r.deg}° (about 10\u00a0km), here and in the published file, because CITES lists ${c?.status === 'ok' ? 'this plant' : 'a subspecies or variety of this plant'} in Appendix ${r.appendix}${c?.status === 'ok' && c.atLeast && c.appendix === r.appendix ? ' at least' : ''}.`;
  const genus = /^CITES lists the succulent species of (\S+) \(/.exec(c?.detail ?? '')?.[1], so = `is not decided here, so its points are rounded to ${r.deg}°.`;
  // A page stored before the family's listing was read for it (Pelecyphora, `cites.ts` 4) is listed, by an Appendix it does not say.
  if (/ by its own reference's genus; /.test(c?.detail ?? '')) return `How CITES lists this plant ${so}`;
  return genus ? `CITES lists the succulent species of ${genus}. Whether this is one ${so}` : `Whether CITES lists this plant ${so}`;
}

/** Whether the page has a point or a marker its rounding shows on: with none, the sentence would speak of what is not there (round 422). */
export const roundedSeen = (d: { occurrences?: { pointsRounded?: unknown; open?: readonly unknown[] }; centroid?: unknown }): boolean => !!d.occurrences?.pointsRounded && !!(d.occurrences.open?.length || d.centroid);
