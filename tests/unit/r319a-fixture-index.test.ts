/**
 * r319a, round 319 (the coordinator's D76, way A): the fixture index is the builder's, not kept by hand.
 * 1. The builder's index step (`--fixtures --index`, in a scratch folder, by scripts/dev/r319-fixture-index.ts) writes the
 *    committed fixtures/dossiers/index.json byte for byte, and writes no fixture page again: the fixture is as a build
 *    leaves it, so a field a build adds to the index reaches the served test pages the day the builder adds it.
 * 2. It holds the figures the hand-kept index lacked (round 311's fifth run: no `low`, `rain` or `yr`), on the pages
 *    with a habitat climate, and none on the pages without one.
 * 3. No two fixture pages hold the same photograph: the step marks a photograph held by two species' pages and shows it
 *    on neither (Hesperocyparis lusitanica's three repeated Welwitschia mirabilis's ids 800 to 802 until this round).
 * 1 fails on 463f080c (the index held by hand); 3 fails there too.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fixtureIndex } from '../../scripts/dev/r319-fixture-index';

const V3 = 'fixtures/dossiers/s/v3';
type Entry = { key: string; climate: string; low?: number; rain?: number; yr?: string; night?: number; rd?: unknown };

describe('r319a: the fixture index is the one the builder writes', () => {
  it('1: the step writes the committed index, and no page again', () => {
    const out = fixtureIndex('.');
    expect(out.index).toBe(readFileSync('fixtures/dossiers/index.json', 'utf8'));
    for (const [f, text] of out.pages) expect(text, f).toBe(readFileSync(`${V3}/${f}`, 'utf8'));
  }, 180_000);
  it('2: the habitat figures on the pages with a climate, none on the others', () => {
    const index = JSON.parse(readFileSync('fixtures/dossiers/index.json', 'utf8')) as Entry[];
    const ok = index.filter((e) => e.climate === 'ok');
    expect(ok.length).toBeGreaterThan(0);
    for (const e of ok) expect([e.key, typeof e.low, typeof e.rain, typeof e.yr, typeof e.night, e.rd !== undefined]).toEqual([e.key, 'number', 'number', 'string', 'number', true]);
    for (const e of index.filter((x) => x.climate !== 'ok')) expect([e.key, e.low, e.rain, e.yr, e.night, e.rd]).toEqual([e.key, undefined, undefined, undefined, undefined, undefined]);
  });
  it('3: no photograph is on two fixture pages', () => {
    const seen = new Map<string, string>();
    for (const f of readdirSync(V3).filter((x) => /^[kg]\d+\.json$/.test(x))) {
      const d = JSON.parse(readFileSync(`${V3}/${f}`, 'utf8')) as { key: string; photos?: Array<{ src: string; id: string }> };
      for (const p of d.photos ?? []) {
        const id = `${p.src}/${p.id}`;
        expect(seen.get(id) ?? d.key, `${id} on ${d.key} and ${seen.get(id)}`).toBe(d.key);
        seen.set(id, d.key);
      }
    }
  });
});
