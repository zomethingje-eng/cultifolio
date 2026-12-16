/**
 * Round 290 (DATA-1's step 0): the places of a few real pages, for the map sources' example lines (16 SoilTemp, 17 the
 * USGS map, 18 the EGDI map, 19 ultramafic soils), and how many pages each map's region can reach.
 *
 * A place is a cell of the climate grid (0.05°) that holds a wild record, as round 277 counts ecoregions. The dossier
 * keeps the page's open-licence records in range (`occurrences.open`: CC0 and CC BY, which is also what the hand-off
 * reads), not every cell the climate read, so the places here are the open records' cells: fewer than the build would
 * count. The count says so. It reads the index, Kew's distribution and at most a few hundred dossiers; nothing is built.
 *
 *   npx tsx scripts/dev/r290-data1-points.ts --bulk "..\Cultifolio v3\bulk" --index "..\Cultifolio v3\static\s\v3\index.json" \
 *     --corpus "..\Cultifolio v3\static\s\v3" --out "..\Cultifolio v3\bulk\data1-counts"
 *
 * Writes <out>/map-points.tsv (set, key, page, grown, open records, places as "lat,lon;...") and prints each map's reach.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadPlaces, siteOf, type Entry } from './r290-data1-lib';

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const BULK = arg('--bulk') ?? 'bulk', INDEX = arg('--index') ?? 'static/s/v3/index.json', CORPUS = arg('--corpus') ?? 'static/s/v3', OUT = arg('--out') ?? join(BULK, 'data1-counts');
const PER_SET = Number(arg('--pages') ?? 40);

/** Kew's level-3 areas of the lower 48 states (the USGS compilation's cover): region 73 to 78, less Alaska and Hawaii, which Kew files elsewhere. */
const LOWER48_REGIONS = new Set(['73', '74', '75', '76', '77', '78']);
/** Kew's level-2 regions of Europe (the EGDI map's cover, with Turkey's European part; the map also covers Turkey and Cyprus). */
const EUROPE_REGIONS = new Set(['10', '11', '12', '13', '14']);

async function main() {
  mkdirSync(OUT, { recursive: true });
  const index = JSON.parse(readFileSync(INDEX, 'utf8')) as Array<Entry & { climate?: string; low?: number; rec?: number }>;
  const site = siteOf(index);
  const places = await loadPlaces(BULK, new Set(index.filter((e) => e.key.startsWith('k')).map((e) => e.key.slice(1))));
  const nat = (e: Entry) => places.get(e.key.slice(1));
  const withClimate = index.filter((e) => e.rec != null);
  const reach = (regions: Set<string>) => {
    const any = index.filter((e) => [...(nat(e)?.regions ?? [])].some((r) => regions.has(r)));
    const only = any.filter((e) => [...nat(e)!.regions].every((r) => regions.has(r)));
    return { any, only };
  };
  const eu = reach(EUROPE_REGIONS), us = reach(LOWER48_REGIONS);
  const line = (what: string, r: { any: Entry[]; only: Entry[] }) => console.log(`r290 points: ${what}: ${r.any.length} pages Kew gives as native there (${r.only.length} native nowhere else); of the 1,000 most grown ${r.any.filter((e) => site.top.has(e.key)).length}; by group ${site.groups.map((g) => `${g.label} ${r.any.filter((e) => g.keys.has(e.key)).length}`).join(', ')}`);
  console.log(`r290 points: the index, ${index.length} pages; ${withClimate.length} with a habitat climate (16 SoilTemp is a map of the whole land surface: its reach is the pages with places, at most these); of the 1,000 most grown ${withClimate.filter((e) => site.top.has(e.key)).length}`);
  line('18 EGDI (Europe, Kew\'s regions 10 to 14)', eu);
  line('17 USGS (the lower 48 states, Kew\'s regions 73 to 78)', us);
  // The pages read for the example lines: the most grown of each set that hold open records.
  const byGrown = (xs: Entry[]) => [...xs].sort((a, b) => (site.rank.get(a.key) ?? 1e9) - (site.rank.get(b.key) ?? 1e9) || (a.name < b.name ? -1 : 1));
  const sets: Array<[string, Entry[]]> = [['soil', byGrown(withClimate)], ['egdi', byGrown(eu.only)], ['usgs', byGrown(us.only)]];
  const out = ['set\tkey\tpage\tgrown\topen\tplaces'];
  for (const [set, cands] of sets) {
    let taken = 0, read = 0;
    for (const e of cands) {
      if (taken >= PER_SET || read >= PER_SET * 5) break;
      read++;
      let d: { occurrences?: { open?: Array<[number, number, ...unknown[]]> } };
      try { d = JSON.parse(readFileSync(join(CORPUS, `${e.key}.json`), 'utf8')); } catch { continue; }
      const open = d.occurrences?.open ?? [];
      // The climate grid's cells: 0.05°, row 0 the northernmost band (src/lib/climate/grid.ts); a place is its centre.
      const cells = new Map<string, string>();
      for (const p of open) { const row = Math.floor((90 - p[0]) / 0.05), c = Math.floor((p[1] + 180) / 0.05); cells.set(`${row}:${c}`, `${(90 - (row + 0.5) * 0.05).toFixed(3)},${(-180 + (c + 0.5) * 0.05).toFixed(3)}`); }
      if (cells.size < 3) continue;
      taken++;
      out.push([set, e.key, e.name, e.grown ?? '', open.length, [...cells.values()].join(';')].join('\t'));
    }
    console.log(`r290 points: ${set}: ${taken} pages with three places or more, from ${read} dossiers read`);
  }
  writeFileSync(join(OUT, 'map-points.tsv'), out.join('\n') + '\n');
  console.log(`r290 points: wrote ${join(OUT, 'map-points.tsv')}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
