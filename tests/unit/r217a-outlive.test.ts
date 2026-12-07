/**
 * Round 217 (docs/REVIEW-ROUND-217.md; the review hand-off's round 83, "citable, and able to outlive its owner").
 * Proves:
 *
 * 1. The way in is there and short: docs/ARCHITECTURE.md and docs/METHOD.md (two pages each), a short README that points
 *    to them, and DEPLOY.md split into a checklist (docs/DEPLOY-CHECKLIST.md) and the reference. Every repository path
 *    these documents name is there, so the map is true of the code.
 * 2. NOTICE is true (83.3): it no longer says the corpus build can be reused without AGPL obligations, and says the
 *    scripts import modules under src/, which they do.
 * 3. SECURITY.md is true (83.4): it names Settings' "Encrypt the collection on this device" as Settings heads it, with
 *    the lock's rounds and the shortest passcode as the code has them, and says a backup is not encrypted.
 * 4. Nothing is released under a licence before the owner's written answer (83.1, rule 4): the export's bundle states
 *    no licence for the derived figures and its CITATION.cff names none; a licence is stated only with an answer file
 *    that is there; /about/data says the export states none yet; docs/DEPOSIT.md holds the question.
 * 5. CITATION.cff at the top cites the software under the licence package.json gives, at the repository the site links.
 *
 * On aa8ce09 (run in a worktree made for it): 1 to 5 FAILED (no ARCHITECTURE.md, METHOD.md, DEPLOY-CHECKLIST.md,
 * DEPOSIT.md or CITATION.cff; NOTICE's "without AGPL obligations"; SECURITY.md's "unencrypted ... lock or no lock" alone;
 * no derivedTermsFrom, and the bundle put the derived figures under CC BY 4.0).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildBundle, derivedTermsFrom, type Corpus } from '../../scripts/export-corpus-lib';
import { ROUNDS } from '$lib/ui/lock.svelte';
import { SEAL_PASS_MIN } from '$lib/db/seal';
import { REPO } from '$lib/changes/rounds';

const read = (f: string) => readFileSync(f, 'utf8');
const lines = (f: string) => read(f).trimEnd().split('\n').length;
const DOCS = ['README.md', 'docs/ARCHITECTURE.md', 'docs/METHOD.md', 'docs/DEPLOY-CHECKLIST.md', 'docs/DEPOSIT.md', 'SECURITY.md'];
/** Repository paths a document names in backticks: under a top folder, or a top-level file; patterns and examples left out. */
function pathsNamed(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/`([^`\s]+)`/g)) {
    const p = m[1].replace(/[),.;:]+$/, '');
    if (/[<>…*{}$]/.test(p) || p.startsWith('/')) continue;
    if (/^(src|scripts|tests|docs|fixtures|\.github)\//.test(p) || /^[A-Z][A-Z-]*(\.md|\.cff)?$/.test(p) && ['NOTICE', 'LICENSE', 'README.md', 'SECURITY.md', 'CITATION.cff'].includes(p)) out.add(p);
  }
  return [...out];
}

describe('1. the way in (83.2)', () => {
  it('ARCHITECTURE.md and METHOD.md are there, two pages each', () => {
    expect(lines('docs/ARCHITECTURE.md')).toBeLessThanOrEqual(140);
    expect(lines('docs/METHOD.md')).toBeLessThanOrEqual(100);
    for (const h of ['A species page, from sources to screen', 'The collection: log, fold, vault', 'Sync and backup', 'Building ten species end to end']) expect(read('docs/ARCHITECTURE.md')).toContain(h);
    for (const h of ['What a record is', 'How a cell is chosen', 'What the percentiles are', 'What is left out']) expect(read('docs/METHOD.md')).toContain(h);
  });
  it('the README is short and points the way in; the checklist is about a hundred lines and the reference says it is one', () => {
    expect(lines('README.md')).toBeLessThanOrEqual(60);
    for (const f of ['docs/ARCHITECTURE.md', 'docs/METHOD.md', 'docs/DEPLOY-CHECKLIST.md', 'CITATION.cff']) expect(read('README.md')).toContain(`\`${f}\``);
    expect(lines('docs/DEPLOY-CHECKLIST.md')).toBeLessThanOrEqual(120);
    expect(read('docs/DEPLOY.md').split('\n').slice(0, 4).join('\n')).toContain('This is the reference. The steps in order, for each kind of release, are in `docs/DEPLOY-CHECKLIST.md`');
  });
  it('every repository path the documents name is there', () => {
    const missing = DOCS.flatMap((f) => pathsNamed(read(f)).filter((p) => p !== 'docs/DEPOSIT-ANSWER.md' && !existsSync(p)).map((p) => `${f}: ${p}`));
    expect(missing).toEqual([]);
    expect(pathsNamed(read('docs/ARCHITECTURE.md')).length).toBeGreaterThan(40); // the check reads the map, not nothing
  });
});

describe('2. NOTICE (83.3)', () => {
  it('says the scripts import AGPL modules under src/, and they do', () => {
    const notice = read('NOTICE');
    expect(notice).not.toMatch(/without AGPL obligations/);
    expect(notice).toContain('import modules under src/');
    expect(read('scripts/build-dossiers.ts')).toMatch(/from '\.\.\/src\/lib\//);
    const ts = readdirSync('scripts').filter((f) => /\.(ts|mjs)$/.test(f));
    const importing = ts.filter((f) => /from '\.\.\/src\//.test(read(join('scripts', f))));
    expect(importing.length * 2).toBeGreaterThan(ts.filter((f) => f.endsWith('.ts')).length); // "most of those scripts"
  });
});

describe('3. SECURITY.md (83.4)', () => {
  const sec = read('SECURITY.md');
  it('names the setting as Settings heads it, with the code\'s rounds and shortest passcode', () => {
    expect(read('src/routes/settings/+page.svelte')).toContain('id="sealed">Encrypt the collection on this device</h3>');
    expect(sec).toContain('"Encrypt the collection on this device"');
    expect(sec).toContain(`${ROUNDS.toLocaleString('en-GB')} rounds`);
    expect(sec).toContain(`${SEAL_PASS_MIN} characters or more`);
  });
  it('says both states: not encrypted by default, encrypted by choice, and a backup not encrypted in either', () => {
    expect(sec).toContain('By default it is not encrypted.');
    expect(sec).toContain('A backup file is not encrypted in either state.');
    expect(sec).not.toMatch(/The collection, its photographs and papers, and the sync key are kept\s+unencrypted in the browser's storage, so/);
  });
});

describe('4. no licence before the owner\'s written answer (83.1, rule 4)', () => {
  const corpus = (): Corpus => {
    const index = JSON.parse(read('fixtures/dossiers/index.json'));
    return { index, dossiers: new Map(index.map((r: { key: string }) => [r.key, JSON.parse(read(`fixtures/dossiers/s/v3/${r.key}.json`))])) };
  };
  const opts = { version: '2026.12', homepage: 'https://example.test', repo: 'https://example.test/repo', today: '2026-12-05' };
  it('the bundle states no licence for the derived figures, and its CITATION.cff names none', () => {
    const b = buildBundle(corpus(), opts);
    const derived = b.files['LICENSE.md'].split('## The parts that keep their own licence')[0];
    expect(derived).toContain('No licence is stated for the habitat centres');
    expect(derived).toContain('docs/DEPOSIT.md at https://example.test/repo');
    expect(derived).not.toMatch(/are released under/);
    expect(b.files['CITATION.cff']).toContain('type: dataset');
    expect(b.files['CITATION.cff']).toContain('version: "2026.12"');
    expect(b.files['CITATION.cff']).not.toMatch(/^license:/m);
  });
  it('with the owner\'s answer, the licence and the answer are stated', () => {
    const b = buildBundle(corpus(), { ...opts, derived: { licence: 'CC-BY-4.0', answer: 'docs/DEPOSIT-ANSWER.md' } });
    expect(b.files['LICENSE.md']).toContain('are released under CC-BY-4.0, as the author decided in writing (docs/DEPOSIT-ANSWER.md at https://example.test/repo)');
    expect(b.files['CITATION.cff']).toMatch(/^license: CC-BY-4.0$/m);
  });
  it('the command line refuses a licence without an answer file that is there', () => {
    const there = (p: string) => p === 'docs/DEPOSIT-ANSWER.md';
    expect(derivedTermsFrom(undefined, undefined, there)).toBeNull();
    expect(derivedTermsFrom('CC-BY-4.0', undefined, there)).toEqual({ refused: expect.stringContaining('needs --answer') });
    expect(derivedTermsFrom('CC-BY-4.0', 'docs/elsewhere.md', there)).toEqual({ refused: expect.stringContaining('no such file') });
    expect(derivedTermsFrom(undefined, 'docs/DEPOSIT-ANSWER.md', there)).toEqual({ refused: expect.stringContaining('needs --licence') });
    expect(derivedTermsFrom('CC BY; rm', 'docs/DEPOSIT-ANSWER.md', there)).toEqual({ refused: expect.stringContaining('not an SPDX identifier') });
    expect(derivedTermsFrom('CC-BY-4.0', 'docs/DEPOSIT-ANSWER.md', there)).toEqual({ licence: 'CC-BY-4.0', answer: 'docs/DEPOSIT-ANSWER.md' });
  });
  // Round 227 (6 December 2026): the owner's answer landed, CC BY-NC 4.0. Before (580e750): the page said the export
  // "states none for them yet" and no answer file was there; the page's sentence and the answer file's checks FAILED.
  // Round 238 (7 December 2026): the first copy deposited; the sentence "No copy has been deposited yet." gives way to the
  // deposit's place on the page (r238a).
  it('/about/data says the export releases them under CC BY-NC 4.0 by the answer in the repository, and where the copy is deposited', () => {
    const data = read('src/routes/about/data/+page.svelte');
    expect(data).not.toMatch(/puts the habitat centres, growing seasons, cold floors and the index under/);
    expect(data).toContain('releases them under CC BY-NC 4.0: they rest partly on CC BY-NC records, and the author decided so in writing on 6 December 2026. A copy is deposited in Zenodo under those terms (<a href="#deposit">How to cite it</a>).');
    expect(read('docs/DEPOSIT.md')).toContain('May figures derived partly from CC BY-NC records be released under an open licence');
    const answer = read('docs/DEPOSIT-ANSWER.md');
    expect(answer).toContain('**CC BY-NC 4.0**');
    expect(answer).toContain('--licence CC-BY-NC-4.0 --answer docs/DEPOSIT-ANSWER.md');
    expect(derivedTermsFrom('CC-BY-NC-4.0', 'docs/DEPOSIT-ANSWER.md', existsSync)).toEqual({ licence: 'CC-BY-NC-4.0', answer: 'docs/DEPOSIT-ANSWER.md' });
  });
});

describe('5. CITATION.cff', () => {
  it('cites the software, under package.json\'s licence, at the repository the site links', () => {
    const cff = read('CITATION.cff');
    expect(cff).toMatch(/^cff-version: 1\.2\.0$/m);
    expect(cff).toMatch(/^type: software$/m);
    expect(cff).toMatch(/^title: "Cultifolio"$/m);
    expect(cff).toContain(`repository-code: "${REPO}"`);
    expect(cff).toContain(`license: ${JSON.parse(read('package.json')).license}`);
    expect(cff).not.toMatch(/@/); // no address in it
  });
});
