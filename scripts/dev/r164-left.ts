// Round 164: which lead sizes have no q80 copy, whether their copy is up or gone, and the page whose lead it is (a check,
// writes nothing).
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { wantedOf } from '../img-copy';
import { parseDossier, DOSSIER_V } from '../../src/lib/dossier/schema';
import { leadWanted } from '../../src/lib/dossier/img-wanted';
import { leadKey } from '../../src/lib/core/img';
const { leads } = wantedOf(process.cwd(), () => {});
const done = new Set(readFileSync('bulk/img/q80-done.txt', 'utf8').split(/\r?\n/));
const copies = new Set(readFileSync('bulk/img/done.txt', 'utf8').split(/\r?\n/));
const gone = existsSync('bulk/img/gone.txt') ? readFileSync('bulk/img/gone.txt', 'utf8') : '';
const left = [...leads].filter(([q]) => !done.has(q));
const dir = `static/s/v${DOSSIER_V}`;
for (const f of readdirSync(dir).filter((x) => /^[kg][1-9][0-9]*\.json$/.test(x))) {
  if (!left.length) break;
  try {
    const raw = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    const qs = leadWanted(parseDossier(raw)).map(leadKey);
    for (const [q, k] of left) if (qs.includes(q)) console.log(`${q}\t${f.replace('.json', '')}\t${raw.slug}\tcopy listed up: ${copies.has(k)}\tgone: ${gone.includes(k)}`);
  } catch { /* a page that cannot be read is the copy step's to say */ }
}
