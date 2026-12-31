// The pictures of papers, cut and sized (round 454; docs/REVIEW-ROUND-454.md).
//
//   node --import tsx scripts/paper-photos.ts [--check]
//
// Reads corrections/paper-photos.json and, for each record, the figure's file kept on this PC (bulk/papers/<PMC
// number>-<figure>-<publisher|archive>.jpg), cuts the record's box out of it and writes it at each width a page asks
// (`paperWidths`) to bulk/img/paper/<id>/<width>.jpg, JPEG at quality 85, its colour profile kept, nothing painted out.
// The photograph copy (scripts/img-copy.ts) puts them in the bucket with the day's others. A picture already made is left,
// unless its record's file or box has changed since (bulk/img/paper/made.json); one already in the bucket is never asked
// again under its address, so a cut changed after it went live takes a new id. `--check` only says what is missing. No network.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { paperWidths, readPaperPhotos } from '../src/lib/dossier/paper-photos';

const root = process.cwd(), records = readPaperPhotos(JSON.parse(readFileSync(join(root, 'corrections/paper-photos.json'), 'utf8')));
const kept = join(root, 'bulk/img/paper/made.json'), cuts: Record<string, string> = existsSync(kept) ? JSON.parse(readFileSync(kept, 'utf8')) : {};
let made = 0, had = 0;
const missing: string[] = [];
for (const r of records) {
  const figure = join(root, 'bulk/papers', `${r.id.replace(/-[^-]+$/, '')}-${r.from}.jpg`), dir = join(root, 'bulk/img/paper', r.id);
  const [left, top, width, height] = r.box, asked = `${r.from} ${r.box.join(' ')}`, same = cuts[r.id] === asked;
  for (const w of paperWidths(r.width)) {
    const file = join(dir, `${w}.jpg`);
    if (same && existsSync(file)) { had++; continue; }
    if (process.argv.includes('--check') || !existsSync(figure)) { missing.push(`${r.id}/${w}${existsSync(figure) ? '' : ' (no figure file)'}`); continue; }
    const cut = await sharp(figure).extract({ left, top, width, height }).toBuffer();
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, await sharp(cut).resize({ width: w }).keepIccProfile().jpeg({ quality: 85, mozjpeg: true }).toBuffer());
    made++;
  }
  if (!process.argv.includes('--check') && existsSync(figure)) cuts[r.id] = asked;
}
if (made) writeFileSync(kept, `${JSON.stringify(cuts, null, 1)}\n`);
console.log(`paper-photos: ${records.length} pictures, ${had} sizes made before, ${made} made now${missing.length ? `; missing: ${missing.join(', ')}` : ''}`);
if (missing.length) process.exitCode = 1;
