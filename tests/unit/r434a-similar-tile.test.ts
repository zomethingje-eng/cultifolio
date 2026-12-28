/**
 * Round 434 (docs/REVIEW-ROUND-434.md): a similar species' tile gives the average of its coldest month's nights beside the
 * record low, as round 425 said it would. Proves:
 *
 * 1. Every figure a card file holds of a species (`figuresOf`), its count of cultivated records apart, is sent on by the species
 *    page's server, so a figure added to the card cannot be dropped on the way to the tile.
 *
 * On ece5ca4c: 1 FAILED (the average was in the card files of 28 December and not among the fields the page sent).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { figuresOf } from '../../src/lib/dossier/lookups';

describe('r434a', () => {
  it('1: the page sends every figure of a similar species that its card holds', () => {
    const held = Object.keys(figuresOf({ night: 3.3, low: -2.6, rec: 3, sea: 1, grown: 5, rain: 500, wet: 1, yr: 'winter', rd: 0 } as never)).filter((k) => k !== 'grown');
    expect(held).toEqual(expect.arrayContaining(['night', 'low', 'rec', 'sea', 'rain', 'wet', 'yr', 'rd']));
    const line = readFileSync('src/routes/species/[slug]/+page.server.ts', 'utf8').split('\n').find((l) => l.includes('const card = (e: Pick<Card'))!;
    expect(held.filter((k) => !line.includes(`${k}: e.${k}`))).toEqual([]);
  });
});
