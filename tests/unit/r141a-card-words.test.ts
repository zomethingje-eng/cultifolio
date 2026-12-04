/**
 * Round 141 (GROWERS round 36): a report's card in words, put together by rule.
 *
 * - The title for each way of raising and each setting, and ages of 2 months, 11 months, 1 year and 11 years.
 * - A loss report's tag and chip; the state as of the day written ("Alive at 6 months"), never "alive" today.
 * - The words cut at a sentence end near 280 characters; one long sentence cut at a word.
 * - The facts line holds only what the report holds; nothing reads "none".
 *
 * On ab59c84: FAILED (no $lib/growers/card).
 */
import { describe, it, expect } from 'vitest';
import { cardTitle, ageWords, stateChip, kindTag, basisChip, cutWords, factsLine } from '$lib/growers/card';
import { RAISED, SETTINGS, type Report } from '$lib/growers/report';

const r = (o: Partial<Report> = {}): Report => ({ format: 1, draft: 'dpppppppppp', kind: 'growing', basis: 'record', subject: 'plant', species: { key: 'k1', name: 'Welwitschia mirabilis' }, written: '2026-11-29', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 6 }, licence: 'CC-BY-4.0', ...o });

describe('the title, by rule', () => {
  it('each way of raising and each setting', () => {
    const raised = RAISED.map((x) => cardTitle(r({ raised: x.k })).rest.split(', ')[0]);
    expect(raised).toEqual(['from seed', 'from a cutting', 'from an offset', 'from a division', 'grafted', 'bought as a plant']);
    const settings = SETTINGS.map((x) => cardTitle(r({ setting: x.k })).rest.split(', ')[0]);
    expect(settings).toEqual(['outdoors', 'greenhouse', 'cold frame', 'windowsill', 'under lights', 'indoors']);
    expect(cardTitle(r({ raised: 'seed', setting: 'lights', status: { state: 'alive', ageMonths: 6 } }))).toEqual({ name: 'Welwitschia mirabilis', rest: 'from seed, under lights, six months' });
  });
  it('ages of 2 months, 11 months, 1 year and 11 years', () => {
    expect([2, 11, 12, 132].map((m) => ageWords(m))).toEqual(['2 months', '11 months', '1 year', '11 years']);
    expect([2, 11, 12, 132].map((m) => ageWords(m, true))).toEqual(['two months', 'eleven months', 'one year', 'eleven years']);
    expect(ageWords(14 * 12, true)).toBe('14 years');
  });
});

describe('the chips and the tag', () => {
  it('a loss report says so; the state is as of the day written', () => {
    expect(kindTag(r({ kind: 'loss' }))).toBe('Loss report');
    expect(stateChip(r({ status: { state: 'lost', ageMonths: 14 } }))).toBe('Lost at 1 year');
    expect(stateChip(r())).toBe('Alive at 6 months');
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
    expect(factsLine(r(), (c) => `${c} °C`)).toEqual([]);
    expect(factsLine(r({ since: '2023-05', raised: 'seed', watered: { medianDays: 5, gaps: 4 }, cold: { floorC: 18 } }), (c) => `${c} °C`)).toEqual(['Sown May 2023', 'watered every 5 days, the middle of the last 4 gaps when written' /* round 187: its basis in full */, 'the space no colder than 18 °C']);
  });
});
