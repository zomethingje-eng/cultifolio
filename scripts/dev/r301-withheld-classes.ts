/**
 * Round 301: round 300's withheld files read by the table of withheld wordings (scripts/ground/withheld-table.tsv), with the
 * fill's own classifier and loader: the rows each pattern decided (first match, in the table's order), the records in each
 * class a file, the 60 commonest wordings of class 3, and the classes of the records of the pages a --keys file names.
 *   npx tsx scripts/dev/r301-withheld-classes.ts <table> <file> [<file>] [--keys <file>] [--out <md>]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileLines, RoundedTable, valueBits, recordClass } from '../ground/fill';
import { loadWithheldTable, type Pattern } from '../ground/withheld';
import { WITHHELD } from '../../src/lib/dossier/ground';

const args = process.argv.slice(2);
const opt = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const keysFile = opt('--keys'), out = opt('--out');
const [tableFile, ...files] = args;
const table = loadWithheldTable(tableFile);
const pages = keysFile ? new Set(readFileSync(keysFile, 'utf8').split(/\r?\n/).filter(Boolean)) : new Set<string>();
const show = (p: Pattern) => p.join(' + ');
const byPattern = new Map<string, number>(); let neitherRows = 0;
const class3 = new Map<string, number>();
const md: string[] = [`# Round 301: round 300's withheld files read by the table of withheld wordings (${new Date().toISOString().slice(0, 16)} UTC)`, ''];
const perPage = new Map<string, Map<number, number>>();
for (const f of files) {
  const t = new RoundedTable(1 << 20); let rows = 0, first = true; const t0 = Date.now();
  for (const line of fileLines(f)) {
    if (!line || line.startsWith('#')) continue;
    const parts = line.split('\t'), id = parts[0];
    if (!/^\d+$/.test(id)) { if (first) { first = false; continue; } throw new Error(`${f}: ${line.slice(0, 60)}`); }
    first = false; rows++;
    const field = parts[2] as keyof typeof WITHHELD, value = parts.slice(3).join('\t');
    const bit = field in WITHHELD && field !== 'unnamed' ? WITHHELD[field] : WITHHELD.unnamed;
    const bits = valueBits(bit, table, bit === WITHHELD.unnamed ? undefined : value);
    t.add(Number(id), bits);
    const w = value.trim().toLowerCase();
    const r = table.rounded.find((p) => p.every((x) => w.includes(x))) ?? table.notPlace.find((p) => p.every((x) => w.includes(x)));
    if (r) byPattern.set(show(r), (byPattern.get(show(r)) ?? 0) + 1);
    else { neitherRows++; const k = `${field}\t${value.trim()}`; class3.set(k, (class3.get(k) ?? 0) + 1); }
    if (pages.has(parts[1])) { const m = perPage.get(parts[1]) ?? new Map(); m.set(Number(id), (m.get(Number(id)) ?? 0) | bits); perPage.set(parts[1], m); }
  }
  t.seal();
  const c = [0, 0, 0, 0]; for (const [, b] of t) c[recordClass(b)]++;
  md.push(`## ${basename(f)}`, '', `${rows.toLocaleString('en-GB')} rows, ${t.size.toLocaleString('en-GB')} records, read in ${((Date.now() - t0) / 1000).toFixed(0)} s: class 1 (rounded by a pattern) ${c[1].toLocaleString('en-GB')}, class 2 (not the place: kept) ${c[2].toLocaleString('en-GB')}, class 3 (in neither list: rounded) ${c[3].toLocaleString('en-GB')}.`, '');
  console.log(md[md.length - 2]);
}
md.push('## The rows each pattern decided (first match, in the table\'s order), both files', '');
for (const p of [...table.rounded.map((p) => ['rounded', p] as const), ...table.notPlace.map((p) => ['not the place', p] as const)]) md.push(`- ${p[0]}, "${show(p[1])}": ${(byPattern.get(show(p[1])) ?? 0).toLocaleString('en-GB')}`);
md.push(`- in neither list: ${neitherRows.toLocaleString('en-GB')}`, '', '## The 60 commonest wordings of class 3 (in neither list), both files, as written', '');
for (const [k, n] of [...class3].sort((a, b) => b[1] - a[1]).slice(0, 60)) { const [field, v] = k.split('\t'); md.push(`- ${n.toLocaleString('en-GB')}, ${field}: ${v || '(empty)'}`); }
md.push('', `${class3.size.toLocaleString('en-GB')} distinct wordings in neither list.`);
if (pages.size) {
  md.push('', '## The pages of the --keys file: their flagged records by class', '', '| page | records | class 1 | class 2 | class 3 |', '|---|---|---|---|---|');
  for (const k of pages) { const m = perPage.get(k); const c = [0, 0, 0, 0]; for (const b of m?.values() ?? []) c[recordClass(b)]++; md.push(`| ${k} | ${m?.size ?? 0} | ${c[1]} | ${c[2]} | ${c[3]} |`); }
}
if (out) writeFileSync(out, md.join('\n') + '\n');
console.log(`patterns: ${JSON.stringify(Object.fromEntries(byPattern))}; neither ${neitherRows}`);
