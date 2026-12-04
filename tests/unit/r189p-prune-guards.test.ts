/**
 * The prune's guards (4 December 2026; the owner's two points on the daily prune). The bucket's p/ held 1,069,609 files
 * against 76,543 on disk, no prune having run since 17 November, so the daily plan now ends with `prune`.
 * 1. An exact check before anything is deleted: a file the live manifest names, or a hash its search directories hold,
 *    found on the delete list (keep.txt read short), stops the prune with nothing deleted, by hand or in a plan; so does
 *    a search directory not to hand.
 * 2. A plan's prune deletes no more than three corpora's search files (three times the count on disk in p/); more stops
 *    it with nothing deleted, and the prune by hand, with its dry run, is the way.
 * FAILED before: keep.txt was taken as it came (a short one deleted a live file), and "prune" was not a plan's step.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run, EXIT } from '../../scripts/corpus-step.mjs';

const H = (n: number) => n.toString(16).padStart(32, '0');
const old = new Date(Date.now() - 72 * 3600_000).toISOString().replace(/\.\d+Z$/, 'Z');
let root: string, out: string, calls: Array<{ cmd: string; args: string[] }>;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'r189p-prune-'));
  mkdirSync(join(root, 'static/s/v3/p'), { recursive: true });
  out = '';
  calls = [];
});
/** A bucket listing `listed` (all old), whose live manifest names `named` and a search directory `dir` naming `inDir`; keep.txt lists `keep`. */
function bucket(named: string[], inDir: string[], keep: string[], listed: string[]) {
  const dir = H(900);
  const live = { v: 3, id: 'live0189', built: 'x', species: 3, buckets: 32, postings: 64, files: { ...Object.fromEntries(named.map((h, i) => [`entries/${i}.json`, h])), 'search/top.json': dir } };
  writeFileSync(join(root, 'static/s/v3/manifest.json'), JSON.stringify({ ...live, id: 'aaaa0189' }));
  writeFileSync(join(root, `static/s/v3/p/${dir}.json`), JSON.stringify(Object.fromEntries(inDir.map((h, i) => [`k${i}`, [1, h]]))));
  return async (cmd: string, args: string[], onOutput: (s: string) => void) => {
    calls.push({ cmd, args });
    if (args[0] === 'copyto') { writeFileSync(join(root, 'live-manifest.json'), JSON.stringify(live)); return 0; }
    if (args.includes('--keep-list')) { writeFileSync(join(root, 'keep.txt'), keep.map((h) => `/${h}.json\n`).join('')); return 0; }
    if (args[0] === 'lsf') { onOutput(listed.map((h) => `${old};${h}.json`).join('\n') + '\n'); return 0; }
    if (args[0] === 'delete' && args.includes('--dry-run')) { onOutput(readFileSync(join(root, 'prune.txt'), 'utf8').split('\n').filter(Boolean).map((f) => `NOTICE: ${f}: Skipped delete as --dry-run is set\n`).join('')); return 0; }
    return 0;
  };
}
const go = (argv: string[], exec: ReturnType<typeof bucket>) => run({ root, argv, exec: exec as never, fetchCorpus: async () => 'live0189', log: (s: string) => { out += s; }, waitMs: 0 });
const deleted = () => calls.filter((c) => c.args[0] === 'delete' && !c.args.includes('--dry-run'));

describe('r189p 1: the exact check', () => {
  it('a live file missing from keep.txt stops the prune by hand, nothing deleted', async () => {
    const exec = bucket([H(1), H(2)], [H(3)], [H(2), H(3), H(900)], [H(1), H(2), H(3), H(8), H(900)]);
    expect(await go(['--prune', '--go-on'], exec)).toBe(EXIT.failed);
    expect(out).toMatch(/The prune stopped before deleting: 1 files on the delete list are named by the live manifest/);
    expect(deleted()).toEqual([]);
  });
  it('a key file the search directory names, missing from keep.txt, stops it too', async () => {
    const exec = bucket([H(1)], [H(3)], [H(1), H(900)], [H(1), H(3), H(8), H(900)]);
    expect(await go(['--prune', '--go-on'], exec)).toBe(EXIT.failed);
    expect(deleted()).toEqual([]);
  });
  it('with keep.txt whole, the prune deletes only what nothing names', async () => {
    const exec = bucket([H(1)], [H(3)], [H(1), H(3), H(900)], [H(1), H(3), H(8), H(900)]);
    expect(await go(['--prune', '--go-on'], exec)).toBe(EXIT.done);
    expect(readFileSync(join(root, 'prune.txt'), 'utf8')).toBe(`${H(8)}.json\n`);
  });
});

describe('r189p 2: the plan\'s ceiling', () => {
  it('more than three corpora\'s search files: nothing deleted, the plan goes on', async () => {
    // p/ on disk holds one file (the search directory), so the ceiling is 3; four leavings are over it.
    const exec = bucket([H(1)], [H(3)], [H(1), H(3), H(900)], [H(1), H(3), H(900), H(10), H(11), H(12), H(13)]);
    writeFileSync(join(root, 'plan.txt'), 'prune\n');
    await go(['--plan', 'plan.txt'], exec);
    expect(out).toMatch(/the prune stopped: 4 files is more than three corpora's search files \(3,? three times the 1 on disk in p\/\)/);
    expect(deleted()).toEqual([]);
  });
  it('within it, the plan\'s prune deletes with no stop of its own', async () => {
    const exec = bucket([H(1)], [H(3)], [H(1), H(3), H(900)], [H(1), H(3), H(900), H(10), H(11)]);
    writeFileSync(join(root, 'plan.txt'), 'prune\n');
    await go(['--plan', 'plan.txt'], exec);
    expect(out).toMatch(/2 more than a day old are deleted now/);
    expect(deleted()).toHaveLength(1);
  });
});
