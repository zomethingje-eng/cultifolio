// GitHub's verdict on one commit, read whole (the owner's question of 15 December 2026, "how can we do better"):
// both workflows, `checks` (svelte-check and the unit tests) and `gate` (the browser suite, sharded), on the exact
// commit, every job's conclusion (a retry-pass fails its job: --fail-on-flaky-tests), and each failed job's notes.
// On 15 December a watch that read the gate alone called round 280 passed while its checks run had failed.
//
//   node scripts/gh-wait.mjs <commit> [--once] [--fresh]   (--fresh right after a push: waits two minutes first)
//
// Waits (a look every eight minutes, GH_WAIT_S to change it) until both runs have ended, then prints one verdict line:
//   "gh-wait: strict pass on <sha>: checks and gate, N jobs, no retry" and exits 0, or
//   "gh-wait: NOT a pass on <sha>: …" with each failed job, failed step and note, and exits 1.
// --once reads once and exits 2 while either run is still going. The user-agent names the project, not a person.
// Round 286: signed with the owner's read-only token where this shell holds it (GH_READ_TOKEN: 5,000 reads an hour, not
// the PC's shared 60); unsigned otherwise, and again unsigned if GitHub refuses the token. The token is never printed.
import { ghGet } from './github-gate.mjs';
const REPO = 'zomethingje-eng/cultifolio';
const WANT = ['checks', 'gate'];
// Between looks: eight minutes, or GH_WAIT_S. GitHub allows 60 unsigned reads an hour from this address, shared by every
// session on the PC; on 15 December two sessions' watchers at five minutes, with their other reads, ran it out twice.
const WAIT_S = Math.max(120, Number(process.env.GH_WAIT_S) || 480);

const get = async (path) => {
  const r = await ghGet(fetch, `https://api.github.com/repos/${REPO}/${path}${path.includes('?') ? '&' : '?'}t=${Date.now()}`, process.env, (l) => console.log(`gh-wait: ${l}`));
  if (!r.ok) throw new Error(`GitHub answered ${r.status} for ${path}`);
  return r.json();
};

/** The newest run of each wanted workflow on the commit. */
async function runs(sha) {
  const all = (await get(`actions/runs?head_sha=${sha}&per_page=50`)).workflow_runs ?? [];
  const out = {};
  // The newest run by id (a push of main makes a new checks run on a commit its branch already passed); a re-run of
  // that same run keeps its id and carries the newest attempt's status.
  for (const r of all) if (WANT.includes(r.name) && (!out[r.name] || r.id > out[r.name].id)) out[r.name] = r;
  return out;
}

/** What a run's jobs and their notes say: failures, and any note naming a retry-pass. */
async function read(run) {
  const jobs = (await get(`actions/runs/${run.id}/jobs?per_page=100`)).jobs ?? [];
  const bad = [];
  for (const j of jobs) {
    if (j.conclusion !== 'success' && j.conclusion !== 'skipped') {
      const steps = (j.steps ?? []).filter((s) => s.conclusion === 'failure').map((s) => s.name);
      bad.push(`${run.name} / ${j.name}: ${j.conclusion}${steps.length ? ` (at ${steps.join(', ')})` : ''}`);
    }
    // A job's notes are read only where it did not succeed: both workflows run with --fail-on-flaky-tests, so a test
    // passing only on its retry fails its job, and a pass costs three reads of the 60 an hour GitHub allows unsigned.
    if (j.conclusion === 'success' || j.conclusion === 'skipped') continue;
    const notes = await get(`check-runs/${j.id}/annotations?per_page=100`).catch(() => []);
    for (const a of notes) {
      const m = String(a.message ?? '');
      if (/Node\.js 20 is deprecated/.test(m)) continue;
      // The reporter's counts ("1 flaky", "2 failed") and any failure note; not a test's own title, some of which say "retry".
      if (/\b\d+ (flaky|failed)\b/.test(m) || (a.annotation_level === 'failure' && !/Process completed with exit code/.test(m)))
        bad.push(`${run.name} / ${j.name}: ${m.replace(/\s+/g, ' ').slice(0, 400)}`);
    }
  }
  return { jobs: jobs.length, bad };
}

async function main() {
  const args = process.argv.slice(2);
  let sha = args.find((a) => /^[0-9a-f]{7,40}$/.test(a));
  if (sha && sha.length < 40) sha = (await get(`commits/${sha}`)).sha; // the runs are filed under the full id
  if (!sha) { console.error('gh-wait: give the commit: node scripts/gh-wait.mjs <sha> [--once]'); process.exit(64); }
  const once = args.includes('--once');
  // --fresh, right after a push: GitHub files a push's runs within a minute or so, and until then the commit's older
  // runs (its branch's) would be read as the verdict. On 15 December main's push of round 280 was called a pass so,
  // while main's own checks run was still going; deploy.mjs caught it.
  if (args.includes('--fresh')) { console.log('gh-wait: --fresh: two minutes for the push\'s runs to be filed'); await new Promise((res) => setTimeout(res, 120_000)); }
  for (;;) {
    const r = await runs(sha);
    const missing = WANT.filter((w) => !r[w]);
    const going = WANT.filter((w) => r[w] && r[w].status !== 'completed');
    if (!missing.length && !going.length) break;
    const say = `${new Date().toISOString().slice(11, 16)} ${WANT.map((w) => `${w}: ${r[w] ? r[w].status : 'not started'}`).join(', ')}`;
    if (once) { console.log(`gh-wait: ${say}`); process.exit(2); }
    console.log(`gh-wait: ${say}`);
    await new Promise((res) => setTimeout(res, WAIT_S * 1000)); // two runs (checks, gate) read per look: ~15 an hour per watcher at 8 min
  }
  const r = await runs(sha);
  let jobs = 0; const bad = [];
  for (const w of WANT) {
    if (r[w].conclusion !== 'success') bad.push(`${w}: ${r[w].conclusion} (${r[w].html_url})`);
    const x = await read(r[w]); jobs += x.jobs; bad.push(...x.bad);
  }
  if (!bad.length) { console.log(`gh-wait: strict pass on ${sha.slice(0, 8)}: checks and gate, ${jobs} jobs, no retry`); return; }
  console.log(`gh-wait: NOT a pass on ${sha.slice(0, 8)}:`);
  for (const b of [...new Set(bad)]) console.log(`  ${b}`);
  process.exit(1);
}

main().catch((e) => { console.error(`gh-wait: ${e.message}`); process.exit(3); });
