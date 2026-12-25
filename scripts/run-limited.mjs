// A command run to its end, or to a time limit (round 408). On 25 December 2026 a builder started by a unit test did its
// work and then hung as it closed; the test waited on it with no limit, the unit suite on the test and the push on the
// suite, 46 minutes with nothing said. Past the limit, what is still running under the command is named, it and what it
// started are stopped (these alone, by their ids), and the result says so: a run cut short is a failure, never a pass.
import { spawn, spawnSync } from 'node:child_process';

const WIN = process.platform === 'win32';

/** Every process under `pid`, with its command line, oldest first. */
export function under(pid) {
  let rows;
  if (WIN) {
    const r = spawnSync('powershell', ['-NoProfile', '-Command', 'Get-CimInstance Win32_Process | ForEach-Object { "$($_.ProcessId) $($_.ParentProcessId) $($_.CommandLine)" }'], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 60_000, windowsHide: true });
    rows = r.stdout ?? '';
  } else rows = spawnSync('ps', ['-eo', 'pid=,ppid=,args='], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 60_000 }).stdout ?? '';
  const all = rows.split(/\r?\n/).map((l) => /^\s*(\d+)\s+(\d+)\s*(.*)$/.exec(l)).filter(Boolean).map((m) => ({ pid: Number(m[1]), parent: Number(m[2]), line: m[3] }));
  const out = [], seen = new Set([pid]);
  for (let more = true; more;) { more = false; for (const p of all) if (seen.has(p.parent) && !seen.has(p.pid)) { seen.add(p.pid); out.push(p); more = true; } }
  return out;
}

const stop = (pid, below) => {
  if (WIN) spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true, timeout: 60_000 });
  // Those whose parent had already gone, which the tree does not reach.
  for (const p of [...below.map((x) => x.pid).reverse(), pid]) try { process.kill(p, 'SIGKILL'); } catch { /* gone already */ }
};

/** { status, out, cut }: `status` null and `cut` the processes still running where the limit was reached. */
export function runLimited(cmd, args, { limitMs, ...options }) {
  return new Promise((done) => {
    const child = spawn(cmd, args, { ...options, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    const bits = [];
    let cut = null, over = false;
    const finish = (status) => { if (over) return; over = true; clearTimeout(timer); done({ status: cut ? null : status, out: Buffer.concat(bits).toString('utf8'), cut }); };
    child.stdout.on('data', (b) => bits.push(b));
    child.stderr.on('data', (b) => bits.push(b));
    child.on('error', (e) => { bits.push(Buffer.from(String(e))); finish(1); });
    child.on('close', (code) => finish(code ?? 1));
    const timer = setTimeout(() => {
      const below = under(child.pid);
      cut = below.map((p) => p.line);
      stop(child.pid, below);
      setTimeout(() => { child.stdout.destroy(); child.stderr.destroy(); finish(null); }, 5_000).unref?.();
    }, limitMs);
  });
}
