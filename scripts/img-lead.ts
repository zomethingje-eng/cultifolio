// Round 164 (the look hand-off's 58; the owner's decision of 2 December 2026): the lead photograph's large sizes made again
// as JPEG at quality 80 (mozjpeg), the same photograph at the same pixel size, kept under `q80/` in the site's photograph
// bucket beside the copy each is made from (`leadKey`, src/lib/core/img.ts).
//
//   Run by scripts/img-copy.ts after its copies (the corpus step's `img` line), unless --no-leads; or alone:
//   node --import tsx scripts/img-lead.ts [--dry-run]
//
// Round 206 (the review hand-off's 78.1): and the 500 px sizes a phone's lead and the slots of that size ask
// (`phoneWanted`, `rowPhone`), by the same rule; the pages ask them once `LEAD_PHONE_Q80` is on.
//
// What a lead is: `leadWanted` (src/lib/dossier/img-wanted.ts), the very functions the species page draws its lead with.
// Each is read from the site's own copy on img.cultifolio.com (never from its source), made again with sharp, its
// orientation applied and its colour profile kept, and written a batch at a time to bulk/img/q80-batch-<n>/, copied up
// with rclone as the copies are. Where making it again saves less than a tenth, the copy's own bytes are kept under the
// `q80/` path, so every lead this step reached has one. Resumable: bulk/img/q80-done.txt lists what is up.
//
// Said as it is (rule 2): a copy the bucket does not hold (404) is "no copy yet" (the copy step has not reached it, or its
// source is gone), asked again by the next run; any other answer, or none, is "not answered". Every count is printed.
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { IMG_ORIGIN } from '../src/lib/core/img';
import { uploadArgs, CLIENT, type Exec } from './img-copy';

export type LeadOptions = {
  root: string;
  /** q80 path → the copy's path it is made from. */
  leads: Map<string, string>;
  exec: Exec;
  log?: (s: string) => void;
  fetchCopy?: (key: string) => Promise<{ status: number; bytes?: Uint8Array } | null>;
  encode?: (b: Uint8Array) => Promise<Uint8Array>;
  dryRun?: boolean;
  batchFiles?: number;
  lanes?: number;
};

async function realFetchCopy(key: string): Promise<{ status: number; bytes?: Uint8Array } | null> {
  try {
    const r = await fetch(`${IMG_ORIGIN}/${key}`, { headers: { 'User-Agent': CLIENT, Accept: 'image/*' }, signal: AbortSignal.timeout(60_000) });
    if (!r.ok) { await r.body?.cancel(); return { status: r.status }; }
    return { status: r.status, bytes: new Uint8Array(await r.arrayBuffer()) };
  } catch { return null; }
}

/** Quality 80, mozjpeg, orientation applied, the colour profile kept. */
export const encodeQ80 = async (b: Uint8Array): Promise<Uint8Array> => new Uint8Array(await sharp(b).rotate().keepIccProfile().jpeg({ quality: 80, mozjpeg: true }).toBuffer());

/** The run: 0 when every lead was asked (those with no copy or not answered asked again next run), 1 when rclone failed. */
export async function makeLeads(o: LeadOptions): Promise<{ code: number; line: string; made: number; kept: number; left: number; unanswered?: number }> {
  const { root, leads, exec, log = (s) => process.stdout.write(s), fetchCopy = realFetchCopy, encode = encodeQ80, batchFiles = 1000, lanes = 12 } = o;
  const work = join(root, 'bulk/img');
  mkdirSync(work, { recursive: true });
  const doneFile = join(work, 'q80-done.txt');
  for (const f of readdirSync(work)) if (/^q80-batch-\d+$/.test(f)) rmSync(join(work, f), { recursive: true, force: true });
  const done = new Set(existsSync(doneFile) ? readFileSync(doneFile, 'utf8').split(/\r?\n/).filter(Boolean) : []);
  const todo = [...leads].filter(([q]) => !done.has(q));
  log(`img (leads): ${leads.size} lead sizes at quality 80 wanted, ${leads.size - todo.length} up already, ${todo.length} to make.\n`);
  if (o.dryRun || !todo.length) {
    const line = `img (leads): ${leads.size} wanted, ${leads.size - todo.length} up, ${todo.length} to make${o.dryRun ? '; nothing fetched (dry run)' : ''}.`;
    return { code: 0, line, made: 0, kept: 0, left: todo.length };
  }
  let made = 0, kept = 0, noCopy = 0, unanswered = 0, failed = null as string | null, inBytes = 0, outBytes = 0, up = 0;
  let n = 0, batch = { dir: join(work, `q80-batch-${n}`), keys: [] as string[] };
  const upOne = async (b: typeof batch) => {
    if (!b.keys.length) return;
    const code = await exec('rclone', uploadArgs(b.dir), (s) => log(s.replace(/^/gm, '    ')));
    if (code !== 0) { failed = `rclone copy exit ${code}`; return; }
    appendFileSync(doneFile, b.keys.map((k) => `${k}\n`).join(''));
    up += b.keys.length;
    rmSync(b.dir, { recursive: true, force: true });
    log(`  leads: ${up} up this run (${made} made at quality 80, ${kept} kept as they were), ${noCopy} with no copy yet, ${unanswered} not answered; ${(inBytes / 1048576).toFixed(0)} MB read, ${(outBytes / 1048576).toFixed(0)} MB written.\n`);
  };
  let uploading: Promise<void> = Promise.resolve();
  const rotate = () => { const b = batch; batch = { dir: join(work, `q80-batch-${++n}`), keys: [] }; uploading = uploading.then(() => upOne(b)); };
  const q = [...todo];
  /** Round 239: those whose copy did not answer, asked once more after the rest (a page asks these sizes now). */
  const again: Array<[string, string]> = [];
  let second = false;
  const lane = async () => {
    for (;;) {
      if (failed) return;
      const t = q.shift();
      if (!t) return;
      const [qk, k] = t;
      const a = await fetchCopy(k);
      if (a?.status === 404) { noCopy++; continue; }
      if (!a || a.status !== 200 || !a.bytes?.length) { if (second) unanswered++; else again.push(t); continue; }
      let out = a.bytes;
      try { const e = await encode(a.bytes); if (e.length < a.bytes.length * 0.9) { out = e; made++; } else kept++; } catch { kept++; }
      inBytes += a.bytes.length; outBytes += out.length;
      const p = join(batch.dir, qk);
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, out);
      batch.keys.push(qk);
      if (batch.keys.length >= batchFiles) { rotate(); await uploading; }
    }
  };
  await Promise.all(Array.from({ length: lanes }, lane));
  if (again.length && !failed) { second = true; q.push(...again); await Promise.all(Array.from({ length: lanes }, lane)); }
  rotate();
  await uploading;
  if (failed) {
    const line = `img (leads): stopped: ${failed}; ${up} up this run, the batch not copied is made again by the next run.`;
    log(`${line}\n`);
    return { code: 1, line, made, kept, left: todo.length - up };
  }
  const left = todo.length - up;
  const line = `img (leads): ${leads.size} wanted, ${leads.size - todo.length} up before this run, ${up} up this run (${made} made at quality 80, ${kept} kept as they were; ${(inBytes / 1048576).toFixed(0)} MB to ${(outBytes / 1048576).toFixed(0)} MB), ${noCopy} with no copy yet, ${unanswered} not answered; ${left} left${left ? ', each asked this run, asked again by the next' : ''}.`;
  log(`${line}\n`);
  return { code: 0, line, made, kept, left, unanswered };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  // Alone: reads the corpus as the copy step does, and makes what is missing. The copy step's lock is taken there; alone,
  // it takes the same lock.
  const { wantedOf, realExecFor } = await import('./img-copy');
  const { takeLock } = await import('./run-lock.mjs');
  const argv = process.argv.slice(2);
  const lock = takeLock('.', `img-lead ${argv.join(' ')}`.trim(), { parent: process.ppid }) as { ok: boolean; sentence?: string; release?: () => void };
  if (!lock.ok) { process.stdout.write(`${lock.sentence}\n`); process.exit(2); }
  const { leads } = wantedOf(process.cwd(), (s) => process.stdout.write(s));
  makeLeads({ root: process.cwd(), leads, exec: realExecFor(), dryRun: argv.includes('--dry-run') })
    .then((r) => { lock.release?.(); process.exit(r.code); }, (e) => { lock.release?.(); process.stdout.write(`img (leads): failed: ${e instanceof Error ? e.stack : String(e)}\n`); process.exit(1); });
}
