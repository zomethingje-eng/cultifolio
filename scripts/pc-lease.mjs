// Round 287 (the speed review of 16 December 2026, D26): one heavy run on the PC at a time, by a lease and not by looking.
//
// Why. Three sessions share this PC. Each looked for another's run before starting its own, and on 16 December the
// looking failed twice in an hour: at 23:19 UTC a push's unit suite ran beside another session's build and vitest runs,
// and two tests ran out of time (r79z-index-memory at 240 s, r99a-aes-gcm at 20 s; both pass alone), so the push was
// refused; at 23:41 two pre-push hooks started two seconds apart, each having looked in the gap before the other began.
// A look is not a lock. This is the lock: a file in the temporary folder, made with the "only if absent" flag, naming
// who holds the PC and for what. Whoever finds it held waits its turn and says for whom.
//
//   node scripts/pc-lease.mjs who                       who holds the PC now, or that no one does
//   node scripts/pc-lease.mjs run "<what>" -- <command> waits for the PC, runs the command holding it, exits with its code
//
// The pre-push hook takes it for its checks. A session wraps what is heavy in `run`: a unit suite, a build, a browser
// run. It adds waiting and nothing else: the checks are the same checks. A holder whose process has gone holds nothing
// (its lease is taken over, and the line says so). The lease is one PC's: GitHub's runners never see it.
//
// What it does not promise: two waiters who find the same dead holder in the same instant can both take over. The
// window is between one read and one delete; the cost is two runs at once, which is where this began.
//
// Round 350t: first come, first served. Until then each waiter looked every ten seconds and whoever looked first after
// a release took the lease, so a short run could wait behind one long hold after another (a session looping long runs,
// giving the lease back between them, took it again before a waiter's next look). Now a waiter writes a ticket in
// <tmp>/cultifolio-pc-queue/ (its pid, when it came, what for), and only the oldest live ticket may take a free lease.
// A ticket whose process has gone, or that its waiter has not touched for five minutes (a pid used again), is dropped
// by whoever finds it. `who` shows the queue under the holder. A run that holds the PC already (PC_LEASE_PID) takes no
// ticket. tryTake is still one try with no queue: the queue is take's.
import { spawn } from 'node:child_process';
import { openSync, writeSync, closeSync, readFileSync, unlinkSync, mkdirSync, readdirSync, statSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

export const LEASE = join(tmpdir(), 'cultifolio-pc-lease.json');

/** Whether a process is there. EPERM is a process that is there and not ours. */
export function alive(pid) {
  try { process.kill(pid, 0); return true; } catch (e) { return /** @type {any} */ (e)?.code === 'EPERM'; }
}

/** The lease as written, or null where there is none or it cannot be read (half written: read again next look). */
export function holder(path = LEASE) {
  try {
    const h = JSON.parse(readFileSync(path, 'utf8'));
    return typeof h?.pid === 'number' && typeof h?.what === 'string' ? h : null;
  } catch { return null; }
}

/**
 * One try. Takes the lease if no live process holds it.
 * @returns {{ held: true, mine: object, tookOver?: object } | { held: false, by: object | null }}
 */
export function tryTake(what, io = {}) {
  const path = io.path ?? LEASE;
  const isAlive = io.alive ?? alive;
  const mine = { pid: io.pid ?? process.pid, what, cwd: io.cwd ?? process.cwd(), since: (io.now ?? (() => new Date()))().toISOString() };
  let tookOver;
  for (let i = 0; i < 2; i++) {
    try {
      const fd = openSync(path, 'wx');
      try { writeSync(fd, JSON.stringify(mine)); } finally { closeSync(fd); }
      return tookOver ? { held: true, mine, tookOver } : { held: true, mine };
    } catch (e) {
      if (/** @type {any} */ (e)?.code !== 'EEXIST') throw e;
    }
    const by = holder(path);
    if (!by) return { held: false, by: null };            // being written this instant: the next look reads it
    if (isAlive(by.pid)) return { held: false, by };
    // The holder has gone. Its lease is removed only if the file still says that holder.
    const again = holder(path);
    if (again && again.pid === by.pid && again.since === by.since) { try { unlinkSync(path); } catch { /* another waiter removed it */ } tookOver = by; }
  }
  return { held: false, by: holder(path) };
}

/** Gives the lease back, only if it is this holder's. */
export function release(mine, path = LEASE) {
  const h = holder(path);
  if (h && h.pid === mine.pid && h.since === mine.since) { try { unlinkSync(path); } catch { /* gone already */ } return true; }
  return false;
}

/** The queue's folder: beside the lease. */
export const queueDir = (path = LEASE) => join(dirname(path), 'cultifolio-pc-queue');
/** A ticket untouched this long is dropped, live pid or not: its waiter touches it at every look. */
export const STALE_MS = 5 * 60_000;

/** Writes a waiter's ticket. Its name orders the queue: the time it came, then its pid. */
export function enqueue(what, io = {}) {
  const dir = io.queue ?? queueDir(io.path ?? LEASE);
  mkdirSync(dir, { recursive: true });
  const pid = io.pid ?? process.pid;
  const at = (io.now ?? (() => new Date()))();
  const name = `${String(at.getTime()).padStart(15, '0')}-${String(pid).padStart(10, '0')}.json`;
  const file = join(dir, name);
  const fd = openSync(file, 'wx');
  try { writeSync(fd, JSON.stringify({ pid, what, cwd: io.cwd ?? process.cwd(), since: at.toISOString() })); } finally { closeSync(fd); }
  return { file, pid, since: at.toISOString() };
}

/** Removes a ticket; one already gone is no fault. */
export function dequeue(ticket) {
  if (!ticket) return;
  try { unlinkSync(ticket.file); } catch { /* dropped already */ }
}

/** Touches a ticket, so it is not taken for a stale one. */
export function touch(ticket, now = new Date()) {
  try { utimesSync(ticket.file, now, now); } catch { /* dropped by another as dead: written again by the next look */ }
}

/**
 * The live tickets, oldest first. A ticket whose pid has gone, or untouched for STALE_MS, is removed. A ticket not yet
 * readable (being written) keeps its place by its name.
 */
export function queue(io = {}) {
  const dir = io.queue ?? queueDir(io.path ?? LEASE);
  const isAlive = io.alive ?? alive;
  const now = (io.now ?? (() => new Date()))().getTime();
  let names;
  try { names = readdirSync(dir).filter((n) => /^\d{15}-\d{10}\.json$/.test(n)).sort(); } catch { return []; }
  const out = [];
  for (const n of names) {
    const file = join(dir, n);
    const pid = Number(n.slice(16, 26));
    let mtime;
    try { mtime = statSync(file).mtimeMs; } catch { continue; }
    if (!isAlive(pid) || now - mtime > STALE_MS) { try { unlinkSync(file); } catch { /* another dropped it */ } continue; }
    let t = {};
    try { t = JSON.parse(readFileSync(file, 'utf8')); } catch { /* half written */ }
    out.push({ file, pid, what: typeof t.what === 'string' ? t.what : '(being written)', cwd: t.cwd ?? '', since: t.since ?? new Date(Number(n.slice(0, 15))).toISOString() });
  }
  return out;
}

/** How long a holder has held, said plainly. */
export const heldFor = (h, now = new Date()) => {
  const s = Math.max(0, Math.round((now.getTime() - new Date(h.since).getTime()) / 1000));
  return s < 90 ? `${s} s` : `${Math.round(s / 60)} min`;
};

/**
 * Waits for the lease. A look every `everyMs`; `say` is told who holds it at the first look and each time the holder
 * changes, and every five minutes after. Gives up after `forMs` (null: never), with held false.
 */
export async function take(what, io = {}) {
  const everyMs = io.everyMs ?? 10_000;
  const forMs = io.forMs === undefined ? null : io.forMs;
  const say = io.say ?? (() => {});
  const sleep = io.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  const began = Date.now();
  // A command run by `run` already holds the PC through it: `run` names itself in PC_LEASE_PID, and a hook or script
  // under it that asks for the lease has it (a push wrapped in `run` would otherwise wait for itself until refused).
  const over = Number((io.env ?? process.env).PC_LEASE_PID);
  const now = holder(io.path ?? LEASE);
  if (over && now && now.pid === over && (io.alive ?? alive)(over)) return { held: true, mine: now, waitedMs: 0, inherited: true, release: () => false };
  let ticket = enqueue(what, io);
  const leave = () => dequeue(ticket);
  // A ticket is left only by a waiter that stops (a signal ends `run` through process.exit): its pid's end drops it too.
  process.once('exit', leave);
  let told = '', toldAt = 0;
  try {
    for (;;) {
      let q = queue(io);
      if (!q.some((x) => x.file === ticket.file)) { ticket = enqueue(what, io); q = queue(io); } // dropped by another as stale
      const ahead = q.findIndex((x) => x.file === ticket.file);
      const first = q[0];
      let t;
      if (ahead === 0) {
        t = tryTake(what, io);
        if (t.held) {
          if (t.tookOver) say(`the PC's lease was left by a run that has gone (pid ${t.tookOver.pid}, ${t.tookOver.what}): taken over`);
          const stop = () => release(t.mine, io.path ?? LEASE);
          return { held: true, mine: t.mine, waitedMs: Date.now() - began, release: stop };
        }
      } else {
        const h = holder(io.path ?? LEASE);
        t = { held: false, by: h && (io.alive ?? alive)(h.pid) ? h : null };
      }
      const place = ahead > 0 ? `, ${ahead} ahead in the queue (first pid ${first.pid}, ${first.what})` : '';
      const key = `${t.by ? `${t.by.pid} ${t.by.since}` : 'free'} ${ahead}`;
      if ((t.by || ahead > 0) && (key !== told || Date.now() - toldAt >= 300_000)) {
        say(t.by
          ? `the PC is held by pid ${t.by.pid} (${t.by.what}, in ${t.by.cwd}, for ${heldFor(t.by)}): waiting${place}, a look every ${Math.round(everyMs / 1000)} s`
          : `the PC is free, but it goes first come, first served: waiting${place}, a look every ${Math.round(everyMs / 1000)} s`);
        told = key; toldAt = Date.now();
      }
      if (forMs !== null && Date.now() - began >= forMs) return { held: false, by: t.by, ahead, waitedMs: Date.now() - began, release: () => false };
      await sleep(everyMs);
      touch(ticket, (io.now ?? (() => new Date()))());
    }
  } finally {
    leave();
    process.removeListener('exit', leave);
  }
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const say = (s) => console.log(`pc-lease: ${s}`);
  if (cmd === 'who') {
    const h = holder();
    if (!h) say('no one holds the PC');
    else if (alive(h.pid)) say(`held by pid ${h.pid}: ${h.what}, in ${h.cwd}, for ${heldFor(h)}`);
    else say(`a lease is left by pid ${h.pid} (${h.what}), which has gone: the next run takes it over`);
    const q = queue();
    if (!q.length) say('no one is waiting');
    else q.forEach((x, i) => say(`  ${i + 1}. pid ${x.pid}: ${x.what}, in ${x.cwd}, waiting for ${heldFor(x)}`));
    return 0;
  }
  const at = rest.indexOf('--');
  if (cmd !== 'run' || at < 1 || at === rest.length - 1) {
    console.error('pc-lease: node scripts/pc-lease.mjs who | run "<what>" -- <command> [args]');
    return 64;
  }
  const what = rest.slice(0, at).join(' ');
  const [bin, ...args] = rest.slice(at + 1);
  const l = await take(what, { say });
  if (l.waitedMs > 1000) say(`the PC is free after ${Math.round(l.waitedMs / 1000)} s: ${what}`);
  process.on('exit', () => l.release());
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.on(sig, () => process.exit(130));
  return await new Promise((done) => {
    // A command line as typed: npx and npm are .cmd on Windows, which only a shell runs, and a shell splits at spaces,
    // so a word that holds one (a path under "AI Work") goes in quotes.
    const win = process.platform === 'win32';
    const q = (s) => (win && /[\s&()^|<>]/.test(s) ? `"${s}"` : s);
    const env = { ...process.env, PC_LEASE_PID: String(process.pid) };
    const p = win ? spawn([bin, ...args].map(q).join(' '), { stdio: 'inherit', shell: true, env }) : spawn(bin, args, { stdio: 'inherit', env });
    p.on('close', (c) => done(c ?? 1));
    p.on('error', (e) => { say(`could not start ${bin}: ${e.message}`); done(127); });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) process.exit(await main());
