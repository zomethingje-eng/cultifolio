/**
 * The `--names` step of the corpus build (round sixty-two, decision 3; the corpus review, 7; A33; B): GBIF's
 * vernacular names asked afresh for every stored dossier, and only the dossier's vernacular block (with its upstream
 * record) rewritten. The live corpus was rebuilt from dossiers whose names were fetched before round sixty-one, which
 * merged case variants and kept neither GBIF's preferred flag nor a source count, so the common-name rule's steps 3 and 4
 * had nothing to read; a `--rederive` carries the old block, and rebuilding the index alone cannot recover them.
 *
 * Paced by the fetcher (the build's `makeFetcher` keeps its per-host pace and backs off on a 429), and resumable: a
 * dossier whose names this step has fetched carries `NAMES_MARK` in its upstream record and is not asked again, so a run
 * stopped by a refusal is restarted with the same command. A refusal stops the run (the fetch layer has already retried
 * and backed off); an error leaves that dossier as it was, to be asked on the next run. Kept apart from
 * build-dossiers.ts, which runs its build when imported, so a test can drive it against fixtures with no network.
 */
import { DOSSIER_FILE } from '../src/lib/dossier/rekey';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { writeAtomic } from './write-atomic';
import { fromWikidata } from '../src/lib/dossier/wikidata-names';
import { vernacular } from '../src/lib/dossier/sources/gbif';
import { HAND_KEY_WORDS } from '../src/lib/dossier/build-kew';
import type { JsonFetcher } from '../src/lib/dossier/fetch';
import { leftOutOf, withLeftOut } from '../src/lib/core/names-rule';
import { leaveOutNames } from '../src/lib/dossier/names-left-out';

/** The start of the upstream record's detail for names fetched by this step. */
export const NAMES_MARK = 'names fetched';

/**
 * The detail a build writes on its `gbif.vernacular` record (round sixty-two; the verification review's search 17). A
 * build that asked GBIF writes the step's mark with the day, and keeps a "truncated" detail after it; a build that
 * carried the name block (`carried`: the previous record's detail, for an offline re-derivation) keeps the mark the
 * block had and says it was carried. Any other record keeps its detail. Round 242: a Kew page's names read under the
 * key the hand list gives it (`handNames`, round 240) keep the words that say so after the mark: the mark had written
 * over them, and the dandelion's record said only "names fetched".
 */
export function vernacularMark(u: { status: string; at: string; detail?: string }, carried: { detail?: string } | null): string | undefined {
  // Round 308: the count of names the names rule left out (`$core/names-rule`) is kept, whatever the mark says around it.
  const n = leftOutOf(u.detail);
  const m = markOf(u, carried);
  return n ? withLeftOut(m, n) : m;
}
function markOf(u: { status: string; at: string; detail?: string }, carried: { detail?: string } | null): string | undefined {
  if (carried) return carried.detail?.startsWith(NAMES_MARK) ? `${carried.detail.replace(/; carried by an offline re-derivation.*$/, '')}; carried by an offline re-derivation of ${u.at.slice(0, 10)}` : u.detail;
  if (u.status !== 'ok' && u.status !== 'none') return u.detail;
  const kept = u.detail?.startsWith('truncated') || u.detail?.includes(HAND_KEY_WORDS) ? `; ${u.detail}` : '';
  return `${NAMES_MARK} ${u.at.slice(0, 10)}${kept}`;
}

export interface NamesRun {
  /** Dossiers whose names were fetched and written this run. */
  done: number;
  /** Pages without a GBIF key (round seventy-nine), passed by: GBIF's common names are not asked for them, and their record says why. Absent when none. */
  noGbif?: number;
  /** Of those, the ones whose list was longer than the pages asked (recorded "truncated" in the dossier). */
  truncated: number;
  /** Dossiers this step had already done (skipped). */
  kept: number;
  /** Dossiers whose request broke (left as they were; asked again next run). */
  errors: number;
  /** Dossiers not reached because GBIF refused; the run stopped there. */
  left: number;
  /** GBIF's refusal, when the run stopped on one. */
  refused?: string;
}

/** `ids.gbif` is the GBIF key the names are asked by (round seventy-eight: `key` is the page's id, `k…` or `g…`). */
type Stored = { key: string; ids: { gbif?: number }; name: { vernacular: unknown[] }; upstream?: Record<string, { status: string; at: string; detail?: string }> };

export async function refetchNames(dir: string, f: JsonFetcher, opts: { now?: () => Date; progress?: (done: number, of: number) => void } = {}): Promise<NamesRun> {
  const now = opts.now ?? (() => new Date());
  const files = existsSync(dir) ? readdirSync(dir).filter((x) => DOSSIER_FILE.test(x)).sort() : [];
  const run: NamesRun = { done: 0, truncated: 0, kept: 0, errors: 0, left: 0 };
  for (let i = 0; i < files.length; i++) {
    const path = `${dir}/${files[i]}`;
    let d: Stored;
    try {
      d = JSON.parse(readFileSync(path, 'utf8')) as Stored;
    } catch {
      continue; // a half-written file from a killed build: rebuilt when its name comes round
    }
    if (d.upstream?.['gbif.vernacular']?.detail?.startsWith(NAMES_MARK)) { run.kept++; continue; }
    if (d.ids?.gbif == null) { run.noGbif = (run.noGbif ?? 0) + 1; continue; }
    const r = await vernacular(f, d.ids.gbif);
    if (r.status === 'refused') {
      run.refused = r.detail;
      run.left = files.length - i;
      return run;
    }
    if (r.status === 'error') { run.errors++; continue; }
    const at = now().toISOString();
    const truncated = r.status === 'ok' ? r.truncated : undefined;
    // The names a `--fill wikidata-names` run took from Wikidata stay (round eighty): GBIF's own are what is asked afresh.
    // So do those a `--fill older-names` run read under an older name (round 427); that fill takes them off once GBIF gives the page its own.
    const wd = (d.name.vernacular as Array<{ source?: string; under?: unknown }>).filter((v) => fromWikidata(v as { source: string }) || v.under);
    d.name.vernacular = [...(r.status === 'ok' ? r.data : []), ...wd];
    d.upstream = d.upstream ?? {};
    d.upstream['gbif.vernacular'] = { status: r.status, at, detail: `${NAMES_MARK} ${at.slice(0, 10)}${truncated ? `; truncated: the first ${truncated} rows only` : ''}` };
    // Round 308: GBIF's names asked afresh pass the names rule as a build's do (`$dossier/names-left-out`).
    leaveOutNames(d as Parameters<typeof leaveOutNames>[0], at);
    writeAtomic(path, JSON.stringify(d));
    run.done++;
    if (truncated) run.truncated++;
    opts.progress?.(run.done + run.kept, files.length);
  }
  return run;
}
