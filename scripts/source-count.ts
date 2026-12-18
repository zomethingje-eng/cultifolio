// Round 333: writes src/lib/ui/source-count.json, the footer's "Sources: n", from /about/data's own rows
// (src/routes/about/data/source-count.ts). Run after a row or a shown card is added or taken away; r333a fails until it is.
import { writeFileSync } from 'node:fs';
import { sourceCount } from '../src/routes/about/data/source-count';

const n = sourceCount();
writeFileSync('src/lib/ui/source-count.json', `${JSON.stringify({ n })}\n`);
console.log(`source-count: ${n}`);
