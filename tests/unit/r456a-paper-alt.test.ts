/**
 * Round 456, from the reviewer's reading of round 454 live.
 *   1. A lead photograph's text for a screen reader reads on from "photograph": "photograph from a paper by …" where the paper names no
 *      photographer; every other credit as it stands. The species page and Compare both take it from `photoAlt`.
 *   2. The published file's LICENSE names papers among the photographs' sources, and the field that names the paper.
 * On 8e20cde1 (round 455) `photoAlt` is not exported, and the LICENSE names three sources: FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { photoAlt } from '../../src/lib/ui/ref/head';
import { buildBundle } from '../../scripts/export-corpus-lib';

describe('r456a: a picture from a paper, said aloud and in the published file', () => {
  it('reads on from "photograph"', () => {
    expect(photoAlt({ attribution: 'From a paper by Eker and others (PhytoKeys, 2016), CC BY 4.0; the paper names no photographer' })).toBe('photograph from a paper by Eker and others (PhytoKeys, 2016), CC BY 4.0; the paper names no photographer');
    expect(photoAlt({ attribution: 'Q. Li, CC BY 4.0, from a paper by Chen and others (PhytoKeys, 2025)' })).toBe('photograph Q. Li, CC BY 4.0, from a paper by Chen and others (PhytoKeys, 2025)');
    expect(photoAlt({ attribution: 'From Grower, CC BY 4.0' }), 'a name that begins so').toBe('photograph From Grower, CC BY 4.0');
    expect(photoAlt({ attribution: 'CC0' })).toBe('photograph author not stated, CC0');
  });
  it('on both pages', () => {
    for (const f of ['src/routes/species/[slug]/+page.svelte', 'src/routes/compare/+page.svelte']) expect(readFileSync(f, 'utf8'), f).toMatch(/; \$?\{photoAlt\((?:c\.)?hero\)\}/);
  });
  it('names papers in the LICENSE', () => {
    const d = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
    const b = buildBundle({ index: [{ key: d.key, slug: d.slug, name: d.name.scientific }] as never, dossiers: new Map([[d.key, d]]) as never }, { version: 't', homepage: 'h', repo: 'r', today: '2026-12-31' });
    expect(Object.entries(b.files).find(([f]) => f === 'LICENSE.md')![1]).toContain('iNaturalist, GBIF, Wikimedia Commons and open-access papers, per photo; `paper` names the paper and the figure a picture is from');
  });
});
