/**
 * A photograph named in a reported problem (round 185; track B's request from round 176, the hand list): when a reader
 * reports "A photograph" and picks which one, the problem reaches the editor's desk carrying the photograph's source and
 * id as the dossier holds them, the same pair a hand-list entry is keyed by (`corrections/hand-list.json`: 'inat' and the
 * photograph's number, 'gbif' and the media's id, 'commons' and the file's name). The pair is the reader's pick from the
 * page's own list, sent by their browser: the desk says so, and the editor checks it against the page before an entry is
 * written (a lead, never data). Shared by the form, /api/problem and the desk.
 */
export type ProblemPhoto = { src: 'inat' | 'gbif' | 'commons' | 'paper'; id: string };

const SRCS = ['inat', 'gbif', 'commons', 'paper'] as const;
const CONTROL = /[\u0000-\u001f\u007f]/;
/** Round 454: a paper's picture, by the paper's PubMed Central number (`paper-photos.ts`). */
const PAPER_ID = /^(PMC\d{1,9})-f\d{1,3}-[a-z0-9]{1,4}$/;
/** The longest id kept: a Commons file's name is at most 240 bytes; GBIF's is an occurrence and a number. */
export const PHOTO_ID_MAX = 300;

/** The photograph a problem names, or null where none was sent; a string where what was sent does not hold (why). */
export function readProblemPhoto(v: unknown): ProblemPhoto | null | string {
  if (v == null) return null;
  const x = v as { src?: unknown; id?: unknown };
  if (typeof x !== 'object') return 'not an object';
  if (!(SRCS as readonly unknown[]).includes(x.src)) return 'a source of the page: iNaturalist, GBIF, Commons or a paper';
  if (typeof x.id !== 'string' || !x.id.trim() || x.id.length > PHOTO_ID_MAX || CONTROL.test(x.id)) return "the photograph's id as the page holds it";
  const id = x.id.trim();
  if (x.src === 'inat' && !/^\d{1,15}$/.test(id)) return "an iNaturalist photograph's number";
  if (x.src === 'gbif' && !/^\d{1,15}(:\d{1,4})?$/.test(id)) return "a GBIF media id (the occurrence and the photograph's number in it)";
  if (x.src === 'commons' && !/^File:./.test(id)) return 'a Commons file name, "File:…"';
  if (x.src === 'paper' && !PAPER_ID.test(id)) return "a paper's number, its figure and the picture";
  return { src: x.src as ProblemPhoto['src'], id };
}

export const PHOTO_SOURCE_WORDS: Record<ProblemPhoto['src'], string> = { inat: 'iNaturalist', gbif: 'GBIF', commons: 'Wikimedia Commons', paper: 'a published paper' };

/** The photograph's own page at its source, worked out from the source and id by rule, never from what a reader typed. */
export function problemPhotoLink(p: ProblemPhoto): string | null {
  if (p.src === 'inat') return /^\d+$/.test(p.id) ? `https://www.inaturalist.org/photos/${p.id}` : null;
  if (p.src === 'gbif') { const occ = /^(\d+)(:\d+)?$/.exec(p.id)?.[1]; return occ ? `https://www.gbif.org/occurrence/${occ}` : null; }
  if (p.src === 'paper') { const pmc = PAPER_ID.exec(p.id)?.[1]; return pmc ? `https://pmc.ncbi.nlm.nih.gov/articles/${pmc}/` : null; }
  return /^File:./.test(p.id) ? `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.id.replace(/ /g, '_')).replace(/%3A/i, ':')}` : null;
}

/** The hand list's line for this photograph, "not shown" on this page, for the editor to finish (why and day) and file. */
export function handListLine(p: ProblemPhoto, slug: string): string {
  return JSON.stringify({ src: p.src, id: p.id, do: 'not shown', page: slug, why: '', day: '' });
}
