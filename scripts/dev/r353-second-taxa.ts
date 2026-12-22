/**
 * Round 353: the iNaturalist taxa behind each species of scripts/species-queue-second.txt, by the queue's own rule
 * (`openSpecies`, `matchInat`), offline, in about half a minute. It counts the species iNaturalist holds under another name
 * than Kew's, and with --write puts the taxa into the queue's reasons ("open 2 as 1109707 Fagonia orientalis"), as
 * scripts/select-species.ts --second writes them from now on: nothing else of the file changes, and it stops without
 * writing where a species' observations do not come to the queue's own count.
 *
 *   npx tsx scripts/dev/r353-second-taxa.ts <bulk dir> [--write]
 */
import { createReadStream, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { kewLoader, vascularGenera, withAncestry, openSpecies, matchInat, countedTaxa, words, SECOND_FILE, SECOND_TAXA_NOTE, type InatTaxon, type OpenCount } from '../select-species-lib';

const bulk = process.argv[2];
const lines = (p: string) => createInterface({ input: createReadStream(p), crlfDelay: Infinity });
const n = (x: number) => x.toLocaleString('en-GB');

async function main() {
  const k = kewLoader();
  for await (const l of lines(`${bulk}/wcvp_names.csv`)) k.add(l);
  const captive = readdirSync(`${bulk}/select/inat`).flatMap((f) => (JSON.parse(readFileSync(`${bulk}/select/inat/${f}`, 'utf8')) as { results: Array<{ taxon: InatTaxon }> }).results.map((r) => r.taxon));
  const vascular = vascularGenera(captive);
  const open = new Map<string, OpenCount>();
  for await (const l of lines(`${bulk}/inat-wild.jsonl`)) {
    if (!l.startsWith('{"t"') || /^\{"t":\d+,"n":0,/.test(l)) continue;
    const s = openSpecies(JSON.parse(l));
    if (!s || 'refused' in s) continue;
    const m = matchInat(k.kew, withAncestry(s.taxon, vascular), null);
    if (m.id === null) continue;
    const at = open.get(m.id) ?? { n: 0, taxa: [] };
    at.n += s.n;
    at.taxa.push({ id: s.taxon.id, name: s.taxon.name, n: s.n });
    open.set(m.id, at);
  }
  const c = { species: 0, other: 0, otherKew: 0, some: 0, several: 0 };
  const text = readFileSync(SECOND_FILE, 'utf8');
  const out = text.split('\n').flatMap((l) => {
    if (l.startsWith('# Having no cultivated record') && !text.includes(SECOND_TAXA_NOTE)) return [`# ${SECOND_TAXA_NOTE}`, l];
    if (!l || l.startsWith('#')) return [l];
    const x = l.split('\t'), o = open.get(x[1]), was = Number(/^open (\d+)/.exec(x[5])![1]);
    if (!o || o.n !== was) throw new Error(`${x[2]} (${x[1]}): the queue counts ${was} observations, the open data ${o?.n ?? 0}; nothing written`);
    const taxa = countedTaxa(x[2], o.taxa), another = taxa.filter((t) => words(t.name) !== words(x[2]));
    c.species++;
    if (another.length === taxa.length) { c.other++; if (x[6] === '-') c.otherKew++; }
    if (another.length) c.some++;
    if (taxa.length > 1) c.several++;
    x[5] = `open ${was} as ${taxa.map((t) => `${t.id} ${t.name}`).join(' + ')}`;
    return [x.join('\t')];
  });
  console.log(`${n(c.species)} species, every count the same as the queue's. iNaturalist holds ${n(c.other)} only under another name than Kew's (${n(c.otherKew)} with no GBIF key), and ${n(c.some)} with at least one taxon of another name; ${n(c.several)} were counted from more than one taxon.`);
  if (process.argv.includes('--write')) writeFileSync(SECOND_FILE, out.join('\n'));
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
