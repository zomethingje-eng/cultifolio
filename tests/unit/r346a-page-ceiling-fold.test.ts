/**
 * Round 346: the reviewer's reply 56 on the first wave of list cards.
 *
 * 1. The page's ceiling: 6,000 bytes of markup for one page's rows together since round 348 (the reviewer's reply 60,
 *    D161): set once as headroom for the lists still planned, a guard against a runaway list and not a measure of the
 *    heaviest page (4,079 B with GloNAF), sized against the planned lists once they are all in. Before it the figure was
 *    the heaviest page plus a margin (reply 56: 3,450; D154: 3,600, the heaviest 3,540 B with round 343's rock words);
 *    that rule still sets each row's own ceiling: the Brazil row's, 900 B (the heaviest, 869 B, once it holds every
 *    type). The build refuses a read with a page or a row over its ceiling (`pagesOverCeiling`, `rowsOverCeiling`, called by scripts/list-build.ts before
 *    anything is written), every card of the read as shown.
 * 2. The Brazil row's list: the entry holds every vegetation type; the row shows four and "and N more." opens the rest
 *    in place, a plain details as the ecoregions' "and N more", or lists them all where the rest is three or fewer.
 *
 * On dd769e9a (the round's first commit) 1 fails (the ceiling was 3,000 and nothing refused a page over it) and 2 fails
 * (the entry held "and N more" as plain words, which opened nothing).
 */
import { describe, it, expect } from 'vitest';
import { GROUND_ROW_BYTES } from '../../src/lib/dossier/ground';
import { foldedHtml, listRowHtml, listRows, pageRowBytes, pagesOverCeiling, rowsOverCeiling, rowCeiling, LIST_BUDGET, LIST_ROW_CEILING, LIST_SECTIONS_ALL, type ListCard, type ListEntry, type ListNow } from '$dossier/lists';
import { LIST_CARDS } from '$dossier/list-cards';

const nowOf = (ids: readonly string[]): ListNow => ({ v: 1, set: 'open', read: '2026-12-19-0badf00d', day: '2026-12-19', shards: 4, sources: ids.map((id) => ({ id, version: LIST_CARDS.find((c) => c.id === id)!.version })) });
const brazil = LIST_CARDS.find((c) => c.id === 'brazil-flora')!;
const veg = (n: number) => Array.from({ length: n }, (_, i) => `type ${String.fromCharCode(97 + i)}`);
const entry = (n: number) => `Substrate: terrestrial.\nVegetation: ${veg(n).join(', ')}.`;
const html = (n: number) => listRowHtml(listRows({ cards: [{ ...brazil, shown: true }], now: nowOf(['brazil-flora']), entries: { 'brazil-flora': entry(n) } }, LIST_SECTIONS_ALL)[0]);

describe('r346a 1: the page\'s ceiling', () => {
  // Round 348 (reply 60, D161): 6,000 B, headroom for the planned lists; the heaviest page with GloNAF is 4,079 B.
  it('6,000 bytes a page (3,600 before round 348), 600 a row, the Brazil row 900 and the e-Flora\'s rows 2,000 and 1,050 (round 418)', () => {
    expect(LIST_BUDGET).toEqual({ row: 600, page: 6000 });
    expect(LIST_ROW_CEILING).toEqual({ 'brazil-flora': 900, 'eflora-habitat': 2000, 'eflora-flowering': 1050 });
  });
  it('a row is counted against its own ceiling, as the read-back counts it: Brazil 900, the rock rows their builder\'s, else 600', () => {
    expect(rowCeiling('brazil-flora', GROUND_ROW_BYTES)).toBe(900);
    expect(rowCeiling('rock-usgs', GROUND_ROW_BYTES)).toBe(800);
    expect(rowCeiling('rock-egdi', GROUND_ROW_BYTES)).toBe(620);
    expect(rowCeiling('eive', GROUND_ROW_BYTES)).toBe(600);
    expect(rowCeiling('rock-usgs')).toBe(600);
  });
  it('a row over its own ceiling is named with its page and bytes; a card with no ceiling of its own is not checked', () => {
    const now = nowOf(['brazil-flora', 'grin-uses']);
    const pages: Array<[string, Record<string, ListEntry>]> = [['k1', { 'brazil-flora': entry(30), 'grin-uses': 'medicines (folklore)' }], ['k2', { 'brazil-flora': entry(5) }]];
    const b1 = Buffer.byteLength(html(30)), b2 = Buffer.byteLength(html(5));
    expect(b1).toBeGreaterThan(b2);
    expect(rowsOverCeiling(LIST_CARDS, now, pages, { 'brazil-flora': b2 - 1 })).toEqual([`k1 brazil-flora ${b1}`, `k2 brazil-flora ${b2}`]);
    expect(rowsOverCeiling(LIST_CARDS, now, pages, { 'brazil-flora': b1 })).toEqual([]);
    expect(rowsOverCeiling(LIST_CARDS, now, pages, {})).toEqual([]);
  });
  it('a page over the ceiling is named with its bytes, heaviest first; one at it or under is not', () => {
    const cards: ListCard[] = LIST_CARDS.filter((c) => c.id === 'grin-uses').map((c) => ({ ...c, shown: false }));
    const now = nowOf(['grin-uses']);
    const long = 'environmental (ornamental, shade/shelter, erosion control, revegetator); medicines (folklore); human food (fruit)';
    const pages: Array<[string, Record<string, ListEntry>]> = [['k1', { 'grin-uses': long }], ['k2', { 'grin-uses': 'medicines (folklore)' }], ['k3', {}]];
    const b1 = pageRowBytes({ cards: cards.map((c) => ({ ...c, shown: true })), now, entries: pages[0][1] });
    const b2 = pageRowBytes({ cards: cards.map((c) => ({ ...c, shown: true })), now, entries: pages[1][1] });
    expect(b1).toBeGreaterThan(b2);
    // The card is counted though the committed card is not shown: a trial's read is measured as it would be drawn.
    expect(pagesOverCeiling(cards, now, pages, b2 - 1)).toEqual([`k1 ${b1}`, `k2 ${b2}`]);
    expect(pagesOverCeiling(cards, now, pages, b2)).toEqual([`k1 ${b1}`]);
    expect(pagesOverCeiling(cards, now, pages, b1)).toEqual([]);
    expect(pagesOverCeiling(cards, now, pages)).toEqual([]);
  });
  it('a card the read does not hold draws nothing and counts nothing', () => {
    const now = nowOf([]);
    expect(pageRowBytes({ cards: LIST_CARDS.map((c) => ({ ...c, shown: true })), now, entries: { 'grin-uses': 'medicines (folklore)' } })).toBe(0);
  });
});

describe('r346a 2: the Brazil row\'s "and N more" opens', () => {
  it('the card folds its vegetation after four, and lists them all where three or fewer are left', () => {
    expect(rowsFold()).toEqual({ after: 'Vegetation: ', at: 4, upTo: 3 });
    for (const n of [1, 4, 5, 7]) {
      const h = html(n);
      expect(h, String(n)).not.toContain('<details');
      expect(h, String(n)).toContain(`Vegetation: ${veg(n).join(', ')}.`);
    }
  });
  it('past seven: four, then "and N more." as a plain details holding the rest', () => {
    const h = html(10);
    expect(h).toContain('Vegetation: type a, type b, type c, type d <details class="ls-more"><summary>and 6 more.</summary><span class="ls-rest"> Type e, type f, type g, type h, type i, type j.</span></details>');
    // No words but the list's are folded: the substrate before it stands whole.
    expect(h).toContain('Substrate: terrestrial. Vegetation:');
  });
  it('words without the list, or not ending a sentence, are drawn as they are', () => {
    const fold = { after: 'Vegetation: ', at: 1, upTo: 0 };
    expect(foldedHtml('Substrate: on rock.', fold)).toBe('Substrate: on rock.');
    expect(foldedHtml('Vegetation: a, b', fold)).toBe('Vegetation: a, b');
    expect(foldedHtml('Vegetation: a, b.', null)).toBe('Vegetation: a, b.');
    expect(foldedHtml('Vegetation: a & b, c.', fold)).toBe('Vegetation: a &amp; b <details class="ls-more"><summary>and 1 more.</summary><span class="ls-rest"> C.</span></details>');
  });
});

function rowsFold() {
  return brazil.rows?.find((r) => r.label === 'In Brazil')?.fold;
}
