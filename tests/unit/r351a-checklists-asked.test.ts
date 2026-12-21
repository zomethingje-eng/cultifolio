/**
 * Round 351 (D119, rule 2): where Kew holds a species' words only under another author, the record says what GBIF's
 * national checklists answered. Three pages are of this kind and have never had them asked (Albuca longifolia g7570556,
 * Monsonia lheritieri g8005942, Ceropegia macrocarpa g9263110: "GBIF's national checklists not asked"). An online build
 * asks them, and until now an empty answer left Kew's half of the sentence alone, with no word that they were asked.
 *
 * On 0cf57ee5: tests 1 and 2 FAILED (1: the detail ended at "which is another name"; 2: a bare "none", Kew's reason lost).
 * Tests 3 to 5 are guards: a refusal is never "holds none", an offline build still says "not asked", and a checklist's
 * countries are reported with no native status.
 */
import { describe, it, expect } from 'vitest';
import { WcvpIndex, bulkFetcher, type WcvpName } from '$dossier/bulk';
import { offlineFetcher } from '$dossier/rederive';
import { distributions } from '$dossier/sources/gbif';
import type { JsonFetcher } from '$dossier/fetch';

const KEY = 9263110;
const KEW = 'Kew holds Ceropegia macrocarpa only under another author (Ceropegia macrocarpa J.N.Haage & E.Schmidt), which is another name';
const name: WcvpName = { id: '1', name: 'Ceropegia macrocarpa', status: 'Unplaced', acceptedId: '', rank: 'Species', authors: 'J.N.Haage & E.Schmidt' };
const kew = () => { const k = new WcvpIndex(); k.addName(name, () => true); return k; };
const asked = (answer: unknown) => {
  const base = (async (url: string) =>
    /\/synonyms/.test(url) ? { status: 'ok', data: { results: [], endOfRecords: true } }
    : /\/distributions/.test(url) ? answer
    : { status: 'ok', data: { key: KEY, canonicalName: 'Ceropegia macrocarpa', scientificName: 'Ceropegia macrocarpa (Sprenger) Bruyns', authorship: '(Sprenger) Bruyns' } }) as unknown as JsonFetcher;
  return distributions(bulkFetcher(base, { wcvp: kew() }) as JsonFetcher, KEY);
};

describe('r351a: the national checklists, asked for a name Kew holds only under another author', () => {
  it('1: asked, and GBIF lists nothing: Kew\'s reason, and that GBIF holds none', async () => {
    expect(await asked({ status: 'ok', data: { results: [] } })).toEqual({ status: 'none', detail: `${KEW}; GBIF holds no national checklist's range for it` });
  });
  it('2: asked, and GBIF answers that it holds nothing for the key: the same', async () => {
    expect(await asked({ status: 'none' })).toEqual({ status: 'none', detail: `${KEW}; GBIF holds no national checklist's range for it` });
  });
  it('3: a refusal or a failure is said as itself, never as holding none', async () => {
    for (const status of ['refused', 'error']) {
      const r = await asked({ status, detail: 'api.gbif.org 503' });
      expect(r.status).toBe(status);
      expect((r as { detail?: string }).detail ?? '').not.toContain('holds no national checklist');
    }
  });
  it('4: offline, they are said as not asked', async () => {
    const net = (async () => { throw new Error('asked the network'); }) as unknown as JsonFetcher;
    const off = offlineFetcher(net, () => ({ key: KEY, scientific: 'Ceropegia macrocarpa', authorship: '(Sprenger) Bruyns' }));
    const r = await distributions(bulkFetcher(off, { wcvp: kew() }) as JsonFetcher, KEY);
    expect(r.status).toBe('none');
    expect((r as { detail?: string }).detail).toContain("GBIF's national checklists not asked");
    expect((r as { detail?: string }).detail).not.toContain('holds no national checklist');
  });
  it('5: a checklist that lists it is taken, as no range of Kew\'s', async () => {
    const r = await asked({ status: 'ok', data: { results: [{ country: 'ZA', source: 'a national checklist' }] } });
    expect(r).toMatchObject({ status: 'ok', data: { wcvp: false, otherAuthor: KEW, rows: [{ country: 'ZA' }] } });
  });
});
