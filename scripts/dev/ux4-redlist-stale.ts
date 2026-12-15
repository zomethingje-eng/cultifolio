import { readFileSync } from 'node:fs';
import { redListIndex, matchRedList, type RedListAssessment } from '../../src/lib/dossier/redlist';
const B = process.argv[2];
const idx = redListIndex(readFileSync(`${B}/redlist/2026-2/plantae.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as RedListAssessment));
const pages = readFileSync(`${B}/ux4/pages.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).sort((a: any, b: any) => b.grown - a.grown);
const t: Record<string, number> = {}; const ex: string[] = [];
pages.forEach((p: any, i: number) => {
  const names = [...new Set([p.name, ...(p.kewName && p.kewName !== p.name ? [p.kewName] : []), ...(p.homo ?? [])])];
  const m = matchRedList({ iucnId: p.p627, names }, idx);
  if (m.status !== 'not-taken' || !/names no latest/.test(m.why)) return;
  const n = matchRedList({ names }, idx);
  const k = n.status === 'taken' ? `by ${n.how}` : n.status; t[k] = (t[k] ?? 0) + 1; if (i < 1000) t[k + ' (top 1000)'] = (t[k + ' (top 1000)'] ?? 0) + 1;
  if (ex.length < 12 && n.status === 'taken') ex.push(`${i + 1} ${p.name}: Wikidata ${p.p627}, IUCN now ${n.a.sis_taxon_id} ${n.a.taxon_scientific_name} ${n.a.red_list_category_code}`);
});
console.log(t); console.log(ex.join('\n'));
