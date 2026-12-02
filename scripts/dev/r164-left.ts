// Round 164: which lead sizes have no q80 copy, and whether their copy is up or gone (a check, writes nothing).
import { readFileSync, existsSync } from 'node:fs';
import { wantedOf } from '../img-copy';
const { leads } = wantedOf(process.cwd(), () => {});
const done = new Set(readFileSync('bulk/img/q80-done.txt', 'utf8').split(/\r?\n/));
const copies = new Set(readFileSync('bulk/img/done.txt', 'utf8').split(/\r?\n/));
const gone = existsSync('bulk/img/gone.txt') ? readFileSync('bulk/img/gone.txt', 'utf8') : '';
for (const [q, k] of leads) if (!done.has(q)) console.log(`${q}\tcopy listed up: ${copies.has(k)}\tgone: ${gone.includes(k)}`);
