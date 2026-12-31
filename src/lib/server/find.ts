/**
 * Round 451: the files two finding pages read: the climates of every species with one ("A climate like yours"), the plants in flower by
 * region, and the list sources' marks. Each is null where this corpus or read has none, and the page says that it is not read yet, never
 * that there is nothing (rule 2). The test copy's five species make their own.
 */
import { product, type Fetch, type Loaded, type Platform, fixtureDossiers } from './dossiers';
import { isLikeTable, LIKE_FILE, type LikeTable } from '$climate/like';
import { LikeTally } from '$dossier/like-table';
import { FLOWER_FILE, isFlowerTable, type FlowerTable } from '$dossier/flowering-regions';
import { browseOf } from '$lib/browse/load.server';
import { keyAt } from '$lib/browse/table';

export async function likeTable(c: Loaded, platform: Platform, fetch: Fetch): Promise<LikeTable | null> {
  const { t } = await browseOf(c, platform, fetch);
  if (c.corpus === 'fixture') {
    const by = fixtureDossiers(), tally = new LikeTally();
    for (let i = 0; i < t.n; i++) { const d = by.get(keyAt(t, i) as never); if (d) tally.add(i, d, t.grown[i]); }
    return tally.table;
  }
  const x = await product<unknown>(c, platform, fetch, LIKE_FILE).catch(() => null);
  return isLikeTable(x, t.n) ? x : null;
}
const fixtureFlowers = import.meta.glob('/fixtures/flowering-regions.json', { eager: true, import: 'default' }) as Record<string, unknown>;
export async function flowersTable(c: Loaded, platform: Platform, fetch: Fetch): Promise<FlowerTable | null> {
  const x = c.corpus === 'fixture' ? fixtureFlowers['/fixtures/flowering-regions.json'] : await product<unknown>(c, platform, fetch, FLOWER_FILE).catch(() => null);
  return isFlowerTable(x) ? x : null;
}
