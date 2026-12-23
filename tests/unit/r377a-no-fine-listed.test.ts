/**
 * Round 377: no file in the repository gives a plant in CITES Appendix I or II a position finer than a tenth of a degree.
 * The repository is public, and the site rounds those plants' positions wherever it serves them (r180a). Reads every file git
 * holds or is about to:
 * 1. a species file, or a line of species files: its record points, its marker, its climate's spot and the edge records, and
 *    no words of where a photograph was taken;
 * 2. any other text: no line that names a listed plant holds a latitude and a longitude of two decimals or more;
 * 3. no archive, which this test could not read.
 * A failure names the file and the line and never the position. The listed plants are fixtures/listed-names.json: every
 * genus whose species in the reference are all listed, and the listed species of the others. A plant whose listing the site
 * does not decide is not among them.
 */
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const NAMES = JSON.parse(readFileSync('tests/unit/fixtures/listed-names.json', 'utf8')) as { genera: string[]; species: Record<string, string[]> };
const GENERA = new Set(NAMES.genera.map((g) => g.toLowerCase()));
const SPECIES = new Map(Object.entries(NAMES.species).map(([g, e]) => [g.toLowerCase(), new Set(e)]));
const isListed = (name: string) => { const [g, e = ''] = name.toLowerCase().replace(/×\s*/g, '').split(' '); return GENERA.has(g) || !!SPECIES.get(g)?.has(e); };
/** The words of a line that name a listed plant: its genus where every species is listed, else genus and species. */
function named(line: string): boolean {
  const w = line.toLowerCase().match(/\p{L}[\p{L}-]*/gu) ?? [];
  return w.some((x, i) => (GENERA.has(x) && x.length > 3) || !!SPECIES.get(x)?.has(w[i + 1] ?? ''));
}
const fine = (x: unknown) => /\.\d{2,}/.test(String(x));
// Two numbers of two decimals or more with nothing between them but what stands between a latitude and a longitude: "to",
// "×" or a unit makes it a measure. Two under 2 are shares or seconds: no listed plant is read within 2° of 0° N, 0° E.
const PAIRS = /(?<![\d.])[-−]?(\d{1,3}\.\d{2,})(?!\d*\.\d)[\s°ºNSEW'"`,;:]*(?:lon\w*['"`]?\s*:\s*['"`]?)?[-−]?(\d{1,3}\.\d{2,})(?!\d|\.\d)/g;
const hasPair = (line: string) => [...line.matchAll(PAIRS)].some((m) => +m[1] >= 2 || +m[2] >= 2);
/** Whether a species file still holds a fine position or a photograph's words of place; what, never where. */
function inDossier(d: Record<string, any>): string[] {
  const out: string[] = [], c = d.climate;
  if ((d.occurrences?.open ?? []).some((p: unknown[]) => fine(p[0]) || fine(p[1]))) out.push('record points');
  if (d.centroid && (fine(d.centroid.lat) || fine(d.centroid.lon))) out.push('the marker');
  if (c?.at && (fine(c.at.lat) || fine(c.at.lon))) out.push("the climate's spot");
  if ((c?.edge ?? []).some((e: unknown[]) => fine(e[0]) || fine(e[1]))) out.push('edge records');
  if ((d.photos ?? []).some((p: { place?: string }) => p.place)) out.push("a photograph's words of place");
  return out;
}
const isDossier = (d: any) => d && typeof d === 'object' && !Array.isArray(d) && d.name?.scientific && ('occurrences' in d || 'centroid' in d || 'climate' in d);
const parse = (t: string) => { try { return JSON.parse(t); } catch { return null; } };

const files = execFileSync('git', ['--no-optional-locks', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 64 << 20 }).split('\0').filter((f) => f && existsSync(f));
const BINARY = /\.(png|jpe?g|webp|avif|gif|ico|icns|woff2?|ttf|otf|pdf|mp4|wasm|gz|bin)$/i;

describe('r377a: no fine position of a listed plant in the repository', () => {
  const species: string[] = [], lines: string[] = [];
  let read = 0;
  for (const f of files) {
    if (BINARY.test(f) || f.startsWith('static/s/')) continue;
    const text = readFileSync(f, 'utf8');
    if (text.includes('\0')) continue;
    const whole = /\.json$/.test(f) ? parse(text) : null;
    if (isDossier(whole)) { read++; if (isListed(whole.name.scientific)) for (const w of inDossier(whole)) species.push(`${f}: ${w}`); continue; }
    text.split('\n').forEach((line, i) => {
      const d = /^\s*\{.*"scientific"/.test(line) ? parse(line) : null;
      if (isDossier(d)) { read++; if (isListed(d.name.scientific)) for (const w of inDossier(d)) species.push(`${f}:${i + 1}: ${w}`); return; }
      if (hasPair(line) && named(line)) lines.push(`${f}:${i + 1}`);
    });
  }
  it('1. every species file is read, and none of a listed plant holds one', () => { expect(read).toBeGreaterThan(10); expect(species).toEqual([]); });
  it('2. no line that names one holds a fine pair', () => expect(lines).toEqual([]));
  it('3. git holds no archive but two backups of invented collections, read 23 December 2026: no position in either', () => {
    expect(files.filter((f) => /\.(zip|tar|tgz|7z|rar|sqlite|db)$/i.test(f))).toEqual(['tests/unit/fixtures/r213-backup-8ad255b.zip', 'tests/unit/fixtures/r81h-backup-r80-300.cultifolio.zip']);
  });
  it('the rule finds what it is for', () => {
    expect(named('Hoodia gordonii')).toBe(true); expect(named('const HOODIA =')).toBe(true); expect(named('Aloe vera')).toBe(false); expect(named('Euphorbia decaryi')).toBe(true);
    for (const t of ['at 12.345, -67.89', 'lat: 12.34, lon: 56.78', "'12.34 S', '56.78 W'", '12.345° N, 67.891° E', 'at −12.345,67.89.']) expect(hasPair(t), t).toBe(true);
    for (const t of ['at 12.3, 45.6', '0.79, 0.95 s', '2.62 × 1.05 in', '3.21 to 4.56 m']) expect(hasPair(t), t).toBe(false);
    expect(inDossier({ occurrences: { open: [[1.23, 4, 1]] }, centroid: { lat: 1.2, lon: 3.45 }, photos: [{ place: 'x' }] })).toHaveLength(3);
  });
});
