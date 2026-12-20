/**
 * Round 312 (the reviewer's reply 17, 17 December 2026, ahead of round 308): two names set back by the hand list.
 * On the live site Carpobrotus edulis was headed "Kaffir Fig" and Lycium afrum "Kaffir boxthorn" (the DATA-1 session's
 * scan for round 308; the reviewer read both pages). Round 312 set both back with two hand-list entries, at every read
 * of a page, until round 308 made the rule general.
 *
 * Round 308 (the owner's decision of 17 December 2026, D43): the names rule (`$core/names-rule`) leaves such a name
 * out of every source, so the two entries are taken out of the list and the rule covers both. What is held: the list no
 * longer holds them; the rule holds each, whatever the spelling; Carpobrotus edulis is headed by its next English name
 * and Lycium afrum, which has no other, by none (its page then shows its scientific name alone); neither name is kept
 * among the others, where the hand list kept a set-back name for the search: the rule keeps it out of the search too.
 * With round 312's list and no names rule, the last two FAILED (the set-back name stayed among `commons`).
 */
import { describe, it, expect } from 'vitest';
import { HAND, handName } from '$core/hand-list';
import { englishNames } from '$dossier/index-entry';
import { slurName } from '$core/names-rule';

const v = (name: string, source = 'A', lang = 'eng') => ({ name, lang, source });

describe('r312a: two names round 312 set back, now left out by the names rule', () => {
  it('the list no longer holds them: the rule covers both', () => {
    for (const name of ['Kaffir Fig', 'Kaffir boxthorn']) {
      expect(HAND.names.find((n) => n.name.toLowerCase() === name.toLowerCase()), name).toBeUndefined();
      expect(slurName(name), name).toBe(true);
    }
  });
  it('whatever the spelling: case, hyphen and space aside', () => {
    for (const n of ['Kaffir fig', 'kaffir-fig', 'KAFFIR FIG', 'Kaffir Boxthorn', 'kaffir-boxthorn']) expect(slurName(n), n).toBe(true);
    expect(handName('Hottentot fig')).not.toBeNull(); // round 176's own entry, and round 308's rule
    expect(slurName('Ice plant')).toBe(false);
  });
  it('Carpobrotus edulis is headed by its next English name, and the left-out one is not among the others', () => {
    const r = englishNames([v('Kaffir Fig'), v('Kaffir Fig', 'B'), v('Kaffir Fig', 'C'), v('Ice plant')] as never, { genus: 'Carpobrotus edulis' });
    expect(r).toEqual({ common: 'Ice plant' });
  });
  it('Lycium afrum, with no other English name, is headed by none and holds none', () => {
    const r = englishNames([v('Kaffir boxthorn'), v('Kaffir boxthorn', 'B')] as never, { genus: 'Lycium afrum' });
    expect(r).toEqual({});
  });
});
