/**
 * Round 252 (docs/REVIEW-ROUND-252.md; the owner's three small things of 11 December 2026):
 *
 * 1. the soil is said nowhere on a species page: "Soil pH and texture: not in the reference yet" is gone from the Ground
 *    panel, the facts of "Where it grows wild" and the growers' medium tile (soil is not planned);
 * 2. the Photographs section counts the photographs whose source marks neither, and offers them a pill of their own, so
 *    the groups add up to All (Welwitschia mirabilis read "42 not marked cultivated, 31 in cultivation" against 93: GBIF's
 *    20 were in no count and in no pill);
 * 3. a page a fill wrote after its build says the day it last changed beside the day it was built, in "Where this page
 *    came from" and in the citation (Welwitschia mirabilis: built 2026-11-30, its flowering written 2026-12-09).
 *
 * On 2fb0cffd: 1 FAILED (the three places said the soil); 2 FAILED (no markCounts or marksLine; the pills drew no
 * unmarked kind); 3 FAILED (no changedSince; Provenance said "built 2026-11-30" alone).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import Photos from '$lib/ui/Photos.svelte';
import Provenance from '$lib/ui/Provenance.svelte';

const flat = (h: string) => h.replace(/<!--[\s\S]*?-->/g, '');
const text = (h: string) => flat(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const src = (p: string) => readFileSync(p, 'utf8');

describe('r252a 1: the soil is said nowhere on a species page', () => {
  it('the Ground panel, the facts of "Where it grows wild" and the growers\' tiles say nothing of it', () => {
    for (const f of ['src/lib/ui/ref/HabitatLine.svelte', 'src/routes/species/[slug]/+page.svelte', 'src/lib/growers/FromGrowers.svelte']) {
      expect(flat(src(f)).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''), f).not.toMatch(/soil/i);
    }
    // /about/how says what the facts say: the range across the cells, and nothing of the soil.
    expect(text(src('src/routes/about/how/+page.svelte'))).toContain('points to the range across the cells, or says it is not in the reference yet');
  });
});

describe('r252a 2: the photographs whose source marks neither are counted and shown', async () => {
  const { markCounts, marksLine, NONE_WORDS } = await import('$lib/ui/ref/photos');
  // Welwitschia mirabilis as served on 11 December: 42 iNaturalist not marked, 31 marked cultivated, 20 GBIF unmarked.
  const ph = (n: number, s: string, captive: boolean | null) => Array.from({ length: n }, (_, i) => ({ src: s, id: `${s}${captive}${i}`, url: `https://img.cultifolio.com/${s}/${captive}${i}.jpg`, thumb: `https://img.cultifolio.com/${s}/${captive}${i}-t.jpg`, licence: 'cc-by', attribution: `observer${i % 7}`, captive }));
  const photos = [...ph(42, 'inat', false), ...ph(31, 'inat', true), ...ph(20, 'gbif', null)];
  it('the three counts add up to all 93, and the sentence says the 20', () => {
    const n = markCounts(photos);
    expect(n).toEqual({ wild: 42, cult: 31, none: 20 });
    expect(n.wild + n.cult + n.none).toBe(photos.length);
    expect(marksLine(photos)).toBe("iNaturalist's mark: 42 not marked cultivated, 31 in cultivation; 20 from sources that mark neither.");
    expect(marksLine(photos.filter((p) => p.captive != null))).toBe("iNaturalist's mark: 42 not marked cultivated, 31 in cultivation.");
    expect(marksLine(photos.filter((p) => p.captive == null))).toBe('');
  });
  it('the species page draws a pill for them, and the gallery shows them under it', () => {
    expect(src('src/routes/species/[slug]/+page.svelte')).toContain("{#if noneN}<button type=\"button\" aria-pressed={photoKind === 'none'}");
    const h = text(render(Photos, { props: { photos: photos as never, name: 'Welwitschia mirabilis', strip: true, lead: true, kind: 'none' } }).body);
    expect(h).toContain(NONE_WORDS.row);
    expect(h).not.toContain('cultivated ');
  });
});

describe('r252a 3: a page a fill wrote after its build says the day it last changed', async () => {
  const { changedSince } = await import('$core/dates');
  const built = '2026-11-30T18:39:10.188Z';
  it('changedSince gives the later day, and nothing for a page unchanged since its build', () => {
    expect(changedSince({ built, changed: { on: '2026-12-09' } })).toBe('2026-12-09');
    expect(changedSince({ built, changed: { on: '2026-11-30' } })).toBe(null);
    expect(changedSince({ built, changed: { on: '2026-11-02' } })).toBe(null);
    expect(changedSince({ built })).toBe(null);
  });
  it('"Where this page came from" and the citation say it', () => {
    const h = text(render(Provenance, { props: { dossier: { built, upstream: {}, changed: { on: '2026-12-09', h: 'c8269589b44cd01a' } } as never, datasets: 0 } }).body);
    expect(h).toContain('built 2026-11-30, changed 2026-12-09');
    const h0 = text(render(Provenance, { props: { dossier: { built, upstream: {}, changed: { on: '2026-11-30', h: 'c8269589b44cd01a' } } as never, datasets: 0 } }).body);
    expect(h0).toContain('built 2026-11-30');
    expect(h0).not.toContain('changed');
    expect(src('src/routes/species/[slug]/+page.svelte')).toContain("Page built ${localDateOf(d.built) ?? d.built}${changedAfter ? `, changed ${changedAfter}` : ''}");
  });
});
