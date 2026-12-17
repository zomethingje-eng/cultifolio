// Round 309: the week's 42 tiles of "A few to start with" on a corpus on disk, each as the front page now shows it
// (`frontTileOf`, the hero's own rule), and whether the tile's address answers on the image host.
//
//   node --import tsx scripts/dev/starters-wild.ts [--root static/s/v3] [--head]
//
// Reads the corpus only (its manifest's starters.json, index and records). With --head, asks each tile's address once
// with HEAD (no cookie, no personal header) and prints the status. Prints one line a tile and the counts.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseDossier } from '../../src/lib/dossier/schema';
import { frontTileOf, frontPickOf } from '../../src/lib/ui/ref/lead-figure';
import { photoAt } from '../../src/lib/dossier/photo-size';
import { imgUrl } from '../../src/lib/core/img';
import type { Starters } from '../../src/lib/dossier/starters';

const args = process.argv.slice(2);
const root = args.includes('--root') ? args[args.indexOf('--root') + 1] : 'static/s/v3';
const head = args.includes('--head');
const read = (p: string) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const manifest = read('manifest.json') as { files: Record<string, string> };
const starters = read(`p/${manifest.files['starters.json']}.json`) as Starters;
const index = read('index.json') as Array<{ slug: string; key: string }>;
const keyOf = new Map(index.map((e) => [e.slug, e.key]));
const idOf = (u?: string) => /photos\/(\d+)\//.exec(u ?? '')?.[1] ?? u ?? '';
const day = Math.floor(Date.now() / 86_400_000);

let gained = 0, kept = 0, wildBefore = 0, bad = 0;
for (const door of starters) {
  console.log(`== ${door.label}`);
  for (const [i, t] of door.picks.entries()) {
    const d = parseDossier(read(`${keyOf.get(t.slug)}.json`));
    const pick = frontPickOf(d);
    const shown = frontTileOf(t, d);
    const wild = d.photos.filter((p) => p.captive === false).length;
    const was = d.photos.find((p) => idOf(p.thumb) === idOf(t.thumb));
    const change = shown.thumb === t.thumb ? (was?.captive === false ? 'already wild' : 'kept (no wild photograph)') : 'gains a wild photograph';
    if (change.startsWith('gains')) gained++; else if (change.startsWith('already')) wildBefore++; else kept++;
    const url = imgUrl(photoAt(shown.thumb, 'small'));
    let status = '';
    if (head) { const r = await fetch(url, { method: 'HEAD' }).catch(() => null); status = ` | HEAD ${r?.status ?? 'no answer'}`; if (r?.status !== 200) bad++; }
    const today = ((day % door.picks.length) + door.picks.length) % door.picks.length === i ? ' (today)' : '';
    console.log(`${t.name}${today} | ${change} | wild ${wild} of ${d.photos.length} | shown ${idOf(shown.thumb)}${pick ? '' : ' (no pick)'} | credit "${shown.credit ?? ''}"${status}`);
  }
}
console.log(`\n${gained} gain a wild photograph, ${wildBefore} already wild, ${kept} kept${head ? `; ${bad} addresses not answering 200` : ''}`);
