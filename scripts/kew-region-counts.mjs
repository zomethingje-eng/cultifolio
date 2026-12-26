// Round 415: how many species Kew's World Checklist lists as native to each region, for a region's page to say beside how many
// of them the reference holds ("a list that is not all of them must say so", Design's reply 25).
//
//   node scripts/kew-region-counts.mjs --bulk bulk
//
// Counts Kew's accepted species (rank Species, hybrids Kew ranks so among them), each once a region, by the rows of
// wcvp_distribution.csv that are not introduced, not extinct there and not doubtful: the rows a species page's own native range
// is made of. A wider region counts a species once however many of its parts hold it. Writes src/lib/browse/kew-region-counts.json
// with the file's version and day, read from Kew's README beside it. Run again at every new version of the file.
import { createReadStream, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';

const bulk = process.argv[process.argv.indexOf('--bulk') + 1] ?? 'bulk';
const readme = strFromU8(unzipSync(new Uint8Array(readFileSync(join(bulk, 'README_WCVP.xlsx'))))['xl/sharedStrings.xml']);
const version = /Version "(\d+)"/.exec(readme.replace(/&quot;/g, '"'))?.[1];
const day = /Extracted: (\d\d)\/(\d\d)\/(\d{4})/.exec(readme);
if (!version || !day) { console.error('kew-region-counts: the README names no version or no day; nothing written'); process.exit(1); }

async function rows(file, each) {
  let head = null;
  for await (const line of createInterface({ input: createReadStream(join(bulk, file), 'utf8'), crlfDelay: Infinity })) {
    const c = line.split('|');
    if (!head) head = Object.fromEntries(c.map((k, i) => [k, i]));
    else each(c, head);
  }
}
const accepted = new Set();
await rows('wcvp_names.csv', (c, h) => { if (c[h.taxon_status] === 'Accepted' && c[h.taxon_rank] === 'Species') accepted.add(c[h.plant_name_id]); });
const held = new Map();
await rows('wcvp_distribution.csv', (c, h) => {
  const id = c[h.plant_name_id];
  if (!accepted.has(id) || c[h.introduced] !== '0' || c[h.extinct] !== '0' || c[h.location_doubtful] !== '0') return;
  for (const code of [c[h.area_code_l3], c[h.region_code_l2], c[h.continent_code_l1]]) if (code) (held.get(code) ?? held.set(code, new Set()).get(code)).add(id);
});
const n = Object.fromEntries([...held].map(([k, v]) => [k, v.size]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
writeFileSync('src/lib/browse/kew-region-counts.json', JSON.stringify({ source: 'World Checklist of Vascular Plants, RBG Kew', version, extracted: `${day[3]}-${day[2]}-${day[1]}`, n }) + '\n');
console.log(`kew-region-counts: ${accepted.size} accepted species; ${held.size} regions; version ${version}`);
