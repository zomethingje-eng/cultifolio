/**
 * Round 437: iNaturalist follows a name to whatever plant bore it, and an older plant of the same spelling can be another.
 * The page of Genista involucrata Spach, of Türkiye, showed 76 photographs of Polhillia involucrata, a shrub of South
 * Africa once called Genista involucrata (Thunb.) Briq.; three more pages were so. The answers are GBIF's and iNaturalist's
 * of 28 December 2026.
 *
 * 1. A taxon found by the name is not taken where Kew leads its name to another plant: one Kew accepts beside the page's, or an older
 *    name of another, whether or not that other has a page; a hybrid's page too, which GBIF's copy of Kew's list spells without its
 *    sign; and one GBIF holds as this species, or lists among its older names. A kept id is let go the same way (the reviewer's reply 138).
 * 2. Guards: where Kew holds the page's name as a synonym of the taxon's, or the taxon's as one of this plant's, it is taken; and so
 *    is a name Kew does not hold, or holds unplaced, and an older name of this plant's own type, whatever else bore it.
 * 3. The second species list has no line for Primula × pumila, whose observations are another plant's.
 *
 * On 8c7aa757: 1 and 3 FAILED (the taxon taken, "filed by iNaturalist as Polhillia involucrata"; the line there).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { judgeTaxon, taxonFor } from '$dossier/sources/inat';
import { ownNames } from '$dossier/own-names';

const SEARCH: Record<string, unknown[]> = {
  'Genista involucrata': [{ id: 592312, name: 'Polhillia involucrata', rank: 'species', matched_term: 'Genista involucrata' }],
  'Passiflora lawsoniana': [{ id: 1556081, name: 'Passiflora truncata', rank: 'species', matched_term: 'Passiflora lawsoniana' }],
  'Chamaecytisus frivaldszkyanus': [{ id: 1521447, name: 'Cytisus lasiosemius', rank: 'species', matched_term: 'Chamaecytisus frivaldszkyanus' }],
  'Persea borbonia': [{ id: 1649672, name: 'Tamala borbonia', rank: 'species', matched_term: 'Persea borbonia' }],
  'Testia made': [{ id: 7, name: 'Testia unplaced', rank: 'species', matched_term: 'Testia made' }],
  'Testia other': [{ id: 8, name: 'Testia unknown', rank: 'species', matched_term: 'Testia other' }],
  'Cereus testii': [{ id: 5, name: 'Echinopsis testii', rank: 'species', matched_term: 'Cereus testii' }]
};
const KEW: Record<string, unknown[]> = {
  'Polhillia involucrata': [{ canonicalName: 'Polhillia involucrata', taxonomicStatus: 'ACCEPTED' }],
  'Genista involucrata': [{ canonicalName: 'Genista involucrata', taxonomicStatus: 'ACCEPTED' }, { canonicalName: 'Genista involucrata', taxonomicStatus: 'SYNONYM', accepted: 'Polhillia involucrata (Thunb.) B.-E.van Wyk & A.L.Schutte' }],
  'Passiflora truncata': [{ canonicalName: 'Passiflora truncata', taxonomicStatus: 'ACCEPTED' }],
  'Passiflora lawsoniana': [{ canonicalName: 'Passiflora lawsoniana', taxonomicStatus: 'SYNONYM', accepted: 'Passiflora truncata Regel' }, { canonicalName: 'Passiflora lawsoniana', taxonomicStatus: 'ACCEPTED' }],
  'Chamaecytisus frivaldszkyanus': [{ canonicalName: 'Chamaecytisus frivaldszkyanus', taxonomicStatus: 'ACCEPTED' }],
  'Cytisus lasiosemius': [{ canonicalName: 'Cytisus lasiosemius', taxonomicStatus: 'SYNONYM', accepted: 'Chamaecytisus lasiosemius (Boiss.) Pifkó' }],
  'Arachniodes amabilis yakusimensis': [{ canonicalName: 'Arachniodes amabilis yakusimensis', taxonomicStatus: 'SYNONYM', accepted: 'Deparia petersenii subsp. yakusimensis (H.Itô) ined.' }],
  'Tamala borbonia': [{ canonicalName: 'Tamala borbonia', taxonomicStatus: 'SYNONYM', accepted: 'Nectandra hihua (Ruiz & Pav.) Rohwer' }],
  'Testia unplaced': [{ canonicalName: 'Testia unplaced', taxonomicStatus: 'DOUBTFUL' }],
  'Echinopsis testii': [{ canonicalName: 'Echinopsis testii', taxonomicStatus: 'ACCEPTED' }],
  'Cereus testii': [{ canonicalName: 'Cereus testii', taxonomicStatus: 'SYNONYM', accepted: 'Echinopsis testii (Test) Tester' }],
  'Primula pumila': [{ canonicalName: 'Primula pumila', taxonomicStatus: 'SYNONYM', accepted: 'Primula eximia Greene' }, { canonicalName: 'Primula pumila', taxonomicStatus: 'ACCEPTED' }]
};
const f = (async (url: string) => {
  const u = new URL(url), n = u.searchParams.get('name') ?? '', q = u.searchParams.get('q') ?? '';
  if (u.host === 'api.inaturalist.org') return { status: 'ok', data: { results: SEARCH[q] ?? [] } };
  if (u.pathname.endsWith('/species/match')) return { status: 'ok', data: n === 'Arachniodes amabilis yakusimensis' ? { matchType: 'EXACT', usageKey: 2, speciesKey: 1, species: 'Arachniodes amabilis' } : { matchType: 'NONE' } };
  if (u.pathname.endsWith('/species')) return { status: 'ok', data: { results: KEW[n] ?? [] } };
  throw new Error(url);
}) as never;
const reference = { isSpecies: () => false, hasGenus: () => true, byEpithet: () => [], keyOf: () => undefined } as never;
const own = (scientific: string, synonyms: string[] = [], sameType: string[] = []) => ownNames({ scientific, sameType, synonyms, heldElsewhere: undefined });
const ask = (scientific: string, family: string, synonyms: string[] = [], sameType: string[] = []) => taxonFor(f, { scientific, key: 1, family, own: own(scientific, synonyms, sameType), sameType, reference });

describe('r437a: an older plant of the same name', () => {
  it('1: is not this one, by its name or by an id kept', async () => {
    const t = await ask('Genista involucrata', 'Fabaceae');
    expect(t.status).toBe('none');
    expect((t as { detail?: string }).detail).toContain('Kew accepts Polhillia involucrata and Genista involucrata as two species');
    const kept = await judgeTaxon(f, 'Polhillia involucrata', { key: 1, scientific: 'Genista involucrata', family: 'Fabaceae', own: own('Genista involucrata'), reference } as never);
    expect(kept).toMatchObject({ status: 'ok', data: { take: false } });
    expect(await ask('Passiflora lawsoniana', 'Passifloraceae')).toMatchObject({ status: 'none', detail: expect.stringContaining('Kew accepts Passiflora truncata and Passiflora lawsoniana as two species') });
    // A page whose name carries the hybrid's sign is asked for without it.
    expect(await judgeTaxon(f, 'Passiflora truncata', { key: 1, scientific: 'Passiflora × lawsoniana', family: 'Passifloraceae', own: own('Passiflora × lawsoniana'), reference } as never, true)).toMatchObject({ status: 'ok', data: { take: false } });
    // GBIF lists Cytisus lasiosemius among this species' older names, and the variety as this species: Kew's word goes before both.
    for (const gbif of [[], ['Cytisus lasiosemius Boiss.'], ['Cytisus lasiosemius Boiss.', 'Chamaecytisus lasiosemius (Boiss.) Pifkó']]) expect(await ask('Chamaecytisus frivaldszkyanus', 'Fabaceae', gbif), gbif.join()).toMatchObject({ status: 'none', detail: expect.stringContaining('Kew holds Cytisus lasiosemius as a synonym of Chamaecytisus lasiosemius, another species') });
    const variety = await judgeTaxon(f, 'Arachniodes amabilis yakusimensis', { key: 1, scientific: 'Arachniodes amabilis', family: 'Dryopteridaceae', own: own('Arachniodes amabilis'), reference } as never);
    expect(variety).toMatchObject({ status: 'ok', data: { take: false, why: expect.stringContaining('Deparia petersenii') } });
  });
  it('2 (guard): a name Kew holds for this plant is taken as before', async () => {
    expect(await ask('Cereus testii', 'Cactaceae')).toMatchObject({ status: 'ok', data: { id: 5 } });
    expect(await ask('Persea borbonia', 'Lauraceae', ['Tamala borbonia (L.) Raf.'], ['Tamala borbonia'])).toMatchObject({ status: 'ok', data: { id: 1649672 } });
    expect(await ask('Testia made', 'Testaceae')).toMatchObject({ status: 'ok', data: { id: 7 } });
    expect(await ask('Testia other', 'Testaceae')).toMatchObject({ status: 'ok', data: { id: 8 } });
    expect(await judgeTaxon(f, 'Primula pumila', { key: 1, scientific: 'Primula eximia', family: 'Primulaceae', own: own('Primula eximia'), reference } as never, true)).toMatchObject({ status: 'ok', data: { take: true } });
  });
  it('3: the second list', () => {
    const t = readFileSync('scripts/species-queue-second.txt', 'utf8'), rows = t.split(/\r?\n/).filter((l) => l && !l.startsWith('#'));
    expect(rows.some((l) => l.split('\t')[1] === '2564094')).toBe(false);
    expect(t).toContain(`# Queued: ${rows.length.toLocaleString('en-GB')} species`);
  });
});
