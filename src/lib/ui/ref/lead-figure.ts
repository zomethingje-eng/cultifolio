/**
 * The front page's lead (round eighty-seven; plan D1, the owner's look of 7 November): one real figure from the reference
 * and its trail, the coldest night on record where the day's species grows wild, with where every part of it came from.
 *
 * The species: the first of the day's strip whose page holds the figure. The strip is the site's own rule (round
 * seventy-six; `featuredOfCorpus`): species with a derived habitat climate and an open photograph, one from each of the
 * largest genera, rotated by the day, so the lead is a different species each day and chosen by no one. A page in the
 * strip whose daily extremes were set aside (read at sea, or beyond the lapse rule's reach) or never read has no
 * coldest night to show, and the next is taken; after three, none is shown, and the front page leads with its counts.
 *
 * Every part is read from the species' record, as its page reads it, never written here: the night is NASA POWER's lowest
 * daily minimum over its years at the typical record's cell, after the elevation correction the page states; the records
 * and the cells are the ones the habitat climate rests on (in range, placed to within 10 km); the regions are Kew's; the
 * records' source is the record of sources' own row, its day the file's ("as of") or the day it was asked.
 *
 * The photograph is credited with its author, its licence and the day its credit was read (rule 4), as the not-found
 * page's plant is (/about/data/today): a record whose lead photograph has no day read, on the photograph or in its
 * source's row, is passed over for the next species by the same rule, never shown without it (round eighty-seven, the
 * review of stage 1, M2).
 */
import type { Dossier } from '$dossier/schema';
import { imgUrl, phoneImgUrl } from '$core/img';
import { heroOf } from '$dossier/dedupe';
import { showable } from '$lib/ui/ref/photos';
import { photoAt } from '$dossier/photo-size';
import { creditParts, tileCreditOf } from '$lib/ui/ref/head';
import type { Featured } from '$dossier/catalogue';
import { rowOf } from '$lib/ui/ref/credit-days';
import { unitName } from '$core/regions';

export interface Lead {
  slug: string;
  name: string;
  /** The lowest daily minimum, °C, and over how many years (NASA POWER, at the typical record's cell). */
  coldC: number;
  years: number;
  /** Metres of elevation the cell's figures were corrected by (0: none). */
  lapseM: number;
  /** The records the habitat climate rests on, and the grid cells they fall in. */
  records: number;
  cells: number;
  /** Kew's native regions, in the reference's names. */
  regions: string[];
  /** The same regions' TDWG level-3 codes, in the same order (round 102: the front page's "Try" line links the first region's page). */
  regionCodes?: string[];
  /** The typical cell's place, where the build named it ("Atacama, Chile"). */
  place: string | null;
  /** Where the records came from: GBIF's download (with its address and the file's day) or the search API and the day asked. */
  from: { download: boolean; href: string | null; day: string | null };
  /** The extremes' source as the record states it, and the day they were read, as the species page dates them (round 257; OUTSIDE 100). */
  power: string | null;
  powerDay?: string | null;
  /** Always with the day its credit was read (M2); null is kept in the type for a lead of an older shape. */
  /** Round 194 (72.19): `captive`, iNaturalist's mark on the photograph where its source marks it (said in the species page's words). */
  photo: { src: string; alt: string; lic: string; who: string; via: string; read: string; href: string; captive?: boolean | null } | null;
}

const DAY = /^\d{4}-\d{2}-\d{2}/;
const VIA: Record<string, string> = { inat: 'iNaturalist', commons: 'Wikimedia Commons', gbif: 'GBIF' };

/** The lead's figure and trail from a species' record; null when the record holds no coldest night, or no open photograph with the day its credit was read. */
export function leadOf(d: Pick<Dossier, 'slug' | 'name' | 'climate' | 'distribution' | 'photos' | 'upstream'>): Lead | null {
  const c = d.climate;
  if (c.status !== 'ok' || !c.extremes || (c.extremesStatus && c.extremesStatus !== 'ok')) return null;
  const photo = leadPhotoOf(d);
  if (!photo) return null; // no open photograph, or a credit without its day (M2): the next species is taken
  const up = d.upstream['gbif.occurrences'];
  if (!up || up.status !== 'ok') return null;
  const detail = up.detail ?? '';
  const doi = /https:\/\/doi\.org\/\S+/.exec(detail)?.[0]?.replace(/[).,;]+$/, '') ?? null;
  const download = /download/i.test(detail) || !!up.asOf;
  const day = DAY.exec(up.asOf ?? '')?.[0] ?? DAY.exec(up.at ?? '')?.[0] ?? null;
  return {
    slug: d.slug,
    name: d.name.scientific,
    coldC: c.extremes.minAbs,
    years: c.extremes.years,
    lapseM: c.extremes.lapseAppliedM,
    records: c.records,
    cells: c.cells,
    regions: d.distribution.native.map((r) => unitName(r.name)),
    regionCodes: d.distribution.native.flatMap((r) => (r.code ? [r.code] : [])),
    place: c.place ?? null,
    from: { download, href: doi, day },
    power: c.src.extremes ?? null,
    powerDay: DAY.exec(d.upstream['climate.extremes']?.at ?? d.upstream['climate']?.at ?? '')?.[0] ?? null,
    photo
  };
}

/**
 * A species' lead photograph as the lead shows it: the page's hero among its open photographs, with its credit and the day
 * the credit was read; null when there is none, or the credit's day is not known (M2). Round 271: the front page's pair
 * reads its two photographs by the same rule.
 */
export function leadPhotoOf(d: Pick<Dossier, 'name' | 'photos' | 'upstream'>): Lead['photo'] {
  const hero = heroOf(d.photos.filter(showable));
  return hero ? photoLine(d, hero, phoneImgUrl(photoAt(hero.thumb, 'medium'))) : null; // the lead's: at quality 80 once made (round 206; phoneWanted)
}

type Photo = Dossier['photos'][number];

/** A photograph with its credit and the day the credit was read, shown from `src`; null without the day (M2). */
function photoLine(d: Pick<Dossier, 'name' | 'upstream'>, hero: Photo, src: string): Lead['photo'] {
  const cp = creditParts(hero);
  const row = rowOf(hero);
  const rowUp = row ? d.upstream[row] : undefined;
  const read = DAY.exec(hero.read ?? '')?.[0] ?? (rowUp && rowUp.status === 'ok' ? DAY.exec(rowUp.asOf ?? rowUp.at ?? '')?.[0] ?? null : null);
  if (!read) return null;
  return { src,
    alt: `${d.name.scientific}${hero.place ? `, ${hero.place}` : ''}`, lic: cp.lic, who: cp.whoAlone, via: VIA[hero.src] ?? hero.src, read, href: hero.page ?? hero.url, captive: hero.captive ?? null };
}

/**
 * Round 271 (the owner's decision of 17 December 2026: "use a wild picture"): the front page's photographs, the hero card's
 * and the pair's, prefer one taken in the wild. A photograph `pin` names (by its source's id) where the record still holds
 * it, open to show; else the wild ones (`captive === false`) ordered by heroOf's own size and shape rules; else, where a
 * species has no wild photograph, its page's lead as `leadPhotoOf` gives it, credit and all ("In cultivation" said as
 * before). The front page's rule only: the species page leads with a cultivated photograph on purpose, for a grower.
 * A wild pick is asked as its plain copy (`imgUrl`): the `q80/` copies are made for each page's own lead alone
 * (`phoneWanted`), and a wild pick that is not its page's lead has none.
 */
export function frontPhotoOf(d: Pick<Dossier, 'name' | 'photos' | 'upstream'>, pin?: string): Lead['photo'] {
  const pick = frontPickOf(d, pin);
  return (pick && photoLine(d, pick, imgUrl(photoAt(pick.thumb, 'medium')))) || leadPhotoOf(d);
}

/** The front page's rule's own pick (`frontPhotoOf`): the pinned photograph, else the wild ones by heroOf's rules; none
 *  where the page has no wild photograph (the caller then keeps what it had). */
export function frontPickOf(d: Pick<Dossier, 'photos'>, pin?: string): Photo | undefined {
  const open = d.photos.filter(showable);
  const pinned = pin ? open.find((p) => p.id === pin) : undefined;
  const wild = open.filter((p) => p.captive === false);
  return pinned ?? (wild.length ? heroOf(wild) : undefined);
}

/**
 * Round 309 (the reviewer's reply 13, part 3; the owner's rule by D28): a tile of "A few to start with" shows its page's
 * photograph by the front page's rule, the hero's and the pair's (`frontPickOf`), with that photograph's own credit (rule
 * 4). A page with no wild photograph keeps the tile as the index made it. The tile asks the photograph at `small`, a copy
 * every photograph a page shows has (`pageWanted`), so a wild photograph that is not its page's lead is there to ask.
 */
export function frontTileOf(t: Featured, d: Pick<Dossier, 'photos'>, pin?: string): Featured {
  const pick = frontPickOf(d, pin);
  if (!pick?.thumb) return t;
  const credit = tileCreditOf(pick as Parameters<typeof tileCreditOf>[0]);
  const { credit: _was, ...rest } = t;
  return { ...rest, thumb: pick.thumb, ...(credit ? { credit } : {}) };
}

/** The lead from the day's strip: the first of its first three species whose record holds the figure; null otherwise. */
export async function leadFrom(featured: ReadonlyArray<{ slug: string }>, read: (slug: string) => Promise<Parameters<typeof leadOf>[0] | null>): Promise<Lead | null> {
  for (const f of featured.slice(0, 3)) {
    const d = await read(f.slug).catch(() => null);
    const l = d ? leadOf(d) : null;
    if (l) return l;
  }
  return null;
}

/** A day as the lead writes it: "21 October 2026". */
export const dayWords = (iso: string | null): string | null => {
  // The record's own day: a file's "as of" day, or the day the build asked, as the record of sources writes it.
  const day = DAY.exec(iso ?? '')?.[0];
  if (!day) return null;
  const t = new Date(`${day}T00:00:00Z`);
  return Number.isNaN(t.getTime()) ? null : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
};
