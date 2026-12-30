/**
 * The day the list's second rule brought its first species (round 353; `scripts/species-added.txt`), or null while it has
 * brought none: /about/how then says the list as it is, growing by the first queue alone. tests/unit/r353a holds it to the
 * additions, so the first day's species and this line go out together.
 */
export const SECOND_SINCE: string | null = '2026-12-30';
/** A day in words, as /about/how writes its others ("19 October 2026"). */
export const dayInWords = (iso: string): string => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
