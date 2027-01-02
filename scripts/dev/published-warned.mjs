// Writes src/lib/published/warned.json (round 469): for each genus, the plants whose own published guide warns of eating, sap or
// touch, [slug, name], the most seen in cultivation first (iNaturalist's count in the index). Run after a card is added, taken out
// or changed: node scripts/dev/published-warned.mjs <index.json>. tests/unit/r469b-poison-line.test.ts holds the list to the cards.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const index = new Map(JSON.parse(readFileSync(process.argv[2] ?? 'static/s/v3/index.json', 'utf8')).map((x) => [x.slug, x]));
const by = {}, missing = [];
for (const f of readdirSync('published').filter((x) => x.endsWith('.json')).sort()) {
  const g = JSON.parse(readFileSync(`published/${f}`, 'utf8'));
  if (g.rank !== 'species' || !g.rows.poison || g.harm) continue;
  for (const slug of g.on) {
    const e = index.get(slug); if (!e) { missing.push(slug); continue; }
    const genus = e.name.replace(/^[×x] /, '').split(' ')[0].toLowerCase(), list = (by[genus] ??= []);
    if (!list.some((x) => x.slug === slug)) list.push({ slug, name: e.name, n: e.grown ?? 0 });
  }
}
if (missing.length) { console.error('not in the index:', missing.join(', ')); process.exit(1); }
const out = Object.keys(by).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(by[k].sort((a, b) => b.n - a.n || (a.slug < b.slug ? -1 : 1)).map((x) => [x.slug, x.name]))}`);
writeFileSync('src/lib/published/warned.json', `{\n${out.join(',\n')}\n}\n`);
console.log(`${out.length} genera, ${Object.values(by).flat().length} plants`);
