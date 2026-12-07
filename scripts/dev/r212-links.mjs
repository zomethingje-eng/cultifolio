#!/usr/bin/env node
/**
 * Round 212: every search address in the growers' sites table (src/lib/ui/ref/growers-sites.ts) answers. Asks each site
 * once for its `example`, with an honest client name, and prints the status and whether the name is in the answer. A
 * site that refuses a script is reported as refused, never asked again as something else. Not in the gate: it reaches
 * outside sites. Run by hand before a `checked` day is moved:
 *
 *   node --import tsx scripts/dev/r212-links.mjs
 */
import { GROWERS_SITES, siteSearch } from '../../src/lib/ui/ref/growers-sites.ts';

let bad = 0;
for (const s of GROWERS_SITES) {
  const url = siteSearch(s, s.example);
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'cultifolio-link-check/1.0' }, redirect: 'follow', signal: AbortSignal.timeout(25_000) });
    const body = await r.text();
    const found = body.toLowerCase().includes(s.example.toLowerCase());
    console.log(`${s.id}: ${r.status}${r.status === 403 ? ' (refused: this site does not answer a script; open the address in a browser before moving its day)' : found ? ', the name in the answer' : ', the name not in the answer (results drawn by script in the browser)'}: ${url}`);
    if (!r.ok) bad++;
  } catch (e) {
    console.log(`${s.id}: no answer (${e instanceof Error ? e.message : e}): ${url}`);
    bad++;
  }
}
console.log(bad ? `${bad} of ${GROWERS_SITES.length} did not answer.` : `All ${GROWERS_SITES.length} answered.`);
process.exit(bad ? 1 : 0);
