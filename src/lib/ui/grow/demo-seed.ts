/**
 * The sample collection a visitor can walk through (round sixty; the product review's 3, the self-review's experience
 * item 5). It is written only into the sample's own database (`$lib/db/demo`: chosen at page load, deleted whole on
 * leaving), only when that database is empty and has not been seeded before (a meta flag in it), and as ordinary
 * records, so what the visitor sees is what a grower's own records would show. The species are the reference's where it
 * has them (with their keys) and common ones typed as a grower would; there are no field numbers and no named sellers,
 * since none would be true.
 *
 * Set out in one commit (round sixty-one; the accessibility review, 4): it was some thirty, one plant at a time, and the
 * first screen of the sample re-laid itself twelve times in five seconds as the rows arrived and re-sorted. The records
 * are the ones the collection's own add, pot-up and follow functions write, built here with their numbers and ids.
 */
import { collection } from '$lib/db/open';
import { updateMeta, type MetaCondition } from '$lib/db/vault';
import { PAGE_IN_DEMO, SEED_MARK, exampleClosed, seedState } from '$lib/db/demo';
import { localDate } from '$core/dates';
import { nextAccession, type NumberingScheme } from '$core/accession';
import { speciesName, speciesSlug } from '$core/names';
import type { Accession, EventType, Location, PlantEvent, Sowing } from '$lib/db/types';

export const SEEDED = 'demoSeeded';

type Spot = 'b1' | 'b2' | 'win';
/** [name, reference key or null, cultivar, place, acquired days ago, price, last watered days ago (null: none recorded), own rhythm in days] */
type P = [string, number | null, string | null, Spot, number, string | null, number | null, number?];
/**
 * Each plant: its name, GBIF key, cultivar, space, days before `HISTORY_FROM` it was acquired, price and watering rhythm.
 * (Round 131 set Lithops at 360 days and Ariocarpus at 725 so that no plant crossed a year before 27 December; round
 * 136 fixed the history to calendar days, so none ever does.)
 */
export const SAMPLE: P[] = [
  ['Copiapoa cinerea', 5384013, null, 'b1', 620, '24', 4],
  ['Copiapoa humilis', 5384999, null, 'b1', 300, '9.50', 4],
  ['Ariocarpus retusus', null, null, 'b1', 725, '15', 4], // 725 and Lithops' 360, not 700 and 330 (round 131): see SAMPLE's note
  ['Astrophytum asterias', null, null, 'b1', 150, '6', 4],
  ['Welwitschia mirabilis', 5411106, null, 'b2', 380, '30', 9, 10],
  ['Lithops lesliei', null, null, 'b2', 360, '3.50', 16],
  ['Conophytum minutum', null, null, 'b2', 210, 'a swap', 16, 28],
  ['Haworthia truncata', null, 'Lime Green', 'b2', 180, '14', 16],
  ['Echeveria agavoides', null, null, 'win', 120, '3', 3],
  ['Crassula ovata', null, 'Gollum', 'win', 800, null, 9]
];
/** Seedlings potted up from the sample's seed batch: with the ten above, twelve plants. */
export const POTTED = 2;

/** The months Bench 1 is kept dry. */
const DRY = [12, 1, 2];

const ago = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return localDate(d); };
/**
 * The day the example's history is counted back from (round 136, the owner's decision 3 of 28 November 2026): its plants'
 * acquired days, the batch's sowing, germination and potting, and so every number those days give, are fixed calendar
 * days, so no day of the year moves a number (a plant numbered by its acquired year crossed into the next year's numbers
 * as today moved on: Lithops lesliei on 27 November 2026). The care since (waterings, feeds, what is due) stays counted
 * from today, so the example still reads as a collection in use.
 */
export const HISTORY_FROM = '2026-11-28';
const fixed = (n: number) => { const [y, m, d] = HISTORY_FROM.split('-').map(Number); const t = new Date(y, m - 1, d); t.setDate(t.getDate() - n); return localDate(t); };

type Rec = { kind: 'location' | 'accession' | 'taxon' | 'sowing'; id: string; fields: Record<string, unknown> };

/**
 * Every record of the sample and every line on its timelines, built before anything is written. Ids are shaped as the
 * collection's own (a letter, the wall time and a counter in base 36, then a device tag), so the day a record was made
 * reads as today, as it would for a grower's. Pure but for the date: tested on its own.
 */
export function sampleRecords(scheme: NumberingScheme, wall: number = Date.now()): { recs: Rec[]; events: Array<Omit<PlantEvent, 'id'>> } {
  let k = 0;
  const id = (p: string) => `${p}${wall.toString(36)}${(k++).toString(36).padStart(2, '0')}sampleseeds0`;
  const recs: Rec[] = [];
  const events: Array<Omit<PlantEvent, 'id'>> = [];
  const place = (l: Omit<Location, 'id'>) => { const r = { ...l, id: id('l') }; recs.push({ kind: 'location', id: r.id, fields: r as unknown as Record<string, unknown> }); return r.id; };
  const gh = place({ name: 'Greenhouse', type: 'greenhouse', indoor: false, floorC: 5, floorHeld: true, waterDays: 10 });
  // Round 426: the dry months are Bench 1's, where the cacti are. Set on the greenhouse they held for Bench 2's winter-growers
  // too, and every plant in it was watered in December in a space kept dry then.
  const b1 = place({ name: 'Bench 1', type: 'bench', parentId: gh, dryMonths: DRY, sort: 1, notes: 'The cacti, in full sun.' });
  const b2 = place({ name: 'Bench 2', type: 'bench', parentId: gh, waterDays: 14, sort: 2, notes: 'The winter-growers and the mesembs.' });
  const win = place({ name: 'Kitchen windowsill', type: 'windowsill', indoor: true, waterDays: 7, dryMonths: [] });
  const where: Record<Spot, string> = { b1, b2, win };
  const taxa = new Map<string, Record<string, unknown>>();
  const taken = new Set<string>();
  const number = (d: string) => { const n = nextAccession(taken, scheme, Number(d.slice(0, 4))); taken.add(n); return n; };
  const made: Accession[] = [];
  for (const [name, key, cultivar, spot, days, price, , own] of SAMPLE) {
    const slug = speciesSlug(name);
    if (!taxa.has(slug)) taxa.set(slug, { name: speciesName(name), gbifKey: key });
    const acquired = fixed(days);
    const sourceFrom = days > 600 ? 'a club plant sale' : days < 200 ? 'a nursery' : null;
    const a: Accession = { id: id('r'), acc: number(acquired), taxonName: name, taxonKey: key, cultivar, nameKind: cultivar ? 'cultivar' : 'species', provenance: 'unknown', status: 'growing', acquired, sourceFrom, sourceForm: 'plant', price, locationId: where[spot], waterDays: own ?? null };
    made.push(a);
    events.push({ acc: a.id, d: acquired, t: 'acquire', note: sourceFrom ? `from ${sourceFrom}` : null });
  }
  made[9].knownAs = 'Jade plant'; // the reference's everyday name for Crassula ovata, so "jade" finds it (round 426)
  made[3].notes = 'Bought as a seedling; the eight ribs are clear now.';
  const line = (i: number, t: EventType, d: number, extra: Partial<PlantEvent> = {}) => events.push({ acc: made[i].id, d: ago(d), t, ...extra });
  // Waterings over the last weeks: each plant's last one, and three before it, its rhythm apart. None in a month its bench is
  // kept dry (round 426), whatever the day the example is opened: Bench 1's go back to November from December on.
  SAMPLE.forEach(([, , , spot, days, , watered, own], i) => {
    if (watered == null) return;
    const every = own ?? (spot === 'b1' ? 10 : spot === 'b2' ? 14 : 7);
    for (let d = watered, n = 0; n < 4 && d < days; d += every) {
      if (spot === 'b1' && DRY.includes(Number(ago(d).slice(5, 7)))) continue;
      line(i, 'water', d);
      n++;
    }
  });
  line(0, 'repot', 40, { note: 'into a clay pot', measures: { pot: 120 } });
  line(2, 'flower', 1, { note: 'Pink, three open.' });
  line(7, 'flower', 70);
  line(4, 'measure', 20, { measures: { h: 38, spread: 210 } });
  line(5, 'note', 5, { note: 'Splitting into new leaves: no water until the old pair is papery.' });
  line(9, 'treat', 25, { used: 'systemic drench', note: 'mealybug at the stem' });
  // A seed batch with its counts, two of its seedlings potted up (as `potUp` writes them: seed of unstated provenance).
  const sown = fixed(60);
  const batch: Sowing = { id: id('s'), no: nextAccession([], { mode: 'prefix', prefix: `S${sown.slice(0, 4)}`, width: 3 }), status: 'active', taxonName: 'Astrophytum asterias', method: 'seed', sown, count: 40, locationId: win, medium: 'fine grit over sieved loam', covered: true, sourceFrom: 'own pollination' } as Sowing;
  events.push({ acc: batch.id, d: fixed(46), t: 'germinate', n: 17 }, { acc: batch.id, d: fixed(35), t: 'germinate', n: 23 });
  const potted = fixed(7);
  const seedlings: Accession[] = Array.from({ length: POTTED }, () => ({ id: id('r'), acc: number(potted), taxonName: batch.taxonName, taxonKey: null, cultivar: null, nameKind: null, parentage: null, fieldNumber: null, provenance: 'unknown', status: 'growing', acquired: potted, sourceFrom: batch.sourceFrom ?? null, sourceRef: null, sourceForm: 'seedling', locationId: b1, sowingId: batch.id, notes: null }) as Accession);
  for (const a of seedlings) events.push({ acc: a.id, d: potted, t: 'acquire', note: `potted up from ${batch.no}` });
  events.push({ acc: batch.id, d: potted, t: 'potup', n: POTTED, plants: seedlings.map((a) => a.id), note: 'the two largest' });
  // One species followed and not grown yet, so the Wanted list has a line.
  taxa.set('aloe-polyphylla', { name: 'Aloe polyphylla', gbifKey: null, followed: true, myNotes: 'Wanted: a seed-grown plant · price seen 18 at the spring sale' });
  for (const a of [...made, ...seedlings]) recs.push({ kind: 'accession', id: a.id, fields: a as unknown as Record<string, unknown> });
  recs.push({ kind: 'sowing', id: batch.id, fields: batch as unknown as Record<string, unknown> });
  for (const [slug, fields] of taxa) recs.push({ kind: 'taxon', id: slug, fields });
  return { recs, events };
}

/**
 * Fill the sample's database once. Refuses outside the sample (this must never write to a grower's own collection: the
 * page's collection, read as it loaded, decides, as the vault's database does), and on a sample that already holds
 * anything or was seeded before (a visitor who removed every plant keeps an empty sample).
 *
 * `held` is called when the example is not set out because it already holds records of the visitor's (round seventy;
 * triage-69 X3; S-D6), for the bar to say so: the visitor otherwise sees an example with nothing of its own in it.
 */
export async function seedDemo(held?: () => void): Promise<boolean> {
  if (!PAGE_IN_DEMO || exampleClosed()) return false;
  await collection.load();
  if (exampleClosed()) return false;
  // One tab at a time, the check and the seed together (round sixty-three, the fix pass; R1, 8): two tabs opening the
  // example at once (Safari reopening several on Today) could both find it empty.
  const locks = typeof navigator !== 'undefined' ? (navigator as Navigator & { locks?: LockManager }).locks : undefined;
  if (!locks) return claimed((me) => seedOnce({ key: CLAIM, value: me }, held));
  return locks.request(SEED_LOCK, () => seedOnce(undefined, held));
}
/**
 * The example's log is empty, read in the seed's own transaction (round seventy; triage-69 X3; S-D6). Without Web Locks
 * a tab could find it empty, be suspended within its claim's minute, and wake to set the seed out over a plant the
 * visitor had added meanwhile in another tab: the two shared a number, the seed's mark fell after the visitor's plant,
 * and Leave deleted it without asking. The vault's `requireEmpty` reads the log itself (a need for R's `vault.ts`, round
 * seventy, applied); the numbers ledger is read as well: any plant or batch the visitor adds writes its number there
 * in its own commit, and a log with neither ledger has no plant or batch in it.
 */
const EMPTY: MetaCondition[] = [{ key: 'issued:accession', absent: true }, { key: 'issued:sowing', absent: true }];
/** The vault's own test of an empty log, in the same transaction (the need for R): passed through `putWith`'s options to the vault's `StoreOpts`. */
const EMPTY_LOG = { requireEmpty: true };
/** The lock the seed is set out under, held by one tab at a time. */
export const SEED_LOCK = 'cultifolio-sample-seed';
/** The meta key a tab without Web Locks claims the seed under, with the time: one tab sets it out, and a claim a reload cut off lapses. */
const CLAIM = 'demoSeeding';
const CLAIM_MS = 60_000;
/**
 * Without Web Locks, the check and the seed are claimed in one transaction instead (round sixty-seven; triage-66 V5;
 * IND-6): the seeded mark was written before the commit, and a commit refused (a full phone) left an empty example
 * marked as set out, for good. Now a seed that fails gives its claim back and is tried again on the next load, and one cut
 * off by a reload is tried again once its claim has lapsed.
 *
 * The claim is a fence, not only a flag (round sixty-nine; triage-68 X6; IND-6): a tab suspended past the minute lost its
 * claim to another, which set the example out, and then woke and appended a second seed (24 plants). The seed's commit
 * now requires, in its own transaction, that the claim is still this tab's and that no seed is marked (`seedOnce`); a
 * stale claimant's commit is refused and writes nothing. And the claim is given back only by its owner: the finally
 * cleared whatever claim was stored, another tab's included.
 */
async function claimed(seed: (me: string) => Promise<boolean>): Promise<boolean> {
  const me = `${Date.now()}:${Math.random().toString(36).slice(2)}`;
  const now = Date.now();
  const got = await updateMeta<string | null>(CLAIM, (had) => {
    const at = typeof had === 'string' ? Number(had.split(':')[0]) : NaN;
    return had && Number.isFinite(at) && now - at < CLAIM_MS && now >= at ? had : me;
  });
  if (got !== me) return false; // another tab is setting it out
  try {
    return await seed(me);
  } finally {
    await updateMeta<string | null>(CLAIM, (had) => (had === me ? null : (had ?? null))).catch(() => { /* the claim is released by its owner; one not released lapses, and the next tab claims it after the wait */ });
  }
}
async function seedOnce(claim?: { key: string; value: string }, held?: () => void): Promise<boolean> {
  // The seed's changes in the log, its mark missing (a reload between an older build's commit and its mark), are marked
  // now, and the example is never set out twice, even when the visitor removed all its plants; nor over a plant of the
  // visitor's own (round sixty-seven; triage-66 V5; S-A7, K2). Read from the log, not the seeded flag alone: a flag
  // written before a commit that failed (a browser without Web Locks, a full phone) left an empty example for good.
  const state = await seedState(SEEDED);
  if (state === 'marked' || state === 'repaired') return false;
  // A log with anything in it, none of it the seed's, is the visitor's: not set out over, whatever it holds (round
  // seventy; triage-69 X3). It was set out over a place or a followed species, and those counted as the seed's.
  if (state === 'other') { held?.(); return false; }
  const { recs, events } = sampleRecords(collection.scheme);
  const [first, ...rest] = recs;
  // One commit for the seed, its seeded mark and its own last arrival number, the boundary Leave counts the visitor's
  // records after (round sixty-seven; triage-66 V5; IND-6, R45-16): written apart, a reload between them left a seeded
  // example with no boundary, and a boundary read from the log a moment later took in an edit made meanwhile.
  // The example still unseeded (no seed's mark: a flag alone, left by an older build's failed commit, is set out over) and
  // the claim still this tab's, read in the same transaction (round sixty-nine; triage-68 X6).
  // Refused (another tab set the example out, or took the claim), nothing was written and nothing is said: it is not the
  // visitor's change, and nothing of theirs was lost.
  // And the log still empty, read in that transaction too (round seventy; triage-69 X3): refused so, the visitor's
  // records are in it, and the bar says why the example has none of its own.
  const put = await collection.putWith(first.kind, first.id, first.fields, events, rest, {
    meta: { [SEEDED]: true },
    markLast: SEED_MARK,
    requireMeta: [{ key: SEED_MARK, absent: true }, ...EMPTY, ...(claim ? [{ key: claim.key, equals: claim.value }] : [])],
    ...EMPTY_LOG
  });
  if (!put.ok) {
    if (put.refused !== SEED_MARK && put.refused !== claim?.key) held?.();
    return false;
  }
  // A collection that could not write the mark in the commit has it found from the seed's own changes (`seedState`).
  await seedState(SEEDED).catch(() => null);
  // The fold's snapshot is written after the seed, so every later page of the example reads it rather than the seed's
  // changes one by one (round sixty-seven; triage-66 V5; S-E1: 432 requests, seven seconds a page in Safari's engine).
  void collection.rebuild().catch(() => {});
  return true;
}
