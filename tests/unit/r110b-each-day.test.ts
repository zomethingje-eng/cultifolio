/**
 * Round 110 (docs/PLAN-110.md): the daily plan's `each-day` line. What this proves:
 *
 * 1. A run of an `each-day` plan begun on an earlier UTC day that finished, or that stopped only at day's fills, starts
 *    again at step 1. On the same day it carries on where it was. One stopped at a review or a failure is never started
 *    over.
 * 2. In such a plan a fill that spent its day's allowance, or whose source did not answer, does not hold the index and
 *    the upload. The run ends saying the fill carries on. A fill that failed stops the run. Without `each-day` the round
 *    90 gate holds as before.
 *
 * On 54052e6 a fill whose source did not answer held the index (the first daily run, 23 November 2026, on BHL's
 * silence): the test of it FAILED.
 *
 * On 32d681f there is no `each-day`: parsePlan throws on the line ("is not a step this script knows"), and a finished
 * plan run again the next day only says "every step is done": FAILED.
 */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run, parsePlan, eachDay, newDay, EXIT } from '../../scripts/corpus-step.mjs';
import { bhlLine } from '../../src/lib/dossier/bhl';

const bhlSpent = (day: string) => `${bhlLine({ pages: 48375, asked: 4000, linked: 3100, none: 890, unanswered: 0, notAskable: 8390, before: 4000, held: `www.biodiversitylibrary.org: today's allowance of 4000 requests is spent (UTC ${day}); asked again tomorrow` } as never, day)}\n`;
const PLAN = 'each-day\ndossier --grow 3\ndaily dossier --fill bhl\ndossier --index\nupload\n';

describe('r110b 1: the mark and the rule', () => {
  it('the daily plan in scripts/ parses, its review checks with it, and says each-day (its first run threw on "B = T")', () => {
    const text = readFileSync('scripts/corpus-plan-daily.txt', 'utf8');
    const plan = parsePlan(text);
    expect(eachDay(text)).toBe(true);
    // Round 111: the day's photographs copied after the review and before the upload.
    // Round 135: each day's new pages asked of OpenAlex after BHL.
    // Round 242: the English names from Wikidata of the pages GBIF gives none, one of the day's fills.
    // Round 427: those GBIF holds under an older name, after Wikidata's.
    // Round 385: the type specimen's line of each day's new pages, before the index.
    // Round 453: photographs from GBIF for the pages still without one, after iNaturalist's. Round 461: once in 28 days, iNaturalist's looked for again.
    expect(plan.map((s) => s.kind)).toEqual([...Array(13).fill('dossier'), 'redlist', 'dossier', 'dossier', 'dossier', 'lists', 'review', 'img', 'upload', 'live-check', 'announce', 'prune']); // round 445: the held lists read for the day's pages, after the index; round 436: the seagrasses' climates taken off; round 427: the Red List matched and its climates taken off, before the index; round 399: the taxon two pages hold, and the genera's articles; round 153: IndexNow after the live check; 4 December 2026: the bucket's prune last
    expect(plan.find((s) => s.kind === 'review')?.expects?.length).toBeGreaterThanOrEqual(7);
    expect(plan.find((s) => s.line === 'daily dossier --fill wikidata-names --keyed')?.daily).toBe(true);
  });
  it('each-day marks the plan and is not a step', () => {
    expect(parsePlan(PLAN).map((s) => s.line)).toEqual(['dossier --grow 3', 'daily dossier --fill bhl', 'dossier --index', 'upload']);
    expect(eachDay(PLAN)).toBe(true);
    expect(eachDay('dossier --index # each-day\n')).toBe(false);
  });
  it('a new day starts again only after a run that finished or stopped at its fills', () => {
    const plan = parsePlan(PLAN);
    const st = (started: string, ...s: string[]) => ({ started, steps: s.map((status) => ({ status })) });
    expect(newDay(st('2026-11-22T20:00:00Z', 'done', 'unfinished', 'done', 'done'), plan, '2026-11-23')).toBe(true);
    expect(newDay(st('2026-11-23T01:00:00Z', 'done', 'unfinished', 'done', 'done'), plan, '2026-11-23')).toBe(false);
    expect(newDay(st('2026-11-22T20:00:00Z', 'done', 'done', 'review', 'to do'), plan, '2026-11-23')).toBe(false);
    expect(newDay(st('2026-11-22T20:00:00Z', 'unfinished', 'done', 'done', 'done'), plan, '2026-11-23')).toBe(false); // not a daily step
    expect(newDay(st('2026-11-22T20:00:00Z', 'done', 'done', 'failed', 'to do'), plan, '2026-11-23')).toBe(false);
  });
});

describe('r110b 2: the runner', () => {
  let root = '', out = '', calls: string[] = [];
  const setup = (plan: string) => {
    root = mkdtempSync(join(tmpdir(), 'r110b-'));
    mkdirSync(join(root, 'static/s/v3'), { recursive: true });
    mkdirSync(join(root, 'scripts'));
    writeFileSync(join(root, 'static/s/v3/manifest.json'), JSON.stringify({ v: 3, id: 'aaaa1111', files: {} }));
    writeFileSync(join(root, 'static/s/v3/index.json'), JSON.stringify([{ key: 'g1' }]));
    // Round 111: the upload's guard reads the photograph copy's last run; these runs test the fills, so it is recorded as
    // having asked for every copy of an index written after this one.
    mkdirSync(join(root, 'bulk/img'), { recursive: true });
    writeFileSync(join(root, 'bulk/img/last-run.json'), JSON.stringify({ at: '2026-11-24T00:00:00Z', code: 0, left: 0, indexMtimeMs: Date.now() + 365 * 86400_000 }));
    writeFileSync(join(root, 'scripts/corpus-plan.txt'), plan);
  };
  const runOn = async (day: string, answers: Record<string, { out: string; code: number }>) => {
    out = ''; calls = [];
    const exec = async (cmd: string, args: string[], on: (s: string) => void) => {
      // Round 111's follow-up: the photograph copy, answered as a test says (`img`).
      if (args.includes('scripts/img-copy.ts')) { calls.push('img'); const a = answers.img ?? { out: 'img: done.\n', code: 0 }; on(a.out); return a.code; }
      const i = args.indexOf('scripts/build-dossiers.ts');
      if (i < 0) { if (cmd === 'rclone') calls.push('rclone'); return 0; }
      const key = args.slice(i + 1).join(' ');
      calls.push(key);
      const a = answers[key] ?? { out: '  done.\n', code: 0 };
      on(a.out);
      return a.code;
    };
    return run({ root, argv: [], exec, fetchCorpus: async () => 'aaaa1111', fetchLive: async () => null, log: (s: string) => { out += s; }, now: () => new Date(`${day}T02:00:00Z`), waitMs: 0, heap: { mb: 1024, why: 'test' } });
  };
  const status = () => JSON.parse(readFileSync(join(root, 'corpus-step.json'), 'utf8')).steps.map((s: { status: string }) => s.status);

  it("a fill that spent its allowance does not hold the upload; the next day's run starts at step 1", async () => {
    setup(PLAN);
    const code = await runOn('2026-11-23', { '--fill bhl': { out: bhlSpent('2026-11-23'), code: 3 } });
    expect(code).toBe(EXIT.done);
    // The upload ran: its three rclone lines, then the report of files the bucket holds and the corpus does not.
    expect(calls.slice(0, 7)).toEqual(['--grow 3', '--fill bhl', '--index', '--index-ready', 'rclone', 'rclone', 'rclone']);
    expect(status()).toEqual(['done', 'unfinished', 'done', 'done']);
    expect(out).toMatch(/the day's run is done\. The fills that spent their day's allowance carry on in tomorrow's run: "daily dossier --fill bhl"/);
    // The same day: nothing begins again; the fill is asked again (it stops at once on a spent allowance).
    await runOn('2026-11-23', { '--fill bhl': { out: bhlSpent('2026-11-23'), code: 3 } });
    expect(calls).toEqual(['--fill bhl']);
    // The next day: step 1 again.
    await runOn('2026-11-24', {});
    expect(out).toMatch(/is run each day: the run of 2026-11-23 ended, so today's starts at step 1/);
    expect(calls[0]).toBe('--grow 3');
    expect(status()).toEqual(['done', 'done', 'done', 'done']);
  });
  it('a fill whose source did not answer does not hold the upload either; the same command asks it again (its first run held the index on BHL\'s silence)', async () => {
    setup(PLAN);
    const silent = { out: '  109 citations asked of BHL on 2026-11-23: 21 linked, 9 not answered; stopped: 5 requests in a row not answered: run --fill bhl again (tomorrow, if the day\'s allowance is spent); it asks only what is left.\n', code: 3 };
    expect(await runOn('2026-11-23', { '--fill bhl': silent })).toBe(EXIT.done);
    expect(calls.slice(0, 4)).toEqual(['--grow 3', '--fill bhl', '--index', '--index-ready']);
    expect(status()).toEqual(['done', 'unfinished', 'done', 'done']);
    expect(out).toMatch(/The fills not finished carry on in the next run: "daily dossier --fill bhl".*A source did not answer: run the same command again in an hour or so/);
    await runOn('2026-11-23', {});
    expect(calls).toEqual(['--fill bhl']);
    expect(status()).toEqual(['done', 'done', 'done', 'done']);
  });
  it('a fill that failed still stops the run', async () => {
    setup(PLAN);
    expect(await runOn('2026-11-23', { '--fill bhl': { out: '  Error: something broke\n', code: 1 } })).toBe(EXIT.failed);
    expect(calls).toEqual(['--grow 3', '--fill bhl']);
  });
  it('a run stopped at a review is not started over the next day', async () => {
    setup('each-day\ndossier --grow 3\nreview Read it.\nupload\n');
    expect(await runOn('2026-11-23', {})).toBe(EXIT.review);
    await runOn('2026-11-24', {});
    expect(calls).toEqual([]);
    expect(out).toMatch(/Review before going on/);
  });
  it('without each-day the gate holds: a spent fill stops the run before the index (round 90)', async () => {
    setup('dossier --grow 3\ndaily dossier --fill bhl\ndossier --index\nupload\n');
    expect(await runOn('2026-11-23', { '--fill bhl': { out: bhlSpent('2026-11-23'), code: 3 } })).toBe(EXIT.unfinished);
    expect(calls).toEqual(['--grow 3', '--fill bhl']);
  });
  it('a day\'s copy that asked every photograph goes on to the upload, though its lines say "not answered" (24 November: it held the day\'s upload)', async () => {
    setup('img --asked-once --served-only\nupload\n');
    const said = '  26376 copied this run (2377 MB fetched), 31 not answered, 0 gone at source; 8 min.\nimg: 3967276 copies wanted, 3940630 up before this run, 26376 copied this run (2377 MB), 239 gone at their source, 31 not answered; 31 left, each asked this run, asked again by the next.\n';
    const code = await runOn('2026-11-24', { img: { out: said, code: 0 } });
    expect(status()).toEqual(['done', 'done']);
    expect(calls).toContain('rclone');
    expect(code).toBe(EXIT.done);
  });
  it('a copy that left photographs unasked (exit 3) still holds the upload', async () => {
    setup('img --asked-once --served-only\nupload\n');
    const code = await runOn('2026-11-24', { img: { out: "img: 9000 left (the run's 3 hours are up): run this again.\n", code: 3 } });
    expect(status()[0]).toBe('unfinished');
    expect(calls).not.toContain('rclone');
    expect(code).toBe(EXIT.unfinished);
  });
});
