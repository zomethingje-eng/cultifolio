/**
 * Round 271 (UX-5 part 3, item 9): the front page's small preview of a collection, three counts and three rows. On a
 * device with plants it is that collection's, read in the browser; otherwise the example collection's, read on the
 * server from the records the example writes (`sampleRecords`), so its batch is the example's real one (S2026-001, 40
 * sown) and never a figure made up for the board.
 *
 * The rows: the newest batch still going and the two plants acquired last, one row a species; three plants where there
 * is no batch.
 */
/** `acquired`: what the rows are ordered by, never printed: the day acquired, or the day added where that is not known (round 380). */
export type PreviewPlant = { no: string; name: string; space: string | null; acquired: string | null };
export type PreviewBatch = { no: string; name: string; sown: number; up: number; /** Round 432: `sown` is pots of spores (`inPots`). */ pots?: boolean };
export type Preview = {
  plants: number;
  spaces: number;
  batches: number;
  rows: Array<{ no: string; name: string; what: string }>;
};

export function previewOf(plants: ReadonlyArray<PreviewPlant>, spaces: number, batches: ReadonlyArray<PreviewBatch>): Preview {
  const byNew = [...plants].sort((a, b) => ((b.acquired ?? '') < (a.acquired ?? '') ? -1 : (b.acquired ?? '') > (a.acquired ?? '') ? 1 : 0));
  const batch = batches[batches.length - 1] ?? null;
  // One row a species: the plants acquired last whose species is not already shown (the batch's included); then, if
  // that leaves too few, the next plants acquired last.
  const want = batch ? 2 : 3;
  const seen = new Set(batch ? [batch.name] : []);
  const picked: PreviewPlant[] = [];
  for (const p of byNew) if (picked.length < want && !seen.has(p.name)) { picked.push(p); seen.add(p.name); }
  for (const p of byNew) if (picked.length < want && !picked.includes(p)) picked.push(p);
  const plantRows = picked.map((p) => ({ no: p.no, name: p.name, what: p.space ?? 'no space set' }));
  const rows = batch ? [...plantRows, { no: batch.no, name: batch.name, what: `${batch.sown} ${batch.pots ? `pot${batch.sown === 1 ? '' : 's'} ` : ''}sown, ${batch.up} up` }] : plantRows;
  return { plants: plants.length, spaces, batches: batches.length, rows };
}

/**
 * The example collection's preview, from the records the example writes (`sampleRecords`, with the default numbering):
 * its plants still growing, its spaces, its batches with their germination as the batch's page counts it (the largest
 * "came up" count).
 */
export async function examplePreview(): Promise<Preview> {
  const { sampleRecords } = await import('./grow/demo-seed');
  const { DEFAULT_SCHEME } = await import('$core/accession');
  const { recs, events } = sampleRecords(DEFAULT_SCHEME);
  const of = (k: string) => recs.filter((r) => r.kind === k).map((r) => r.fields as Record<string, unknown>);
  const spaceName = new Map(of('location').map((l) => [l.id as string, l.name as string]));
  const plants = of('accession').filter((a) => a.status === 'growing').map((a) => ({ no: (a.acc ?? a.id) as string, name: a.taxonName as string, space: spaceName.get(a.locationId as string) ?? null, acquired: (a.acquired as string) ?? null }));
  const batches = of('sowing').filter((s) => s.status === 'active').map((s) => ({ no: (s.no ?? s.id) as string, name: s.taxonName as string, sown: s.count as number, up: Math.max(0, ...events.filter((e) => e.acc === s.id && e.t === 'germinate').map((e) => e.n ?? 0)), pots: s.method === 'spore' }));
  return previewOf(plants, spaceName.size, batches);
}
