/**
 * Round 305 (the reviewer's reply 11, part 6): the wild photograph at the head of "What it grows on", drawn by the species
 * page's server as markup, so the page's script carries none of it (its first download is held to a ceiling).
 *
 * The photograph is one its source does not mark cultivated (`captive === false`, iNaturalist's mark; the caption says so
 * in the gallery's words, never "wild") and never the page's own lead, so the
 * section shows the plant where it grows and not the picture the reader has just seen. Ordered by heroOf's own rules. It
 * is asked at the gallery's `small` size, which the image host already keeps for every showable photograph of the page
 * (`pageWanted`); the larger copies are made for the lead alone. None wild, or none but the lead: no photograph, and the
 * section is drawn without one (its foot names it among the kinds not found, in lists.ts's words).
 *
 * The box is sized by the page's stylesheet (`.gphoto`), never by the image, so nothing moves as it arrives.
 */
import type { Dossier } from '$dossier/schema';
import { imgUrl } from '$core/img';
import { photoAt } from '$dossier/photo-size';
import { heroOf } from '$dossier/dedupe';
import { showable, markWords } from './photos';
import { creditParts } from './head';
import { esc } from './server-markup';

const VIA: Record<string, string> = { inat: 'iNaturalist', commons: 'Wikimedia Commons', gbif: 'GBIF', paper: 'a published paper' };

/** The photograph chosen, or null: a wild one that is not the page's lead. */
export function groundPhotoOf(d: Pick<Dossier, 'photos'>): Dossier['photos'][number] | null {
  const open = d.photos.filter(showable);
  const lead = heroOf(open);
  const wild = open.filter((p) => p.captive === false && p !== lead);
  return wild.length ? (heroOf(wild) ?? null) : null;
}

/** Its address: the gallery's `small` copy, kept for every showable photograph. */
export const groundPhotoSrc = (p: Dossier['photos'][number]): string => imgUrl(photoAt(p.thumb, 'small'));

/** The figure, every word escaped; '' with no photograph. */
export function groundPhotoHtml(d: Pick<Dossier, 'name' | 'photos'>): string {
  const p = groundPhotoOf(d);
  if (!p) return '';
  const cp = creditParts(p);
  const alt = `${d.name.scientific}${p.place ? `, ${p.place}` : ''}`;
  const mark = markWords(p);
  const via = VIA[p.src] ?? p.src;
  const href = p.page ?? p.url;
  const credit = `${esc(cp.whoAlone)}${cp.lic ? `, ${esc(cp.lic)}` : ''}, via ${href && /^https:\/\//.test(href) ? `<a class="hit" href="${esc(href)}" rel="noopener">${esc(via)}</a>` : esc(via)}`;
  return `<figure class="gphoto"><img src="${esc(groundPhotoSrc(p))}" alt="${esc(alt)}" loading="lazy" decoding="async"><figcaption>${esc(mark.charAt(0).toUpperCase() + mark.slice(1))}. ${credit}</figcaption></figure>`;
}
