/**
 * Round 139 (GROWERS round 33 b): every guide in guides/<name>/guide.md read and checked, and what was read said (rule 6).
 * A guide whose head does not hold is refused, named; a guide without "Where I depart from the habitat, and why" is
 * warned of and kept. Exits 1 on a refusal, so the gate stops on a guide that would not show.
 *   npx tsx scripts/check-guides.ts [guides]
 */
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { readGuide } from '../src/lib/growers/guide';

const dir = process.argv[2] ?? 'guides';
const names = existsSync(dir) ? readdirSync(dir).filter((n) => statSync(join(dir, n)).isDirectory()) : [];
let read = 0, refused = 0, warned = 0;
for (const name of names) {
  const file = join(dir, name, 'guide.md');
  if (!existsSync(file)) { console.log(`  ${name}: no guide.md, not a guide`); continue; }
  const r = readGuide(name, readFileSync(file, 'utf8'));
  if (!r.ok) { refused++; console.log(`  REFUSED ${r.why}`); continue; }
  read++;
  for (const w of r.guide.warnings) { warned++; console.log(`  warning: ${w}`); }
  console.log(`  ${name}: "${r.guide.head.title}" by ${r.guide.head.by}, covers ${r.guide.head.covers.map((c) => `${c.rank} ${c.name}`).join('; ')}`);
}
console.log(`${dir}/: ${read} guide${read === 1 ? '' : 's'} read, ${refused} refused, ${warned} warning${warned === 1 ? '' : 's'}.`);
if (refused) process.exitCode = 1;
