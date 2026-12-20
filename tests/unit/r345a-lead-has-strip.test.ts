/**
 * Round 345 (the coordinator's ruling-2 check of 20 December 2026): the front page's lead always draws the hero's year
 * strip, the one picture WebKit counts on the desktop's first screen while the photographs load (docs/REVIEW-ROUND-345.md).
 * The page's own rule already holds it: `leadOf` gives a lead only from a record whose climate is `ok` with its extremes,
 * and `sixPropsOf`, whose months the strip draws, is null only where the climate is not `ok`. This holds the two rules
 * together, so a change to either that would let a lead go without its strip fails here.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { leadOf } from '../../src/lib/ui/ref/lead-figure';
import { sixPropsOf } from '../../src/lib/ui/ref/six-props';

const ROOT = 'fixtures/dossiers';
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : f.endsWith('.json') ? [p] : []; });
const dossiers = files(ROOT).map((p) => ({ p, d: JSON.parse(readFileSync(p, 'utf8')) })).filter(({ d }) => d && d.climate && d.name && Array.isArray(d.photos));

describe('r345a: a lead always has its year strip', () => {
  it('reads the fixture records, and some give a lead', () => {
    expect(dossiers.length).toBeGreaterThan(3);
    expect(dossiers.some(({ d }) => leadOf(d))).toBe(true);
  });
  it('every fixture record that gives a lead gives the six figures, with twelve months for the strip', () => {
    for (const { p, d } of dossiers) {
      if (!leadOf(d)) continue;
      const six = sixPropsOf(d);
      expect(six, `${p}: a lead with no six figures, so no year strip`).not.toBeNull();
      expect(six!.months, p).toHaveLength(12);
    }
  });
  it('a record whose climate is not ok gives neither a lead nor the six figures', () => {
    const base = dossiers.find(({ d }) => leadOf(d))!.d;
    for (const status of ['pending', 'none', 'error', 'unchecked']) {
      const d = structuredClone(base);
      d.climate = { ...d.climate, status };
      expect(leadOf(d), status).toBeNull();
      expect(sixPropsOf(d), status).toBeNull();
    }
  });
});
