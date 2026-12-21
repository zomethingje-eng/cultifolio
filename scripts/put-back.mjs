// Round 350t: the put-back, scripted (the owner's standing rules D92, D104 and D116). When a deploy or an upload is
// followed by a live check that fails twice, what was live before goes back. Until now that was typed by hand under
// pressure; this script does each kind the same way every time, and says what was live before and after.
//
//   node scripts/put-back.mjs version <version-id> [--go]   the Worker version, at 100% of traffic
//   node scripts/put-back.mjs manifest <file> [--go]        the saved corpus manifest, to s/v<N>/manifest.json in R2
//   node scripts/put-back.mjs lists <file> [--go]           the saved list pointer, to s/lists/open/now.json in R2
//
// Without --go it does nothing and shows what it would do. With --go it reads what is live, puts the old one back,
// reads what is live again (for R2, the object read back must be the file's bytes), then runs scripts/live-check.mjs
// and exits with its code. It never deletes anything in the bucket: the only write is one rclone copyto of one file,
// with --s3-no-check-bucket as corpus-step's upload. No key or token is printed: the commands carry none, and the lines
// of a command that fails are shown with every secret-named variable's value taken out.
//
// The Worker version goes back with `wrangler versions deploy <id>@100 --yes` (wrangler 4.171's help: "Safely roll out
// new Versions of your Worker"; `rollback` does the same but asks for a message and is the older form). What is live is
// read with `wrangler deployments status --json`.
//
// The live check runs in an empty temporary folder: it takes the build on disk for the one to expect when it was built
// in the last fifteen minutes, and right after a failed deploy that build is the one being put back from.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, mkdtempSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const BUCKET = 'r2:cultifolio';
/** The dossier version the site serves, read as corpus-step reads it. */
export const VERSION = Number(/export const DOSSIER_V = (\d+) as const/.exec(readFileSync(join(ROOT, 'src', 'lib', 'dossier', 'schema.ts'), 'utf8'))?.[1] ?? NaN);
export const REMOTE = { manifest: `${BUCKET}/s/v${VERSION}/manifest.json`, lists: `${BUCKET}/s/lists/open/now.json` };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NPX = process.platform === 'win32' ? 'npx.cmd' : 'npx';

/** Text with the value of every secret-named variable taken out. */
export function redact(text, env = process.env) {
  let out = String(text ?? '');
  for (const [k, v] of Object.entries(env)) {
    if (!v || v.length < 6 || !/TOKEN|SECRET|KEY|PASSWORD|PASS|AUTH|CREDENTIAL/i.test(k)) continue;
    out = out.split(v).join('[hidden]');
  }
  return out.replace(/(Bearer\s+)\S+/gi, '$1[hidden]');
}

/** What a manifest or list pointer says of itself, in one line. */
export function describe(kind, bytes) {
  if (bytes == null) return '(could not be read)';
  const sha = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  try {
    const j = JSON.parse(Buffer.from(bytes).toString('utf8'));
    if (kind === 'manifest') return `id ${j.id}, built ${j.built}, ${bytes.length} bytes, sha256 ${sha}`;
    return `read ${j.read}, day ${j.day}, ${bytes.length} bytes, sha256 ${sha}`;
  } catch { return `${bytes.length} bytes that are not JSON, sha256 ${sha}`; }
}

/** The versions live and their shares, from `wrangler deployments status --json`. */
export function describeDeployment(text) {
  try {
    const j = JSON.parse(text);
    const d = Array.isArray(j) ? j[0] : j;
    const vs = d?.versions ?? d?.deployment?.versions ?? [];
    if (!vs.length) return '(no versions in the answer)';
    return vs.map((v) => `${v.version_id ?? v.versionId ?? v.id} at ${v.percentage}%`).join(', ');
  } catch { return '(could not be read)'; }
}

/** Checks the arguments and the file; the steps a mode takes, for showing and for running. */
export function plan(mode, arg) {
  if (mode === 'version') {
    if (!UUID.test(arg ?? '')) return { error: `"${arg ?? ''}" is not a Worker version id (8-4-4-4-12 hex)` };
    return {
      mode,
      steps: [
        { what: 'read what is live', cmd: NPX, args: ['wrangler', 'deployments', 'status', '--json'], read: 'before' },
        { what: `put version ${arg} back at 100%`, cmd: NPX, args: ['wrangler', 'versions', 'deploy', `${arg}@100`, '--yes', '--message', 'put back by scripts/put-back.mjs'] },
        { what: 'read what is live again', cmd: NPX, args: ['wrangler', 'deployments', 'status', '--json'], read: 'after' },
      ],
    };
  }
  if (mode === 'manifest' || mode === 'lists') {
    const file = arg ? resolve(arg) : '';
    if (!file || !existsSync(file)) return { error: `the saved file "${arg ?? ''}" is not there` };
    let j;
    try { j = JSON.parse(readFileSync(file, 'utf8')); } catch { return { error: `${file} is not JSON` }; }
    if (mode === 'manifest' && (typeof j?.id !== 'string' || !j?.built)) return { error: `${file} is not a corpus manifest (no id and built)` };
    if (mode === 'lists' && (j?.set !== 'open' || typeof j?.read !== 'string')) return { error: `${file} is not the open lists' pointer (no set "open" and read)` };
    const remote = REMOTE[mode];
    return {
      mode, file, remote,
      steps: [
        { what: `read ${remote}`, cmd: 'rclone', args: ['cat', remote], read: 'before' },
        { what: `write ${file} to ${remote}`, cmd: 'rclone', args: ['copyto', file, remote, '--s3-no-check-bucket'] },
        { what: `read ${remote} back`, cmd: 'rclone', args: ['cat', remote], read: 'after' },
      ],
    };
  }
  return { error: 'node scripts/put-back.mjs version <version-id> | manifest <file> | lists <file> [--go]' };
}

const line = (s) => [s.cmd === NPX ? 'npx' : s.cmd, ...s.args].map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' ');

function defaultExec(cmd, args, opts = {}) {
  const win = process.platform === 'win32';
  const shell = win && cmd === NPX;
  const q = (s) => (shell && /[\s&()^|<>]/.test(s) ? `"${s}"` : s);
  const r = spawnSync(shell ? [cmd, ...args].map(q).join(' ') : cmd, shell ? [] : args, { cwd: opts.cwd ?? ROOT, shell, maxBuffer: 1 << 26, env: process.env });
  return { status: r.status ?? (r.error ? 127 : 1), stdout: r.stdout ?? Buffer.alloc(0), stderr: r.stderr ?? Buffer.alloc(0) };
}

/** Runs the put-back. io.exec(cmd, args, { cwd }) → { status, stdout, stderr } (Buffers); io.say(line). */
export function main(argv, io = {}) {
  const say = io.say ?? ((s) => console.log(`put-back: ${s}`));
  const exec = io.exec ?? defaultExec;
  const env = io.env ?? process.env;
  const go = argv.includes('--go');
  const [mode, arg] = argv.filter((a) => a !== '--go');
  const p = plan(mode, arg);
  if (p.error) { say(p.error); return 64; }
  const live = { cmd: process.execPath, args: [join(ROOT, 'scripts', 'live-check.mjs')], what: 'the live check' };
  if (!go) {
    say(`would ${p.mode === 'version' ? 'put the Worker version back' : `put ${p.file} back as ${p.remote}`}:`);
    for (const s of p.steps) say(`  ${s.what}: ${line(s)}`);
    say(`  then the live check: node scripts/live-check.mjs (in an empty temporary folder)`);
    say('nothing done: run again with --go to do it');
    return 2;
  }
  const seen = {};
  for (const s of p.steps) {
    say(`${s.what}: ${line(s)}`);
    const r = exec(s.cmd, s.args, {});
    if (r.status !== 0) {
      const tail = redact(`${Buffer.from(r.stderr ?? '').toString('utf8')}${Buffer.from(r.stdout ?? '').toString('utf8')}`, env).trim().split(/\r?\n/).slice(-8).join('\n');
      say(`FAILED (exit ${r.status}) at "${s.what}"${tail ? `:\n${tail}` : ''}`);
      if (s.read === 'before') say('nothing was changed');
      return 1;
    }
    if (s.read) seen[s.read] = Buffer.from(r.stdout ?? '');
  }
  const show = (b) => (p.mode === 'version' ? describeDeployment(b.toString('utf8')) : describe(p.mode, b));
  say(`live before: ${show(seen.before)}`);
  say(`live after:  ${show(seen.after)}`);
  if (p.mode !== 'version' && !seen.after.equals(readFileSync(p.file))) {
    say(`FAILED: what ${p.remote} holds now is not ${p.file}, byte for byte; the live check is not run`);
    return 1;
  }
  const cwd = mkdtempSync(join(tmpdir(), 'put-back-'));
  say(`${live.what}: node scripts/live-check.mjs`);
  const r = exec(live.cmd, live.args, { cwd });
  const out = redact(`${Buffer.from(r.stdout ?? '').toString('utf8')}${Buffer.from(r.stderr ?? '').toString('utf8')}`, env).trim();
  if (out) say(out.split(/\r?\n/).slice(-12).join('\n'));
  say(r.status === 0 ? 'the live check passed' : `the live check FAILED (exit ${r.status})`);
  return r.status ?? 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) process.exit(main(process.argv.slice(2)));
