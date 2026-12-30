/**
 * r445b (round 445; the reviewer's reply 145): the day's new pages are read in the held list sources before they go up, so a food
 * plant's page has its caution on its first day.
 *
 * 1. The daily plan reads them after the index and before anything is sent.
 * 2. New pages: the read is built, sent, checked, and its pointer goes last; the read kept here is then the new one.
 * 3. A page held before that would change stops the run, and is named; `--accept` sends it.
 * 4. No new page sends nothing. A build that fails, or a site that serves another read, stops the run with nothing sent.
 *
 * On 5b5c7824: the plan had no such step ("lists" was not one the script knew) and every test here FAILED.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parsePlan, run, EXIT } from '../../scripts/corpus-step.mjs';
import { compareReads } from '../../scripts/lists-day.mjs';

type Pages = Record<string, Record<string, unknown>>;
function write(root: string, out: string, read: string, pages: Pages) {
  const dir = join(root, out, 's/lists/open');
  mkdirSync(join(dir, read), { recursive: true });
  for (const [i, s] of ['00', '01'].entries()) writeFileSync(join(dir, read, `${s}.json`), JSON.stringify({ v: 1, set: 'open', read, pages: Object.fromEntries(Object.entries(pages).filter(([k]) => Number(k.slice(1)) % 2 === i)) }));
  writeFileSync(join(dir, 'now.json'), JSON.stringify({ v: 1, set: 'open', read, day: '2026-12-31', shards: 2 }));
}
const HELD: Pages = { k2: { 'grin-uses': 'Human food: fruit' }, k3: {} };
async function go(next: Pages, o: { plan?: string; build?: number; serves?: string } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'r445b-'));
  for (const d of ['static/s/v3', 'scripts', 'bulk/data1-counts/ground']) mkdirSync(join(root, d), { recursive: true });
  writeFileSync(join(root, 'scripts/corpus-plan.txt'), `${o.plan ?? 'lists'}\n`);
  for (const d of ['2026-12-17', '2026-12-21']) writeFileSync(join(root, `bulk/data1-counts/ground/ground-tally-${d}.jsonl`), '');
  write(root, 'bulk/lists-out', 'old', HELD);
  const calls: string[] = []; let out = '';
  const exec = async (cmd: string, args: string[], say: (s: string) => void) => {
    const a = args.join(' ');
    if (cmd === 'rclone') { calls.push(a.replace(/ --.*$/, '')); if (args[0] === 'cat') say(JSON.stringify({ read: o.serves ?? 'old' })); return 0; }
    if (!a.includes('list-build.ts')) return 0;
    calls.push(a.slice(a.indexOf('scripts/')));
    if (!o.build) write(root, 'bulk/lists-next', 'new', next);
    return o.build ?? 0;
  };
  const exit = await run({ root, argv: [], exec, fetchCorpus: async () => 'x', fetchLive: async () => null, log: (s: string) => { out += s; }, waitMs: 0, heap: { mb: 1024, why: 'test' } } as never);
  return { exit, calls, out, kept: JSON.parse(readFileSync(join(root, 'bulk/lists-out/s/lists/open/now.json'), 'utf8')).read, changed: existsSync(join(root, 'bulk/lists-changed.txt')) ? readFileSync(join(root, 'bulk/lists-changed.txt'), 'utf8') : null };
}
const CAT = 'cat r2:cultifolio/s/lists/open/now.json', BUILD = 'scripts/list-build.ts bulk static/s/v3 bulk/lists-next --ground bulk/data1-counts/ground/ground-tally-2026-12-21.jsonl';
const SENT = ['copy bulk/lists-next/s/lists/open/new r2:cultifolio/s/lists/open/new', 'check bulk/lists-next/s/lists/open/new r2:cultifolio/s/lists/open/new', 'copy bulk/lists-next/s/lists/open/now.json r2:cultifolio/s/lists/open'];

describe('r445b: the day\'s new pages and the held lists', () => {
  it('1: after the index, before anything goes up', () => {
    const s = parsePlan(readFileSync('scripts/corpus-plan-daily.txt', 'utf8')).map((x: { line: string }) => x.line), i = s.indexOf('lists');
    expect(s[i - 1]).toBe('dossier --index');
    expect(i).toBeLessThan(s.indexOf('upload'));
    expect(s[i + 1]).toMatch(/^review /);
  });
  it('2: new pages are read and sent, the pointer last', async () => {
    const r = await go({ ...HELD, k4: { 'grin-uses': 'Human food: fruit' } });
    expect(r.calls).toEqual([CAT, BUILD, ...SENT]);
    expect(r.out).toContain('3 pages read; 1 new, 0 of the 2 held before changed, 0 "not matched" to "no entry" or back, 0 no longer in the index');
    expect([r.exit, r.kept]).toEqual([EXIT.done, 'new']);
  });
  it('3: a page held before that would change is read first', async () => {
    const next = { ...HELD, k3: { 'grin-uses': 'Environmental: ornamental' }, k4: {} };
    const r = await go(next);
    expect(r.calls).toEqual([CAT, BUILD]);
    expect([r.exit, r.kept, r.changed]).toEqual([EXIT.failed, 'old', 'k3\n']);
    const yes = await go(next, { plan: 'lists --accept' });
    expect([yes.calls, yes.exit, yes.kept]).toEqual([[CAT, BUILD, ...SENT], EXIT.done, 'new']);
  });
  it('3b: a name that fitted two species and now has its own page stops nothing; a caution or a shown line lost does', () => {
    const m = (e: Record<string, unknown>) => new Map([['k2', JSON.stringify(e)]]);
    const kinds = (a: Record<string, unknown>, b: Record<string, unknown>) => { const r = compareReads(m(a), m(b)); return [r.changed.length, r.moved.length]; };
    expect(kinds({ 'seed-dormancy': 10 }, {})).toEqual([0, 1]);
    expect(kinds({}, { 'growth-form': 11 })).toEqual([0, 1]);
    for (const was of ['human food (fruit)', 20, 31, 54]) expect([was, kinds({ 'grin-uses': was }, {})]).toEqual([was, [1, 0]]);
    expect(kinds({ 'grin-uses': 10 }, { 'grin-uses': 'human food (fruit)' })).toEqual([1, 0]);
  });
  it('4: nothing new sends nothing; a failed build or another read stops the run', async () => {
    const same = await go(HELD);
    expect([same.calls, same.exit, same.kept]).toEqual([[CAT, BUILD], EXIT.done, 'old']);
    const bad = await go(HELD, { build: 1 });
    expect([bad.calls, bad.exit, bad.kept]).toEqual([[CAT, BUILD], EXIT.failed, 'old']);
    const other = await go(HELD, { serves: 'another' });
    expect([other.calls, other.exit]).toEqual([[CAT], EXIT.failed]);
    expect(other.out).toContain("the site serves the lists' read another, not old");
  });
});
