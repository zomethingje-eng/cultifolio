/**
 * Round 102 (docs/PLAN-102.md): the front page's words are /about's, and "Changed lately" is one reader's sentence a
 * round. Rule 5: the pitch and the three principles claim only what /about claims, read from both pages' source; each
 * round has a `reader` line in the changelog's style, and `latestReaders` gives the newest three, newest first.
 *
 * On 2e85918: the front page had no pitch or principles, and `Round` had no `reader`, nor `latestReaders`: every case
 * FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ROUNDS, latestReaders, roundHref } from '$lib/changes/rounds';

const front = readFileSync('src/routes/+page.svelte', 'utf8');
const about = readFileSync('src/routes/about/+page.svelte', 'utf8');
const flat = (s: string) => s.replace(/\s+/g, ' ');

describe('r102b 1: the front page claims only what /about claims', () => {
  // Each phrase the front page says of the site, and the same words on /about.
  // Round 194 (the review hand-off's 72, decision 5): the pitch rewritten; each phrase it says of the site still /about's.
  // Round 271 (UX-5 part 3): the front page rebuilt; each phrase its blocks say of the site, beside /about's words. The
  // licence is named in the footer on every page (the reviewer's reply 10, choice 2), not by the front page.
  const PHRASES = [
    'a figure with its source|every figure with its source',
    'wild records from GBIF|worked out from <Term k="wildRecord">wild records</Term>',
    "kept only where they lie inside|Only records inside a species' native range are used",
    'month by month|species, month by month, worked out from',
    'not care advice|The site gives no care advice of its own', // round 263 (UX-3 110 C): /about's words for what the figures are not
    'signed and dated|each signed and dated',
    'unless you turn on sync|kept <b>on your device</b> unless you turn on sync',
    'no account, no tracking|No account, no tracking, no analytics, no advertising',
    // The reviewer's reply 10, choice 1: /about's "a plant's space set beside its species' habitat figures", the four kinds
    // the species page's lens draws (src/lib/climate/lens-spaces.ts).
    "a plant's space set beside its species' habitat figures|A plant's space, outdoors, in a greenhouse, on a windowsill or under lights, is shown beside its habitat",
    'no analytics',
    'No text about a species is generated',
    'a quotation, a figure with its source, or a template filled in by a fixed rule|Each sentence is a quotation, a figure with its source, or a template filled in by a fixed rule',
    'open source|Free and <a href="/about#source">open source</a>, with no account'
  ];
  it('every phrase is on the front page and on /about', () => {
    for (const p of PHRASES) {
      const [onAbout, onFront = onAbout] = p.split('|');
      expect(flat(front), `front: ${onFront}`).toContain(onFront.replace(/^n/, (c) => c));
      expect(flat(about).toLowerCase(), `about: ${onAbout}`).toContain(onAbout.toLowerCase());
    }
  });
  it('the H1 and the paragraph read their counts from the index, never typed', () => {
    const pitch = front.slice(front.indexOf('<section class="frontpitch"'), front.indexOf('</section>', front.indexOf('<section class="frontpitch"')));
    // Round 271 (UX-5 part 3; amendment 1, the owner's ruling recorded with the rule 5 check: where a species has no native
    // range or is a cultigen its page says so, and the headline is not a break of rule 5).
    expect(flat(pitch)).toContain('<span>Where each plant grows wild.</span> <span class="hg">How others grow it.</span> <span>A record of your own.</span>');
    expect(pitch).toContain('{fmtN(data.total)} species, every figure with its source.');
    // The climate's own count of the whole, never a climate for every species (rule 5), is in "The reference": r102a 2,
    // r194b 1 and r263a 1 read it on the page.
    expect(pitch.replace(/\{[^}]*\}/g, '').replace(/<[^>]*>/g, '')).not.toMatch(/\d/); // no number typed in the words
  });
  it('the mock\'s words that /about does not hold are not used', () => {
    for (const not of ['cited to the file and the day', 'No care sheet is written', 'by a published rule']) expect(front).not.toContain(not);
  });
});

describe('r102b 2: each round says itself in one sentence for a reader', () => {
  it('every round has a reader line in the changelog\'s style', () => {
    for (const r of ROUNDS) {
      expect(r.reader, `round ${r.n}`).toMatch(/^[A-Z0-9"'“‘]/);
      expect(r.reader, `round ${r.n}`).toMatch(/\.$/);
      expect(r.reader, `round ${r.n}`).not.toMatch(/[—!]|\p{Extended_Pictographic}/u);
      expect(r.reader.split(/\s+/).length, `round ${r.n}`).toBeLessThanOrEqual(24);
      expect(r.reader.replace(/\b(?:e\.g|i\.e)\./g, '').split(/\.\s/).length, `round ${r.n}: one sentence`).toBe(1);
    }
  });
  it('latestReaders gives the newest three, newest first, each linking its round', () => {
    const got = latestReaders(3);
    expect(got.map((x) => x.round)).toEqual(ROUNDS.slice(0, 3).map((r) => r.n));
    expect(got.map((x) => x.text)).toEqual(ROUNDS.slice(0, 3).map((r) => r.reader));
    expect(got[0].href).toBe(roundHref(ROUNDS[0].n));
    expect(latestReaders(0)).toEqual([]);
  });
});
