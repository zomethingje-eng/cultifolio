/**
 * Round 399 (docs/REVIEW-ROUND-399.md), the small mends. Proves:
 *
 * 1. "fuschia" typed alone is read as fuchsia, its commonest misspelling and two letters out, and the answer says which it
 *    read; "tree fuschia" is Halleria lucida's name and is left as typed.
 * 2. An imported name whose genus is a letter or two out, its epithet right, is offered the reference's name, by an older
 *    name too; a different genus with the same epithet is not.
 *
 * On b89f44a2: 2 FAILED ("missing", both, though the search answers each). 1 FAILED (Halleria lucida, "Tree Fuschia", first, and nothing said).
 */
import { describe, it, expect } from 'vitest';
import { _forgetIndex, type IndexEntry } from '$lib/server/dossiers';
import { resetRateLimits } from '$lib/server/sync';
import { gbifPage } from '$core/page-id';
import { readSearch } from '$lib/import/check';
import { GET } from '../../src/routes/api/search/+server';

const sp = (n: number, name: string, family: string, grown: number, common: string) => ({ key: gbifPage(9_399_000 + n), gbif: 9_399_000 + n, slug: name.toLowerCase().replace(/ /g, '-'), name, family, origin: ['Peru'], photos: 10, open: 3, climate: 'ok', grown, common }) as unknown as IndexEntry;
const IDX = [sp(1, 'Fuchsia magellanica', 'Onagraceae', 5108, 'Hardy fuchsia'), sp(2, 'Fuchsia boliviana', 'Onagraceae', 1180, 'Bolivian fuchsia'), sp(3, 'Halleria lucida', 'Stilbaceae', 236, 'Tree Fuschia')];

describe('r399a 1: a genus in its commonest misspelling', () => {
  const ask = async (q: string) => {
    resetRateLimits(); _forgetIndex();
    const text = JSON.stringify(IDX), url = new URL(`https://cultifolio.com/api/search?q=${encodeURIComponent(q)}&n=6&shape=2`);
    const STORE = { get: async (k: string) => (k === 's/v3/index.json' ? { text: async () => text, json: async () => JSON.parse(text), etag: 'x', body: text } : null), head: async () => null };
    const r = await GET({ params: {}, platform: { env: { STORE } }, fetch: (async () => new Response('', { status: 404 })) as never, url, request: new Request(url), getClientAddress: () => '192.0.2.99', setHeaders: () => {} } as never);
    return (await r.json()) as { hits: IndexEntry[]; relaxed?: { query: string } };
  };
  it('is the genus, and said', async () => {
    for (const q of ['fuschia', 'Fuschias']) {
      const a = await ask(q);
      expect([a.hits[0].name, a.relaxed?.query], q).toEqual(['Fuchsia magellanica', 'fuchsia']);
    }
    const b = await ask('tree fuschia');
    expect([b.hits[0].name, b.relaxed]).toEqual(['Halleria lucida', undefined]);
    expect((await ask('fuchsia')).relaxed).toBeUndefined();
  });
});

describe('r399a 2: a misspelt genus in a sheet', () => {
  const hit = (name: string, syn: string[] = []) => ({ ...sp(9, name, 'x', 1, ''), syn }) as never;
  it('is offered the name, never taken', () => {
    expect(readSearch('Astrophitum asterias', true, [hit('Astrophytum asterias')])).toMatchObject({ s: 'near', why: 'spelling', suggestion: 'Astrophytum asterias' });
    expect(readSearch('Sanseveria trifasciata', true, [hit('Dracaena trifasciata', ['Aletris hyacinthoides', 'Sansevieria trifasciata'])])).toMatchObject({ s: 'near', why: 'spelling', suggestion: 'Dracaena trifasciata' });
    expect(readSearch('Echinopsis elegans', true, [hit('Echeveria elegans')])).toEqual({ s: 'missing' });
    expect(readSearch('Astrophitum', false, [hit('Astrophytum asterias')])).toEqual({ s: 'missing' });
  });
});
