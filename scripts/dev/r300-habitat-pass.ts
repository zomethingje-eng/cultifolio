/**
 * Round 300: the one pass over the held archive for the habitat words and track C (DATA-1 part 6, items 2 and 3).
 *
 *   npx tsx scripts/dev/r300-habitat-pass.ts --zip bulk/occurrence.zip [--member occurrence.txt] [--tag dwca]
 *       [--out bulk/data1-counts/habitat] [--pages static/s/v3] [--infra scripts/extra-keys-infra.txt] [--limit-gb 1]
 *   npx tsx scripts/dev/r300-habitat-pass.ts --zip bulk/data1-counts/gbif-0006111-261214114630708/<file>.zip --member csv --tag sql
 *
 * Writes <out>/notes-<tag>.tsv, <out>/withheld-<tag>.tsv and <out>/pass-<tag>.json (the counts, the read rate, the
 * files' sizes). `--limit-gb` stops after that many gigabytes unpacked, for the measure; its files are named
 * <tag>-first<N>gb so a full pass never mixes with them. Run under the PC lease, on the coordinator's word. Reads only;
 * the archive is streamed in this process (no tar child).
 */
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { memberStream } from '../lists/zip-member';
import { readPages, readUnder, pass, pageMap, fileSink, sourceOf, fileDigest, doneLine, type PassCounts } from '../lists/habitat-pass';

const args = process.argv.slice(2);
const opt = (k: string, d?: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const zip = opt('--zip');
if (!zip) { console.error('usage: --zip <archive> [--member occurrence.txt|csv] [--tag dwca] [--out dir] [--pages dir] [--infra file] [--limit-gb N]'); process.exit(2); }
const member = opt('--member', 'occurrence.txt')!;
const limitGb = opt('--limit-gb') ? Number(opt('--limit-gb')) : undefined;
const tag = `${opt('--tag', 'dwca')}${limitGb ? `-first${limitGb}gb` : ''}`;
const outDir = opt('--out', 'bulk/data1-counts/habitat')!;
const GB = 1e9;

const t0 = Date.now();
const pages = readPages(opt('--pages', 'static/s/v3')!);
const map = pageMap(pages);
const under = readUnder(opt('--infra', 'scripts/extra-keys-infra.txt')!);
const tPages = (Date.now() - t0) / 1000;
console.log(`r300: ${pages.length} pages, ${map.size} keys read by a page, ${under.size} keys with others under them (${tPages.toFixed(0)} s)`);

mkdirSync(outDir, { recursive: true });
const { stream, entry } = memberStream(zip, member === 'csv' ? (n) => n.endsWith('.csv') : member);
const source = sourceOf(zip);
console.log(`r300: ${zip} ${entry.name}, ${(entry.size / GB).toFixed(1)} GB unpacked; ${source.words}`);
const stamp = `round 300's habitat pass of ${new Date().toISOString().slice(0, 10)}: ${source.words}; ${zip} ${entry.name}${limitGb ? `, the first ${limitGb} GB only` : ''}; wild (the build's rule), CC0 or CC BY by record, a note in habitat, occurrenceRemarks or fieldNotes (never locality)`;
const notesPath = `${outDir}/notes-${tag}.tsv`, withheldPath = `${outDir}/withheld-${tag}.tsv`;
const notes = fileSink(notesPath), withheld = fileSink(withheldPath);
const t1 = Date.now();
const say = (c: PassCounts) => {
  const s = (Date.now() - t1) / 1000, rate = c.bytes / s;
  console.log(`r300: ${(c.bytes / GB).toFixed(1)} GB in ${s.toFixed(0)} s (${(rate / 1e6).toFixed(0)} MB/s; the whole at this rate ${((entry.size / rate) / 60).toFixed(0)} min): ${c.records} records, ${c.kept} kept, ${c.notes} note rows, ${c.withheld} withheld rows`);
};
const c = await pass(stream, map, under, { notes, withheld, stamp }, { limitBytes: limitGb ? limitGb * GB : undefined, every: GB, progress: say });
await notes.close(); await withheld.close();
stream.destroy();
const secs = (Date.now() - t1) / 1000;
say(c);
const sizes = { notes: statSync(notesPath).size, withheld: statSync(withheldPath).size };
const whole = c.bytes < entry.size ? { notes: Math.round((sizes.notes * entry.size) / c.bytes), withheld: Math.round((sizes.withheld * entry.size) / c.bytes) } : sizes;
const digests = { [`notes-${tag}.tsv`]: await fileDigest(notesPath), [`withheld-${tag}.tsv`]: await fileDigest(withheldPath) };
const done = doneLine(c, digests);
writeFileSync(`${outDir}/pass-${tag}.done`, done + '\n');
console.log(`r300: ${done}`);
const report = { stamp, source, done, digests, member: entry.name, unpacked: entry.size, read: c.bytes, seconds: Math.round(secs), pagesSeconds: Math.round(tPages), rateMBs: Math.round(c.bytes / secs / 1e6), wholeMinutes: Math.round(entry.size / (c.bytes / secs) / 60), counts: c, sizes, sizesAtWhole: whole };
writeFileSync(`${outDir}/pass-${tag}.json`, JSON.stringify(report, null, 2) + '\n');
console.log(`r300: files ${(sizes.notes / 1e6).toFixed(1)} MB and ${(sizes.withheld / 1e6).toFixed(1)} MB; at the whole file about ${(whole.notes / GB).toFixed(2)} GB and ${(whole.withheld / GB).toFixed(2)} GB`);
