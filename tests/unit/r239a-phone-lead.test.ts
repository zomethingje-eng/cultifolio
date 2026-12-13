/**
 * Round 239 (docs/REVIEW-ROUND-239.md; REVIEW-2's round 86): a phone is sent the lead photograph at quality 80. Proves:
 *
 * 1. With `LEAD_PHONE_Q80` on, the species page's phone source and phone preload, and the 500 px candidate of its lead's
 *    srcset, name the `q80/` path of a JPEG lead, and the copy as made of anything else (a PNG, a GIF).
 * 2. The copy step holds the day's upload when a quality-80 size the pages ask could not be made: a copy that does not
 *    answer is asked once more after the rest; made then, it is up; not answered twice, the run says how many and is
 *    unfinished ("run this again", which the corpus step reads as unfinished), so its record holds the upload.
 * 3. The live check asks the species page's phone lead, as the page names it, and fails unless it answers 200 with an
 *    image.
 * 4. /about/how#lead-q80 says the phone's size is made again at quality 80, and no longer that it is the copy as made.
 *
 * On bb75d37: 1 FAILED (the phone's source and preload named /inat/<id>/medium.jpg, `LEAD_PHONE_Q80` off); 2 FAILED (a copy
 * not answered was counted and left, and the run's code stayed 0); 3 FAILED (no phone lead check); 4 FAILED ("A phone's
 * size, and every other photograph, are the copies as made.").
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { phoneImgUrl, imgUrl, imgSrcset, leadImgUrl, IMG_ORIGIN, LEAD_PHONE_Q80 } from '$core/img';
import { photoOf } from '$dossier/photo-size';
import { leadBig, leadQ80 } from '$lib/dossier/img-wanted';
import { makeLeads } from '../../scripts/img-lead';
import { UNFINISHED } from '../../scripts/corpus-step.mjs';

const read = (p: string) => readFileSync(p, 'utf8');
const JPG = 'https://inaturalist-open-data.s3.amazonaws.com/photos/700229466/original.jpg';
const PNG = 'https://inaturalist-open-data.s3.amazonaws.com/photos/700229467/original.png';

describe('r239a 1: the phone asks the q80 copy of a JPEG lead', () => {
  it('the switch is on; a JPEG at q80, a PNG as made', () => {
    expect(LEAD_PHONE_Q80).toBe(true);
    const m = photoOf({ url: JPG }, 'medium');
    expect(phoneImgUrl(m)).toBe(`${IMG_ORIGIN}/q80/inat/700229466/medium.jpg`);
    const p = photoOf({ url: PNG }, 'medium');
    expect(phoneImgUrl(p)).toBe(imgUrl(p));
  });
  it("the species page's phone source, its preload and its srcset's 500 px candidate go through the q80 path", () => {
    const page = read('src/routes/species/[slug]/+page.svelte');
    expect(page).toContain('<link rel="preload" as="image" href={phoneImgUrl(photoOf(hero, \'medium\'))} media="(max-width: 640px)"');
    expect(page).toContain('<source media="(max-width: 640px)" srcset={phoneImgUrl(photoOf(hero, \'medium\'))} />');
    expect(page).toContain('const heroBig = $derived(new Set(hero ? leadQ80(hero, LEAD_PHONE_Q80) : []));');
    // As the page builds it: the 500 px candidate is the q80 copy once it is in the set, as is the large.
    const hero = { url: JPG };
    const set = new Set(leadQ80(hero, true));
    expect(leadQ80(hero, false)).toEqual(leadBig(hero));
    const s = imgSrcset(`${photoOf(hero, 'medium')} 500w, ${photoOf(hero, 'large')} 1024w`, set)!.split(', ');
    expect(s[0]).toBe(`${IMG_ORIGIN}/q80/inat/700229466/medium.jpg 500w`);
    expect(s[1]).toBe(`${leadImgUrl(photoOf(hero, 'large'))} 1024w`);
  });
});

describe('r239a 2: a size not made holds the upload', () => {
  it('asked again after the rest: made the second time, it is up', async () => {
    const root = mkdtempSync(join(tmpdir(), 'r239a-'));
    let n = 0;
    const r = await makeLeads({ root, leads: new Map([['q80/inat/1/medium.jpg', 'inat/1/medium.jpg']]), log: () => {}, encode: async (b) => b.slice(0, 10), lanes: 1,
      fetchCopy: async () => (n++ === 0 ? null : { status: 200, bytes: new Uint8Array(100).fill(1) }), exec: async () => 0 });
    expect(n).toBe(2);
    expect(r.unanswered).toBe(0);
    expect(r.left).toBe(0);
  });
  it('not answered twice: counted, and the copy step makes the run unfinished', async () => {
    const root = mkdtempSync(join(tmpdir(), 'r239a-'));
    const asked: string[] = [];
    const r = await makeLeads({ root, leads: new Map([['q80/inat/2/medium.jpg', 'inat/2/medium.jpg']]), log: () => {}, lanes: 1, fetchCopy: async (k) => { asked.push(k); return null; }, exec: async () => 0 });
    expect(asked).toEqual(['inat/2/medium.jpg', 'inat/2/medium.jpg']);
    expect(r.unanswered).toBe(1);
    expect(r.code).toBe(0);
    const copy = read('scripts/img-copy.ts');
    expect(copy).toContain("else if (r.unanswered) { code = 3; leadLine += ` The upload waits: ${r.unanswered} quality-80 ${r.unanswered === 1 ? 'size was' : 'sizes were'} not made; run this again.`; }");
    expect(UNFINISHED.test(' The upload waits: 1 quality-80 size was not made; run this again.')).toBe(true);
  });
  it('a copy not up (404) is not counted as not made: the page shows no photograph either way', async () => {
    const root = mkdtempSync(join(tmpdir(), 'r239a-'));
    const r = await makeLeads({ root, leads: new Map([['q80/inat/3/medium.jpg', 'inat/3/medium.jpg']]), log: () => {}, lanes: 1, fetchCopy: async () => ({ status: 404 }), exec: async () => 0 });
    expect(r.unanswered).toBe(0);
    expect(r.left).toBe(1);
  });
});

describe('r239a 3 and 4: the live check and /about/how', () => {
  it('the live check asks the phone lead the page names and wants 200 with an image', () => {
    const live = read('scripts/live-check.mjs');
    expect(live).toContain('/media="\\(max-width: 640px\\)"/.test(l)');
    expect(live).toContain("if (!h || h.status !== 200 || !type.startsWith('image/')) fail(`/species/${species}: the phone's lead ${href} answered");
  });
  it('/about/how says the phone size is made at quality 80', () => {
    const how = (read('src/routes/about/how/+page.svelte') + '\n' + read('src/routes/about/privacy/+page.svelte'));
    const li = how.slice(how.indexOf('<li id="lead-q80">'), how.indexOf('</li>', how.indexOf('<li id="lead-q80">')));
    expect(li).toContain('the 500-pixel size a phone takes is made again the same way');
    expect(li).not.toContain("A phone's size, and every other photograph, are the copies as made.");
  });
});
