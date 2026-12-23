/**
 * Every photograph address a page or an index row can ask for, so the copy step (round 109, scripts/img-copy.ts) copies
 * each before the pages ask img.cultifolio.com for it (round 111). Built from the very functions the pages call, at the
 * sizes each place asks:
 *
 * - the species page (src/routes/species/[slug]/+page.svelte, src/lib/ui/Photos.svelte): every photograph shown
 *   (`showable`) at its kept thumbnail (the gallery) and `photoAt(thumb, 'small')` (the strip); the lead (`heroOf`) at
 *   `photoOf(lead, 'medium' | 'large')` and each address of `srcsetOf(shownAt(lead), ['medium', 'large'])`; compare's
 *   lead at its thumbnail;
 *   Round 381: a photograph opened in place (src/lib/ui/ref/PhotoSheet.svelte) asks the lead's same srcset, and any other at
 *   its kept thumbnail;
 * - an index row (the front page, browse, genus, family and region pages, the plant pages, the lead figure): its thumb as
 *   kept, and `photoAt(thumb, 'square' | 'small' | 'medium')`.
 *
 * A new place that shows a photograph at another size adds it here: r109a counts the calls in src/ and fails on one more.
 * `dossier` is the page as the site reads it (`parseDossier`, with the index's held names), not the file on disk.
 */
import type { Dossier } from '$dossier/schema';
import { photoAt, photoOf, shownAt, srcsetOf, type PhotoSize } from '$dossier/photo-size';
import { heroOf } from '$dossier/dedupe';
import { showable } from '$lib/ui/ref/photos';

const ROW_SIZES: PhotoSize[] = ['square', 'small', 'medium'];

/** The addresses of a srcset, without their widths. */
const srcsetUrls = (s: string | undefined): string[] => (s ? s.split(', ').map((x) => x.replace(/ \d+w$/, '')) : []);

/** Every address the page of this dossier can ask for, each once. */
export function pageWanted(d: Pick<Dossier, 'photos'>): string[] {
  const photos = d.photos.filter(showable);
  const out = new Set<string>();
  for (const p of photos) {
    if (!p.thumb) continue;
    out.add(p.thumb);
    out.add(photoAt(p.thumb, 'small'));
  }
  const hero = heroOf(photos);
  if (hero) {
    out.add(photoOf(hero, 'medium'));
    out.add(photoOf(hero, 'large'));
    for (const u of srcsetUrls(srcsetOf(shownAt(hero), ['medium', 'large']))) out.add(u);
    out.add(hero.thumb ?? hero.url);
  }
  return [...out];
}

/**
 * Round 164: the lead's sizes a desktop can take, those made again at quality 80 (`leadKey`): its large size, and each
 * address of its srcset wider than the phone's 500 px. One function for the page (which asks them) and the copy step (which
 * makes them), so the two never disagree on which a page asks.
 */
export function leadBig(hero: Parameters<typeof shownAt>[0] & Parameters<typeof photoOf>[0]): string[] {
  const out = new Set<string>([photoOf(hero, 'large')]);
  const s = srcsetOf(shownAt(hero), ['medium', 'large']);
  for (const x of s ? s.split(', ') : []) { const m = /^(\S+) (\d+)w$/.exec(x); if (m && Number(m[2]) > 500) out.add(m[1]); }
  return [...out];
}

/**
 * Round 239 (REVIEW-2's 86): the lead's sizes its srcset asks at quality 80: the large sizes (`leadBig`), and its 500 px
 * size too once the phone's are made (`LEAD_PHONE_Q80`), the same path the phone's source asks (`phoneWanted`).
 */
export function leadQ80(hero: Parameters<typeof leadBig>[0], phone: boolean): string[] {
  return [...leadBig(hero), ...(phone ? [photoOf(hero, 'medium')] : [])];
}

/** The lead's large sizes of a page (`leadBig`), or none where it has no lead. */
export function leadWanted(d: Pick<Dossier, 'photos'>): string[] {
  const hero = heroOf(d.photos.filter(showable));
  return hero ? leadBig(hero) : [];
}

/**
 * Round 206 (the review hand-off's 78.1): the 500 px sizes asked where a phone, or a slot of that size, shows a lead: the
 * species page's phone source and its preload (`photoOf(lead, 'medium')`), Compare's heroes (the lead's thumbnail), the
 * front page's lead figure (`photoAt(thumb, 'medium')`). Made again at quality 80 by the step that makes the lead's large
 * sizes (scripts/img-lead.ts), and asked by the pages through `phoneImgUrl` (src/lib/core/img.ts) once they are all made.
 * One function for the pages' addresses and the copy step, so the two never disagree on which a page asks.
 */
export function phoneWanted(d: Pick<Dossier, 'photos'>): string[] {
  const hero = heroOf(d.photos.filter(showable));
  if (!hero) return [];
  return [...new Set([photoOf(hero, 'medium'), hero.thumb ?? hero.url, ...(hero.thumb ? [rowMedium(hero.thumb)] : [])])];
}

/** Round 206: an index row's thumbnail and its 500 px size, as a plant page's species photograph and the front page's lead figure ask them, at quality 80 (`phoneWanted`). */
export function rowPhone(e: { thumb?: string | null }): string[] {
  return e.thumb ? [...new Set([e.thumb, rowMedium(e.thumb)])] : [];
}

/** A row's thumbnail at 500 px, as the front page's lead figure asks it. */
const rowMedium = (thumb: string): string => photoAt(thumb, 'medium');

/** Every address an index row's thumbnail is asked at. */
export function rowWanted(e: { thumb?: string | null }): string[] {
  if (!e.thumb) return [];
  return [...new Set([e.thumb, ...ROW_SIZES.map((s) => photoAt(e.thumb!, s))])];
}
