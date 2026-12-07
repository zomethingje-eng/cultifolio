#!/usr/bin/env node
/**
 * Round 212: every search address in the growers' sites table (src/lib/ui/ref/growers-sites.ts) answers. Asks each site
 * once for its `example`, with an honest client name, and prints the status and whether the name is in the answer. A
 * site that refuses a script is reported as refused to scripts with its day of a browser check, never asked again as
 * something else, and is not counted as broken: what a reader's browser gets is the test. Not in the gate: it reaches
 * outside sites. Run by hand before a `checked` day is moved:
 *
 *   node --import tsx scripts/dev/r212-links.mjs
 */
import { GROWERS_SITES, siteSearch } from '../../src/lib/ui/ref/growers-sites.ts';

let bad = 0, scriptRefused = 0;
for (const s of GROWERS_SITES) {
  const url = siteSearch(s, s.example);
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'cultifolio-link-check/1.0' }, redirect: 'follow', signal: AbortSignal.timeout(25_000) });
    const body = await r.text();
    const found = body.toLowerCase().includes(s.example.toLowerCase());
    // A site that refuses scripts is not broken: what a reader's browser gets is the test, and the table's day is that check.
    const refused = r.status === 403;
    console.log(`${s.id}: ${r.status}${refused ? `, refused to scripts, checked in a browser on ${s.checked}` : found ? ', the name in the answer' : ', the name not in the answer (results drawn by script in the browser)'}: ${url}`);
    if (refused) scriptRefused++;
    else if (!r.ok) bad++;
  } catch (e) {
    console.log(`${s.id}: no answer (${e instanceof Error ? e.message : e}): ${url}`);
    bad++;
  }
}
console.log(`${GROWERS_SITES.length - bad - scriptRefused} of ${GROWERS_SITES.length} answered; ${scriptRefused} refused to scripts (checked in a browser on the table's day); ${bad} did not answer.`);
process.exit(bad ? 1 : 0);
