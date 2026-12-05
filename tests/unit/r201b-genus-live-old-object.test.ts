/**
 * Round 201b (5 December 2026): a species page's genus read survives an object that does not know the op.
 *
 * Deployed as version 7d111e66 (main 941092c), 38 of the live check's 40 species pages answered 500, and the deploy was
 * rolled back to ee9fb7fd. The counter object still ran the code of the build before round 197, whose registry answers an
 * op it does not know with undefined. `genusLive` read `.byKey` of that inside its success handler, outside the catch, so
 * the TypeError failed every species page with another species in its genus. The gates never met it: their object always
 * runs the same build as the Worker. genusLive now says such an answer as not read (null, rule 2).
 *
 * On 941092c: "genusLive is null for an answer without byKey" FAILED (TypeError: Cannot read properties of undefined).
 */
import { describe, it, expect } from 'vitest';
import { genusLive } from '$lib/server/growers-read';

/** A platform whose "growers" object answers every registry op with `answer`. */
const platformAnswering = (answer: () => Promise<unknown>) => ({
  env: { COUNTERS: { idFromName: (n: string) => n, get: () => ({ growers: answer }) } },
}) as never;

describe('r201b: genusLive and an object on older code', () => {
  it('genusLive is null for an answer without byKey (an object before round 197)', async () => {
    await expect(genusLive(platformAnswering(async () => undefined), 'Sorbus', ['k1'])).resolves.toBeNull();
    await expect(genusLive(platformAnswering(async () => ({ ok: false })), 'Sorbus', ['k1'])).resolves.toBeNull();
  });
  it('null when the object throws, the counts when it answers', async () => {
    await expect(genusLive(platformAnswering(async () => { throw new Error('gone'); }), 'Sorbus')).resolves.toBeNull();
    await expect(genusLive(platformAnswering(async () => ({ byKey: { k1: 2 } })), 'Sorbus', ['k1'])).resolves.toEqual({ k1: 2 });
  });
});
