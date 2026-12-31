/**
 * Round 269 (UX-5 4.1, point 1; amendment 7): the identity line under a species' common names, drawn from the page's own
 * record (the page's data, so a page reached inside the app says what its record says).
 *
 *   A “subshrub”, in Kew’s words · native to Angola and Namibia
 *   An “annual”, in Kew’s words · native to Chile, Peru and 3 more
 *   A “shrub” · native to “SE. U.S.A. to N. Florida”, in Kew’s words
 *   A “tree”, in Kew’s words · Peru (as a cultigen)
 *   Native to Angola and Namibia
 *
 * The life form is quoted because it is Kew's own term (WCVP's `lifeform_description`); "An" before a vowel. The regions
 * are the record's native regions as the page names them. Of more than three, the first two said nothing of the range
 * ("Myanmar, Florida and 28 more" of an American shrub; round 405): there Kew's own words for it are quoted, and where
 * they do not fit the regions are counted. A cultigen (Kew's area text,
 * `$core/cultigen`) takes the page's own words for its region of origin, never "native to". No native region: no line
 * (a life form alone is in "What it is").
 */
import { asCultigenWords, cultigenOf } from '$core/cultigen';
import { esc } from './server-markup';

export type IdentityInput = {
  /** Kew's life form, as WCVP gives it. */
  lifeform: string | null | undefined;
  /** The native regions, as the page names them (`unitName`). */
  native: readonly string[];
  /** Kew's area text where it lists the plant only as a cultigen or an artificial hybrid (`cultigenOf`). */
  cultigen?: string | undefined;
  /** Kew's own words for the range (WCVP's `geographic_area`), whole. */
  area?: string | null | undefined;
};

/** The longest of Kew's words quoted in the line and in a search engine's description; 97 in 100 fit. Never cut. */
export const AREA_MAX = 60;

/**
 * Regions of the scheme that hold islands far apart under one of their names, where Kew's words say which (round 457): "Norfolk Is." holds
 * Lord Howe Island too, 900 km off, and Howea forsteriana read "native to Norfolk Is." over a quotation that says Lord Howe Island.
 */
const HOLDS_OTHERS: ReadonlySet<string> = new Set(['Norfolk Is.']);
const namesOther = (native: readonly string[]): boolean => native.length === 1 && HOLDS_OTHERS.has(native[0]);

/** Kew's words for a range of more than three regions, quoted, or null: too long, in doubt ("Martinique ?"), or not needed. */
export function areaQuoted(native: readonly string[], area: string | null | undefined, max = AREA_MAX): string | null {
  const a = area?.trim().replace(/\s+/g, ' ');
  return (native.length > 3 || namesOther(native)) && a && a.length <= max && !a.includes('?') ? `“${a}”` : null;
}

/** "Angola and Namibia"; "Chile, Peru and Bolivia"; "30 regions". */
export function regionsShort(native: readonly string[]): string {
  if (native.length > 3) return `${native.length} regions`;
  return native.length < 3 ? native.join(' and ') : `${native[0]}, ${native[1]} and ${native[2]}`;
}

/** The line's parts as plain words: the life form's part (null without one) and the regions' part. Null: no line. */
export function identityParts(i: IdentityInput): { form: string | null; where: string } | null {
  if (!i.native.length) return null;
  const lf = i.lifeform?.trim().replace(/\s+/g, ' ') || null;
  const regions = regionsShort(i.native);
  const quoted = i.cultigen ? null : areaQuoted(i.native, i.area);
  const form = lf ? `${/^[aeiou]/i.test(lf) ? 'An' : 'A'} “${lf}”${quoted ? '' : ', in Kew’s words'}` : null;
  const where = i.cultigen ? `${regions}${asCultigenWords(i.cultigen)}` : `${form ? 'native' : 'Native'} to ${quoted ? `${quoted}, in Kew’s words` : regions}`;
  return { form, where };
}

/** The line as plain text, as a reader hears it. */
export const identityText = (i: IdentityInput): string | null => {
  const p = identityParts(i);
  return p ? [p.form, p.where].filter(Boolean).join(' · ') : null;
};

/** The line as the page's markup, every word escaped; null draws nothing. */
export function identityHtml(i: IdentityInput): string | null {
  const p = identityParts(i);
  if (!p) return null;
  return `<p class="ident" id="identity-line">${p.form ? `${esc(p.form)}<span class="isep"> · </span>` : ''}${esc(p.where)}</p>`;
}

/**
 * The range as a species page says it, made by the page's server (round 405): the line under the names; the regions named up
 * to three, else counted, for the lines beside which Kew's words stand; and, for "Habitat in brief", Kew's words whole.
 */
export function rangeSaid(native: readonly string[], kew: { lifeform?: string | null; area?: string | null } | null | undefined): { identity: string | null; places: string; brief: string[] } {
  const cultigen = cultigenOf(kew?.area), said = namesOther(native) && !cultigen ? areaQuoted(native, kew?.area) : null, places = said ?? regionsShort(native);
  return { identity: identityHtml({ lifeform: kew?.lifeform, native, cultigen, area: kew?.area }), places, brief: native.length > 3 || said ? [(cultigen ? null : areaQuoted(native, kew?.area, 200)) ?? places] : [...native] };
}
