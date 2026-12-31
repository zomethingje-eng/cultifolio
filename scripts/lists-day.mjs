/**
 * Round 445 (the reviewer's reply 145, 3c): the day's new pages read in the list sources the site holds (GRIN's uses among them, which
 * give a food plant's page its caution), on the day they are built and before they go up. Pages that joined after the lists' last read
 * said "not asked", and a food plant among them lacked the note: 1,864 pages in the two runs after 28 December 2026.
 *
 * The plan's `lists` step (corpus-step.mjs) builds every page's entries again from the files on disk (scripts/list-build.ts; nothing is
 * asked of anyone), compares them with the read it sent last (bulk/lists-out), and sends the new read, its pointer last. A page the
 * read before held must keep what it shows: one that would change comes of a changed file or rule, which is a round's to read, so the step
 * stops and names the pages in bulk/lists-changed.txt. What may change by itself is "not matched" to "no entry" and back: a name in a list
 * that fitted two species goes to the one it is of once that one has a page (three pages on 30 December 2026). `lists --accept` in a plan of its own sends them once read.
 */
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const LISTS_BUCKET = 'r2:cultifolio/s/lists/open';
/** The read sent last, and the one being made. */
export const LISTS_OUT = 'bulk/lists-out', LISTS_NEXT = 'bulk/lists-next', LISTS_CHANGED = 'bulk/lists-changed.txt';
const OPEN = 's/lists/open', GROUND = 'bulk/data1-counts/ground';
const n = (x) => x.toLocaleString('en-GB');
const json = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };

/** Every page's entries in one read's folder, as written; null where a shard is missing or is not of the read. */
function pagesOf(dir, now) {
  const all = new Map();
  for (let i = 0; i < now.shards; i++) {
    const s = json(join(dir, now.read, `${i.toString(16).padStart(2, '0')}.json`));
    if (s?.read !== now.read || !s.pages) return null;
    for (const [k, e] of Object.entries(s.pages)) all.set(k, JSON.stringify(e));
  }
  return all;
}
/** An entry that says only that no name was matched (NOT_MATCHED, src/lib/dossier/lists.ts: 10 to 19), or none: nothing is shown of either. */
const quiet = (v) => v === undefined || (typeof v === 'number' && v >= 10 && v < 20);
const sameShown = (a, b) => { const x = JSON.parse(a), y = JSON.parse(b); return [...new Set([...Object.keys(x), ...Object.keys(y)])].every((s) => x[s] === y[s] || (quiet(x[s]) && quiet(y[s]))); };
/** What a new read changes: pages it adds, pages gone from the index, pages that would show something else, and pages where only a match moved. */
export function compareReads(before, after) {
  const added = [], changed = [], moved = [], gone = [];
  for (const [k, e] of after) { const b = before.get(k); if (b === undefined) added.push(k); else if (b !== e) (sameShown(b, e) ? moved : changed).push(k); }
  for (const k of before.keys()) if (!after.has(k)) gone.push(k);
  return { added, changed, moved, gone };
}

/**
 * The step. `exec(cmd, args, say, opts)` runs a program and gives its exit code. A step that fails holds the upload: the note over a
 * food plant's climate is a caution, and its page does not go up without it.
 */
export async function listsStep({ root, exec, say, heapMb, corpus, accept = false }) {
  const at = (p) => join(root, p), fail = (why) => ({ status: 'failed', why });
  const held = json(at(`${LISTS_OUT}/${OPEN}/now.json`));
  if (!held?.read) return fail(`no read of the lists is kept in ${LISTS_OUT}, so none can be compared`);
  let live = '';
  if ((await exec('rclone', ['cat', `${LISTS_BUCKET}/now.json`], (s) => { live += s; }, { cwd: root, env: process.env })) !== 0) return fail('the read the site serves could not be asked for');
  const serves = /"read":"([^"]+)"/.exec(live)?.[1];
  if (serves !== held.read) return fail(`the site serves the lists' read ${serves ?? '(not told)'}, not ${held.read}, the one kept in ${LISTS_OUT}`);
  const tally = existsSync(at(GROUND)) ? readdirSync(at(GROUND)).filter((f) => /^ground-tally-\d{4}-\d{2}-\d{2}\.jsonl$/.test(f)).sort().at(-1) : null;
  if (!tally) return fail(`no tally of the ground maps in ${GROUND}`);
  rmSync(at(LISTS_NEXT), { recursive: true, force: true }); // this step's own folder, made below
  const made = await exec(process.execPath, [`--max-old-space-size=${heapMb}`, '--import', 'tsx', 'scripts/list-build.ts', 'bulk', corpus, LISTS_NEXT, '--ground', `${GROUND}/${tally}`], say, { cwd: root, env: { ...process.env, CORPUS_STEP: '1' } });
  if (made !== 0) return fail(`the lists were not built (exit ${made})`);
  const next = json(at(`${LISTS_NEXT}/${OPEN}/now.json`));
  const before = pagesOf(at(`${LISTS_OUT}/${OPEN}`), held), after = next?.read ? pagesOf(at(`${LISTS_NEXT}/${OPEN}`), next) : null;
  if (!before || !after) return fail(`a shard of the read ${before ? 'just built' : 'kept'} is missing or is another read's`);
  const { added, changed, moved, gone } = compareReads(before, after);
  say(`  the lists: ${n(after.size)} pages read; ${n(added.length)} new, ${n(changed.length)} of the ${n(before.size)} held before changed, ${n(moved.length)} "not matched" to "no entry" or back, ${n(gone.length)} no longer in the index\n`);
  if (changed.length && !accept) {
    writeFileSync(at(LISTS_CHANGED), changed.join('\n') + '\n');
    return fail(`${n(changed.length)} pages the lists held before would change with no round to say why; read ${LISTS_CHANGED}, then run a plan of "lists --accept"`);
  }
  // Round 451: a read whose marks changed (a list by region reads them) is sent though no page's own rows did.
  if (!added.length && !changed.length && !moved.length && next.marks === held.marks) { say(`  nothing to send: the site keeps the read ${held.read}\n`); return { status: 'done' }; }
  const from = `${LISTS_NEXT}/${OPEN}/${next.read}`, to = `${LISTS_BUCKET}/${next.read}`;
  for (const args of [['copy', from, to, '--checksum', '--transfers', '16', '--s3-no-check-bucket', '--stats-one-line'], ['check', from, to, '--one-way'], ['copy', `${LISTS_NEXT}/${OPEN}/now.json`, LISTS_BUCKET, '--s3-no-check-bucket']])
    if ((await exec('rclone', args, say, { cwd: root, env: process.env })) !== 0) return fail(`the lists' new read was not sent whole (rclone ${args[0]}); the site still serves ${held.read}`);
  rmSync(at(LISTS_OUT), { recursive: true, force: true }); // the read before: the bucket keeps it
  renameSync(at(LISTS_NEXT), at(LISTS_OUT));
  say(`  the site now serves the lists' read ${next.read} (before: ${held.read}, still in the bucket)\n`);
  return { status: 'done' };
}
