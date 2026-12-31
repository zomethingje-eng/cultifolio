/**
 * Package a built corpus as a dataset bundle (see export-corpus-lib.ts).
 *
 *   npm run export                              # static/s/v<N> → cultifolio-corpus-<date>.zip
 *   npm run export -- --dir fixtures/dossiers --out my.zip --version 2026.09
 *   npm run export -- --licence CC-BY-4.0 --answer <file>   # only once the owner's written answer is that file (docs/DEPOSIT.md)
 *
 * Reads the corpus directory the build wrote (index.json, report.txt and
 * s/v<N>/<key>.json), writes one zip. Nothing is fetched.
 */
import { DOSSIER_V } from '../src/lib/dossier/schema';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { zipTo } from './zip-out';
import { buildBundle, derivedTermsFrom, type Corpus } from './export-corpus-lib';

const args = process.argv.slice(2);
const opt = (name: string, dflt: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : dflt;
};
const today = new Date().toISOString().slice(0, 10);
const dir = opt('dir', 'static');
const version = opt('version', today.slice(0, 7).replace('-', '.'));
const out = opt('out', `cultifolio-corpus-${today}.zip`);
const homepage = opt('homepage', 'https://cultifolio.com');
const repo = 'https://github.com/zomethingje-eng/cultifolio';
// Round 217 (the review hand-off's 83.1): the derived figures carry a licence only with the owner's written answer in the
// repository (`--licence CC-BY-4.0 --answer docs/DEPOSIT-ANSWER.md`, say). Without both, the bundle states none.
const flag = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const derived = derivedTermsFrom(flag('licence'), flag('answer'), existsSync);
if (derived && 'refused' in derived) {
  console.error(`export: ${derived.refused}. Nothing was written.`);
  process.exit(1);
}

const idxDir = existsSync(`${dir}/s/v${DOSSIER_V}/index.json`) ? `${dir}/s/v${DOSSIER_V}` : dir;
if (!existsSync(`${idxDir}/index.json`)) {
  console.error(`No index.json under ${dir} (looked in ${dir}/s/v${DOSSIER_V} and ${dir}). Build a corpus first: npm run dossier -- names.txt --grid climate`);
  process.exit(1);
}
const sDir = existsSync(`${dir}/s/v${DOSSIER_V}`) ? `${dir}/s/v${DOSSIER_V}` : dir;
// Round 456: a species is read as its turn comes and written at once. Held together, 78,236 of them passed 9 GB and the export stopped.
// A dossier is stored under its page's id (round seventy-eight): `k<plant_name_id>.json` or `g<GBIF key>.json`.
const there = new Set(readdirSync(sDir).filter((f) => /^[kg][1-9][0-9]*\.json$/.test(f)));
const corpus: Corpus = {
  index: JSON.parse(readFileSync(`${idxDir}/index.json`, 'utf8')),
  dossiers: { get: (key) => (there.has(`${key}.json`) ? JSON.parse(readFileSync(`${sDir}/${key}.json`, 'utf8')) : undefined) }
};
if (existsSync(`${idxDir}/report.txt`)) corpus.report = readFileSync(`${idxDir}/report.txt`, 'utf8');

const zip = zipTo(out, today);
const b = buildBundle(corpus, { version, homepage, repo, today, derived, each: zip.put });
for (const [name, text] of Object.entries(b.files)) zip.put(name, text);
const { files, bytes } = zip.end();
// The read-me counts the index's species: a page the index lists and no file holds is an unfinished corpus, not a copy to publish.
const held = files - Object.keys(b.files).length;
if (held !== b.species) {
  console.error(`export: the index lists ${b.species} species and ${held} have a file. Do not publish ${out}.`);
  process.exit(1);
}
console.log(`${b.species} species (${b.withClimate} with climate) → ${out} (${files} files, ${bytes} bytes, ${(bytes / 1048576).toFixed(1)} MB)`);
console.log(derived ? `export: the derived figures under ${derived.licence}, by ${derived.answer}` : "export: no licence stated for the derived figures (the owner's answer is not in the repository: docs/DEPOSIT.md)");
