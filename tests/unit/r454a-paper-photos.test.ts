/**
 * Round 454 (the reviewer's replies 150 to 152): one picture from an open-access paper's figure, for a page with no other photograph.
 *   1. The list: every record holds, and a record that says too little is refused. No such list before round 454.
 *   2. The page: its credit, never the paper's authors as photographers; none on a page whose places are rounded, nor where
 *      the page's name is no longer the record's; taken off when the list drops it.
 *   3. It is last: any openly licensed photograph leads before it, and a page that holds only it is still asked of GBIF.
 *   4. Its sizes are the site's own files, asked of no one, and no wider than the picture; each is shown whole and no larger than it is.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as v from 'valibot';
import list from '../../corrections/paper-photos.json';
import { applyPaperPhotos, checkPaperPhoto, paperWidths, photoOfPaper, readPaperPhotos, type PaperPhoto } from '$dossier/paper-photos';
import { Photo as PhotoSchema } from '$dossier/schema';
import { heroOf, leadRank } from '$dossier/dedupe';
import { wantsOpen } from '$dossier/open-gbif-fill';
import { ownSize, photoAt, photoOf, shownAt, srcsetOf } from '$dossier/photo-size';
import { pageWanted } from '$dossier/img-wanted';
import { imgKey, leadImgUrl, leadKey, servedKey } from '$core/img';
import { creditParts, licenceLink, tileCredit, tileCreditOf } from '$lib/ui/ref/head';
import { creditDays } from '$lib/ui/ref/credit-days';
import { problemPhotoLink, readProblemPhoto } from '$lib/growers/problem-photo';
import { fromHere } from '../../scripts/img-copy';

const rec = (o: Partial<PaperPhoto> = {}): PaperPhoto => ({ id: 'PMC1-f2-b', page: 'k1', name: 'Abies test', doi: '10.1000/x', title: 'A new Abies', authors: 'Chen and others', journal: 'PhytoKeys', year: 2025, licence: 'by', version: '4.0', figure: 'Figure 2', panel: 'B', by: 'Q. Li', looked: '2026-12-31', width: 900, height: 600, from: 'publisher', box: [0, 0, 900, 600], ...o });
const page = (o: object = {}) => ({ key: 'k1', name: { scientific: 'Abies test' }, photos: [] as Photo[], ...o }) as never as { photos: Photo[] } & Parameters<typeof applyPaperPhotos>[0];
type Photo = v.InferOutput<typeof PhotoSchema>;

describe('r454a 1: the list', () => {
  const all = readPaperPhotos(list);
  it('holds: each record checked, no id twice, and the credit is the paper\'s licence', () => {
    expect(all.length).toBeGreaterThan(0);
    for (const r of all) {
      const p = photoOfPaper(r);
      expect(v.safeParse(PhotoSchema, p).success, r.id).toBe(true);
      expect(creditParts(p).disagree, r.id).toBe(false);
      expect(licenceLink(p)?.href, r.id).toMatch(/^https:\/\/creativecommons\.org\//);
      expect(tileCreditOf(p), r.id).toMatch(r.by ? /^CC(?: BY|0), \S/ : /^From a paper by .+, CC(?: BY|0)$/);
    }
  });
  it('a record says a Kew region and never a place, and no title lost a space', () => {
    for (const r of all) {
      expect(Object.keys(r).filter((k) => k !== 'unplaced' && /place|locality|coord/i.test(k)), r.id).toEqual([]);
      expect(r.title, r.id).not.toMatch(/ (?:ce|tace)ae\b|\bsect\.\S/);
    }
  });
  it('refuses a record that says too little', () => {
    expect(checkPaperPhoto(rec())).toBeNull();
    for (const [o, why] of [[{ id: 'x' }, 'id'], [{ licence: 'by-nc' }, 'licence'], [{ version: null }, 'version'], [{ by: '' }, 'by'], [{ looked: 'today' }, 'looked'], [{ box: [0, 0, 1, 1] }, 'box']] as const) expect(checkPaperPhoto({ ...rec(), ...o })).toBe(why);
    expect(() => readPaperPhotos({ photos: [rec(), rec()] })).toThrow(/twice/);
  });
});

describe('r454a 2: the page', () => {
  it('is given it once, last, and loses it when the list drops it', () => {
    const d = page({ photos: [{ src: 'commons', id: 'File:A.jpg' }] });
    expect(applyPaperPhotos(d, [rec(), rec({ id: 'PMC2-f1-a', page: 'k2' })])).toBe(true);
    expect(d.photos.map((p) => p.src)).toEqual(['commons', 'paper']);
    expect(applyPaperPhotos(d, [rec()])).toBe(false);
    expect(applyPaperPhotos(d, [])).toBe(true);
    expect(d.photos.map((p) => p.src)).toEqual(['commons']);
  });
  it('none where the page\'s positions are rounded, nor under another name', () => {
    expect(applyPaperPhotos(page({ occurrences: { fewPlaces: true } }), [rec()])).toBe(false);
    expect(applyPaperPhotos(page({ name: { scientific: 'Abies other' } }), [rec()])).toBe(false);
  });
  it('names the photographer, else that the paper names none, and never calls its authors that', () => {
    const p = photoOfPaper(rec()), q = photoOfPaper(rec({ by: null }));
    expect(creditParts(p).whoAlone).toBe('Q. Li, from a paper by Chen and others (PhytoKeys, 2025)');
    expect(tileCredit({ credit: tileCreditOf(p) })).toBe('Photo: CC BY, Q. Li');
    expect(creditParts(q).whoAlone).toBe('From a paper by Chen and others (PhytoKeys, 2025); the paper names no photographer');
    expect(tileCredit({ credit: tileCreditOf(q) })).toBe('From a paper by Chen and others, CC BY');
    expect(licenceLink(q)).toEqual({ label: 'CC BY 4.0', href: 'https://creativecommons.org/licenses/by/4.0/' });
    expect(creditDays([p], {})).toBe('Credits as read from its paper on 2026-12-31');
  });
  it('a reader can say it is the wrong plant', () => {
    expect(readProblemPhoto({ src: 'paper', id: 'PMC1-f2-b' })).toEqual({ src: 'paper', id: 'PMC1-f2-b' });
    expect(typeof readProblemPhoto({ src: 'paper', id: '../x' })).toBe('string');
    expect(problemPhotoLink({ src: 'paper', id: 'PMC1-f2-b' })).toBe('https://pmc.ncbi.nlm.nih.gov/articles/PMC1/');
  });
});

describe('r454a 3: it is last', () => {
  it('says where the paper does not say it grew, and a name the paper counts it under that Kew keeps apart', () => {
    const p = photoOfPaper(rec({ unplaced: true, counted: 'Abies other', region: undefined }));
    expect(p.paper).toMatchObject({ unplaced: true, counted: 'Abies other' });
    expect(v.parse(PhotoSchema, p).paper).toEqual(p.paper);
    expect(checkPaperPhoto(rec({ unplaced: true, region: 'Peru' }))).toBe('unplaced');
    expect(photoOfPaper(rec({ taxon: 'var. alba', note: 'An inflorescence.' })).paper).toMatchObject({ taxon: 'var. alba', note: 'An inflorescence.' });
    expect(checkPaperPhoto(rec({ width: 239, box: [0, 0, 239, 600] }))).toBe('size');
    expect(photoOfPaper(rec({ panel: 'whole' })).paper?.cut).toBe('Figure 2');
  });
  it('each is shown whole and no larger than it is, and no other source is held to that', () => {
    expect(ownSize(photoOfPaper(rec({ width: 300, height: 200, box: [0, 0, 300, 200] })))).toEqual({ w: 'min(100%, 300px)', h: 'min(100%, 200px)' });
    expect(ownSize(photoOfPaper(rec({ width: 900, height: 600, box: [0, 0, 900, 600] })))).toEqual({ w: 'min(100%, 900px)', h: 'min(100%, 600px)' });
    expect(ownSize({ src: 'gbif', width: 300, height: 200 })).toBeUndefined();
  });
  it('any other photograph of the plant leads, and GBIF is still asked', () => {
    const p = photoOfPaper(rec()), c = { src: 'commons', id: 'File:A.jpg', url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/A.jpg', width: 300, height: 200 };
    expect(leadRank(p)).toBeGreaterThan(leadRank(c));
    expect(heroOf([p])).toBe(p);
    expect(wantsOpen({ photos: [p] })).toBe(true);
  });
});

describe('r454a 4: its sizes', () => {
  const p = photoOfPaper(rec()), small = photoOfPaper(rec({ width: 303, height: 242, box: [0, 0, 303, 242] }));
  it('every size a page asks is one the step makes, and none is wider than the picture', () => {
    expect(paperWidths(900)).toEqual([120, 240, 500, 900]);
    expect(paperWidths(303)).toEqual([120, 240, 303]);
    for (const [x, w] of [[p, 900], [small, 303]] as const) {
      const made = new Set(paperWidths(w).map((n) => `paper/PMC1-f2-b/${n}.jpg`));
      for (const u of [...pageWanted({ photos: [x] }), photoAt(x.thumb, 'square')]) expect(made.has(imgKey(u) ?? ''), u).toBe(true);
    }
    expect(srcsetOf(shownAt(p), ['medium', 'large'])).toMatch(/\/500\.jpg 500w, .*\/900\.jpg 900w$/);
    expect(srcsetOf(shownAt(small), ['medium', 'large'])).toBeUndefined();
  });
  it('is served from the site\'s own files, with no lighter copy asked for', () => {
    expect(servedKey(imgKey(p.url))).toBe(true);
    expect(leadKey(p.url)).toBeNull();
    expect(leadImgUrl(photoOf(p, 'large'))).toBe(p.url);
  });
  it('the copy step reads it from this PC and asks no host; one not made is not answered, never gone', async () => {
    const root = mkdtempSync(join(tmpdir(), 'r454-')), asked: string[] = [];
    mkdirSync(join(root, 'bulk/img/paper/PMC1-f2-b'), { recursive: true });
    writeFileSync(join(root, 'bulk/img/paper/PMC1-f2-b/900.jpg'), 'x');
    const f = fromHere(root, async (u) => { asked.push(u); return { status: 404 }; });
    expect((await f(p.url))?.status).toBe(200);
    expect(await f(p.thumb)).toBeNull();
    await f('https://example.org/a.jpg');
    expect(asked).toEqual(['https://example.org/a.jpg']);
  });
  it('the index puts the list\'s pictures on their pages before it reads them (the builder)', () => {
    const b = readFileSync('scripts/build-dossiers.ts', 'utf8');
    expect(b.indexOf('if (!fixtures) paperPhotosPass(')).toBeGreaterThan(0);
    expect(b.indexOf('if (!fixtures) paperPhotosPass(')).toBeLessThan(b.indexOf('const index = uniqueSlugs(scanDossiers(true)'));
  });
});
