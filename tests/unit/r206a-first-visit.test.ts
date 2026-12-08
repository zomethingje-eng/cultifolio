/**
 * Round 206 (docs/REVIEW-ROUND-206.md; the review hand-off's round 78, steps one and three and the small items). Proves:
 *
 * 1. The 500 px sizes a phone's lead and the slots of that size ask are named in one place (`phoneWanted`, `rowPhone`)
 *    that the copy step reads to make them again at quality 80, and they are the very addresses the pages ask: the species
 *    page's phone source (`photoOf(lead, 'medium')`), Compare's hero (the lead's thumbnail), the front page's lead figure
 *    (`photoAt(thumb, 'medium')`) and a plant page's species photograph (the index row's thumbnail).
 * 2. Until every one is made (`LEAD_PHONE_Q80` off), `phoneImgUrl` asks the copy as made, so no page asks a file that is not
 *    there; on, it asks the `q80/` copy of a JPEG and the copy of anything else.
 *
 * On 204 (af32422): 1 and 2 FAILED (none of `phoneWanted`, `rowPhone` or `phoneImgUrl` existed).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseDossier } from '$dossier/schema';
import { heroOf } from '$dossier/dedupe';
import { photoAt, photoOf } from '$dossier/photo-size';
import { showable } from '$lib/ui/ref/photos';
import { phoneWanted, rowPhone, leadWanted } from '$lib/dossier/img-wanted';
import { phoneImgUrl, imgUrl, leadKey, IMG_ORIGIN, LEAD_PHONE_Q80 } from '$core/img';

const d = parseDossier(JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8')));
const index = JSON.parse(readFileSync('fixtures/dossiers/index.json', 'utf8')) as Array<{ key: number | string; thumb?: string }>;

describe('r206a 1: the 500 px sizes, named once for the pages and the copy step', () => {
  const hero = heroOf(d.photos.filter(showable))!;
  const want = phoneWanted(d);
  it("holds the species page's phone source, Compare's hero and the front page's lead figure", () => {
    expect(want).toContain(photoOf(hero, 'medium'));
    expect(want).toContain(hero.thumb ?? hero.url);
    expect(want).toContain(photoAt(hero.thumb!, 'medium'));
    expect(new Set(want).size).toBe(want.length);
  });
  it('none of them is a size a desktop takes, which round 164 makes already', () => {
    for (const u of want) expect(leadWanted(d)).not.toContain(u);
  });
  it("an index row's thumbnail and its 500 px size, as a plant page and the lead figure ask them", () => {
    const row = index.find((e) => e.thumb)!;
    expect(rowPhone(row)).toEqual([...new Set([row.thumb!, photoAt(row.thumb!, 'medium')])]);
    expect(rowPhone({})).toEqual([]);
  });
});

describe('r206a 2: no page asks a copy not yet made', () => {
  const u = 'https://inaturalist-open-data.s3.amazonaws.com/photos/900/medium.jpg';
  // Round 239 (REVIEW-2's 86): on, once the run of 7 December 2026 had made every one; until then this read
  // `expect(LEAD_PHONE_Q80).toBe(false)` and the copy as made.
  it('on since the run that made them: the q80 copy of a JPEG, the copy of anything else', () => {
    expect(LEAD_PHONE_Q80).toBe(true);
    expect(phoneImgUrl(u)).toBe(`${IMG_ORIGIN}/q80/inat/900/medium.jpg`);
    const png = 'https://inaturalist-open-data.s3.amazonaws.com/photos/901/medium.png';
    expect(phoneImgUrl(png)).toBe(imgUrl(png));
  });
  it('the q80 path it will ask is the one the copy step writes', () => {
    expect(leadKey(u)).toBe('q80/inat/900/medium.jpg');
    expect(`${IMG_ORIGIN}/${leadKey(u)}`).toBe(`${IMG_ORIGIN}/q80/inat/900/medium.jpg`);
  });
});
