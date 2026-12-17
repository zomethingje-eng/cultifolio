#!/usr/bin/env node
/**
 * The checks made by hand after every deploy since round fifteen, run once against the live site at the end of
 * `npm run deploy`, so a deploy that broke one of them says so before anyone else notices. Plain Node, no dependencies.
 *
 *   node scripts/live-check.mjs                 checks https://cultifolio.com
 *   node scripts/live-check.mjs https://x.dev   checks another origin (a workers.dev preview); LIVE_CHECK_ORIGIN in the
 *                                               environment does the same for `npm run deploy` on another deployment
 *
 * Exits 1 on the first failure, with the request and what came back. `LIVE_CHECK_SKIP=names,forecast,thumbs,weight,index` skips the checks
 * that need an upstream (a local `wrangler dev` with no GBIF credentials) and `LIVE_CHECK_FIXTURE_OK=1` accepts the fixture
 * corpus; neither is ever set for the real site. Nothing here creates
 * or changes anything on the server: every request is a GET, apart from one POST to the vault route with a body that
 * must be refused (round sixteen, 16); the requests do count against the address's rate limits like any visit's.
 */
const origin = (process.argv[2] ?? process.env.LIVE_CHECK_ORIGIN ?? 'https://cultifolio.com').replace(/\/+$/, '');
// With the site's address in it: Wikimedia's image servers answer 429 to a client that does not say who it is (its
// User-Agent policy; the owner's live check of round 79's upload, 2026-10-22, met it on a home-page photograph).
const ua = 'cultifolio-live-check (deploy; https://cultifolio.com)';
let n = 0;
const skip = new Set((process.env.LIVE_CHECK_SKIP ?? '').split(',').map((s) => s.trim()).filter(Boolean));

// Every request gives up after twenty seconds (round fifty-four, 5): a half-open connection hung the check for good, and the retry loops below are bounded only if each request is.
async function get(path, init = {}) {
  const r = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(20_000), ...init, headers: { 'user-agent': ua, ...(init.headers ?? {}) } });
  const text = await r.text();
  return { status: r.status, h: (k) => r.headers.get(k) ?? '', text };
}
// The build this check is for: the hashed entry chunk of the output on disk, when the check runs beside a build (npm run
// deploy does); a page naming another build is the previous Worker still answering, and two pages agreeing is not proof
// the deploy took (round fifty-four, 5; the second reviewer's finding 20).
import { readdirSync, existsSync } from 'node:fs';
// The build to expect: LIVE_CHECK_BUILD when given; else the output on disk, but only when it was built in the last
// fifteen minutes (npm run deploy builds just before it checks). A build left on disk by a test run, or none (a fresh
// clone), names no deploy, and the check then compares the two pages with each other only (round fifty-five, 6; both reviewers).
import { statSync } from 'node:fs';
const expectedBuild = (() => {
  if (process.env.LIVE_CHECK_BUILD) return process.env.LIVE_CHECK_BUILD;
  try {
    const dir = '.svelte-kit/output/client/_app/immutable/entry';
    if (!existsSync(dir)) return '';
    const f = readdirSync(dir).find((x) => /^start\.[A-Za-z0-9_-]+\.js$/.test(x));
    if (!f) return '';
    if (Date.now() - statSync(`${dir}/${f}`).mtimeMs > 15 * 60_000) { console.log('  note  the build on disk is older than fifteen minutes: not taken for the deploy; set LIVE_CHECK_BUILD to name one'); return ''; }
    return f.slice(6, -3);
  } catch { return ''; }
})();
if (expectedBuild) console.log(`  expecting build ${expectedBuild}`);
// The whole check gives up after five minutes, however slow each answer (the second reviewer: thirteen twenty-second pairs could run near ten).
setTimeout(() => { console.error('\nlive-check FAILED: the check did not finish within five minutes'); process.exit(1); }, 5 * 60_000).unref();
function fail(what, r) {
  console.error(`\nlive-check FAILED: ${what}`);
  if (r) console.error(`  status ${r.status}; cache-control "${r.h('cache-control')}"; cf-cache-status "${r.h('cf-cache-status')}"; ${r.text.slice(0, 200).replace(/\s+/g, ' ')}`);
  process.exit(1);
}
// A site that does not answer at all (no address, no connection, a request given up) fails with the check's own line,
// not a stack (round 174: the hourly check from GitHub sends this to the owner's mail).
const noAnswer = (e) => { console.error(`\nlive-check FAILED: ${origin} did not answer (${e?.cause?.code ?? e?.name ?? 'no answer'}: ${e?.cause?.message ?? e?.message ?? e})`); process.exit(1); };
process.on('uncaughtException', noAnswer);
process.on('unhandledRejection', noAnswer);
// The held pair (round seventy-eight) is scripts/live-check-pair.mjs, tested without the network (round seventy-nine).
import { heldPair as askHeld, centres } from './live-check-pair.mjs';
import { edgeHitGet, edgeVerdict, EDGE_ROUTES } from './live-check-cache.mjs';
const heldPair = (path, init) => askHeld(get, path, init);
function ok(what) {
  n++;
  console.log(`  ok  ${what}`);
}
// Round 111: a line said, never a failure, and not counted. Round 110's share-card note called it before it was defined,
// a ReferenceError the first day the reference grew 5,000 past the card.
function note(what) {
  console.log(`  note  ${what}`);
}
const headersOn = (r, path) => {
  if (r.h('referrer-policy') !== 'no-referrer') fail(`${path}: Referrer-Policy is "${r.h('referrer-policy')}", not no-referrer (round sixteen, 9)`, r);
  if (r.h('x-frame-options').toUpperCase() !== 'DENY') fail(`${path}: X-Frame-Options is "${r.h('x-frame-options')}", not DENY (round sixteen, 15)`, r);
  // And round sixty's (the server review, 14): the hook sets them on what the Worker renders, _headers on the files it does not.
  if (r.h('x-content-type-options') !== 'nosniff') fail(`${path}: X-Content-Type-Options is "${r.h('x-content-type-options')}", not nosniff (round sixty)`, r);
  if (!/geolocation=\(self\)/.test(r.h('permissions-policy') ?? '') || !/camera=\(self\)/.test(r.h('permissions-policy') ?? '')) fail(`${path}: Permissions-Policy is "${r.h('permissions-policy')}" (round sixty)`, r);
  if (!/max-age=31536000/.test(r.h('strict-transport-security') ?? '')) fail(`${path}: Strict-Transport-Security is "${r.h('strict-transport-security')}" (round sixty)`, r);
};

console.log(`live check against ${origin}`);

// The name service: twice, and the second is served from the edge. A 500 here on the second lookup was round eighteen's
// one live fault (the immutable cached headers), which no test before the deploy could see.
if (!skip.has('names')) {
  // A name the edge is unlikely to hold already, so the first request exercises the new build's upstream path and the
  // second the cache (round twenty, 13): one of these genera by the minute, so two runs in a row ask different ones.
  const GENERA = ['lithops', 'conophytum', 'copiapoa', 'haworthia', 'gasteria', 'ariocarpus', 'astrophytum', 'echeveria', 'tylecodon', 'pelargonium', 'othonna', 'crassula', 'aloe', 'agave', 'mammillaria', 'gymnocalycium', 'turbinicarpus', 'euphorbia', 'pachypodium', 'adenium', 'fockea', 'dioscorea', 'bulbine', 'massonia', 'lachenalia', 'oxalis', 'albuca', 'ornithogalum', 'ledebouria', 'eriospermum'];
  // The genus is asked for by a prefix of five to seven letters, all of which the suggestion service answers with the
  // genus, so ninety keys rotate rather than thirty and a run rarely finds its first request already at the edge.
  const minute = Math.floor(Date.now() / 60_000);
  const genus = GENERA[minute % GENERA.length];
  const q = `/api/names?q=${genus.slice(0, Math.max(4, genus.length - (Math.floor(minute / GENERA.length) % 3)))}`;
  const a = await get(q);
  if (a.status !== 200) fail(`${q} first answer`, a);
  // The order is GBIF's, and it moves: on 10 November 2026 "litho" ranked twelve other plant genera above Lithops (the
  // other eighty-nine prefixes still named their genus). A prefix's answer without the genus is said, and the genus asked
  // by its whole name; only that answer without it fails (round eighty-seven, the corpus step's live check).
  if (!new RegExp(genus, 'i').test(a.text)) {
    console.log(`  note  ${q}: GBIF's twelve for the prefix do not include ${genus}; asking for the whole name`);
    const whole = await get(`/api/names?q=${genus}`);
    if (whole.status !== 200 || !new RegExp(genus, 'i').test(whole.text)) fail(`/api/names?q=${genus} did not name ${genus}`, whole);
  }
  // A fixed case as well as the rotating one: "gaster" unfiltered is twelve weevils, fishes and fungi and no Gasteria, so
  // this proves the plants-only filter is on the deployed Worker, whatever the minute (round twenty-nine, R2-2).
  const g = await get('/api/names?q=gaster');
  if (g.status !== 200) fail('/api/names?q=gaster', g);
  if (!/Gasteria/.test(g.text) || /Curculionidae|Gasterosteidae|Scombridae/.test(g.text)) fail('/api/names?q=gaster is not plants only: the deployed Worker asks GBIF without the Plantae filter', g);
  const b = await get(q);
  if (b.status !== 200) fail(`${q} second answer (the edge-cached one)`, b);
  headersOn(b, q);
  const c = await get(q);
  if (c.status !== 200) fail(`${q} third answer`, c);
  const hit = [b, c].some((r) => /^HIT$/i.test(r.h('cf-cache-status')));
  if (!hit) console.warn(`  note  ${q}: no answer said CF-Cache-Status HIT (b: "${b.h('cf-cache-status')}", c: "${c.h('cf-cache-status')}"); the edge may be cold, not a failure`);
  ok(`names: 200, 200, 200${hit ? ', edge HIT' : ''}; gaster is plants only`);
  // An old name is sent on to the accepted species' page (round thirty, R2-8), a 302 since round thirty-three (a 301 is
  // kept by a browser for good, and the backbone changes its mind). Since round thirty-two the index answers this name
  // itself, so the check no longer needs the upstream; a name the index lacks is what asks the backbone.
  const syn = await get('/species/haworthia-attenuata');
  if (syn.status !== 302 || !/\/species\/haworthiopsis-attenuata\?was=/.test(syn.h('location'))) fail('/species/haworthia-attenuata should be a 302 to /species/haworthiopsis-attenuata?was=…: the index lacks Haworthiopsis attenuata or its synonyms, or the deployed Worker is older than round thirty-three', syn);
  if (!/max-age=86400/.test(syn.h('cache-control'))) fail('the synonym redirect should be cached for a day (public, max-age=86400)', syn);
  ok('an old name redirects (302, cached a day) to the accepted species');
}

// Headers on a prerendered page (from `_headers`), a dynamic page (from the hook), the offline page and an API route.
// The species page is one the deployment's own corpus holds: the first in its sitemap, unless LIVE_CHECK_SPECIES names one
// (a fixed slug would 404 on a corpus without it and send the deployer to roll back a good deploy; round twenty-five, 10).
let species = process.env.LIVE_CHECK_SPECIES;
const fresh = `check=${Date.now()}`;
if (!species) {
  // The sitemap is an index of files since round forty; the first file names the species pages.
  // Asked past the edge cache (a query the cache keys on): a plain request may get the edge's copy of the previous
  // build's index for up to five minutes after a deploy (a day before round eighty), which is wrong for a check of this build.
  const idx = await get(`/sitemap.xml?${fresh}`);
  if (idx.status !== 200) fail('/sitemap.xml', idx);
  // Its first file is `/sitemap-<corpus id>-1.xml` since round eighty (the files turn over with the corpus), and
  // `/sitemap-1.xml` from a Worker before it; either is read.
  const first = /<loc>[^<]*\/(sitemap-(?:[0-9a-f]+-)?1\.xml)<\/loc>/.exec(idx.text)?.[1];
  if (!/<sitemapindex/.test(idx.text) || !first) fail('/sitemap.xml should be a sitemap index naming its first file (/sitemap-<corpus>-1.xml, or /sitemap-1.xml)', idx);
  const sm = await get(`/${first}?${fresh}`);
  if (sm.status !== 200) fail(`/${first}`, sm);
  species = /<loc>[^<]*\/species\/([a-z0-9-]+)<\/loc>/.exec(sm.text)?.[1];
  if (!species) fail(`/${first} names no species page`, sm);
}
// Round 260 (the UX hand-off's 97): Privacy is a page of its own, and the NEL sentence is on it.
for (const path of ['/about/how', '/about/privacy', `/species/${species}`, '/offline', '/api/corpus']) {
  let r = await get(path, { headers: { accept: 'text/html,*/*' } });
  // The corpus route from the previous Worker, in the minute after a deploy when both answer (round fifty-three, 4): asked again, a few times, before it is judged.
  for (let tries = 0; path === '/api/corpus' && r.status === 200 && !/"buckets":/.test(r.text) && tries < 6; tries++) {
    console.log(`  note  ${path}: answered by a Worker without a bucket count; the deploy is still rolling out; asking again in five seconds`);
    await new Promise((res) => setTimeout(res, 5000));
    r = await get(path, { headers: { accept: 'text/html,*/*' } });
  }
  if (r.status !== 200) fail(`${path}`, r);
  headersOn(r, path);
  if (path.startsWith('/species/') && !r.text.includes(path.slice(9).replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()))) fail(`${path} does not name the species`, r);
  if (path === '/api/corpus' && !/"id":"[A-Za-z0-9._-]{4,}"/.test(r.text)) fail(`${path} carries no corpus id`, r);
  if (path === '/api/corpus' && !/"buckets":(32|64|128|256|512|1024|2048|4096)\b/.test(r.text)) fail(`${path} announces no bucket count: the deployed Worker is older than round fifty-three`, r);
  // A deploy with no corpus in R2 falls back to the four fixture species and answers every check above; that is the most broken deploy there is, so it fails here unless a local run says the fixture is expected (round twenty-six, 9).
  if (path === '/api/corpus' && /"id":"fixture"/.test(r.text) && !process.env.LIVE_CHECK_FIXTURE_OK) fail(`${path} says the corpus is the fixture: R2 holds no index.json, or the Worker cannot read it (set LIVE_CHECK_FIXTURE_OK=1 only for a local wrangler dev)`, r);
  ok(`${path}: 200 with both headers`);
  // Cloudflare's network error logging (round eighty; review C 5): a zone setting, not the code's. /about/privacy says the
  // headers are on while the setting is; a note says which, so the owner knows when that sentence is to go.
  if (path === '/about/privacy') console.log(r.h('nel') ? `  note  ${path}: Cloudflare adds its NEL and Report-To headers (network error logging is on for the site; /about/privacy says so; DEPLOY.md, round eighty, says how to turn it off)` : `  note  ${path}: no NEL header: network error logging is off for the site, as /about/privacy says`);
}

// "Write from memory" for the same species (round 172; the review hand-off's 63.2): the page finds its species through the
// lookups the species page reads. Until round 172 it asked for the whole index, which the live corpus refuses, and was a
// 404 for every species while every test, on the fixture read through its index, passed.
{
  const path = `/growers/write?species=${species}&${fresh}`;
  const r = await get(path, { headers: { accept: 'text/html' } });
  const name = species.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
  if (r.status !== 200 || !r.text.includes(name)) fail(`${path}: "Write from memory" should open for ${name} (a 404 here is the growers' code asking for the whole index)`, r);
  ok(`/growers/write?species=${species}: opens for the species`);
}

// A species page rendered once is answered from the Worker's own cache for the next minute (round forty-three, 3): the
// second request within a second says so, and the page is still private to the browser. The key ignores a query the page
// does not read (round forty-five), so the first request may itself be a copy held from the check a moment ago; either
// way it says which, and the second is held.
{
  const path = `/species/${species}?${fresh}`;
  // The build a page came from: the hashed entry chunk it names. Right after a deploy two builds answer for a minute
  // or so, and a rendered page of the new one beside a held page of the old one is not a fault but the rollover; the
  // pair is asked for again a few seconds later, until one build answers both (round fifty-three, 4).
  const buildOf = (r) => /\/_app\/immutable\/entry\/start\.([A-Za-z0-9_-]+)\.js/.exec(r.text)?.[1] ?? '';
  let a, b;
  const rolloverStart = Date.now();
  for (let tries = 0; ; tries++) {
    a = await get(path, { headers: { accept: 'text/html' } });
    b = await get(path, { headers: { accept: 'text/html' } });
    const agree = a.text === b.text || buildOf(a) === buildOf(b);
    const expected = !expectedBuild || (buildOf(a) === expectedBuild && buildOf(b) === expectedBuild);
    if ((agree && expected) || tries >= 12 || Date.now() - rolloverStart > 90_000) break;
    console.log(`  note  ${path}: ${agree ? `build ${buildOf(a)} answering, expecting ${expectedBuild}` : `two builds answering (${buildOf(a)} and ${buildOf(b)})`}: the deploy is still rolling out; asking again in five seconds`);
    await new Promise((r) => setTimeout(r, 5000));
  }
  if (expectedBuild && buildOf(b) !== expectedBuild) fail(`${path}: the page names build ${buildOf(b) || '?'}, not the build just deployed (${expectedBuild}); the deploy did not take, or ninety seconds were not enough for the rollover`, b);
  if (!['rendered', 'held'].includes(a.h('x-cultifolio-page'))) fail(`${path}: the first request says neither rendered nor held (x-cultifolio-page "${a.h('x-cultifolio-page')}")`, a);
  if (b.h('x-cultifolio-page') !== 'held') ({ a, b } = await heldPair(path, { headers: { accept: 'text/html' } }));
  if (b.h('x-cultifolio-page') !== 'held') fail(`${path}: the second request was not answered from the Worker's cache (x-cultifolio-page "${b.h('x-cultifolio-page')}")${centres(a, b)}`, b);
  if (!/^private, max-age=60$/.test(b.h('cache-control'))) fail(`${path}: a held page must stay private to the browser`, b);
  if (b.text !== a.text) fail(`${path}: the held page differs from the rendered one (builds ${buildOf(a) || '?'} and ${buildOf(b) || '?'})`, b);
  // a client-side navigation's data request under the same URL must get JSON, never the held HTML (round forty-six, 3)
  const d = await get(`/species/${species}/__data.json?x-sveltekit-invalidated=01`, { headers: { accept: '*/*' } });
  if (d.status !== 200 || !d.h('content-type').startsWith('application/json') || d.h('x-cultifolio-page')) fail(`/species/${species}/__data.json: the data request was not answered with JSON (status ${d.status}, type "${d.h('content-type')}", x-cultifolio-page "${d.h('x-cultifolio-page')}")`, d);
  ok(`species page: ${a.h('x-cultifolio-page')} then held, private to the browser`);
  // The page's weight (round eighty-three): its regional map drawn into the markup (its mark replaced), its records' places
  // not in its data a second time, and in a move's data as before. A Worker of an earlier round (its pages scope their
  // styles with `svelte-<hash>`, where this round's write `s<hash>`) is noted, not failed: the plan's own live check may
  // run before this round's Worker is deployed.
  if (/class="[^"]*\bsvelte-[a-z0-9]{5,8}\b/.test(a.text)) console.log(`  note  ${path}: the page scopes its styles with svelte-<hash>: the deployed Worker is older than round eighty-three, and the page's weight is not checked`);
  else {
    const markup = a.text.slice(0, a.text.indexOf('kit.start('));
    // A move's data as a move into this page asks it: the page's own node (the third) wanted afresh. The request above asks
    // `01`, which leaves the page's node out ("skip"), so it held no points on any page (the owner's deploy of round
    // eighty-three failed here, on a sound page).
    const move = await get(`/species/${species}/__data.json?x-sveltekit-invalidated=001`, { headers: { accept: '*/*' } });
    // From round 269 the server draws every map for a move too: a move's data carries the drawn map (regionMark) and
    // never the records' places (the round's own deploy failed here on a sound page, 16 December 2026).
    if (markup.includes('data-drawn') || /\bpoints:\[/.test(a.text) || /"points"/.test(move.text) || !/"regionMark"/.test(move.text)) fail(`${path}: the regional map's mark was left in the markup, or the records' places are in the page's or a move's data, or a move's data lacks the drawn map (rounds eighty-three and 269, src/lib/server/drawn.ts)`, a);
    ok(`species page: ${Math.round(a.text.length / 1024)} kB of HTML, the regional map drawn once`);
  }
}

// The private pages are sent noindex, from the hook and, for the prerendered /offline, from _headers (round sixty; the
// corpus review, P3); a species page is not. And a dossier is never kept by a cache (round sixty; B11).
{
  for (const path of ['/plants', '/offline']) {
    const r = await get(path, { headers: { accept: 'text/html' } });
    if (r.status !== 200) fail(path, r);
    if (!/noindex/.test(r.h('x-robots-tag') ?? '')) fail(`${path}: X-Robots-Tag is "${r.h('x-robots-tag')}", not noindex (round sixty)`, r);
  }
  const s = await get(`/species/${species}`, { headers: { accept: 'text/html' } });
  if (s.h('x-robots-tag')) fail(`/species/${species}: carries X-Robots-Tag "${s.h('x-robots-tag')}"; a species page is for search engines`, s);
  // A hit's key is the page's id since round seventy-eight (`k<plant_name_id>` or `g<GBIF key>`), and `gbif` its GBIF key.
  // A Worker of round seventy-seven or before answers a bare GBIF key here: the check then says so, rather than passing by.
  const hit = (await get(`/api/search?q=${encodeURIComponent(species.replace(/-/g, ' '))}&n=1`)).text;
  const key = /"key":"([kg][1-9]\d*)"/.exec(hit)?.[1];
  if (!key) fail(`/api/search for ${species}: the first hit carries no page id ("key":"k…" or "key":"g…"); a Worker of round seventy-seven or before is still deployed, or the search found nothing`, { status: 0, text: hit.slice(0, 300), h: () => '' });
  const d = await get(`/api/dossier/${key}`);
  if (d.status !== 200 || !/no-store/.test(d.h('cache-control') ?? '')) fail(`/api/dossier/${key}: status ${d.status}, cache-control "${d.h('cache-control')}"; a dossier is answered no-store (round sixty)`, d);
  // The page's GBIF key moves to its id, kept by no cache (round seventy-eight).
  const gbif = /"gbif":(\d+)/.exec(hit)?.[1];
  if (gbif) {
    const m = await get(`/api/dossier/${gbif}`, { redirect: 'manual' });
    if (m.status !== 302 || m.h('location') !== `/api/dossier/${key}` || !/no-store/.test(m.h('cache-control') ?? '')) fail(`/api/dossier/${gbif}: status ${m.status}, location "${m.h('location')}", cache-control "${m.h('cache-control')}"; a page's GBIF key moves to its id, /api/dossier/${key}, no-store (round seventy-eight)`, m);
  }
  ok(`private pages noindex, species page indexable, dossier no-store under its id (${key})${gbif ? ', its GBIF key moved to it' : ''}`);
}

// No analytics beacon injected at the edge (round eight, 1): checked with an HTML Accept, which is what gets the injection.
{
  const r = await get('/', { headers: { accept: 'text/html' } });
  if (r.status !== 200) fail('/', r);
  if (/cloudflareinsights/.test(r.text)) fail('the front page carries the Cloudflare Web Analytics beacon; turn off automatic setup in the dashboard (docs/DEPLOY.md, section 2)', r);
  if (!/<meta name="referrer" content="no-referrer"/.test(r.text)) fail('the front page has no referrer meta', r);
  // and it is held by the Worker like a species page (round forty-six, 2): the second request within a second says so
  let r2 = await get('/', { headers: { accept: 'text/html' } });
  let first = r;
  if (r2.h('x-cultifolio-page') !== 'held') ({ a: first, b: r2 } = await heldPair('/', { headers: { accept: 'text/html' } }));
  if (r2.h('x-cultifolio-page') !== 'held') fail(`/: the second request was not answered from the Worker's cache (x-cultifolio-page "${r2.h('x-cultifolio-page')}")${centres(first, r2)}`, r2);
  ok('/: no beacon, referrer meta present, held for the next request');
  // Round ninety-one: the link-preview card names the species count (scripts/dev/og.mjs draws it from the index, and its
  // alt, OG_ALT, says it), and an image is not drawn again with the corpus. So the card's count, as its alt gives it, is the
  // live front page's own; a corpus that changed the count fails here until the card is drawn again. Not with the fixture
  // corpus, whose count is a handful.
  if (!process.env.LIVE_CHECK_FIXTURE_OK) {
    // Round 110: the list grows each day, so the card says the count rounded down to the thousand ("More than 49,000
    // species"): it fails here only when it says more than the reference holds, and a note says when it is 5,000 behind.
    const card = /<meta property="og:image:alt" content="[^"]*?More than ([\d,]+) species/.exec(r.text)?.[1];
    // Round 102: the front page's H1 says the count ("48,375 species, and every figure…"); the catalogue's facts line
    // ("48,375 plant species") is read where an older page is served.
    // Round 194 (5 December 2026): the H1 is the pitch, and the count is said under it, "47,111 of 61,372 species, and
    // every figure says where it came from": the reference's count is the second figure.
    // Round 263 (14 December 2026): the paragraph under the H1 begins with the count, "70,372 species, a habitat climate
    // for 51,204 of them, and every figure names its source": the reference's count is the first figure.
    const live = (/([\d,]+) species, a habitat climate for/.exec(r.text) ?? /\bof ([\d,]+) species, and every figure/.exec(r.text) ?? /<h1[^>]*>([\d,]+) species, and every figure/.exec(r.text) ?? /([\d,]+) plant species/.exec(r.text))?.[1];
    if (!card || !live) fail(`/: the share card's count (${card ?? 'not found in og:image:alt'}) or the page's (${live ?? 'not found'}) could not be read`, r);
    const num = (x) => Number(x.replace(/,/g, ''));
    const floor = (Math.floor(num(live) / 1000) * 1000).toLocaleString('en-GB');
    if (num(card) > num(live)) fail(`/: the share card says more than ${card} species and the reference holds ${live}: set OG_ALT (src/lib/ui/ref/head.ts) to "More than ${floor} species", draw the card again (node scripts/dev/og.mjs), and deploy`, r);
    ok(`/: the share card says more than ${card} species, and the reference holds ${live}`);
    if (num(live) - num(card) >= 5000) note(`/: the share card says more than ${card} species and the reference has grown to ${live}: set OG_ALT to "More than ${floor} species", draw the card again (node scripts/dev/og.mjs), and deploy when convenient`);
  }
}

// The reference under a stale corpus id is answered but not stored anywhere (round sixteen, 12).
{
  // the bucket count the corpus announces, as every device sends it (a request without one is refused: round fifty-seven)
  const n = (await get('/api/corpus').then((x) => JSON.parse(x.text)).catch(() => ({})))?.buckets ?? 32;
  const path = `/api/entries?b=00&n=${n}&c=stale-id-from-a-live-check`;
  const r = await get(path);
  if (r.status !== 200) fail(path, r);
  if (!/no-store/.test(r.h('cache-control'))) fail(`${path} under a stale corpus id is cacheable: "${r.h('cache-control')}"`, r);
  ok('entries under a stale corpus id: 200, no-store');
}

// A forecast, for a fixed rounded coordinate, asked with the units the app sends and a query the edge has not seen, so
// the answer is this build's and not an object the previous build's schema left at the edge (round twenty, R2-1); the
// Worker's own cache key is the rounded coordinate, so MET is asked at most once an hour whatever the extra parameter.
// MET not answering twice, a few seconds apart, is a failure: a deploy that broke every forecast must not pass (round twenty, 13).
if (!skip.has('forecast')) {
  // A cell the Worker has not cached this hour, so MET is really asked: the longitude steps through thirty cells west of
  // London by the minute, sixty of them, more than the hour the Worker caches a cell for (a deploy that cannot reach MET
// must not pass on last hour's answer; round twenty-two, 11); a rerun in the same minute is the one case that repeats a cell
  // hour's answer). `units` as the app sends it; `lc` keeps the outer edge from answering for the previous build.
  const path = `/api/forecast?lat=51.5&lon=${(-0.13 - 0.01 * (Math.floor(Date.now() / 60_000) % 60)).toFixed(2)}&alt=20&units=metric&lc=${Date.now()}`;
  let r = await get(path);
  if (r.status === 502) {
    await new Promise((res) => setTimeout(res, 5000));
    r = await get(path);
  }
  if (r.status === 502) fail(`${path}: 502 twice; MET Norway is not answering through this build. If curl -sI https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=51.5&lon=-0.13 also fails, MET is down and this is not the deploy's fault; otherwise it is`, r);
  if (r.status !== 200) fail(path, r);
  if (!/"risk"/.test(r.text) || !/"tmin"/.test(r.text)) fail(`${path} answered 200 with no forecast in it (an old object at the edge would say cf-cache-status HIT; this says "${r.h('cf-cache-status')}")`, r);
  ok('forecast: 200 with a risk line');
}

// The photographs behind the front page's tiles: one thumbnail served through GBIF's image cache, and one from
// iNaturalist's bucket, must answer as images. GBIF's cache refused the bare address form from 2026-09 and 1,351 tiles
// said "photograph did not load" for a fortnight before anyone looked (round thirty-two, 1). The fixture corpus has none.
// The index's and the counts' lifetime first, each read from an answer of the edge's cache, as a browser is sent it (round
// eighty-four; outside review B9: the routes say five minutes, the edge answered four hours; round eighty-five, decision 9
// and reviews A18, B5, C5: round eighty-four's single GET was a miss right after the upload, and passed). Each route is
// asked until the edge answers it from its cache, five GETs a second apart at most. The index's hit serves the thumbnail
// check below; `LIVE_CHECK_SKIP=index` leaves both routes out.
let index = null;
if (!skip.has('index')) for (const path of EDGE_ROUTES) {
  const got = await edgeHitGet(get, path);
  const v = edgeVerdict(path, got);
  if (v.fail) fail(v.fail, got.r);
  ok(v.ok);
  if (path === '/api/index') index = got.r;
}
if (!skip.has('thumbs') && !process.env.LIVE_CHECK_FIXTURE_OK) {
  const r = index ?? (await get('/api/index'));
  if (r.status !== 200) fail('/api/index', r);
  const idx = JSON.parse(r.text);
  for (const host of ['api.gbif.org', 'inaturalist-open-data.s3.amazonaws.com']) {
    const e = idx.find((x) => x.thumb && x.thumb.includes(`https://${host}/`));
    if (!e) fail(`/api/index has no tile thumbnail on ${host}`, r);
    const t = await fetch(e.thumb, { method: 'GET', signal: AbortSignal.timeout(20_000), headers: { 'user-agent': ua } });
    const type = t.headers.get('content-type') ?? '';
    if (t.status !== 200 || !type.startsWith('image/')) fail(`the tile thumbnail for ${e.name} (${e.thumb}) answered ${t.status} ${type}: the front page shows "photograph did not load" for every tile on ${host}`);
    ok(`tile thumbnail on ${host}: ${t.status} ${type}`);
  }
}

// The catalogue search is the server's (round thirty-nine): a genus must answer with its species, ranked, under the corpus
// id and cacheable; the browser no longer fetches the index whole, so a dead route is a front page that cannot search.
{
  const c = await get('/api/corpus');
  const id = c.status === 200 ? JSON.parse(c.text).id : '';
  const name = process.env.LIVE_CHECK_FIXTURE_OK ? 'copiapoa' : 'haworthia';
  const r = await get(`/api/search?q=${name}&c=${encodeURIComponent(id)}`);
  if (r.status !== 200) fail('/api/search', r);
  const hits = JSON.parse(r.text);
  if (!Array.isArray(hits) || !hits.length || !hits.every((h) => typeof h.slug === 'string' && typeof h.name === 'string')) fail(`/api/search?q=${name} answered no hits`, r);
  if (!hits[0].name.toLowerCase().startsWith(name)) fail(`/api/search?q=${name}: the first hit is ${hits[0].name}, not the genus asked for`, r);
  if (!/max-age=86400/.test(r.h('cache-control') ?? '')) fail(`/api/search under the current corpus id should be cacheable for a day (cache-control: ${r.h('cache-control')})`, r);
  ok(`search: ${hits.length} hits for ${name}, first ${hits[0].name}, cacheable`);
  // The real site serves the build's products under a manifest (round fifty-six); a Worker that fell back to the index
  // alone answers correctly and slowly, so it is a failure here, not a pass (round fifty-eight). And a first keystroke
  // answers from the build's short answers: one letter must find the most-recorded species it begins.
  if (!process.env.LIVE_CHECK_FIXTURE_OK) {
    const corpus = JSON.parse(c.text);
    if (corpus.manifest !== true) fail('/api/corpus says no manifest is served: the bucket holds no manifest.json the Worker accepts (docs/DEPLOY.md section 5)', c);
    const one = await get(`/api/search?q=h&c=${encodeURIComponent(id)}`);
    const oneHits = one.status === 200 ? JSON.parse(one.text) : [];
    if (!Array.isArray(oneHits) || oneHits.length < 20) fail(`/api/search?q=h answered ${oneHits.length} hits`, one);
    ok(`manifest served; a one-letter search answers ${oneHits.length} hits`);
  }
  // The catalogue's rows past the page's window come from the API (round forty-seven, 1): the second window, cacheable.
  const rows = await get(`/api/rows?by=genus&chip=all&at=1&n=2&c=${encodeURIComponent(id)}`);
  if (rows.status !== 200) fail('/api/rows', rows);
  const win = JSON.parse(rows.text);
  if (win.at !== 1 || !Array.isArray(win.rows) || !(win.count > 0)) fail(`/api/rows answered without a window (at ${win.at}, count ${win.count})`, rows);
  if (!/max-age=86400/.test(rows.h('cache-control') ?? '')) fail(`/api/rows under the current corpus id should be cacheable for a day (cache-control: ${rows.h('cache-control')})`, rows);
  ok(`rows: ${win.rows.length} of ${win.count} from the second, cacheable`);
}

// The front page's first-screen photographs, by weight: every image the server-rendered home page names (the featured
// strip and the group thumbnails) is fetched, and the check fails on any one over 300 kB or on more than 1.5 MB in all.
// The daily rotation once put a four-megabyte animated GIF in the strip and a phone's home page at seven megabytes
// (round thirty-five, R2-7). The fixture corpus has no photographs to weigh.
if (!skip.has('weight') && !process.env.LIVE_CHECK_FIXTURE_OK) {
  const r = await get('/', { headers: { accept: 'text/html' } });
  if (r.status !== 200) fail('/ for the weight check', r);
  const srcs = [...new Set([...r.text.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]).filter((u) => /^https?:\/\//.test(u)))];
  if (!srcs.length) fail('the home page names no photographs to weigh');
  let total = 0;
  for (const u of srcs) {
    const h = await fetch(u, { method: 'HEAD', signal: AbortSignal.timeout(20_000), headers: { 'user-agent': ua } }).catch(() => null);
    const len = Number(h?.headers.get('content-length') ?? 0);
    if (!h || h.status !== 200) fail(`a home-page photograph did not answer: ${u} (${h?.status ?? 'no response'})`);
    if (len > 300 * 1024) fail(`a home-page photograph weighs ${(len / 1024).toFixed(0)} kB, over the 300 kB a tile may: ${u}`);
    total += len;
  }
  if (total > 1.5 * 1024 * 1024) fail(`the home page's ${srcs.length} photographs weigh ${(total / 1048576).toFixed(2)} MB together, over 1.5 MB`);
  ok(`home-page photographs: ${srcs.length}, ${(total / 1024).toFixed(0)} kB together, none over 300 kB`);
  // Round 111: the pages ask the site's own copies (img.cultifolio.com). Said, not failed: a corpus step's live check can
  // run on the Worker before round 111's.
  const elsewhere = srcs.filter((u) => !u.startsWith('https://img.cultifolio.com/'));
  if (elsewhere.length) note(`home-page photographs: ${elsewhere.length} of ${srcs.length} not from the site's copies (img.cultifolio.com), the first ${elsewhere[0]}`);
  else ok(`home-page photographs: every one from the site's copies (img.cultifolio.com)`);
}

// Round 239 (REVIEW-2's 86): a phone is sent the lead at quality 80. The species page's phone preload, as the page names
// it, must answer 200 with an image, so a page never asks a `q80/` size that is not up. A page with no lead photograph
// has no such preload and is said, not failed.
if (!skip.has('weight') && !process.env.LIVE_CHECK_FIXTURE_OK && species) {
  const r = await get(`/species/${species}`, { headers: { accept: 'text/html' } });
  const link = [...r.text.matchAll(/<link\b[^>]*>/g)].map((m) => m[0]).find((l) => /\bas="image"/.test(l) && /media="\(max-width: 640px\)"/.test(l));
  const href = link && /\bhref="([^"]+)"/.exec(link)?.[1].replace(/&amp;/g, '&');
  if (!href) note(`/species/${species}: no phone lead to ask (the page has no lead photograph)`);
  else {
    const h = await fetch(href, { method: 'HEAD', signal: AbortSignal.timeout(20_000), headers: { 'user-agent': ua } }).catch(() => null);
    const type = h?.headers.get('content-type') ?? '';
    if (!h || h.status !== 200 || !type.startsWith('image/')) fail(`/species/${species}: the phone's lead ${href} answered ${h?.status ?? 'nothing'} ${type}`);
    ok(`phone lead: ${h.status} ${type}, ${href.includes('/q80/') ? 'at quality 80' : 'the copy as made (not a JPEG)'} (/species/${species})`);
  }
}

// The vault route refuses a body that is not an object with a 400, never a 500 (round sixteen, 16). Creates nothing.
{
  const r = await get('/api/sync/vault', { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'null' });
  if (r.status !== 400) fail('POST /api/sync/vault with a JSON null should be 400', r);
  ok('vault route: a JSON null is a 400');
}

// A spread of species pages, not one (round eighty-seven, the deploy): the one page the headers check asks held no names
// under its varieties, and every page whose record did (about one in eight; 39 of 300 sampled) answered 500 to every
// visitor while this check passed. Forty pages spread through the sitemap's files, each a 200 or a redirect to its species,
// asked past the Worker's hold.
{
  const ix = await get(`/sitemap.xml?${fresh}`);
  const files = [...ix.text.matchAll(/<loc>[^<]*\/(sitemap-[^<]+\.xml)<\/loc>/g)].map((m) => m[1]);
  const slugs = [];
  for (const f of files) {
    const sm = await get(`/${f}?${fresh}`);
    for (const m of sm.text.matchAll(/<loc>[^<]*\/species\/([a-z0-9-]+)<\/loc>/g)) slugs.push(m[1]);
  }
  if (!slugs.length) fail('the sitemap names no species pages to sample', ix);
  const step = Math.max(1, Math.floor(slugs.length / 40));
  const sample = slugs.filter((_, i) => i % step === 0).slice(0, 40);
  const bad = [];
  for (let i = 0; i < sample.length; i += 8) {
    const got = await Promise.all(sample.slice(i, i + 8).map(async (s) => [s, await get(`/species/${s}?${fresh}`, { headers: { accept: 'text/html' } })]));
    for (const [s, r] of got) if (r.status !== 200 && !(r.status === 302 && /\/species\//.test(r.h('location')))) bad.push(`${s} ${r.status}`);
  }
  if (bad.length) fail(`species pages that did not answer: ${bad.join(', ')} (of ${sample.length} spread across the sitemap)`);
  ok(`species pages: ${sample.length} spread across the sitemap's ${slugs.length}, each a 200 or a redirect to its species`);
}

// GBIF's backbone, the one our pages are pinned to (round one hundred and one; docs/PLAN-100.md, 4): said as a note, never
// failed, since a change at GBIF is no fault of the site; a WARNING when GBIF answers otherwise, so the move by rule is not
// found out late. `LIVE_CHECK_SKIP=backbone` leaves it out.
if (!skip.has('backbone')) {
  const { checkBackbone } = await import('./gbif-backbone-check.mjs');
  const backbone = await checkBackbone(ua);
  console.log(`  note  ${backbone.sentence}`);
  // Round 292: and whether GBIF's search still takes the status word the builder asks by; a note, as the line above.
  console.log(`  note  ${backbone.status.sentence}`);
}

console.log(`live check passed (${n} checks)`);
