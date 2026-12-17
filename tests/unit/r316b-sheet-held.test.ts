/**
 * Round 316: a plant's page waits for its species sheet before drawing what lies under the verbs, and the pages that say
 * so tell the truth of it (rule 5): /about/how gives the ceiling the page uses and the words it shows, and /changes has
 * the round.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ROUNDS } from '$lib/changes/rounds';

const page = readFileSync('src/routes/plants/[acc]/+page.svelte', 'utf8');
const about = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
const ceiling = Number(/const SHEET_CEILING_MS = (\d+);/.exec(page)?.[1]);

describe('r316b: the held part of a plant page, and what the site says of it', () => {
  it('the ceiling is at most a second, and the held line is the page\'s', () => {
    expect(ceiling).toBeGreaterThan(0);
    expect(ceiling).toBeLessThanOrEqual(1000);
    expect(page).toContain('id="sheet-wait" role="status">Reading the species sheet…</p>');
  });
  it('/about/how gives the same ceiling and the same words', () => {
    const li = /<li id="lens-plant">([\s\S]*?)<\/li>/.exec(about)?.[1] ?? '';
    expect(li).toContain(`at most ${ceiling / 1000} s`);
    expect(li).toContain('"Reading the species sheet…"');
    expect(li).toContain('at the foot of the page');
  });
  it('/changes has the round, with the same ceiling', () => {
    const r = ROUNDS.find((x) => x.n === 316);
    expect(r?.lines.join(' ')).toContain(`at most ${ceiling / 1000} s`);
  });
  it('the kept photograph room\'s four lines are the page\'s and /about/how\'s', () => {
    const li = /<li id="lens-plant">([\s\S]*?)<\/li>/.exec(about)?.[1] ?? '';
    for (const w of ["The reference has no photograph of this species", "No species page under this name, so no reference photograph", "The reference was not reached, so its photograph was not asked for", "The reference’s photograph did not load"]) {
      expect(page.replace(/\\u2019/g, '\u2019')).toContain(`'${w}'`);
      expect(li).toContain(`"${w}"`);
    }
  });
});
