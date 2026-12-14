/**
 * Round 258's follow-up: how much would a day's hold of a species page save? The hold today is 60 s, in each data
 * centre's own cache (PAGE_CACHE_S, the Cache API). A day's hold saves only a request for the same page at the same data
 * centre more than 60 s after the one before it and within the day. This reads `wrangler tail` for --minutes (default
 * 60) and keeps, for each request, only its path, its query's presence, its data centre, its network (ASN), its status
 * and its time; never an address, a header or a user agent. Raw tail output is never written down.
 *
 *   node scripts/dev/r258-repeat-sample.mjs [--minutes 60] [--worker cultifolio] [--out <file.json>]
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const MINUTES = Number(arg('--minutes', '60'));
const WORKER = arg('--worker', 'cultifolio');
const OUT = arg('--out', '');

const kept = [];
let buf = '';
const started = Date.now();
const child = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['wrangler', 'tail', WORKER, '--format', 'json'], { shell: process.platform === 'win32' });
child.stdout.on('data', (d) => {
  buf += d.toString();
  // wrangler prints one JSON object per event, pretty-printed over lines; split on the object boundaries
  let depth = 0, start = -1, inStr = false, esc = false;
  let cut = 0;
  for (let i = 0; i < buf.length; i++) {
    const c = buf[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{') { if (depth++ === 0) start = i; }
    else if (c === '}' && --depth === 0 && start >= 0) {
      try {
        const e = JSON.parse(buf.slice(start, i + 1));
        const rq = e.event?.request;
        if (rq?.url) {
          const u = new URL(rq.url);
          kept.push({ t: e.eventTimestamp ?? Date.now(), path: u.pathname, q: u.search ? 1 : 0, colo: rq.cf?.colo ?? '?', asn: rq.cf?.asn ?? 0, st: e.event?.response?.status ?? 0, m: rq.method });
        }
      } catch { /* a partial object: wait for more */ }
      cut = i + 1; start = -1;
    }
  }
  buf = buf.slice(cut);
});
child.stderr.on('data', () => { /* wrangler's own notices */ });
setTimeout(() => { child.kill(); }, MINUTES * 60_000);
child.on('exit', () => {
  const mins = (Date.now() - started) / 60_000;
  const species = kept.filter((r) => r.m === 'GET' && /^\/species\/[^/]+$/.test(r.path) && r.st === 200);
  const byKey = new Map();
  for (const r of species) { const k = `${r.colo}|${r.path}|${r.q}`; (byKey.get(k) ?? byKey.set(k, []).get(k)).push(r.t); }
  let within60 = 0, after60 = 0, firsts = 0;
  for (const ts of byKey.values()) {
    ts.sort((a, b) => a - b); firsts++;
    for (let i = 1; i < ts.length; i++) { if (ts[i] - ts[i - 1] <= 60_000) within60++; else after60++; }
  }
  const paths = new Set(species.map((r) => r.path));
  const asns = new Map(); for (const r of species) asns.set(r.asn, (asns.get(r.asn) ?? 0) + 1);
  const topAsn = [...asns].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const summary = {
    minutes: Math.round(mins * 10) / 10, requests: kept.length, perMinute: Math.round(kept.length / mins),
    speciesPages: species.length, distinctSpecies: paths.size, distinctSpeciesAtAColo: byKey.size,
    firstAtTheirColo: firsts, repeatWithin60s: within60, repeatAfter60s: after60,
    aDayHoldWouldSaveInThisSample: after60, ofAllRequests: kept.length ? Math.round((1000 * after60) / kept.length) / 10 + '%' : '0%',
    topNetworksForSpeciesPages: topAsn.map(([asn, n]) => ({ asn, n }))
  };
  console.log(JSON.stringify(summary, null, 1));
  if (OUT) writeFileSync(OUT, JSON.stringify({ summary, note: 'paths, data centres, networks and times only; no address, header or user agent' }, null, 1));
  process.exit(0);
});
