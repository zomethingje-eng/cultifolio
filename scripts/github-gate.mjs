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
 * The headers of a read of GitHub's API (round 286). Unsigned reads are 60 an hour for the whole PC, and on 15 December
 * two sessions' watchers ran them out twice. The owner made a read-only token for this one repository on 16 December
 * and set it as GH_READ_TOKEN in his own environment: where a shell holds it, it is sent, to api.github.com alone
 * (5,000 reads an hour). It is never printed, logged or written, and GitHub's workflows hold none (no secret in any
 * workflow): there the read is unsigned, as before.
 * @param {string} url @param {Record<string, string | undefined>} [env] @param {string} [agent]
 */
export function ghHeaders(url, env = process.env, agent = 'cultifolio-deploy') {
  /** @type {Record<string, string>} */
  const h = { accept: 'application/vnd.github+json', 'user-agent': agent };
  const token = env.GH_READ_TOKEN;
  if (token && new URL(url).origin === 'https://api.github.com') h.authorization = `Bearer ${token}`;
  return h;
}

/**
 * One read of GitHub's API: signed where the token is held, and read again unsigned if GitHub refuses the token (401:
 * expired or withdrawn), so a bad token is never worse than none. `said` is told of the refusal, never the token.
 * @param {typeof fetch} get @param {string} url @param {Record<string, string | undefined>} [env] @param {(line: string) => void} [said]
 */
export async function ghGet(get, url, env = process.env, said = () => {}) {
  const headers = ghHeaders(url, env);
  const res = await get(url, { headers });
  if (res.status === 401 && headers.authorization) {
    said('GitHub refused the read token (401): read again unsigned');
    return get(url, { headers: ghHeaders(url, {}) });
  }
  return res;
}

/**
 * The check, as the deploy runs it. @param {string} root
 * @param {{ get?: typeof fetch, git?: (args: string[]) => string, env?: Record<string, string | undefined> }} [io]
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
  /** @type {string[]} */
  const notes = [];
  try {
    res = await ghGet(get, `https://api.github.com/repos/${repo}/actions/runs?head_sha=${sha}&per_page=100`, io.env ?? process.env, (l) => notes.push(l));
  } catch (e) {
    return { ok: false, lines: [`GitHub did not answer (${e instanceof Error ? e.message : String(e)}): the gate is not known, so nothing is deployed`] };
  }
  if (!res.ok) return { ok: false, lines: [`GitHub answered ${res.status}: the gate is not known, so nothing is deployed`] };
  const body = /** @type {{ workflow_runs?: any[] }} */ (await res.json());
  const verdict = judge(body.workflow_runs ?? [], sha);
  return { ok: verdict.ok, lines: [...notes, ...verdict.lines] };
}
