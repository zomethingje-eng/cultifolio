/**
 * Round 164 (the look hand-off's 58): the lead photograph's weight. Measure, report, change nothing.
 *
 * For 500 species pages chosen by a fixed seed from the corpus on disk, the lead photograph the page shows (the same rule
 * as the page: `showable`, then `heroOf`), its bytes at "medium" and at "large" as img.cultifolio.com serves them (a HEAD
 * request each, Content-Length; two at a time). Then, on the first 20 with a large copy, a trial: the same pixel size
 * re-encoded as JPEG at qualities 80, 70 and 60 (sharp, mozjpeg), its bytes, written nowhere but bulk/r164/trial/.
 *
 *   npx tsx scripts/dev/r164-lead-weight.ts            # writes bulk/r164/weights.tsv and bulk/r164/report.txt
 *
 * Every step logs what it read and wrote (rule 6). Nothing on the site changes.
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { heroOf } from '../../src/lib/dossier/dedupe';
import { photoOf } from '../../src/lib/dossier/photo-size';
import { imgUrl } from '../../src/lib/core/img';
import { showable } from '../../src/lib/ui/ref/photos';

const DIR = 'static/s/v3', OUT = 'bulk/r164', N = 500, TRIAL = 20, SEED = 164;
const UA = 'cultifolio-r164-measure/1.0';
mkdirSync(join(OUT, 'trial'), { recursive: true });
const log = (s: string) => console.log(`${new Date().toISOString()}  ${s}`);

/** mulberry32: a fixed seed's sequence, so the 500 are the same on every run. */
function rng(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

type P = { url: string; thumb?: string; width?: number | null; height?: number | null; captive?: boolean; src?: string; specimen?: boolean; page?: string; licence?: string; license?: string };
const files = readdirSync(DIR).filter((f) => /^k\d+\.json$/.test(f)).sort();
log(`read ${files.length} dossier names from ${DIR}`);
const r = rng(SEED);
const picked: string[] = [];
const seen = new Set<number>();
// Drawn without repeat until 500 pages that show a lead photograph are found (a page with none is drawn past and counted).
let none = 0;
while (picked.length < N && seen.size < files.length) {
  const i = Math.floor(r() * files.length);
  if (seen.has(i)) continue;
  seen.add(i);
  const d = JSON.parse(readFileSync(join(DIR, files[i]), 'utf8')) as { slug: string; photos?: P[] };
  const hero = heroOf((d.photos ?? []).filter(showable));
  if (!hero) { none++; continue; }
  picked.push(`${d.slug}\t${imgUrl(photoOf(hero, 'medium'))}\t${imgUrl(photoOf(hero, 'large'))}\t${hero.width ?? ''}\t${hero.height ?? ''}\t${hero.src ?? ''}`);
}
log(`drew ${seen.size} pages by seed ${SEED}: ${picked.length} with a lead photograph, ${none} without`);

async function bytes(url: string): Promise<number | null> {
  for (let k = 0; k < 3; k++) {
    try {
      const res = await fetch(url, { method: 'HEAD', headers: { 'user-agent': UA } });
      if (res.ok) return Number(res.headers.get('content-length') ?? NaN) || null;
      if (res.status === 404) return null;
    } catch { /* asked again */ }
    await new Promise((f) => setTimeout(f, 1000 * (k + 1)));
  }
  return null;
}
const rows: Array<{ slug: string; medium: number | null; large: number | null; mUrl: string; lUrl: string; src: string }> = [];
for (let i = 0; i < picked.length; i += 2) {
  await Promise.all(picked.slice(i, i + 2).map(async (line) => {
    const [slug, mUrl, lUrl, , , src] = line.split('\t');
    const [m, l] = [await bytes(mUrl), await bytes(lUrl)];
    rows.push({ slug, medium: m, large: l, mUrl, lUrl, src });
  }));
  if ((i + 2) % 100 === 0) log(`asked ${i + 2} of ${picked.length}`);
}
writeFileSync(join(OUT, 'weights.tsv'), 'slug\tsource\tmedium_bytes\tlarge_bytes\tlarge_url\n' + rows.map((x) => `${x.slug}\t${x.src}\t${x.medium ?? ''}\t${x.large ?? ''}\t${x.lUrl}`).join('\n') + '\n');
log(`wrote ${join(OUT, 'weights.tsv')} (${rows.length} rows)`);

const stats = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]; return { n: s.length, median: q(0.5), p90: q(0.9), max: s[s.length - 1] }; };
const med = stats(rows.map((x) => x.medium).filter((x): x is number => x != null));
const lar = stats(rows.map((x) => x.large).filter((x): x is number => x != null));

// The trial: 20 large copies re-encoded at the same pixel size.
const trial: string[] = [];
const QS = [80, 70, 60];
for (const x of rows.filter((y) => y.large != null).slice(0, TRIAL)) {
  const res = await fetch(x.lUrl, { headers: { 'user-agent': UA } });
  const buf = Buffer.from(await res.arrayBuffer());
  const meta = await sharp(buf).metadata();
  const out = [x.slug, String(buf.length), `${meta.width}x${meta.height}`];
  for (const q of QS) {
    const b = await sharp(buf).rotate().jpeg({ quality: q, mozjpeg: true }).toBuffer();
    writeFileSync(join(OUT, 'trial', `${x.slug}-q${q}.jpg`), b);
    out.push(String(b.length));
  }
  trial.push(out.join('\t'));
  log(`trial ${x.slug}: ${out.slice(1).join(' ')}`);
}
writeFileSync(join(OUT, 'trial.tsv'), `slug\tlarge_bytes\tsize\t${QS.map((q) => `q${q}_bytes`).join('\t')}\n${trial.join('\n')}\n`);
const ratio = (qi: number) => { const rs = trial.map((t) => t.split('\t')).map((c) => Number(c[3 + qi]) / Number(c[1])); rs.sort((a, b) => a - b); return rs[Math.floor(rs.length / 2)]; };
const kb = (n: number) => `${Math.round(n / 1024).toLocaleString('en-GB')} KB`;
const report = [
  `Round 164: the lead photograph's weight, measured ${new Date().toISOString().slice(0, 10)} (UTC) on img.cultifolio.com.`,
  `${rows.length} pages with a lead photograph, drawn by seed ${SEED} from ${files.length} dossiers (${none} drawn had none).`,
  `medium: ${med.n} answered; median ${kb(med.median)}, 90th percentile ${kb(med.p90)}, largest ${kb(med.max)}.`,
  `large:  ${lar.n} answered; median ${kb(lar.median)}, 90th percentile ${kb(lar.p90)}, largest ${kb(lar.max)}.`,
  `Trial on ${trial.length} large copies, the same pixel size re-encoded (mozjpeg): ${QS.map((q, i) => `quality ${q} at ${Math.round(ratio(i) * 100)}% of the bytes (median)`).join('; ')}.`
].join('\n');
writeFileSync(join(OUT, 'report.txt'), report + '\n');
log(`wrote ${join(OUT, 'report.txt')}`);
console.log('\n' + report);
