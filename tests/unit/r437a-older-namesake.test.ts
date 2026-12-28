/**
 * Round 437: iNaturalist follows a name to whatever plant bore it, and an older plant of the same spelling can be another.
 * The page of Genista involucrata Spach, of Türkiye, showed 76 photographs of Polhillia involucrata, a shrub of South
 * Africa once called Genista involucrata (Thunb.) Briq.; three more pages were so. The answers are GBIF's and iNaturalist's
 * of 28 December 2026.
 *
 * 1. A taxon found by the name is not taken where Kew accepts both its name and the page's; a kept id is let go the same way.
 * 2. Guards: where Kew holds the page's name as a synonym alone, or the taxon's name as one of this plant, it is taken.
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
  'Cereus testii': [{ id: 5, name: 'Echinopsis testii', rank: 'species', matched_term: 'Cereus testii' }]
};
const KEW: Record<string, unknown[]> = {
  'Polhillia involucrata': [{ canonicalName: 'Polhillia involucrata', taxonomicStatus: 'ACCEPTED' }],
  'Genista involucrata': [{ canonicalName: 'Genista involucrata', taxonomicStatus: 'ACCEPTED' }, { canonicalName: 'Genista involucrata', taxonomicStatus: 'SYNONYM', accepted: 'Polhillia involucrata (Thunb.) B.-E.van Wyk & A.L.Schutte' }],
  'Echinopsis testii': [{ canonicalName: 'Echinopsis testii', taxonomicStatus: 'ACCEPTED' }],
  'Cereus testii': [{ canonicalName: 'Cereus testii', taxonomicStatus: 'SYNONYM', accepted: 'Echinopsis testii (Test) Tester' }],
  'Primula pumila': [{ canonicalName: 'Primula pumila', taxonomicStatus: 'SYNONYM', accepted: 'Primula eximia Greene' }, { canonicalName: 'Primula pumila', taxonomicStatus: 'ACCEPTED' }]
};
const f = (async (url: string) => {
  const u = new URL(url), n = u.searchParams.get('name') ?? '', q = u.searchParams.get('q') ?? '';
  if (u.host === 'api.inaturalist.org') return { status: 'ok', data: { results: SEARCH[q] ?? [] } };
  if (u.pathname.endsWith('/species/match')) return { status: 'ok', data: { matchType: 'NONE' } };
  if (u.pathname.endsWith('/species')) return { status: 'ok', data: { results: KEW[n] ?? [] } };
  throw new Error(url);
}) as never;
const reference = { isSpecies: () => false, hasGenus: () => true, byEpithet: () => [], keyOf: () => undefined } as never;
const own = (scientific: string) => ownNames({ scientific, sameType: [], synonyms: [], heldElsewhere: undefined });
const ask = (scientific: string, family: string) => taxonFor(f, { scientific, key: 1, family, own: own(scientific), sameType: [], reference });

describe('r437a: an older plant of the same name', () => {
  it('1: is not this one, by its name or by an id kept', async () => {
    const t = await ask('Genista involucrata', 'Fabaceae');
    expect(t.status).toBe('none');
    expect((t as { detail?: string }).detail).toContain('Kew accepts Polhillia involucrata and Genista involucrata as two species');
    const kept = await judgeTaxon(f, 'Polhillia involucrata', { key: 1, scientific: 'Genista involucrata', family: 'Fabaceae', own: own('Genista involucrata'), reference } as never);
    expect(kept).toMatchObject({ status: 'ok', data: { take: false } });
  });
  it('2 (guard): a name Kew holds for this plant is taken as before', async () => {
    expect(await ask('Cereus testii', 'Cactaceae')).toMatchObject({ status: 'ok', data: { id: 5 } });
    expect(await judgeTaxon(f, 'Primula pumila', { key: 1, scientific: 'Primula eximia', family: 'Primulaceae', own: own('Primula eximia'), reference } as never, true)).toMatchObject({ status: 'ok', data: { take: true } });
  });
  it('3: the second list', () => {
    const t = readFileSync('scripts/species-queue-second.txt', 'utf8'), rows = t.split(/\r?\n/).filter((l) => l && !l.startsWith('#'));
    expect(rows.some((l) => l.split('\t')[1] === '2564094')).toBe(false);
    expect(t).toContain(`# Queued: ${rows.length.toLocaleString('en-GB')} species`);
  });
});
