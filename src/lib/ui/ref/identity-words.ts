/**
 * Round 269 (UX-5 4.1, point 1; amendment 7): the identity line under a species' common names, drawn from the page's own
 * record (the page's data, so a page reached inside the app says what its record says).
 *
 *   A “subshrub”, in Kew’s words · native to Angola and Namibia
 *   An “annual”, in Kew’s words · native to Chile, Peru and 3 more
 *   A “tree”, in Kew’s words · Peru (as a cultigen)
 *   Native to Angola and Namibia
 *
 * The life form is quoted because it is Kew's own term (WCVP's `lifeform_description`); "An" before a vowel. The regions
 * are the record's native regions as the page names them, the first two, then "and N more". A cultigen (Kew's area text,
 * `$core/cultigen`) takes the page's own words for its region of origin, never "native to". No native region: no line
 * (a life form alone is in "What it is").
 */
import { asCultigenWords } from '$core/cultigen';
import { esc } from './server-markup';

export type IdentityInput = {
  /** Kew's life form, as WCVP gives it. */
  lifeform: string | null | undefined;
  /** The native regions, as the page names them (`unitName`). */
  native: readonly string[];
  /** Kew's area text where it lists the plant only as a cultigen or an artificial hybrid (`cultigenOf`). */
  cultigen?: string | undefined;
};

/** "Angola and Namibia"; "Chile, Peru and 3 more". */
export function regionsShort(native: readonly string[]): string {
  if (native.length <= 2) return native.join(' and ');
  return `${native.slice(0, 2).join(', ')} and ${native.length - 2} more`;
}

/** The line's parts as plain words: the life form's part (null without one) and the regions' part. Null: no line. */
export function identityParts(i: IdentityInput): { form: string | null; where: string } | null {
  if (!i.native.length) return null;
  const lf = i.lifeform?.trim().replace(/\s+/g, ' ') || null;
  const regions = regionsShort(i.native);
  const form = lf ? `${/^[aeiou]/i.test(lf) ? 'An' : 'A'} “${lf}”, in Kew’s words` : null;
  const where = i.cultigen ? `${regions}${asCultigenWords(i.cultigen)}` : `${form ? 'native' : 'Native'} to ${regions}`;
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
