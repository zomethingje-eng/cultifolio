/**
 * Round eighty-five, Q (outside review A23): tests that read the app's source for a line of code, where they guard
 * behaviour, are to become tests of the behaviour. A test that reads a page's words (a sentence a reader sees, a seam
 * between /about and the code) guards a written promise and stays; one that reads code (`toContain('{#if excerpt?.more ||
 * d.summary.cut}')`) passes when the code is kept and the behaviour broken, and fails when the behaviour is kept under
 * another spelling.
 *
 * This round made the named ones and the species page's behavioural (r85q-behaviour, r85q-species-page, r85q-guards).
 * The rest are counted here, file by file, against tests/unit/fixtures/r85q-source-text.json: a file's count may fall,
 * never rise, and a file not listed may hold none. So no new test of this kind is written, and each one made
 * behavioural lowers the ceiling (rewrite the file with the counts this test prints when they fall).
 *
 * What counts: an `expect(…)` on the text of a file under src/ or scripts/ (not the about pages, which are written
 * promises), with `toContain` or `toMatch`, whose expected text reads as code (brackets, an arrow, an assignment, a call)
 * rather than as words.
 *
 * Round 317 (docs/REVIEW-ROUND-317.md; the coordinator's D65): a path that is not a literal is resolved (`pathsOf`), and one
 * that cannot be is named as a failure unless marked `source-text: not code,` with its reason. Five readings the counter
 * had been blind to were found and their files' ceilings set to them, each owed to be made behavioural.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CODEY = /=>|\\\(|\\\{|\(\)|[{};]|\w\.\w+\(|\bconst\b|\bawait\b|\bif\b|===|!==|\$\{|\w\(/;
/** The mark that exempts a read whose path the counter cannot resolve, on its line or the line above, with its reason. */
export const NOT_CODE = 'source-text: not code,';

/**
 * The paths a `readFileSync` argument names (round 317, the coordinator's D65: before, a path that was not a literal was
 * not counted, and five readings of code went unseen). `[]` where the argument resolves to no file of src/ or scripts/
 * (a fixture, an about page); null where it cannot be resolved here, which the counter reports.
 * The forms: a literal; `new URL('../../src/…')`; a name bound by the same line's `for (const f of [literals])` or
 * `for (const f of files('src' | 'scripts'))`; a name given a string literal anywhere in the file.
 */
export function pathsOf(arg: string, line: string, file: string): string[] | null {
  const lit = /^['"`]([^'"`]+)['"`]/.exec(arg);
  if (lit) return [lit[1]];
  const url = /^new URL\(\s*['"`]([^'"`]+)['"`]/.exec(arg);
  if (url) return [url[1].replace(/^(?:\.\.?\/)+/, '')];
  const name = /^([A-Za-z_$][\w$]*)\s*[,)]/.exec(arg)?.[1];
  if (!name) return null;
  const list = new RegExp(String.raw`for\s*\(\s*const\s+${name}\s+of\s+\[([^\]]*)\]`).exec(line);
  if (list) return [...list[1].matchAll(/['"`]([^'"`]+)['"`]/g)].map((m) => m[1]);
  const walk = new RegExp(String.raw`for\s*\(\s*const\s+${name}\s+of\s+files\(\s*['"\`](src|scripts)['"\`]\s*\)`).exec(line);
  if (walk) return [`${walk[1]}/`];
  const bound = new RegExp(String.raw`(?:const|let)\s+${name}\s*=\s*['"\`]([^'"\`]+)['"\`]`).exec(file);
  if (bound) return [bound[1]];
  return null;
}
/** A file of code under src/ or scripts/, as the counter always read it (its four kinds), or a walk of either folder; never an about page. */
const isCode = (p: string) => (/^(?:src|scripts)\/(?:[^'"`]+?\.(?:ts|svelte|mjs|js))?$/.test(p)) && !p.startsWith('src/routes/about/');

/** Each code-shaped assertion on source text, as `file:line`; and each one on a path not resolved and not marked. */
export function sourceTextReads(dir = 'tests/unit'): { counted: string[]; unresolved: string[] } {
  const counted: string[] = [], unresolved: string[] = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts')).sort()) {
    const s = readFileSync(join(dir, f), 'utf8');
    const lines = s.split('\n');
    const names = new Map<string, string[] | null>();
    for (const m of s.matchAll(/(?:const|let)\s+(\w+)\s*=\s*(?:\(\)\s*=>\s*)?readFileSync\(\s*([^\n]*)/g)) {
      const at = s.slice(0, m.index).split('\n').length - 1;
      names.set(m[1], pathsOf(m[2], lines[at], s));
    }
    lines.forEach((l, i) => {
      const a = /\.(?:not\.)?(?:toContain|toMatch)\((.*)\)\s*;?\s*(?:\/\/.*)?$/.exec(l);
      if (!a || !CODEY.test(a[1])) return;
      const direct = /expect\(\s*readFileSync\(\s*([^\n]*)/.exec(l)?.[1];
      const bound = /expect\(\s*(\w+)\s*[,)]/.exec(l)?.[1];
      const paths = direct !== undefined ? pathsOf(direct, `${lines[i - 1] ?? ''}\n${l}`, s) : bound && names.has(bound) ? names.get(bound)! : [];
      if (paths === null) { if (!l.includes(NOT_CODE) && !(lines[i - 1] ?? '').includes(NOT_CODE)) unresolved.push(`${f}:${i + 1}`); return; }
      if (paths.some(isCode)) counted.push(`${f}:${i + 1}`);
    });
  }
  return { counted, unresolved };
}
/** Each code-shaped assertion on source text, as `file:line`. */
export const sourceTextAssertions = (dir = 'tests/unit'): string[] => sourceTextReads(dir).counted;

describe('source-text tests of code only fall in number (A23)', () => {
  const ceiling = JSON.parse(readFileSync('tests/unit/fixtures/r85q-source-text.json', 'utf8')) as Record<string, number>;
  const now = sourceTextAssertions();
  const byFile = new Map<string, number>();
  for (const at of now) { const f = at.split(':')[0]; byFile.set(f, (byFile.get(f) ?? 0) + 1); }
  it('the reader finds them (it works)', () => {
    expect(now.length).toBeGreaterThan(50);
  });
  it('every read whose path the counter cannot resolve is marked as not code, with its reason (round 317)', () => {
    expect(sourceTextReads().unresolved).toEqual([]);
  });

  it('no file holds more than its ceiling, and no other file holds any', () => {
    const over = [...byFile].filter(([f, n]) => n > (ceiling[f] ?? 0)).map(([f, n]) => `${f}: ${n} (ceiling ${ceiling[f] ?? 0}): ${now.filter((a) => a.startsWith(`${f}:`)).join(', ')}`);
    expect(over).toEqual([]);
  });
  it('the ceilings are the counts now (lowered as tests are made behavioural)', () => {
    const fell = Object.entries(ceiling).filter(([f, n]) => (byFile.get(f) ?? 0) < n).map(([f, n]) => `${f}: ${byFile.get(f) ?? 0} < ${n}`);
    expect(fell, `lower these ceilings in tests/unit/fixtures/r85q-source-text.json: ${JSON.stringify(Object.fromEntries(byFile))}`).toEqual([]);
  });
});

describe('r317: the counter reads every form of path', () => {
  // A test file written for the counter alone, in a scratch folder. The reading function's name is put together so that
  // these lines, in this file, are not themselves read as readings of code.
  const R = 'readFile' + 'Sync';
  const lines = [
    `const src = ${R}('src/lib/x.ts', 'utf8');`,
    `expect(src).toContain('f(');`,
    `const u = ${R}(new URL('../../src/lib/y.ts', import.meta.url), 'utf8');`,
    `expect(u).toContain('g(');`,
    `for (const f of ['src/lib/z.ts']) expect(${R}(f, 'utf8')).toContain('h(');`,
    `for (const f of files('scripts')) expect(${R}(f, 'utf8')).not.toMatch(/import\\(/);`,
    `const P = 'src/lib/w.svelte';`,
    `expect(${R}(P, 'utf8')).toContain('{#if');`,
    `expect(${R}(join(dir, 'out.txt'), 'utf8')).toContain('a(');`,
    `expect(${R}(join(dir, 'out.txt'), 'utf8')).toContain('b('); // ${NOT_CODE} a scratch file`,
    `const A = 'src/routes/about/x/+page.svelte';`,
    `expect(${R}(A, 'utf8')).toContain('$' + '{x}');`
  ];
  const dir = mkdtempSync(join(tmpdir(), 'r317-'));
  writeFileSync(join(dir, 'forms.test.ts'), lines.join('\n'));
  const got = sourceTextReads(dir);
  it('a literal, new URL, a for over literals, a walk of a folder and a const string are each counted', () => {
    expect(got.counted).toEqual(['forms.test.ts:2', 'forms.test.ts:4', 'forms.test.ts:5', 'forms.test.ts:6', 'forms.test.ts:8']);
  });
  it('a path it cannot resolve is named, unless marked as not code; an about page is not counted', () => {
    expect(got.unresolved).toEqual(['forms.test.ts:9']);
  });
});
