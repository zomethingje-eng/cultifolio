// Round 267 (the owner's decision of 14 December 2026): the deploy reads the gate on GitHub. A round is pushed to its
// own branch; .github/workflows/gate.yml runs the browser suite there, strict, and checks.yml runs svelte-check and the
// unit tests. scripts/deploy.mjs deploys only a commit both passed on, and only from a tree that is that commit: a file
// the build reads that differs from it would deploy code no gate ran.
//
// GitHub's public API, no token (the repo is public; 60 requests an hour from one address is far more than a deploy
// asks). A generic client name only. If the repo ever goes private, `node scripts/deploy.mjs --pc-gate` is the way:
// the PC gate's stamp on this very code, as before round 267.
//
// Plain Node, no dependencies.
import { execFileSync } from 'node:child_process';

/** The workflows a commit must have passed, by path. */
export const GATES = ['.github/workflows/gate.yml', '.github/workflows/checks.yml'];

/** "owner/name" from a remote's URL, https or ssh; null for a host that is not GitHub. @param {string} url */
export function repoOf(url) {
  return /github\.com[/:]([^/\s]+\/[^/\s]+?)(?:\.git)?\/?$/.exec(url.trim())?.[1] ?? null;
}

/**
 * Whether each gate passed on `sha`: the newest run of each workflow for that commit, completed with success.
 * @param {Array<{ path?: string, head_sha?: string, status?: string, conclusion?: string | null, created_at?: string, html_url?: string }>} runs
 * @param {string} sha
 * @returns {{ ok: boolean, lines: string[] }}
 */
export function judge(runs, sha) {
  const lines = [];
  let ok = true;
  for (const path of GATES) {
    const mine = runs.filter((r) => r.path === path && r.head_sha === sha).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    const r = mine[0];
    const name = path.replace('.github/workflows/', '');
    if (!r) { ok = false; lines.push(`${name}: no run on ${sha.slice(0, 8)}; push the round's branch and let it run`); continue; }
    if (r.status !== 'completed') { ok = false; lines.push(`${name}: still ${r.status} on ${sha.slice(0, 8)} (${r.html_url ?? 'no address'})`); continue; }
    if (r.conclusion !== 'success') { ok = false; lines.push(`${name}: ${r.conclusion} on ${sha.slice(0, 8)} (${r.html_url ?? 'no address'})`); continue; }
    lines.push(`${name}: passed on ${sha.slice(0, 8)} (${r.html_url ?? 'no address'})`);
  }
  return { ok, lines };
}

/**
 * The files that would make the deployed code differ from the commit: tracked files changed from HEAD, and untracked
 * files where the build reads (src/, static/ outside the corpus). wrangler.jsonc is the owner's local file, never
 * committed changed, and is left out.
 * @param {(args: string[]) => string} git
 */
export function drift(git) {
  const changed = git(['diff', '--name-only', 'HEAD']).split(/\r?\n/).filter(Boolean).filter((f) => f !== 'wrangler.jsonc');
  const untracked = git(['ls-files', '--others', '--exclude-standard']).split(/\r?\n/).filter(Boolean).filter((f) => /^(src|static)\//.test(f) && !f.startsWith('static/s/'));
  return [...changed, ...untracked];
}

/**
 * The check, as the deploy runs it. @param {string} root
 * @param {{ get?: typeof fetch, git?: (args: string[]) => string }} [io]
 * @returns {Promise<{ ok: boolean, lines: string[] }>}
 */
export async function gateOfHead(root, io = {}) {
  const git = io.git ?? ((args) => execFileSync('git', ['--no-optional-locks', ...args], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  const get = io.get ?? fetch;
  const sha = git(['rev-parse', 'HEAD']).trim();
  const off = drift(git);
  if (off.length) return { ok: false, lines: [`the tree differs from ${sha.slice(0, 8)} in ${off.length} file(s) the build reads (${off.slice(0, 5).join(', ')}${off.length > 5 ? ', …' : ''}): commit them on the round's branch and let the gate run`] };
  const repo = repoOf(git(['remote', 'get-url', 'origin']));
  if (!repo) return { ok: false, lines: ['origin is not a GitHub repository: the gate cannot be read; node scripts/deploy.mjs --pc-gate'] };
  let res;
  try {
    res = await get(`https://api.github.com/repos/${repo}/actions/runs?head_sha=${sha}&per_page=100`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'cultifolio-deploy' } });
  } catch (e) {
    return { ok: false, lines: [`GitHub did not answer (${e instanceof Error ? e.message : String(e)}): the gate is not known, so nothing is deployed`] };
  }
  if (!res.ok) return { ok: false, lines: [`GitHub answered ${res.status}: the gate is not known, so nothing is deployed`] };
  const body = /** @type {{ workflow_runs?: any[] }} */ (await res.json());
  return judge(body.workflow_runs ?? [], sha);
}
