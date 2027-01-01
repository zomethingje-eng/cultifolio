/**
 * Round 141 (GROWERS round 36): a report's card in words, put together by rule.
 *
 * - The title for each way of raising and each setting (its words round 406's), and ages of 2 months, 11 months, 1 year and 11 years.
 * - A loss report's tag and chip; the state as of the day written ("Alive when written", round 406), never "alive" today.
 * - The words cut at a sentence end near 280 characters; one long sentence cut at a word.
 * - The facts line holds only what the report holds; nothing reads "none".
 *
 * Round 458 (one guide; docs/REVIEW-ROUND-458.md): how it was raised is a fact of the card and not of its title, the title no
 * longer says "when written" (the state's chip does), and there is no tag, since every one is a guide.
 *
 * On ab59c84: FAILED (no $lib/growers/card).
 */
import { describe, it, expect } from 'vitest';
import { cardTitle, ageWords, stateChip, basisChip, cutWords } from '$lib/growers/card';
import { factsLine } from './helpers/guide-facts';
import { RAISED, SETTINGS, type Report } from '$lib/growers/report';

const r = (o: Partial<Report> = {}): Report => ({ format: 1, draft: 'dpppppppppp', kind: 'growing', basis: 'record', subject: 'plant', species: { key: 'k1', name: 'Welwitschia mirabilis' }, written: '2026-11-29', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 6 }, licence: 'CC-BY-4.0', ...o });

describe('the title, by rule', () => {
  it('each way of raising and each setting', () => {
    const raised = RAISED.map((x) => factsLine(r({ raised: x.k }), String)[0]);
    expect(raised).toEqual(['from seed', 'from spores' /* round 432 */, 'from a cutting', 'from an offset', 'from a division', 'grafted', 'bought']);
    const settings = SETTINGS.map((x) => cardTitle(r({ setting: x.k })).rest);
    expect(settings).toEqual(['outdoors', 'in a greenhouse', 'in a cold frame', 'on a windowsill', 'under lights', 'indoors', /* round 411: a routine, not where it stood one day */ 'indoors in winter, outside in summer']);
    expect(cardTitle(r({ raised: 'seed', setting: 'lights', status: { state: 'alive', ageMonths: 6 } }))).toEqual({ name: 'Welwitschia mirabilis', rest: 'under lights' });
  });
  it('ages of 2 months, 11 months, 1 year and 11 years', () => {
    expect([2, 11, 12, 132].map((m) => ageWords(m))).toEqual(['2 months', '11 months', '1 year', '11 years']);
  });
});

describe('the chips', () => {
  it('a plant that died says so, with how long it lived with them; the state is as of the day written', () => {
    expect(stateChip(r({ status: { state: 'lost', ageMonths: 14 } }))).toBe('It died after 1 year');
    expect(stateChip(r())).toBe('Alive when written');
    expect(basisChip(r({ basis: 'memory' }))).toBe('From memory');
  });
});

describe('the words cut', () => {
  it('at a sentence end near 280 characters', () => {
    const s = 'A deep pot of pumice. '.repeat(20);
    const c = cutWords(s);
    expect(c.cut).toBe(true);
    expect(c.text.endsWith('.')).toBe(true);
    expect(c.text.length).toBeLessThanOrEqual(320);
  });
  it('one long sentence at a word, with an ellipsis', () => {
    const c = cutWords('word '.repeat(120).trim());
    expect(c.text.endsWith('…')).toBe(true);
    expect(c.text).not.toMatch(/ …$/);
  });
  it('short words are not cut', () => {
    expect(cutWords('Pure pumice.')).toEqual({ text: 'Pure pumice.', cut: false });
  });
});

describe('the facts line', () => {
  it('only what the report holds', () => {
    expect(factsLine(r(), (c) => `${c} °C`)).toEqual(['held 6 months when written']);
    expect(factsLine(r({ status: { state: 'alive' }, since: '2023-05', raised: 'seed', watered: { medianDays: 5, gaps: 4 }, cold: { floorC: 18 } }), (c) => `${c} °C`)).toEqual(['from seed', 'acquired May 2023', 'watered every 5 days, the middle of the last 4 gaps when written' /* round 187: its basis in full */, 'the space is set as no colder than 18 °C']);
  });
});
