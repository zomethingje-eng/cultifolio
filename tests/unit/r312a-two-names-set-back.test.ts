/**
 * Round 312 (the reviewer's reply 17, 17 December 2026, ahead of round 308): two names set back by the hand list.
 * On the live site Carpobrotus edulis was headed "Kaffir Fig" and Lycium afrum "Kaffir boxthorn" (the DATA-1 session's
 * scan for round 308; the reviewer read both pages). The hand list (round 176) keeps a name from heading a page and
 * from the first three shown, at every read of a page, so two entries set both back with the next deploy and no page
 * is built again; the index's own copy of a heading (search rows, the lists) follows at the next index step. Round 308
 * makes the rule general, for every source and for the search, and these two entries are then redundant.
 *
 * What is held: the list holds both names, each with its reason and the day; with the list as the repo holds it,
 * Carpobrotus edulis is headed by its next English name and Lycium afrum, which has no other, by none (its page then
 * shows its scientific name alone); neither name is among the first three shown; both stay listed, as round 176 rules.
 * On 0493a878 the first two FAILED (no such entries; the headings were the two names): the list read there, not run.
 */
import { describe, it, expect } from 'vitest';
import { HAND, handName } from '$core/hand-list';
import { englishNames } from '$dossier/index-entry';

const v = (name: string, source = 'A', lang = 'eng') => ({ name, lang, source });

describe('r312a: two names set back by the hand list', () => {
  it('the list holds both, each with its reason and the day', () => {
    for (const name of ['Kaffir Fig', 'Kaffir boxthorn']) {
      const e = HAND.names.find((n) => n.name === name);
      expect(e, name).toBeTruthy();
      expect(e!.day).toBe('2026-12-17');
      expect(e!.why).toMatch(/slur/);
      expect(e!.page, 'on every page').toBeUndefined();
    }
  });
  it('whatever the spelling: case, hyphen and space aside', () => {
    for (const n of ['Kaffir fig', 'kaffir-fig', 'KAFFIR FIG', 'Kaffir Boxthorn', 'kaffir-boxthorn']) expect(handName(n), n).not.toBeNull();
    expect(handName('Hottentot fig')).not.toBeNull(); // round 176's own, as before
    expect(handName('Ice plant')).toBeNull();
  });
  it('Carpobrotus edulis is headed by its next English name; the barred one stays listed, not among the first', () => {
    const r = englishNames([v('Kaffir Fig'), v('Kaffir Fig', 'B'), v('Kaffir Fig', 'C'), v('Ice plant')] as never, { genus: 'Carpobrotus edulis' });
    expect(r).toEqual({ common: 'Ice plant', commons: ['Kaffir Fig'] });
  });
  it('Lycium afrum, with no other English name, is headed by none', () => {
    const r = englishNames([v('Kaffir boxthorn'), v('Kaffir boxthorn', 'B')] as never, { genus: 'Lycium afrum' });
    expect(r.common).toBeUndefined();
  });
});
