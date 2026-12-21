/**
 * Round 350t, part 3: the put-back, scripted (scripts/put-back.mjs), with every command stubbed: nothing here reaches
 * Cloudflare or R2.
 *
 * What it proves: without --go each mode does nothing and shows what it would do; with --go the version mode reads what
 * is live, deploys the old version at 100% with wrangler, reads again and runs the live check, saying before and after;
 * the manifest and lists modes read the object, copy the saved file to its place with --s3-no-check-bucket, read it
 * back, refuse when the bytes differ, and run the live check in an empty folder; no command deletes, syncs or moves
 * anything; a bad id or a file of the wrong kind is refused before any command; and a token in the environment is never
 * printed, even in a failing command's lines.
 *
 * On b1cd2a69: there was no put-back script, and every put-back was typed by hand. Every test here FAILED on the missing
 * module.
 */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as pb from '../../scripts/put-back.mjs';

const P = pb as unknown as {
  main: (argv: string[], io?: object) => number;
  REMOTE: { manifest: string; lists: string };
  VERSION: number;
  redact: (t: string, env: Record<string, string>) => string;
};
const ID_OLD = '0f6a1b2c-3d4e-4f50-8a1b-2c3d4e5f6a7b';
const ID_NEW = '9e8d7c6b-5a49-4382-9716-a5b4c3d2e1f0';
const dir = () => mkdtempSync(join(tmpdir(), 'r350tc-'));

type Call = { cmd: string; args: string[]; cwd?: string };
/** A stub for every command: answers by what is asked. */
function stub(answers: { status?: (c: Call) => Record<string, number> | number; out: (c: Call, i: number) => string | Buffer; err?: string }) {
  const calls: Call[] = [];
  const said: string[] = [];
  const exec = (cmd: string, args: string[], opts: { cwd?: string }) => {
    const c = { cmd, args, cwd: opts.cwd };
    calls.push(c);
    const st = typeof answers.status === 'function' ? answers.status(c) : 0;
    return { status: typeof st === 'number' ? st : 0, stdout: Buffer.from(answers.out(c, calls.length - 1)), stderr: Buffer.from(answers.err ?? '') };
  };
  return { calls, said, io: { exec, say: (s: string) => said.push(s), env: { CLOUDFLARE_API_TOKEN: 'cf-token-SECRET-123456', RCLONE_CONFIG_R2_SECRET_ACCESS_KEY: 'r2-key-SECRET-654321' } } };
}
const status = (id: string) => JSON.stringify({ id: 'dep', versions: [{ version_id: id, percentage: 100 }] });
const isLive = (c: Call) => c.args.some((a) => a.endsWith('live-check.mjs'));

describe('the put-back script (round 350t)', () => {
  it('1. without --go nothing is run, and what it would do is shown', () => {
    const s = stub({ out: () => '' });
    expect(P.main(['version', ID_OLD], s.io)).toBe(2);
    expect(s.calls).toHaveLength(0);
    const said = s.said.join('\n');
    expect(said).toContain(`npx wrangler versions deploy ${ID_OLD}@100 --yes`);
    expect(said).toContain('node scripts/live-check.mjs');
    expect(said).toContain('nothing done: run again with --go');
  });

  it('2. version --go: reads what is live, deploys the old version at 100%, reads again, runs the live check', () => {
    let reads = 0;
    const s = stub({ out: (c) => (c.args.includes('status') ? status(reads++ === 0 ? ID_NEW : ID_OLD) : isLive(c) ? 'live-check passed' : '') });
    expect(P.main(['version', ID_OLD, '--go'], s.io)).toBe(0);
    expect(s.calls.map((c) => c.args.slice(0, 3).join(' '))).toEqual(['wrangler deployments status', 'wrangler versions deploy', 'wrangler deployments status', expect.stringContaining('live-check.mjs')]);
    expect(s.calls[1].args).toEqual(['wrangler', 'versions', 'deploy', `${ID_OLD}@100`, '--yes', '--message', 'put back by scripts/put-back.mjs']);
    const said = s.said.join('\n');
    expect(said).toContain(`live before: ${ID_NEW} at 100%`);
    expect(said).toContain(`live after:  ${ID_OLD} at 100%`);
    expect(said).toContain('the live check passed');
  });

  it('3. manifest --go: reads, copies the saved file with --s3-no-check-bucket, reads it back, live check in an empty folder', () => {
    const f = join(dir(), 'manifest.prev.json');
    const saved = JSON.stringify({ v: 3, id: 'm-old', built: '2026-12-19T07:00:00Z', species: 1 });
    writeFileSync(f, saved);
    let reads = 0;
    const s = stub({ out: (c) => (c.args[0] === 'cat' ? (reads++ === 0 ? JSON.stringify({ v: 3, id: 'm-new', built: '2026-12-21T07:00:00Z' }) : saved) : '') });
    expect(P.main(['manifest', f, '--go'], s.io)).toBe(0);
    expect(P.REMOTE.manifest).toBe(`r2:cultifolio/s/v${P.VERSION}/manifest.json`);
    expect(s.calls[1]).toMatchObject({ cmd: 'rclone', args: ['copyto', f, P.REMOTE.manifest, '--s3-no-check-bucket'] });
    expect(s.calls[3].cwd).toMatch(/put-back-/);
    const said = s.said.join('\n');
    expect(said).toContain('live before: id m-new, built 2026-12-21T07:00:00Z');
    expect(said).toContain('live after:  id m-old, built 2026-12-19T07:00:00Z');
  });

  it('4. lists --go writes s/lists/open/now.json; bytes read back that differ stop it before the live check', () => {
    const f = join(dir(), 'now.json');
    writeFileSync(f, JSON.stringify({ v: 1, set: 'open', read: '2026-12-19-22ec4a22', day: '2026-12-19' }));
    const s = stub({ out: (c) => (c.args[0] === 'cat' ? JSON.stringify({ v: 1, set: 'open', read: '2026-12-21-aaaaaaaa', day: '2026-12-21' }) : '') });
    expect(P.main(['lists', f, '--go'], s.io)).toBe(1);
    expect(s.calls[1].args).toEqual(['copyto', f, 'r2:cultifolio/s/lists/open/now.json', '--s3-no-check-bucket']);
    expect(s.calls.some(isLive)).toBe(false);
    expect(s.said.join('\n')).toContain('is not');
  });

  it('5. nothing is ever deleted, synced or moved', () => {
    const f = join(dir(), 'now.json');
    const body = JSON.stringify({ v: 1, set: 'open', read: 'r', day: 'd' });
    writeFileSync(f, body);
    const runs = [stub({ out: (c) => (c.args[0] === 'cat' ? body : '') }), stub({ out: (c) => (c.args.includes('status') ? status(ID_OLD) : '') })];
    P.main(['lists', f, '--go'], runs[0].io);
    P.main(['version', ID_OLD, '--go'], runs[1].io);
    for (const r of runs) for (const c of r.calls) for (const a of c.args) expect(a).not.toMatch(/^(delete|deletefile|purge|sync|move|moveto|rmdir|rmdirs|rollback)$/);
  });

  it('6. a bad id, a missing file, or a file of the wrong kind is refused before any command', () => {
    const wrong = join(dir(), 'x.json');
    writeFileSync(wrong, JSON.stringify({ v: 1, set: 'open', read: 'r' }));
    for (const argv of [['version', 'not-an-id', '--go'], ['manifest', join(dir(), 'none.json'), '--go'], ['manifest', wrong, '--go'], ['lists', join(dir(), 'none.json'), '--go'], ['rollback', ID_OLD, '--go']]) {
      const s = stub({ out: () => '' });
      expect(P.main(argv, s.io)).toBe(64);
      expect(s.calls).toHaveLength(0);
    }
  });

  it('7. no key or token is printed, even in a failing command\'s lines', () => {
    const s = stub({ status: (c) => (c.args.includes('deploy') ? 1 : 0), out: (c) => (c.args.includes('status') ? status(ID_NEW) : ''), err: 'Authentication error: token cf-token-SECRET-123456 refused; Bearer abc.def.ghi' });
    expect(P.main(['version', ID_OLD, '--go'], s.io)).toBe(1);
    const said = s.said.join('\n');
    expect(said).toContain('FAILED (exit 1) at "put version');
    expect(said).not.toContain('SECRET');
    expect(said).not.toContain('abc.def.ghi');
    expect(P.redact('key r2-key-SECRET-654321', { R2_SECRET_ACCESS_KEY: 'r2-key-SECRET-654321' })).toBe('key [hidden]');
  });
});
