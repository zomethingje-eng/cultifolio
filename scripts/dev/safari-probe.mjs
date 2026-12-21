#!/usr/bin/env node
// Round 328 (D112): the front page in a real Safari while its photographs are pending, and (reply 45) how long /growers takes
// from its start to the collection's open. Run by .github/workflows/safari-probe.yml on GitHub's macOS runner, started by
// hand; never by the gate. It speaks W3C WebDriver to safaridriver over fetch (Node's built-ins only: no package added).
//
//   node scripts/dev/safari-probe.mjs --site http://127.0.0.1:4173 --driver http://127.0.0.1:4444 [--pf]
//
// With --pf (the macOS runner only: it uses sudo) it holds the photographs' host, img.cultifolio.com, with pf on that runner:
//   slowed:  a dummynet pipe delaying every packet to the host's addresses by 8 s;
//   stalled: every packet to them dropped, the rule lifted after 30 s (does WebKit give up waiting on its own?).
// The rules live in their own anchor (com.apple/r328) and are taken away after each hold and at the end.
//
// It reads, for the front page at 1280 x 900 and 390 x 844, under no hold, slowed and stalled:
//   - how long each WebDriver command took to come back (Safari answers a command only when it can);
//   - screenshots at about 1, 3 and 6 s: whether each came back, and in how long (no image is kept);
//   - first-contentful-paint (performance's paint entries), and animation frames counted from the first read on;
//   - each photograph's state, and its resource timing (a transfer of 0 bytes is the cache: such a hold is not a reading).
// First /growers ten times (since 19 December, before the holds), in a same-origin frame: the time from the frame's own start to html[data-collection=open].
// Every reading is printed as Markdown, for the run's summary; nothing else is written.

import { execFileSync } from 'node:child_process';
import { lookup } from 'node:dns/promises';

const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : dflt; };
const SITE = arg('--site', 'http://127.0.0.1:4173');
const DRIVER = arg('--driver', 'http://127.0.0.1:4444');
const PF = process.argv.includes('--pf');
const HOST = 'img.cultifolio.com';
import { openSummary } from './safari-probe-words.mjs';
const out = (s = '') => process.stdout.write(`${s}\n`);
// The probe's readings are taken at wall-clock times from the page's start: the waits are the measure's own clock.
let strategyNoted = false;
const until = (t0, ms) => new Promise((r) => setTimeout(r, Math.max(0, t0 + ms - Date.now())));

async function wd(method, path, body) {
  const res = await fetch(`${DRIVER}${path}`, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${json?.value?.error ?? ''} ${json?.value?.message ?? ''}`.trim());
  return json.value;
}
/** A command, timed: its answer or its error, and how long it took to come back. */
async function timed(fn) {
  const t = Date.now();
  try { return { ok: true, value: await fn(), ms: Date.now() - t }; } catch (e) { return { ok: false, error: String(e.message ?? e).slice(0, 160), ms: Date.now() - t }; }
}

async function session(width, height, strategy = 'none') {
  // 'none': navigate answers at once, so the reads after it are timed from the page's start; if Safari refuses that
  // strategy, its own (navigate answers at the load event, which the held photographs hold) and the summary says so.
  const caps = (strategy) => ({ capabilities: { alwaysMatch: { browserName: 'safari', ...(strategy ? { pageLoadStrategy: strategy } : {}), timeouts: { script: 30_000, pageLoad: 120_000 } } } });
  let s;
  if (strategy !== 'none') s = await wd('POST', '/session', caps(strategy));
  else try { s = await wd('POST', '/session', caps('none')); } catch (e) { if (!strategyNoted) out(`- pageLoadStrategy 'none' refused (${String(e.message).slice(0, 100)}): navigate waits for the load event`); strategyNoted = true; s = await wd('POST', '/session', caps(null)); }
  const id = s.sessionId;
  await timed(() => wd('POST', `/session/${id}/window/rect`, { width, height, x: 0, y: 0 }));
  return id;
}
const end = (id) => timed(() => wd('DELETE', `/session/${id}`));
const run = (id, script, args = []) => wd('POST', `/session/${id}/execute/sync`, { script, args });
const runAsync = (id, script, args = []) => wd('POST', `/session/${id}/execute/async`, { script, args });

// ---- The hold, with pf ----------------------------------------------------------------------------------------------
let addrs = [];
const sh = (cmd, args, input) => execFileSync(cmd, args, { input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
async function hostAddrs() {
  const all = await lookup(HOST, { all: true });
  return [...new Set(all.map((a) => a.address))];
}
function hold(kind) {
  if (!PF) return;
  release();
  const list = `{ ${addrs.join(', ')} }`;
  if (kind === 'slowed') {
    sh('sudo', ['dnctl', 'pipe', '1', 'config', 'delay', '8000']);
    sh('sudo', ['pfctl', '-a', 'com.apple/r328', '-f', '-'], `dummynet out quick from any to ${list} pipe 1\n`);
  } else if (kind === 'stalled') {
    sh('sudo', ['pfctl', '-a', 'com.apple/r328', '-f', '-'], `block drop out quick from any to ${list}\n`);
  }
  try { sh('sudo', ['pfctl', '-E']); } catch { /* already enabled */ }
}
function release() {
  if (!PF) return;
  try { sh('sudo', ['pfctl', '-a', 'com.apple/r328', '-F', 'all']); } catch { /* nothing held */ }
  try { sh('sudo', ['dnctl', '-q', 'flush']); } catch { /* no pipe */ }
}
/** The hold checked from the runner itself, before Safari is asked: how long a plain request to the host takes. */
function curlTime() {
  try { return sh('curl', ['-s', '-o', '/dev/null', '--max-time', '20', '-w', '%{http_code} %{time_total}', `https://${HOST}/`]).trim(); } catch (e) { return `no answer (${String(e.status ?? '')})`; }
}

// ---- The front page -------------------------------------------------------------------------------------------------
// The frame counter keeps its count on <html> (data-r328-frames, data-r328-last), not in a global: Safari's run of 19 December
// read null in every reading. A global set by a script is not seen by a later one when the first ran on the document the
// navigation then replaced (pageLoadStrategy 'none' answers before it commits), or in another script world than the page's.
// An attribute is the document's, seen from any world; and every state read starts the counter if this document has none,
// so a counter lost with the old document is started again on the new one (data-r328-from says when).
const START = `const h = document.documentElement; if (!h.dataset.r328From) { h.dataset.r328From = String(Math.round(performance.now())); h.dataset.r328Frames = '0'; const f = () => { h.dataset.r328Frames = String(Number(h.dataset.r328Frames) + 1); h.dataset.r328Last = String(Math.round(performance.now())); requestAnimationFrame(f); }; requestAnimationFrame(f); }`;
const FRAMES = `${START} return Math.round(performance.now());`;
const STATE = `${START}
  const fcp = performance.getEntriesByType('paint').find((e) => e.name === 'first-contentful-paint');
  const imgs = [...document.images].filter((i) => i.currentSrc.includes('${HOST}') || i.src.includes('${HOST}'));
  const r = imgs[0] ? imgs[0].getBoundingClientRect() : null;
  return { now: Math.round(performance.now()), ready: document.readyState, fcp: fcp ? Math.round(fcp.startTime) : null,
    frames: Number(document.documentElement.dataset.r328Frames), lastFrame: document.documentElement.dataset.r328Last ? Number(document.documentElement.dataset.r328Last) : null, countedFrom: Number(document.documentElement.dataset.r328From),
    photos: imgs.length, complete: imgs.filter((i) => i.complete && i.naturalWidth > 0).length, firstPhotoTop: r ? Math.round(r.top) : null,
    timings: performance.getEntriesByType('resource').filter((e) => e.name.includes('${HOST}')).map((e) => ({ ms: Math.round(e.duration), bytes: e.transferSize })) };`;

async function front(width, height, kind) {
  const id = await session(width, height);
  const rows = [];
  try {
    hold(kind);
    const check = PF && kind !== 'none' ? curlTime() : '';
    const t0 = Date.now();
    const nav = await timed(() => wd('POST', `/session/${id}/url`, { url: `${SITE}/` }));
    rows.push({ at: 'navigate', ms: nav.ms, note: nav.ok ? 'answered' : nav.error });
    const fr = await timed(() => run(id, FRAMES));
    rows.push({ at: 'frame counter started', ms: fr.ms, note: fr.ok ? `page time ${fr.value} ms` : fr.error });
    for (const s of [1000, 3000, 6000]) {
      await until(t0, s);
      const shot = await timed(() => wd('GET', `/session/${id}/screenshot`));
      const st = await timed(() => run(id, STATE));
      rows.push({ at: `${s / 1000} s`, ms: shot.ms, note: `screenshot ${shot.ok ? `came back (${Math.round((shot.value?.length ?? 0) * 0.75 / 1024)} kB)` : `failed: ${shot.error}`}; state ${st.ok ? JSON.stringify(st.value) : st.error} (read in ${st.ms} ms)` });
    }
    if (kind === 'stalled') { await until(t0, 30_000); release(); rows.push({ at: '30 s', ms: 0, note: 'the drop lifted' }); }
    await until(t0, kind === 'stalled' ? 40_000 : kind === 'slowed' ? 30_000 : 10_000);
    const last = await timed(() => run(id, STATE));
    rows.push({ at: 'end', ms: last.ms, note: last.ok ? JSON.stringify(last.value) : last.error });
    return { check, rows };
  } finally {
    release();
    await end(id);
  }
}

// ---- /growers: page start to the collection's open (reply 45) --------------------------------------------------------
const PLANT = `const done = arguments[arguments.length - 1];
  (async () => {
    const wall = Date.now() - 86400000, w = 'r328probe0000001';
    const rows = [['location','ws','name','Kitchen sill'],['location','ws','type','windowsill'],['accession','p1','acc','2026-0001'],['accession','p1','taxonName','Copiapoa cinerea'],['accession','p1','status','growing'],['accession','p1','nameKind','species'],['accession','p1','locationId','ws'],['accession','p1','acquired','2026-12-01']];
    const changes = rows.map(([kind,id,field,value],i) => ({ t: String(wall + i).padStart(13,'0') + '-0000-' + w, kind, id, field, value }));
    let d = null;
    for (let i = 0; i < 100 && !d; i++) {
      const o = await new Promise((res) => { const r = indexedDB.open('cultifolio'); r.onupgradeneeded = () => r.transaction.abort(); r.onsuccess = () => res(r.result); r.onerror = () => res(null); });
      if (o && ['changes','meta','order'].every((s) => o.objectStoreNames.contains(s))) d = o; else { if (o) o.close(); await new Promise((r) => setTimeout(r, 100)); }
    }
    if (!d) return done('no stores');
    const tx = d.transaction(['changes','meta','order'], 'readwrite');
    const meta = tx.objectStore('meta'), ch = tx.objectStore('changes'), order = tx.objectStore('order');
    for (const c of changes) { ch.put(c); order.add({ t: c.t }); }
    meta.put(['2026-0001'], 'issued:accession');
    const gen = await new Promise((res) => { const r = meta.get('foldGen'); r.onsuccess = () => res(Number(r.result ?? 0) + 1); });
    meta.delete('fold'); meta.put(gen, 'foldGen');
    tx.oncomplete = () => { d.close(); done('written'); }; tx.onerror = () => done('failed: ' + tx.error);
  })();`;
// Round 350: every page refuses to be framed (hooks.server.ts: X-Frame-Options DENY and CSP frame-ancestors 'none'), so
// round 328's frame never loaded /growers, and each of the ten came back null after 20 s, printed as nothing (the run of
// 20 December: "none read"). A window it opens is not a frame: the same origin, so the opener reads the window's own
// clock, from the window's start to html[data-collection=open], every 2 ms, as the frame was read. A blocked pop-up or a
// window not open in 20 s answers why, never a bare null.
const OPEN = `const done = arguments[arguments.length - 1];
  const t = Date.now();
  let w = null; try { w = window.open('/growers', 'r350growers', 'width=1280,height=900'); } catch (e) { /* refused */ }
  if (!w) return done({ none: 'the window was not opened (a pop-up blocked)' });
  const look = () => {
    let doc = null; try { doc = w.document; } catch (e) { /* not yet ours */ }
    if (doc && doc.URL.includes('/growers') && doc.documentElement.dataset.collection === 'open') { const ms = w.performance.now(); w.close(); return done({ ms: Math.round(ms), how: 'a window' }); }
    if (Date.now() - t > 20000) { const why = doc ? 'at ' + doc.URL.replace(location.origin, '') + ', ' + doc.readyState + ', the collection ' + (doc.documentElement.dataset.collection || 'not open') : 'no document'; w.close(); return done({ none: 'not open in 20 s (' + why + ')' }); }
    setTimeout(look, 2);
  };
  look();`;
/** Where a pop-up is blocked: the top window moves to /growers, read between two polls of its own clock (each a command's round trip apart). */
async function openByPolling(id) {
  await run(id, "location.assign('/growers'); return 1");
  const t = Date.now();
  let before = null;
  while (Date.now() - t < 20000) {
    const r = await timed(() => run(id, "return [location.pathname, document.documentElement.dataset.collection || '', Math.round(performance.now())]"));
    if (r.ok && r.value[0] === '/growers') {
      if (r.value[1] === 'open') { await wd('POST', `/session/${id}/url`, { url: `${SITE}/about` }); return { ms: r.value[2], after: before, how: 'polled' }; }
      before = r.value[2];
    }
  }
  await wd('POST', `/session/${id}/url`, { url: `${SITE}/about` });
  return { none: `not open in 20 s, polled (last read at ${before ?? 'none'} ms)` };
}
// Round 328's run of 19 December: "404 no such window" at the first script, after the stalled hold had hung Safari's driver
// for minutes. So /growers now runs first, on a fresh Safari, with the normal load strategy (navigate answers at the load
// event, so no script runs on a document being replaced); the window is made current before the first script; and each
// step's answer or error is printed, so a failure names its step.
async function growers(say) {
  const id = await session(1280, 900, 'normal');
  const step = async (name, fn) => { const r = await timed(fn); say(`- ${name}: ${r.ok ? 'answered' : r.error} (${r.ms} ms)`); if (!r.ok) throw new Error(`${name}: ${r.error}`); return r.value; };
  try {
    const handles = await step('the window handles', () => wd('GET', `/session/${id}/window/handles`));
    await step('the first window made current', () => wd('POST', `/session/${id}/window`, { handle: handles[0] }));
    await step('navigate to /plants', () => wd('POST', `/session/${id}/url`, { url: `${SITE}/plants` }));
    let w = null;
    for (let i = 0; i < 40 && w === null; i++) { const r = await timed(() => run(id, 'return document.documentElement.dataset.collection || null')); if (r.ok && r.value === 'open') w = r; else await new Promise((res) => setTimeout(res, 250)); }
    say(`- the collection open on /plants before the plant is written: ${w ? 'yes' : 'not seen in 10 s'}`);
    const put = await timed(() => runAsync(id, PLANT));
    say(`- the plant written: ${put.ok ? put.value : put.error} (${put.ms} ms)`);
    await step('navigate to /plants again', () => wd('POST', `/session/${id}/url`, { url: `${SITE}/plants` })); // a visit that opens the collection writes the device's hints
    for (let i = 0; i < 40; i++) { const r = await timed(() => run(id, "return document.querySelector('a.accrow') ? 1 : 0")); if (r.ok && r.value) break; await new Promise((res) => setTimeout(res, 250)); }
    const hint = await timed(() => run(id, "return localStorage.getItem('cultifolio.growingN')"));
    await step('navigate to /about', () => wd('POST', `/session/${id}/url`, { url: `${SITE}/about` }));
    const times = [];
    for (let i = 0; i < 10; i++) {
      const r = await timed(() => runAsync(id, OPEN));
      // A blocked pop-up: the top window instead, polled (round 350).
      const v = r.ok && r.value?.none?.startsWith('the window was not opened') ? await timed(() => openByPolling(id)) : r;
      times.push(v.ok ? v.value : `error: ${v.error}`);
    }
    return { put: put.ok ? put.value : put.error, hint: hint.ok ? hint.value : hint.error, times };
  } finally {
    await end(id);
  }
}

// ---- The run ---------------------------------------------------------------------------------------------------------
out('## Real Safari (macOS): the front page with its photographs pending (round 328)');
out();
const status = await timed(() => wd('GET', '/status'));
out(`- safaridriver: ${status.ok ? JSON.stringify(status.value) : status.error}`);
if (PF) {
  addrs = await hostAddrs();
  out(`- ${HOST}: ${addrs.join(', ')}; a plain request with no hold: ${curlTime()}`);
}
// The stalled hold first, then slowed, then none: a photograph that came once may come from the cache after (its 0 bytes say so).
const kinds = PF ? ['stalled', 'slowed', 'none'] : ['none'];
try {
  // /growers first (reply 45): the stalled hold can leave Safari's driver hung for minutes, as on 19 December.
  out();
  out('## Real Safari: /growers, its start to the collection\'s open (reply 45), ten opens in a frame');
  const g = await timed(() => growers(out));
  if (!g.ok) out(`- the probe failed: ${g.error}`);
  else {
    out(`- the plant written: ${g.value.put}; the device's count (cultifolio.growingN): ${g.value.hint}`);
    for (const l of openSummary(g.value.times)) out(l);
  }
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    for (const kind of kinds) {
      out();
      out(`### ${w} x ${h}, ${kind}`);
      const r = await timed(() => front(w, h, kind));
      if (!r.ok) { out(`- the probe failed: ${r.error}`); continue; }
      if (r.value.check) out(`- the hold, checked with a plain request first: ${r.value.check}`);
      out();
      out('| at | came back in (ms) | what |');
      out('| --- | --- | --- |');
      for (const row of r.value.rows) out(`| ${row.at} | ${row.ms} | ${String(row.note).replace(/\|/g, '/')} |`);
    }
  }
} finally {
  release();
}
