/**
 * Round 162 (the look hand-off's 56): a live report's sharing title and description. The title is the card's title by
 * rule; the description the grower's own words, cut at a sentence's end near 160 characters, then their credit; the
 * title's words where the report has none.
 *
 * On d4e6736: the report's page had no description of its own. FAILED.
 */
import { describe, it, expect } from 'vitest';
import { shareTitle, shareWords } from '$lib/growers/card';
import type { Report } from '$lib/growers/report';

const base = (o: Partial<Report> = {}): Report => ({ format: 2, draft: 'dbppppppppp', kind: 'growing', basis: 'record', subject: 'plant', species: { key: 'k1', name: 'Copiapoa cinerea' }, written: '2026-11-29', setting: 'greenhouse', hemisphere: 'north', raised: 'seed', status: { state: 'alive', ageMonths: 40 }, licence: 'CC-BY-4.0', ...o });

describe('r162b: a report shared', () => {
  it('its title is the card\'s, by rule', () => {
    expect(shareTitle(base())).toBe('Copiapoa cinerea, from seed · in a greenhouse when written'); // round 406
  });
  it('short words whole, with the credit', () => {
    expect(shareWords(base({ words: 'Pure pumice, watered weekly in summer.' }), 'Sample Grower')).toBe('Pure pumice, watered weekly in summer. © Sample Grower, CC BY 4.0.');
  });
  it('long words cut at a sentence end near 160 characters', () => {
    const s1 = 'Grown in pure pumice from seed sown in March, potted on twice, and kept dry from November to February in an unheated greenhouse.';
    const w = `${s1} It came through a night of minus three with dry roots. The second winter was harder.`;
    const d = shareWords(base({ words: w }), 'Sample Grower');
    expect(d.startsWith(s1)).toBe(true);
    expect(d.length).toBeLessThan(240);
    expect(d.endsWith('© Sample Grower, CC BY 4.0.')).toBe(true);
  });
  it('no words: the title, then the credit', () => {
    expect(shareWords(base(), 'Sample Grower')).toBe('Copiapoa cinerea, from seed · in a greenhouse when written. © Sample Grower, CC BY 4.0.');
  });
});
