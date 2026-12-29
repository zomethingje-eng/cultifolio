// Round 439: the site's file of the pages outside Kew's words (`src/lib/dossier/range-words.json`), from what the rule wrote
// (`r439-range-words.py`): each page read as the site serves it, for the marks of its words and its place. Names and counts only.
//   node --import tsx scripts/dev/r439-range-words.ts <corpus dir> <the rule's json> <day>
import { readFileSync, writeFileSync } from 'node:fs';
import { parseDossier } from '../../src/lib/dossier/schema';
import { asServed } from '../../src/lib/core/cites-points';
import { mark, rangeNote } from '../../src/lib/dossier/range-words';

const [dir, rule, day] = process.argv.slice(2);
const lines: string[] = [], n = { place: 0, records: 0, both: 0, cut: 0 };
for (const [key, [out, share]] of Object.entries(JSON.parse(readFileSync(rule, 'utf8')) as Record<string, [number, number]>)) {
  const raw = JSON.parse(readFileSync(`${dir}/${key}.json`, 'utf8')), d = asServed(parseDossier(raw)) as any, area = d.distribution.kew?.area;
  if (!area || d.climate.status !== 'ok' || (out && !d.climate.place)) { console.log('left out: no words, climate or place', key); continue; }
  const e = [mark(area), out ? mark(d.climate.place) : '', share, d.climate.records];
  if (!rangeNote(d, { [key]: e })) throw new Error(`${key} gives no note`);
  if (area !== raw.distribution.kew.area) n.cut++;
  if (out) n.place++; if (share) n.records++; if (out && share) n.both++;
  lines.push(`${JSON.stringify(key)}: ${JSON.stringify(e)}`);
}
writeFileSync('src/lib/dossier/range-words.json', `{ "day": ${JSON.stringify(day)}, "pages": {\n${lines.join(',\n')}\n} }\n`);
console.log(`${lines.length} pages: ${n.place} for the place, ${n.records} for the records, ${n.both} for both; ${n.cut} with words cut on a rounded page`);
