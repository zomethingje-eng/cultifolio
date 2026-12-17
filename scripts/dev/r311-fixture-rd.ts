/**
 * Round 311: the day read (`rd`) written into the fixture index, by the builder's own rule (`rdOf`, which the index step
 * calls for every entry), and nothing else. The fixture index is kept by hand: it holds five entries and few of the
 * fields an index step writes, so `--fixtures` (which builds its three pages again from fixtures/upstream.ts) or an index
 * step over fixtures/dossiers (which writes products, a manifest and the photographs' judgement beside them) would change
 * far more than the one field. This reads only fixtures/dossiers/index.json and the dossiers it names under
 * fixtures/dossiers/s/v3, and writes only the index, in its own layout (one space, no newline at the end).
 *
 *   npx tsx scripts/dev/r311-fixture-rd.ts          writes it; a second run changes nothing
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { rdOf } from '../../src/lib/dossier/read-day';

const INDEX = 'fixtures/dossiers/index.json';
const index = JSON.parse(readFileSync(INDEX, 'utf8')) as Array<Record<string, unknown> & { key: string }>;
const out = index.map((e) => {
  const d = JSON.parse(readFileSync(`fixtures/dossiers/s/v3/${e.key}.json`, 'utf8'));
  const { rd: _was, ...rest } = e;
  const rd = rdOf(d);
  console.log(`${e.key} ${String(e.name)}: ${rd === undefined ? 'no rd' : JSON.stringify(rd)}`);
  return rd === undefined ? rest : { ...rest, rd };
});
writeFileSync(INDEX, JSON.stringify(out, null, 1));
