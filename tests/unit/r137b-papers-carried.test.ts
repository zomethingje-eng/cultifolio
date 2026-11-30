/**
 * Round 137: a build keeps the papers OpenAlex's fill wrote (round 133's title rule), while the page's scientific name is
 * the one the fill searched titles for. A build asks OpenAlex nothing and sets literature off (`literatureOff`), so the
 * offline walk that reads every page's climate again from the extended grid would have left 26,405 pages with no papers,
 * and the next fill would have paid to ask for them again.
 *
 * On ab59c84: FAILED (no carryTitleLiterature; the build left `literature` empty and the row "skipped").
 */
import { describe, it, expect } from 'vitest';
import { carryTitleLiterature } from '$dossier/links-carry';
import { LITERATURE_OFF } from '$dossier/sources/openalex';

const paper = { title: 'Welwitschia mirabilis in the Namib', year: 2001, doi: '10.1000/x', url: 'https://doi.org/10.1000/x', authors: ['A. Author'], venue: 'J', kind: 'article', free: true, cited: 12, list: 'cited' };
const prevOf = (status: string, detail: string, name = 'Welwitschia mirabilis') => ({
  name: { scientific: name }, literature: status === 'ok' ? [paper] : [], literatureCounts: { total: status === 'ok' ? 110 : 0, decades: [] as Array<[number, number]> },
  upstream: { openalex: { status, at: '2026-11-28T10:00:00Z', detail } }
}) as never;
const built = (name = 'Welwitschia mirabilis') => ({
  name: { scientific: name }, literature: [] as unknown[], upstream: { openalex: { status: 'skipped', at: '2026-11-29T20:00:00Z', detail: LITERATURE_OFF } }
}) as never as Parameters<typeof carryTitleLiterature>[1];

describe('the fill\'s papers through a build', () => {
  it('carried with their counts and the fill\'s own row while the name is the same', () => {
    const d = built();
    carryTitleLiterature(prevOf('ok', 'title rule: 110 works name it in their title, with a DOI'), d);
    expect(d.literature).toHaveLength(1);
    expect(d.literatureCounts?.total).toBe(110);
    expect(d.upstream.openalex).toEqual({ status: 'ok', at: '2026-11-28T10:00:00Z', detail: 'title rule: 110 works name it in their title, with a DOI' });
  });
  it('a "none" is carried too: the fill asked and found none', () => {
    const d = built();
    carryTitleLiterature(prevOf('none', 'title rule: no article, review, book chapter or preprint with a DOI names it in its title'), d);
    expect(d.upstream.openalex.status).toBe('none');
  });
  it('not carried: another name, a refused asking, or literature off before', () => {
    for (const [p, d] of [
      [prevOf('ok', 'title rule: 110 works', 'Welwitschia bainesii'), built()],
      [prevOf('refused', 'title rule: OpenAlex did not answer'), built()],
      [prevOf('skipped', LITERATURE_OFF), built()]
    ] as const) {
      carryTitleLiterature(p, d);
      expect(d.literature).toEqual([]);
      expect(d.upstream.openalex.detail).toBe(LITERATURE_OFF);
    }
  });
});
