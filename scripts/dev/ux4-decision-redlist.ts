// Round 276: the owner's decisions of 15 December (rows 10 and 11) counted on the whole index, against the trial's
// matcher of the morning: stale Wikidata ids matched by name, an id match assessed as a heterotypic synonym left out, one
// year (the assessment's). Reads bulk/redlist/<version>/, bulk/ux4/pages.jsonl and Kew's names; prints counts only.
//   node --import tsx scripts/dev/ux4-decision-redlist.ts <bulk dir> <version>
import { readFileSync, writeFileSync } from 'node:fs';
import { redListIndex, matchRedList, assessedYear, type RedListAssessment } from '../../src/lib/dossier/redlist';

const [bulk, version] = process.argv.slice(2);
const xs = readFileSync(`${bulk}/redlist/${version}/plantae.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as RedListAssessment);
const idx = redListIndex(xs);
type Row = { key: string; name: string; grown: number; entry: string | null; p627: string | null; kewName: string | null; homo: string[] };
const pages = readFileSync(`${bulk}/ux4/pages.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Row).filter((p) => p.name).sort((a, b) => b.grown - a.grown);
const kl = readFileSync(`${bulk}/wcvp_names.csv`, 'utf8').split('\n');
const H = Object.fromEntries(kl[0].split('|').map((k, i) => [k, i]));
const hetero = new Map<string, string[]>();
for (let i = 1; i < kl.length; i++) {
  const f = kl[i].split('|'); if (f.length < 20) continue;
  const acc = f[H.accepted_plant_name_id], id = f[H.plant_name_id], st = f[H.taxon_status];
  if (!acc || acc === id || st === 'Misapplied' || st === 'Orthographic' || f[H.homotypic_synonym] === 'T') continue;
  (hetero.get(acc) ?? hetero.set(acc, []).get(acc)!).push(f[H.taxon_name]);
}
// The morning's matcher: an id IUCN's list does not hold is not taken, names untried; every id match taken.
const beforeMatch = (id: string | null, names: string[]) => {
  if (id && !(idx.bySis.get(Number(id)) ?? []).length) return { status: 'not-taken' as const };
  const m = matchRedList({ iucnId: id, names }, idx);
  return m;
};
const t: Record<string, number> = {};
const inc = (k: string, top: boolean) => { t[k] = (t[k] ?? 0) + 1; if (top) t[`${k} (top 1000)`] = (t[`${k} (top 1000)`] ?? 0) + 1; };
const ex: Record<string, string[]> = { stale: [], staleFailed: [], heterotypic: [], assessedAsKept: [] };
let noDate = 0;
pages.forEach((p, i) => {
  const top = i < 1000;
  const names = [...new Set([p.name, ...(p.kewName && p.kewName !== p.name ? [p.kewName] : []), ...(p.homo ?? [])])];
  const het = (p.entry && hetero.get(p.entry)) || [];
  const before = beforeMatch(p.p627, names);
  const now = matchRedList({ iucnId: p.p627, names, heterotypic: het }, idx);
  inc(`now ${now.status}`, top);
  if (now.status === 'taken') { inc(`now taken by ${now.how}${now.staleId ? ' (stale id)' : ''}`, top); if (assessedYear(now.a)?.from !== 'assessed') noDate++; }
  if (now.status === 'taken' && now.staleId) { if (ex.stale.length < 12) ex.stale.push(`${i + 1} ${p.name}: Wikidata ${now.staleId}, IUCN ${now.a.sis_taxon_id} ${now.a.taxon_scientific_name} ${now.a.red_list_category_code}`); }
  if (now.status === 'not-taken' && /names no latest/.test(now.why)) { inc('stale id, not matched by name', top); ex.staleFailed.push(`${i + 1} ${p.name}: ${now.why}`); }
  if (now.status === 'not-taken' && /heterotypic/.test(now.why)) { inc('id assessed as a heterotypic synonym: left out', top); ex.heterotypic.push(`${i + 1} ${p.name}: ${now.why}`); }
  if (now.status === 'taken' && now.how === 'id' && now.a.taxon_scientific_name.toLowerCase() !== p.name.toLowerCase()) {
    const as = now.a.taxon_scientific_name;
    const why = names.some((n) => n.toLowerCase() === as.toLowerCase()) ? 'homotypic or Kew\'s name' : 'other (spelling, or a name Kew does not file under the page)';
    inc(`assessed as, kept: ${why}`, top);
    if (why.startsWith('other')) ex.assessedAsKept.push(`${i + 1} ${p.name}: assessed as ${as}`);
  }
  if (before.status === 'taken' && now.status !== 'taken') inc('taken before, not now', top);
  if (before.status !== 'taken' && now.status === 'taken') inc('not taken before, taken now', top);
});
const out = { version, counts: t, assessmentDateMissing: noDate, examples: ex };
writeFileSync(`${bulk}/ux4/decision-redlist.json`, JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify({ ...out, examples: { stale: ex.stale, staleFailed: ex.staleFailed, heterotypic: ex.heterotypic, assessedAsKeptCount: ex.assessedAsKept.length } }, null, 1));
