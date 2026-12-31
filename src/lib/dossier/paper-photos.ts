/**
 * Photographs from open-access papers (round 454; the reviewer's replies 150 to 152 and the owner's yes, 31 December 2026): one
 * panel of a paper's figure, for a species page that has no openly licensed photograph from GBIF, iNaturalist or
 * Wikimedia Commons. The list is `corrections/paper-photos.json`, one record a picture, written by hand after each was
 * looked at; `--index` puts each on its page and takes off any the list no longer holds, so a page built again keeps its own.
 *
 * What a record had to meet before it was written (the list cannot show it, so it is said here):
 *   1. the paper's own licence statement is CC BY or CC0;
 *   2. the caption names the plant for that panel, by the page's name or one Kew counts as it, its author compared;
 *   3. a photographer it names who is not one of its authors is only named: nothing "by permission", "courtesy of",
 *      "reproduced from" or ©, and no book, website, agency or institution. One is taken down if its photographer asks;
 *   4. it is one photograph of the living plant, with no other panel in it, and no face that can be recognised;
 *   5. someone looked at it, on the day the record gives;
 *   7. the place the paper gives lies in Kew's native regions, or the paper says it was cultivated, or
 *      the page says that the paper does not say (`unplaced`);
 *   8. the paper is not retracted, nor corrected on that figure or name.
 * What the code holds to, whatever the list says: no picture on a page whose positions are rounded (`roundedWhy`), since its
 * credit links a paper that may name a wild place; and none whose record's name is not the page's own.
 */
import type { Photo } from './schema';
import { roundedWhy } from '../core/cites-points';
import { IMG_ORIGIN } from '../core/img';

export type PaperPhoto = {
  /** `<PMC number>-<figure>-<panel>`, in the characters a path takes: "PMC7683610-f2-c". */
  id: string;
  /** The page's id by Kew ("k304442"), and its name as the page heads it: a page renamed since holds none until the record is read again. */
  page: string;
  name: string;
  doi: string;
  title: string;
  /** The paper's authors as its credit names them: "Zou and others", "Pellegrini and Horn". */
  authors: string;
  journal: string;
  year: number;
  licence: 'by' | 'cc0';
  /** The licence's version as the paper states it; null for CC0. */
  version: string | null;
  figure: string;
  /** The panel's own letter, or "whole" where the figure is one photograph. */
  panel: string;
  /** Who took it, as the caption names them; null where the paper names no one. */
  by: string | null;
  /** The plant as the paper calls it, where that is not the page's name. */
  as?: string;
  /** What the paper says of the plant shown: "in a pot", "a cut branch". */
  shown?: string;
  /** The paper says the plant was in cultivation. */
  captive?: boolean;
  /** The variety or subspecies shown, where Kew accepts it beside others of the species (reply 152): "var. angustifolia". */
  taxon?: string;
  /** A sentence of the paper's own about the picture, as the reviewer settled it: "An inflorescence." */
  note?: string;
  /** The paper counts the plant as this other name, which Kew keeps apart from the page's (reply 151, 2). */
  counted?: string;
  /** The Kew region the paper's place lies in, never the place; absent where the paper gives none. */
  region?: string;
  /** The paper does not say where the plant shown grew, and the page says so. */
  unplaced?: true;
  /** The day someone looked at it (condition 5). */
  looked: string;
  /** Which file of the figure it was cut from (bulk/papers/), and the box in that file's pixels: left, top, width, height. */
  from: 'publisher' | 'archive';
  box: [number, number, number, number];
  width: number;
  height: number;
};

/** None narrower than this is taken (reply 152). */
export const PAPER_LEAST = 240;
const ID = /^PMC\d{1,9}-f\d{1,3}-[a-z0-9]{1,4}$/, DAY = /^\d{4}-\d{2}-\d{2}$/;
const word = (x: unknown): x is string => typeof x === 'string' && !!x.trim();
/** Why a record does not hold, or null. */
export function checkPaperPhoto(e: unknown): string | null {
  const x = e as Record<string, unknown> | null;
  if (!x || typeof x !== 'object') return 'not an object';
  if (typeof x.id !== 'string' || !ID.test(x.id)) return 'id';
  if (typeof x.page !== 'string' || !/^[kg][1-9]\d*$/.test(x.page)) return 'page';
  if (typeof x.doi !== 'string' || !/^10\.\d{4,9}\/\S+$/.test(x.doi)) return 'doi';
  for (const k of ['name', 'title', 'authors', 'journal', 'figure', 'panel']) if (!word(x[k])) return k;
  if (!Number.isInteger(x.year)) return 'year';
  if (x.licence !== 'by' && x.licence !== 'cc0') return 'licence';
  if (x.licence === 'by' ? typeof x.version !== 'string' || !/^\d\.\d$/.test(x.version) : x.version !== null) return 'version';
  if (x.by !== null && !word(x.by)) return 'by';
  for (const k of ['as', 'shown', 'counted', 'taxon', 'note', 'region']) if (x[k] !== undefined && !word(x[k])) return k;
  if (x.captive !== undefined && x.captive !== true) return 'captive';
  if (x.unplaced !== undefined && (x.unplaced !== true || x.region !== undefined)) return 'unplaced';
  if (typeof x.looked !== 'string' || !DAY.test(x.looked)) return 'looked';
  if (!Number.isInteger(x.width) || !Number.isInteger(x.height) || (x.width as number) < PAPER_LEAST || (x.height as number) < 1) return 'size';
  if (x.from !== 'publisher' && x.from !== 'archive') return 'from';
  if (!Array.isArray(x.box) || x.box.length !== 4 || !x.box.every((n) => Number.isInteger(n) && n >= 0) || x.box[2] !== x.width || x.box[3] !== x.height) return 'box';
  return null;
}
/** The list as it is read: every record checked, and no id twice. Throws with what is wrong, so no index is written over a bad list. */
export function readPaperPhotos(json: unknown): PaperPhoto[] {
  const all = (json as { photos?: unknown })?.photos;
  if (!Array.isArray(all)) throw new Error('corrections/paper-photos.json holds no list');
  const bad = all.map((e, i) => [i, checkPaperPhoto(e)] as const).filter(([, w]) => w);
  if (bad.length) throw new Error(`corrections/paper-photos.json: ${bad.map(([i, w]) => `record ${i + 1}: ${w}`).join('; ')}`);
  const ids = all.map((e) => (e as PaperPhoto).id), twice = ids.filter((x, i) => ids.indexOf(x) !== i);
  if (twice.length) throw new Error(`corrections/paper-photos.json: twice in the list: ${twice.join(', ')}`);
  return all as PaperPhoto[];
}

/** The widths a picture is kept at, narrower than its own, and its own. */
export const PAPER_WIDTHS = [120, 240, 500] as const;
export const paperWidths = (w: number): number[] => [...PAPER_WIDTHS.filter((x) => x < w), Math.min(w, 1024)];
export const paperUrl = (id: string, w: number): string => `${IMG_ORIGIN}/paper/${id}/${w}.jpg`;

/** The credit's line: who took it, else that the paper names no one (the reviewer's words), never the authors as photographers. */
export const paperCredit = (r: Pick<PaperPhoto, 'by' | 'authors' | 'journal' | 'year' | 'licence' | 'version'>): string => {
  const lic = r.licence === 'cc0' ? 'CC0' : `CC BY ${r.version}`, paper = `${r.authors} (${r.journal}, ${r.year})`;
  return r.by ? `${r.by}, ${lic}, from a paper by ${paper}` : `From a paper by ${paper}, ${lic}; the paper names no photographer`;
};

/** The record as the page's photograph. */
export function photoOfPaper(r: PaperPhoto): Photo {
  const w = Math.min(r.width, 1024), h = Math.round((r.height * w) / r.width);
  return {
    src: 'paper', id: r.id, url: paperUrl(r.id, w), thumb: paperUrl(r.id, Math.min(w, 500)), width: w, height: h,
    licence: r.licence, attribution: paperCredit(r), page: `https://doi.org/${r.doi}`, read: r.looked,
    ...(r.captive ? { captive: true } : {}),
    paper: { title: r.title, cut: r.panel === 'whole' ? r.figure : `one picture of ${r.figure}`, ...(r.as ? { as: r.as } : {}), ...(r.shown ? { shown: r.shown } : {}), ...(r.counted ? { counted: r.counted } : {}), ...(r.taxon ? { taxon: r.taxon } : {}), ...(r.note ? { note: r.note } : {}), ...(r.unplaced ? { unplaced: true } : {}) }
  };
}

type Page = { key?: unknown; name?: { scientific?: string }; photos?: Photo[] } & Parameters<typeof roundedWhy>[0];
/** Why a page takes none of its records' pictures, or null. */
export const paperRefused = (d: Page, r: Pick<PaperPhoto, 'name'>): string | null =>
  roundedWhy(d) ? 'its positions are shown rounded' : d?.name?.scientific !== r.name ? `the page is now ${d?.name?.scientific ?? 'unnamed'}` : null;

/** Puts the list's pictures on a page, last, and takes off any others from papers. True where the page changed. */
export function applyPaperPhotos(d: NonNullable<Page>, records: readonly PaperPhoto[]): boolean {
  const was = d.photos ?? [], own = was.filter((p) => p.src !== 'paper'), held = was.filter((p) => p.src === 'paper');
  const now = records.filter((r) => r.page === String(d.key) && !paperRefused(d, r)).map(photoOfPaper);
  if (JSON.stringify(held) === JSON.stringify(now)) return false;
  d.photos = [...own, ...now];
  return true;
}
