/**
 * Round 202 (docs/REVIEW-ROUND-202.md; the coordinator's note of 5 December 2026, after the common dandelion's rebuild).
 * Proves that a page reading a key the hand list gives it (round 192, `hand`) says so in the lead clause, both in the
 * record (upstream "gbif.occurrences".detail, `kewKeysWords`) and on the page (`kewKeysSentence`, #kew-keys-records):
 *
 * 1. The detail's lead clause names the hand list's key as matched by hand, and does not say Kew's file holds the name as
 *    this plant, which for Taraxacum officinale it does not.
 * 2. Mixed with Kew's or a merged page's keys, each kind is said as what it is; with none, the old words stand.
 * 3. The page's sentence says the same, and does not say "No name was matched to GBIF" of a key matched by hand.
 *
 * On 1242ad0: 1, 2's first test and 3's first two FAILED (the dandelion's detail began "its records are read under GBIF's
 * keys for the names Kew's file holds as this plant, never by a name matched", and the page said "No name was matched to
 * GBIF; the keys are read from Kew's synonymy"); the words of before (2's second, 3's third) passed.
 */
import { describe, it, expect } from 'vitest';
import { kewKeysWords, KEW_KEYS_WORDS } from '$lib/dossier/build-kew';
import { kewKeysSentence } from '$lib/core/no-gbif';

const DANDELION = { key: 5394163, name: 'Taraxacum officinale Weber ex F.H.Wigg.', n: 1389, hand: true as const };

describe('r202a 1: the detail of a page reading a hand key', () => {
  it('leads with the hand list\'s key, matched by hand', () => {
    const w = kewKeysWords([DANDELION]);
    expect(w).toBe('this species has no GBIF key of its own; its records are read under a GBIF key the hand list gives this page, matched by hand, not by the rule');
    expect(w).not.toContain("Kew's file holds");
    expect(w).not.toContain('never by a name matched');
  });
});

describe('r202a 2: mixed keys, each said as what it is', () => {
  it('a hand key with Kew\'s and a merged page\'s', () => {
    expect(kewKeysWords([DANDELION, { hand: false }])).toBe("this species has no GBIF key of its own; its records are read under a GBIF key the hand list gives this page, matched by hand, not by the rule, and under GBIF's keys for the names Kew's file holds as this plant, never by a name matched");
    expect(kewKeysWords([DANDELION, { slug: 'old-page' }])).toContain('and under the GBIF key of a page merged into this one, never by a name matched');
  });
  it('no hand key: the words of before', () => {
    expect(kewKeysWords([{}])).toBe(KEW_KEYS_WORDS);
    expect(kewKeysWords([{ slug: 'x' }])).toBe('this species has no GBIF key of its own; its records are read under the GBIF key of a page merged into this one, never by a name matched');
  });
});

describe('r202a 3: the page\'s sentence', () => {
  it('says the hand key as matched by hand, and no "No name was matched"', () => {
    const s = kewKeysSentence([DANDELION]);
    expect(s).toBe("This species has no GBIF key of its own. Its records are GBIF's under the key the hand list gives this page, matched by hand, not by the rule: 5394163 (Taraxacum officinale Weber ex F.H.Wigg., 1389 records).");
    expect(s).not.toMatch(/No name was matched|Kew's World Checklist holds/);
  });
  it('a Kew key beside it is said apart', () => {
    const s = kewKeysSentence([DANDELION, { key: 1, name: 'Taraxacum sp.', n: 2 }]);
    expect(s).toContain('; and under one read as any page without a key reads them, by no name matched: 1 (Taraxacum sp., 2 records).');
  });
  it('no hand key: the sentence of before', () => {
    expect(kewKeysSentence([{ key: 5599083, name: 'Abelia parvifolia Hemsl.', n: 3 }])).toBe("This species has no GBIF key of its own. Its records are GBIF's under the key of the name Kew's World Checklist holds as this plant: 5599083 (Abelia parvifolia Hemsl., 3 records). No name was matched to GBIF; the keys are read from Kew's synonymy.");
  });
});
