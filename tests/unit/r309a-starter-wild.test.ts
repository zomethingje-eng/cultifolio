/**
 * Round 309 (docs/REVIEW-ROUND-309.md; the reviewer's reply 13, part 3, the owner's rule by D28): each tile of "A few to
 * start with" shows its page's wild photograph, by the hero's own rule and function (`frontPickOf`, which `frontPhotoOf`
 * picks with), with that photograph's own credit; a page with no wild photograph keeps the tile it had. Proves:
 *
 * 1. Over the fixture corpus's starters (the rule over its index, each day of a week): a tile whose page holds a wild
 *    photograph shows the one `frontPhotoOf` shows (the same photograph, its thumb), with its own credit.
 * 2. The size the tile asks (the strip's `small`) is a copy the copy step makes for its page (`pageWanted`), the wild
 *    photograph not being its page's lead (whose large sizes alone are made again at quality 80).
 * 3. The edges: a page with one wild photograph (as Kroenleinia grusonii's, 1 of its 29 showable on the live corpus) shows that one;
 *    a page with none keeps its tile as the index made it, credit and all; the credit is the shown photograph's.
 * The tile's empty alt (the link names the species) is held on the served front page by r309c 5; that the server asks
 * the six pages together is the front page's cost measurement's (docs/REVIEW-ROUND-309.md), not a reading of its code.
 *
 * On 3073e80f: 1 and 3 FAILED (no `frontTileOf`: the tiles took the index's thumb, a cultivated photograph on all six of
 * 17 December's and on 40 of the week's 42); 2 by the same absence. Run as a probe on that commit's exports: the
 * import fails.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { frontTileOf, frontPickOf, frontPhotoOf } from '$lib/ui/ref/lead-figure';
import { tileCreditOf } from '$lib/ui/ref/head';
import { pageWanted } from '$dossier/img-wanted';
import { photoAt } from '$dossier/photo-size';
import { imgUrl } from '$core/img';
import { startersOf, startersOn } from '$dossier/starters';
import { parseDossier } from '$dossier/schema';
import type { Featured } from '$dossier/catalogue';
import type { IndexEntry } from '$dossier/index-entry';

const ROOT = 'fixtures/dossiers';
const index = JSON.parse(readFileSync(`${ROOT}/index.json`, 'utf8')) as IndexEntry[];
const record = (key: string) => parseDossier(JSON.parse(readFileSync(`${ROOT}/s/v3/${key}.json`, 'utf8')));
const keyOf = (slug: string) => index.find((e) => e.slug === slug)!.key;
const idOf = (u: string | undefined) => /photos\/(\d+)\//.exec(u ?? '')?.[1];

describe('r309a 1-2: the fixture corpus\'s starters show the hero rule\'s wild photograph, at a size that is copied', () => {
  const s = startersOf(index);
  const week = Array.from({ length: 7 }, (_, i) => startersOn(s, 20_000 + i)).flat();
  it('the rule gives the fixture corpus tiles to show', () => expect(week.length).toBeGreaterThan(0));
  for (const t of [...new Map(week.map((t) => [t.slug, t])).values()]) {
    it(`${t.name}`, () => {
      const d = record(keyOf(t.slug));
      const pick = frontPickOf(d);
      const shown = frontTileOf(t, d);
      if (!pick) { expect(shown).toEqual(t); return; }
      expect(pick.captive).toBe(false);
      expect(shown.thumb).toBe(pick.thumb);
      // The photograph the hero's own function shows: its medium, made from the same thumb, on the image host.
      expect(frontPhotoOf(d)!.src).toBe(imgUrl(photoAt(shown.thumb, 'medium')));
      expect(shown.credit ?? null).toBe(tileCreditOf(pick as Parameters<typeof tileCreditOf>[0]));
      expect(pageWanted(d)).toContain(photoAt(shown.thumb, 'small'));
    });
  }
});

describe('r309a 3: the edges', () => {
  const ph = (id: string, captive: boolean | undefined, w = 2048, h = 1536) => ({ src: 'inat', id, url: `https://inaturalist-open-data.s3.amazonaws.com/photos/${id}/large.jpeg`, thumb: `https://inaturalist-open-data.s3.amazonaws.com/photos/${id}/medium.jpeg`, width: w, height: h, licence: 'cc-by', attribution: `(c) grower ${id}, some rights reserved (CC BY)`, page: `https://www.inaturalist.org/observations/${id}`, captive, read: '2026-11-04' });
  const rec = (photos: ReturnType<typeof ph>[]) => ({ name: { scientific: 'Testia wildii' }, photos, upstream: {} }) as unknown as Parameters<typeof frontPhotoOf>[0];
  const tile: Featured = { slug: 'testia-wildii', name: 'Testia wildii', thumb: 'https://inaturalist-open-data.s3.amazonaws.com/photos/100/medium.jpeg', credit: 'CC BY, grower 100', family: 'Cactaceae' } as Featured;
  it('one wild photograph among many cultivated (Kroenleinia grusonii\'s 1 of 29 showable): that one, its credit', () => {
    const d = rec([ph('100', true), ...Array.from({ length: 28 }, (_, i) => ph(String(500 + i), true)), ph('777', false)]);
    const shown = frontTileOf(tile, d);
    expect(idOf(shown.thumb)).toBe('777');
    expect(shown.credit ?? null).toBe(tileCreditOf(ph('777', false) as Parameters<typeof tileCreditOf>[0]));
    expect(shown.credit).not.toBe(tile.credit);
    expect(pageWanted(d as never)).toContain(photoAt(shown.thumb, 'small'));
  });
  it('a page with no wild photograph keeps its tile as the index made it', () => {
    expect(frontTileOf(tile, rec([ph('100', true), ph('101', undefined)]))).toEqual(tile);
    expect(frontTileOf(tile, rec([]))).toEqual(tile);
  });
  it('a photograph whose credit cannot be said short leaves no credit of the old photograph behind', () => {
    const d = rec([{ ...ph('888', false), attribution: '' }]);
    const shown = frontTileOf(tile, d);
    expect(idOf(shown.thumb)).toBe('888');
    expect(shown.credit ?? null).toBe(tileCreditOf({ ...ph('888', false), attribution: '' } as Parameters<typeof tileCreditOf>[0]));
    if (shown.credit == null) expect('credit' in shown).toBe(false);
  });
});
