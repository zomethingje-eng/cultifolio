/**
 * Round 308 (the reviewer's reply 25 and the owner's ruling of 17 December 2026, D74): a name holding "Hottentot" never
 * leads a page; it is set back on every page, now and later, and stays among the page's names, in its data and in the
 * search. The rule is data (`rules` in corrections/hand-list.json) and `handName` answers for it as for an entry, so
 * every reader of a heading (`englishNames`, `shownNames`) follows it without a change of its own.
 *
 * The plan's tests (reply 22, round 314's model): 1 and 2, the species page mounted with a page whose only English name
 * holds the word and with one other, are r314a's, whose set-back names are now the rule's. Here:
 * 1. The rule as data: one rule, its reason and day; it holds the word in any case, inside a compound or a possessive,
 *    on any page; not a word that merely holds the letters after another (no such plant name is known; "Hottentots"
 *    and "Hottentotsvy" are held, since a part that starts with the word is the word).
 * 2. The list is read as before, and a rule that is not one is not read (a word that is not letters, no reason), as an
 *    entry that is not one is not, and the check names its fault.
 * 3. The index's entry and the search row of the two kinds of page: the page with no other English name has none as
 *    its row's name, and is found by the set-back name; the page with one other leads with it, and is found by both.
 * 4. The four pages of 17 December, by name, from their rows as the corpus held them (tests/unit/fixtures/r308b-names.json),
 *    lead with what the ruling says; Carpobrotus edulis and Lycium afrum, round 312's two pages, as the slur rule
 *    leaves them; the other names holding the word stay, set back.
 * 5. The kept words: a name holding "bushman", "bastard", "gypsywort" or "paddy" still leads its page.
 * And no hand-list entry holds a word on the names rule's list: round 176's three such entries (Kaffir lime, Kaffir lily,
 * Squawroot) and round 312's two are taken out, since the rule leaves those names out before the list is read, and
 * /about/corrections, which prints every entry, would otherwise print the words /about/data says are never shown.
 * 6. Round 308b (the reviewer's reply 62, D164): "Wandering Jew" is a rule beside "Hottentot", moved from the names,
 *    where its one entry ("Wandering-Jew") held one spelling: it holds the words as a run of whole words, in any case
 *    and with a hyphen ("Small-leaf Wandering Jew", "Purple wandering Jew", "Wandering-Jew"), and not names that hold
 *    only one of them ("Wandering-sailor", "Jew's mallow"); no names entry is left for it. Hand-list entries still
 *    match one name each.
 * On 8171b33d: 1 and 4 FAILED (no `rules`; the four led with their "Hottentot" names), 3 FAILED (the row's name was
 * the set-back one on the page with one other).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { HAND, handName, readHandList, checkHandEntry } from '$core/hand-list';
import { englishNames, indexNames, shownNames, type IndexEntry, type VernacularName } from '$dossier/index-entry';
import { prepare, search } from '$core/search';
import { slurName } from '$core/names-rule';

type Page = { name: string; slug: string; lead: string | null; rows: VernacularName[] };
const FIX = JSON.parse(readFileSync('tests/unit/fixtures/r308b-names.json', 'utf8')) as { pages: Page[] };
/** The rows the fixture leaves out because they hold a word on the names rule's list, added back as the corpus had them. */
const LISTED: Record<string, Array<[string, string, string]>> = {
  'Carpobrotus edulis': [['Kaffir Fig', 'eng', 'Catalogue of Life']],
  'Lycium afrum': [['Kaffir boxthorn', 'eng', 'GRIN Taxonomy']],
  'Acokanthera oppositifolia': [['Kaffir Poison Bush', 'eng', 'Catalogue of Life']],
  'Rhoicissus rhomboidea': [['Kaffir Rope Wood', 'eng', 'Catalogue of Life']]
};
const rowsOf = (p: Page): VernacularName[] => [...p.rows, ...(LISTED[p.name] ?? []).map(([name, lang, source]) => ({ name, lang, source }))];
const page = (name: string) => FIX.pages.find((p) => p.name === name)!;
const v = (name: string, source = 'A', lang = 'eng') => ({ name, lang, source });
const entry = (name: string, names: { common?: string; commons?: string[]; spellings?: string[] }): IndexEntry => ({ key: `k-${name}`, slug: name.toLowerCase().replace(/\s+/g, '-'), name, photos: 0, open: 0, climate: 'none', ...names }) as IndexEntry;

describe('r308b 1: the rule, as data', () => {
  it('one rule, with its reason and day, and no entry for the four pages', () => {
    // Round 308b: a second rule, "Wandering Jew" (r308b 6).
    expect(HAND.rules!.map((r) => r.word)).toEqual(['Hottentot', 'Wandering Jew']);
    const r = HAND.rules![0];
    expect(r.word).toBe('Hottentot');
    expect(r.day).toBe('2026-12-17');
    expect(r.why.trim()).toBeTruthy();
    for (const n of ['Hottentot\'s Bedding', 'Hottentot Nut', 'Hottentot Tea Everlasting', 'Hottentot Sugarbush']) expect(HAND.names.some((e) => e.name === n), n).toBe(false);
  });
  it('it holds the word in any case, inside a compound or a possessive, on any page', () => {
    for (const n of ['Hottentot Nut', 'hottentot sugarbush', 'HOTTENTOT BEAN', 'Hottentot\'s Bedding', 'Hottentots poison bush', 'Hottentots-bean', 'Hottentotsbean', 'Wild hottentot-tea']) {
      const h = handName(n, 'any-page');
      expect(h, n).not.toBeNull();
      expect(h!.rule, n).toBe('Hottentot');
    }
    expect(handName('Hottentot Nut')?.rule).toBe('Hottentot');
  });
  it('not a name without the word, nor one where it is not a word\'s start', () => {
    for (const n of ['Sweet Moraea', 'Ice plant', 'Bushman\'s-poison', 'Shottentot', 'Bastard Forest Grape']) expect(handName(n, 'any-page'), n).toBeNull();
  });
  it('no entry holds a word on the names rule\'s list: the rule covers the five that did, so /about/corrections prints none', () => {
    for (const e of HAND.names) expect(slurName(e.name), e.name).toBe(false);
    for (const n of ['Kaffir lime', 'Kaffir lily', 'Squawroot', 'Kaffir Fig', 'Kaffir boxthorn']) { expect(slurName(n), n).toBe(true); expect(HAND.names.some((e) => e.name === n), n).toBe(false); }
    expect(englishNames([v('Kaffir lime'), v('Kaffir lime', 'B'), v('Makrut lime')] as never, { genus: 'Citrus hystrix' })).toEqual({ common: 'Makrut lime' });
    expect(englishNames([v('Squawroot'), v('Squawroot', 'B'), v('Blue cohosh')] as never, { genus: 'Caulophyllum thalictroides' })).toEqual({ common: 'Blue cohosh' });
  });
  it('an entry still answers as an entry: its own reason, no rule', () => {
    const h = handName('Hottentot-fig');
    expect(h).not.toBeNull();
    expect(h!.rule).toBeUndefined();
  });
});

describe('r308b 2: the list with rules, read', () => {
  const base = { note: 'x', names: [], photos: [] };
  it('a list with a sound rule reads it; a rule that is not one is not read, and the check says why', () => {
    expect(readHandList({ ...base, rules: [{ word: 'Hottentot', why: 'a reason', day: '2026-12-17' }] }).rules).toHaveLength(1);
    expect(readHandList(base).rules ?? []).toEqual([]);
    for (const bad of [{ word: 'Hotten-tot', why: 'a reason', day: '2026-12-17' }, { word: 'Hotten  tot', why: 'a reason', day: '2026-12-17' }, { word: 'Hottentot', why: '', day: '2026-12-17' }, { word: 'Hottentot', why: 'a reason', day: '17 December' }, { word: 'ab', why: 'a reason', day: '2026-12-17' }])
    { expect(readHandList({ ...base, rules: [bad] }).rules, JSON.stringify(bad)).toEqual([]); expect(checkHandEntry(bad, 'rules'), JSON.stringify(bad)).not.toBeNull(); }
    expect(checkHandEntry({ word: 'Hottentot', why: 'a reason', day: '2026-12-17' }, 'rules')).toBeNull();
    for (const r of HAND.rules ?? []) expect(checkHandEntry(r, 'rules')).toBeNull();
  });
});

describe('r308b 3: the index\'s entry and the search row', () => {
  it('a page whose only English name holds the word: no name for its row, and it is found by that name', () => {
    const n = indexNames([v('Hottentot Sugarbush'), v('Hottentot Sugarbush', 'B')] as never, { genus: 'Protea minima', page: 'protea-minima' });
    expect(n.common).toBeUndefined();
    expect(n.commons).toEqual(['Hottentot Sugarbush']);
    expect(shownNames(n, 'protea-minima')).toEqual([]);
    const e = entry('Protea minima', n);
    const hit = search(prepare([e]), 'hottentot sugarbush');
    expect(hit.map((x) => x.name)).toEqual(['Protea minima']);
    expect(hit[0].common).toBeUndefined();
  });
  it('a page with exactly one other English name: that one is its row\'s name, and both find it', () => {
    const n = indexNames([v('Hottentot Nut'), v('Hottentot Nut', 'B'), v('Hottentot Nut', 'C'), v('Sweet Moraea')] as never, { genus: 'Moraea minima', page: 'moraea-minima' });
    expect(n.common).toBe('Sweet Moraea');
    expect(n.commons).toEqual(['Hottentot Nut']);
    expect(shownNames(n, 'moraea-minima')).toEqual(['Sweet Moraea']);
    const e = entry('Moraea minima', n);
    for (const q of ['hottentot nut', 'sweet moraea']) {
      const hit = search(prepare([e]), q);
      expect(hit.map((x) => x.name), q).toEqual(['Moraea minima']);
      expect(hit[0].common, q).toBe('Sweet Moraea');
    }
  });
});

describe('r308b 4: the pages of 17 December, by name, from their rows as the corpus held them', () => {
  const lead = (name: string) => { const p = page(name); return englishNames(rowsOf(p), { genus: p.name, page: p.slug }); };
  it('the four pages the ruling names lead with the next name, the "Hottentot" names kept among the others', () => {
    for (const name of ['Helichrysum crispum', 'Moraea fugax', 'Helichrysum nudifolium', 'Protea lacticolor']) {
      const p = page(name);
      const n = lead(name);
      expect(n.common, name).toBe(p.lead);
      expect(n.common, name).not.toMatch(/hottentot/i);
      expect((n.commons ?? []).some((c) => /hottentot/i.test(c)), name).toBe(true); // set back, not removed
      expect(shownNames(n, p.slug).slice(0, 3).some((c) => /hottentot/i.test(c)), name).toBe(false);
    }
    expect(lead('Helichrysum crispum').common).toBe('Woolly Everlasting');
    expect(lead('Moraea fugax').common).toBe('Sweet Moraea');
    expect(lead('Helichrysum nudifolium').common).toBe('Icholocholo');
    expect(lead('Protea lacticolor').common).toBe('Baby Sugarbush');
    // the name for a mountain range is set back with the others, and stays among the page's names
    expect(lead('Protea lacticolor').commons).toContain('Hottentot\'s Holland Sugarbush');
  });
  it('round 312\'s two pages, as the slur rule leaves them: Carpobrotus edulis leads with Ice plant, Lycium afrum with none', () => {
    const c = lead('Carpobrotus edulis');
    expect(c.common).toBe('Ice plant');
    expect([c.common, ...(c.commons ?? [])].some((n) => slurName(n))).toBe(false);
    expect(c.commons).toContain('Hottentot-fig'); // round 176's entry: no change, it stands behind three others
    expect(shownNames(c, 'carpobrotus-edulis').slice(0, 3)).not.toContain('Hottentot-fig');
    expect(lead('Lycium afrum')).toEqual({});
  });
});

describe('r308b 5: the kept words still lead', () => {
  it('"bushman", "bastard", "gypsywort" and "paddy": each page leads as before', () => {
    for (const name of ['Acokanthera oppositifolia', 'Rhoicissus rhomboidea', 'Lycopus europaeus', 'Limnophila aromatica']) {
      const p = page(name);
      const n = englishNames(rowsOf(p), { genus: p.name, page: p.slug });
      expect(n.common, name).toBe(p.lead);
      expect(handName(n.common!, p.slug), name).toBeNull();
      expect([n.common, ...(n.commons ?? [])].some((x) => slurName(x)), name).toBe(false);
    }
  });
});

describe('r308b 6: "Wandering Jew", a rule (reply 62)', () => {
  it('is the reviewer\'s line, and no names entry is left for it', () => {
    const r = HAND.rules!.find((x) => x.word === 'Wandering Jew')!;
    expect(r).toEqual({ word: 'Wandering Jew', why: 'an antisemitic name: a name holding it never leads a page, on every page, now and later', day: '2026-12-20' });
    expect(checkHandEntry(r, 'rules')).toBeNull();
    expect(HAND.names.some((e) => /wandering/i.test(e.name))).toBe(false);
  });
  it('holds the words as a run, in any case, with a hyphen, and as a part of a longer name', () => {
    for (const n of ['Wandering Jew', 'Wandering-Jew', 'wandering jew', 'Small-leaf Wandering Jew', 'Purple wandering Jew', 'Wandering Jews', 'Silver wandering-jew'])
      expect(handName(n, 'any-page')?.rule, n).toBe('Wandering Jew');
    for (const n of ['Wandering-sailor', 'Wandering dude', 'Jew\'s mallow', 'Jew wandering', 'Wanderingjew bush'])
      expect(handName(n, 'any-page'), n).toBeNull();
  });
  it('a page leads with another name, and shows a name holding it only fourth, behind "more"', () => {
    const n = englishNames([v('Small-leaf spiderwort'), v('Wandering-sailor'), v('Small-leaf Wandering Jew'), v('Wandering-Jew'), v('Inch plant')] as VernacularName[], { genus: 'Tradescantia fluminensis', genera: new Set(), page: 'tradescantia-fluminensis' } as never);
    const shown = shownNames(n, 'tradescantia-fluminensis');
    expect(shown.slice(0, 3).some((x) => /wandering jew/i.test(x.replace('-', ' ')))).toBe(false);
    expect(shown).toHaveLength(4);
  });
  it('a hand-list entry still matches its one name only', () => {
    const list = { photos: [], keys: [], names: [{ name: 'Negrohead', why: 'a reason', day: '2026-12-03' }], rules: [] };
    expect(handName('Negrohead', 'p', list)).not.toBeNull();
    expect(handName('Little negrohead', 'p', list)).toBeNull();
  });
});
