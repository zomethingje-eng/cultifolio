/**
 * Round 393 (the outside reviews of 24 December 2026): undoing an import counts the plants worked on since, and can leave
 * them. `newestStamp` marks where the import ended; `touchedSince` names the plants with a log line, a photograph or an
 * edit after it, never one untouched, by the stamp or, for a mark kept before this round, by its hour. The plants kept
 * keep their import key, so the same sheet does not add them again, and the space they stand in stays.
 *
 * On af98cffc: FAILED (neither method existed; `undoImport` was given every plant).
 */
import 'fake-indexeddb/auto';
import { wipeMeta } from './helpers/isolate';
import { describe, it, expect, vi } from 'vitest';
import { touchedWords } from '$lib/import/undo';
vi.setConfig({ testTimeout: 60_000 });

describe('r393b: an import undone, the plants worked on since kept', () => {
  it('a line, an edit, a removed line and a photograph since each count; the rest go', async () => {
    vi.resetModules();
    const vault = await import('$lib/db/vault');
    await vault.wipeVault();
    await wipeMeta(vault);
    await vault.setMeta('device', 'aaaaaaaaaaaa');
    const { collection: c } = await import('$lib/db/collection.svelte');
    await c.load();
    const place = await c.addLocation({ name: 'Greenhouse' } as never);
    const added = await c.addAccessions(6, { taxonName: 'Aloe vera', acquired: '2026-10-01', locationId: place.id } as never, Array.from({ length: 6 }, (_, i) => ({ importKey: `k${i}` })));
    const ids = added.map((a) => a.id);
    const mark = { at: new Date().toISOString(), until: c.newestStamp(ids) };
    expect(mark.until).toBeTruthy();
    expect(await c.touchedSince(ids, mark)).toEqual([]);
    await new Promise((r) => setTimeout(r, 5)); // the hour of the mark passed, for the reading without a stamp
    await c.addEvent({ acc: ids[0], d: '2026-10-05', t: 'water' });
    await c.put('accession', ids[2], { notes: 'two heads' });
    await c.remove('event', c.events(ids[3])[0].id);
    await c.addAttachment(ids[4], Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d, 1]), 'permit.pdf', 'cites', null);
    await c.addAccession({ taxonName: 'Lithops lesliei' } as never); // another plant's lines are no matter
    const since = [ids[0], ids[2], ids[3], ids[4]];
    expect(await c.touchedSince(ids, mark)).toEqual(since);
    expect(await c.touchedSince(ids, { at: mark.at })).toEqual(since);
    const r = await c.undoImport(ids.filter((x) => !since.includes(x)), [place.id]);
    expect(r).toEqual({ plants: 2, places: 0, kept: ['Greenhouse'] });
    expect(c.accession(ids[0])).toMatchObject({ importKey: 'k0' });
    expect(c.isRemoved('accession', ids[1])).toBe(true);
    await c.remove('accession', ids[0]);
    expect(await c.touchedSince(ids, mark)).toEqual(since.slice(1)); // a plant already removed is not asked about
  });
  it('the sentence', () => {
    expect(touchedWords(['2024-0003'])).toBe('One of these plants has entries, photographs or changes made since the import (2024-0003).');
    expect(touchedWords(['1', '2', '3', '4', '5', '6', '7'])).toBe('7 of these plants have entries, photographs or changes made since the import (1, 2, 3, 4, 5, 6, …).');
  });
});
