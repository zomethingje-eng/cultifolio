// The last night's whole suite, said before a deploy (round 174; the review hand-off's 79a). Since round 174 a deploy is
// gated by the smoke tier; the whole suite runs every night on GitHub (.github/workflows/nightly.yml) and blocks nothing.
// node scripts/deploy.mjs prints its last result first, so it is read before every deploy. A note, never a failure:
// GitHub not answering says so and the deploy goes on.
//
// Plain Node, no dependencies. Asks GitHub's public API, anonymously, for the newest run of nightly.yml on main.
import { execFileSync } from 'node:child_process';

/** owner/name from a GitHub remote's address, or null. @param {string} url */
export function repoOf(url) {
  const m = /github\.com[:/]([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/.exec(url.trim());
  return m ? `${m[1]}/${m[2]}` : null;
}

/**
 * The sentence for the newest run, from the API's answer.
 * @param {{ workflow_runs?: Array<{ status: string, conclusion: string | null, created_at: string, head_sha: string, html_url: string }> } | null} answer
 */
export function nightlyWords(answer) {
  const run = answer?.workflow_runs?.[0];
  if (!run) return 'nightly: no run of the whole suite yet (.github/workflows/nightly.yml)';
  const when = `${run.created_at.slice(0, 16).replace('T', ' ')} UTC, ${run.head_sha.slice(0, 7)}`;
  if (run.status !== 'completed') return `nightly: the whole suite is running (${when}); the last finished run is not this one: ${run.html_url}`;
  if (run.conclusion === 'success') return `nightly: the whole suite passed in every engine (${when})`;
  return `nightly: WARNING the whole suite did not pass (${run.conclusion}; ${when}). Read it before deploying: ${run.html_url}`;
}

/** Prints the note. @param {string} [root] */
export async function nightlyNote(root = '.') {
  let repo = null;
  try { repo = repoOf(execFileSync('git', ['--no-optional-locks', 'config', '--get', 'remote.origin.url'], { cwd: root, encoding: 'utf8' })); } catch { /* no remote */ }
  if (!repo) { console.log('nightly: no GitHub remote here, so no nightly result to read'); return; }
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/nightly.yml/runs?branch=main&per_page=1`, {
      headers: { accept: 'application/vnd.github+json', 'user-agent': 'cultifolio-deploy' },
      signal: AbortSignal.timeout(10_000)
    });
    console.log(r.ok ? nightlyWords(await r.json()) : r.status === 404 ? 'nightly: GitHub holds no nightly.yml on this repository yet, so no run to read' : `nightly: GitHub answered ${r.status}; the last night's result was not read`);
  } catch (e) {
    console.log(`nightly: GitHub did not answer (${e?.cause?.code ?? e?.name}); the last night's result was not read`);
  }
}
