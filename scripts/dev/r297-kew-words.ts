/**
 * Round 297: Kew's rows for a name's two words, to say which species a name with no author fits.
 *   node --max-old-space-size=8192 --import tsx scripts/dev/r297-kew-words.ts <bulk dir> "Aloe vera" ["Other name" ...]
 */
import { loadKewAll } from '../lists/list-lib';

const [bulk, ...names] = process.argv.slice(2);
if (!bulk || !names.length) { console.error('usage: r297-kew-words.ts <bulk dir> "Genus epithet" ...'); process.exit(2); }
const k = await loadKewAll(bulk);
for (const name of names) {
  const rows = k.kew.byWords.get(name.toLowerCase()) ?? k.kew.byWords.get(name) ?? [];
  console.log(`${name}: ${rows.length} rows in Kew's list`);
  for (const r of rows) console.log(`  ${r.name} ${r.authors}: ${r.status}, ${r.rank} (Kew ${r.id})${r.acc && r.acc !== r.id ? `; Kew places it under its row ${r.acc}` : ''}`);
}
