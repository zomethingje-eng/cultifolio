<script lang="ts">
  /**
   * "A climate like yours" (round 451; the owner's ask, the reviewer's rule in replies 146 and 147, Design's reply 37): species whose wild
   * habitat has winter nights, summer days and yearly rain close to a town's. A comparison of climates and not a list of what will grow
   * there: no "match", no order called best, the town's three figures at the head and each plant's in its row.
   *
   * The town is asked as the site asks it elsewhere, or is the location this device holds. Its climate is read here from its square of a
   * degree, and its region of Kew's looked up here; the server is told three figures, a season and a region, never the town.
   */
  import { onMount, tick } from 'svelte';
  import { OG_ALT } from '$lib/ui/ref/head';
  import Crumbs from '$lib/browse/Crumbs.svelte';
  import TownSearch from '$lib/ui/TownSearch.svelte';
  import { site } from '$lib/ui/site.svelte';
  import { siteClimate } from '$climate/site-climate';
  import { townOf, NEAR, type Town } from '$climate/like';
  import { regionAt } from '$lib/where/region-at';
  import { placeWords, PLACE_CREDIT, type Place } from '$lib/weather/place';
  import { temp, tempRangeN, tempUnit, rain, rainN, deltaT } from '$core/units';
  import { SEASON_HEAD, type SeasonKey } from '$core/season-key';
  import { fromRecords, FEW_RECORDS } from '$core/few-records';
  import { READS_HIGH } from '$core/rain-note';
  import { READS_WARM } from '$core/low-note';
  import type { LikeAnswer, LikeRow } from '$lib/browse/like-rows';
  let { data } = $props();
  const u = $derived(data.units), fmt = (n: number) => n.toLocaleString('en-GB');
  const DESC = 'Species whose wild habitat has winter nights, summer days and yearly rain close to your town’s, from the climate records of 1981 to 2010.';

  type Where = { lat: number; lon: number; short: string; full: string };
  let where = $state<Where | null>(null);
  let held = $state<Where | null>(null);
  let asking = $state(false);
  let town = $state<Town | null>(null);
  let near = $state<Array<{ code: string; label: string }>>([]);
  let code = $state<string | null>(null);
  let msg = $state('');
  let ownOnly = $state(false);
  let lists = $state<{ a: LikeAnswer | null; b: LikeAnswer | null }>({ a: null, b: null });
  let busy = $state('');
  let ask = 0;
  const region = $derived(near.find((x) => x.code === code)?.label ?? null);
  const GROUPS: ReadonlyArray<'a' | 'b'> = ['a', 'b'];

  onMount(() => {
    site.load();
    const s = site.current;
    if (s) { held = { lat: s.lat, lon: s.lon, short: (s.place ?? s.name ?? 'your location').split(',')[0], full: s.place ?? s.name ?? 'your location' }; void look(held); }
  });

  async function look(w: Where) {
    const n = ++ask;
    where = w; asking = false; town = null; lists = { a: null, b: null }; near = []; code = null; ownOnly = false; msg = `Reading the climate of ${w.short}…`;
    const [months, reg, names] = await Promise.all([siteClimate(w.lat, w.lon), regionAt(w.lat, w.lon), import('$lib/browse/tdwg').catch(() => null)]);
    if (n !== ask) return;
    if (months === 'unreached') { msg = 'This town’s climate was not reached just now. Try again in a moment.'; return; }
    if (months === 'sea') { msg = 'The grid holds no land climate at this point: it counts as sea. Choose a town a little inland.'; return; }
    town = townOf(months, w.lat);
    near = (reg?.near ?? []).map((c) => ({ code: c, label: names?.regionOf(c)?.label ?? c })).sort((a, b) => a.label.localeCompare(b.label));
    code = reg?.code ?? null;
    msg = '';
    await read();
  }
  const url = (g: 'a' | 'b', at: number) => `/api/climate-like?${new URLSearchParams({ n: town!.night.toFixed(1), d: town!.day.toFixed(1), p: String(town!.rain), s: town!.yr, w: String(town!.wet), ...(code ? { r: code } : {}), g, at: String(at), ...(ownOnly ? { own: '1' } : {}) })}`;
  const get = async (g: 'a' | 'b', at: number): Promise<LikeAnswer> => { const r = await fetch(url(g, at)); const j = (await r.json().catch(() => null)) as (LikeAnswer & { error?: string }) | null; if (!r.ok || !j) throw new Error(j?.error ?? 'The list did not arrive'); return j; };
  async function read() {
    const n = ++ask;
    busy = 'both'; msg = '';
    try { const [a, b] = await Promise.all([get('a', 0), get('b', 0)]); if (n === ask) lists = { a, b }; } catch (e) { if (n === ask) { lists = { a: null, b: null }; msg = `${(e as Error).message}. Try again in a moment.`; } }
    if (n === ask) busy = '';
  }
  async function more(g: 'a' | 'b') {
    const had = lists[g]!, n = ask;
    busy = g;
    try {
      const x = await get(g, had.rows.length);
      if (n !== ask) return;
      lists[g] = { ...x, at: 0, rows: [...had.rows, ...x.rows] };
      await tick();
      document.querySelectorAll<HTMLElement>(`#like-${g} tbody th a`)[had.rows.length]?.focus();
    } catch (e) { msg = `${(e as Error).message}. Try again in a moment.`; }
    if (n === ask) busy = '';
  }
  function pick(p: Place & { short: string }) { void look({ lat: p.lat, lon: p.lon, short: p.short, full: placeWords(p) }); }

  const said = (yr: SeasonKey | null) => (yr ? SEASON_HEAD[yr] : '');
  const span = (r: [number, number]) => `${tempRangeN(r[0], r[1], u, 1)}\u00a0${tempUnit(u)}`;
  const spanRain = (r: [number, number]) => `${rainN(r[0], u)} to ${rain(r[1], u)}`;
  const notes = (r: LikeRow): string[] => [
    ...(r.spots < FEW_RECORDS ? [fromRecords(r.spots, !!r.planted)] : []),
    ...(r.outside ? ['some records lie outside Kew’s words for its range'] : []),
    ...(r.planted ? ['some records may be of planted ones'] : [])
  ];
  const mark = (r: LikeRow): string => (r.where === 'native' ? `native to ${region}` : r.where === 'naturalised' ? `naturalised in ${region} · GloNAF 2.02` : r.where === 'invasive' ? `reported as invasive in ${region} · GloNAF 2.02` : '');
</script>

<svelte:head>
  <title>A climate like yours · Cultifolio</title>
  <meta name="description" content={DESC} />
  <link rel="canonical" href="https://cultifolio.com/climate-like-yours" />
  <meta property="og:image" content="https://cultifolio.com/og.png" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content={OG_ALT} />
  <meta property="og:title" content="A climate like yours · Cultifolio" />
  <meta property="og:description" content={DESC} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Cultifolio" />
  <meta property="og:url" content="https://cultifolio.com/climate-like-yours" />
</svelte:head>

<Crumbs parts={[{ label: 'Reference', href: '/' }, { label: 'A climate like yours' }]} />
<h1 class="h1">A climate like yours</h1>
<p class="lead" id="like-what">Species whose wild habitat has winter nights, summer days and yearly rain close to your town’s. A comparison of climates, not a list of what will grow there. A plant <a href="/region#where">native</a> to your area can be missing.</p>
<noscript><p class="lead">Your town’s climate is read on your device, so this page needs JavaScript. Without it, <a href="/browse">Browse with filters</a> takes a habitat’s coldest nights and rain.</p></noscript>

{#if where && !asking}
  <section class="town" aria-labelledby="town-h">
    <h2 id="town-h" class="sec">{where.full}</h2>
    {#if town}
      <dl class="figs">
        <div><dt>Coldest month’s nights</dt><dd>{temp(town.night, u, 1)}</dd></div>
        <div><dt>Warmest month’s days</dt><dd>{temp(town.day, u, 1)}</dd></div>
        <div><dt>Rain a year</dt><dd>{rain(town.rain, u)}</dd></div>
      </dl>
      <p class="note">{said(town.yr)}. Averages of 1981 to 2010, CHELSA V2.1, for a square of land about 5 km across. If these do not look like where you live, choose a place nearby.</p>
      {#if region}
        <p class="note reg">{#if near.length > 1}<label for="like-region">Region, by Kew</label> <select id="like-region" value={code} onchange={(e) => { code = e.currentTarget.value; void read(); }}>{#each near as x (x.code)}<option value={x.code}>{x.label}</option>{/each}</select>{:else}Region, by Kew: {region}{/if}</p>
      {/if}
    {/if}
    <button class="btn" type="button" id="like-change" onclick={() => (asking = true)}>Another town</button>
  </section>
{:else}
  <section class="town ask" aria-label="Your town">
    <TownSearch onpick={pick} id="like-town" />
    {#if held}<p class="note"><button class="btn" type="button" id="like-held" onclick={() => void look(held!)}>Use {held.full}</button></p>{/if}
    <p class="note">The town’s name goes to OpenStreetMap’s search. Its climate is worked out on your device, and is not kept.</p>
  </section>
{/if}
<p role="status" class="status" id="like-msg">{msg || (busy === 'both' ? 'Reading the lists…' : '')}</p>

{#if town && lists.a && lists.b}
  <details class="how" id="like-near">
    <summary>How near counts</summary>
    <ul>
      <li>Nights of the coldest month within {deltaT(NEAR.nightC, u, 1)}, days of the warmest within {deltaT(NEAR.dayC, u, 1)}, and rain between three quarters and four thirds of your town’s, or within {rain(NEAR.rainMm, u)} of it.</li>
      <li>The first list is of plants whose habitat’s middle is that near. The second is of plants whose habitat takes your town’s figures in: from its 10th to its 90th percentile, and as much again as the first list allows. Each figure is met somewhere in the range, not always all at one place. It leaves out plants known from fewer than {FEW_RECORDS} wild spots.</li>
      <li>First in each list are plants whose rain comes in your town’s season, then those most often seen in cultivation on iNaturalist. The first row is not the closest climate.</li>
    </ul>
  </details>
  <p class="lead spread" id="like-spread">A plant from a climate like yours can spread there.{#if region}{' '}{lists.a.unread ? 'Which plants are already naturalised was not read just now.' : `Rows say where GloNAF reports a plant as naturalised or invasive in ${region}. A row that says neither can still spread.`}{/if}</p>
  {#if region}<label class="check own"><input type="checkbox" id="like-own" bind:checked={ownOnly} onchange={() => void read()} /><span>Native to {region} only</span></label>{/if}

  {#each GROUPS as g (g)}
    {@const l = lists[g]!}
    <section id="like-{g}" aria-labelledby="like-{g}-h">
      <h2 id="like-{g}-h" class="sec">{g === 'a' ? `The middle of its range is like ${where!.short}` : `${where!.short} falls within its range`}</h2>
      {#if l.n}
        <p class="note">{fmt(l.n)} species{ownOnly ? ` native to ${region}` : region ? `, ${fmt(l.native)} of them native to ${region}` : ''}. Those with rain in the same season first, then the most seen in cultivation.</p>
        <table class="fl">
          <thead><tr><th scope="col">Plant</th><th scope="col" class="num">Coldest month’s nights</th><th scope="col" class="num">Warmest month’s days</th><th scope="col" class="num">Rain a year</th><th scope="col" class="num">Coldest night of the year, average</th></tr></thead>
          <tbody>
            {#each l.rows as r (r.slug)}
              <tr>
                <th scope="row"><a href="/species/{r.slug}"><i>{r.name}</i></a>{#if r.common}<span class="cn">{r.common}</span>{/if}{#if mark(r)}<span class="mk" class:bad={r.where === 'invasive'}>{mark(r)}</span>{/if}{#each notes(r) as x (x)}<span class="nt">{x}</span>{/each}</th>
                <td class="num" data-label="Nights">{temp(r.night, u, 1)}{#if r.range}<span class="sp">{span(r.range.night)}</span>{/if}</td>
                <td class="num" data-label="Days">{temp(r.day, u, 1)}{#if r.range}<span class="sp">{span(r.range.day)}</span>{/if}</td>
                <td class="num" data-label="Rain">{rain(r.rain, u)}{#if r.range}<span class="sp">{spanRain(r.range.rain)}</span>{/if}{#if r.high}<span class="sp">{READS_HIGH}</span>{/if}{#if said(r.yr)}<span class="sp">{said(r.yr)}</span>{/if}</td>
                <td class="num" data-label="Coldest night, average">{r.low === null ? 'not given' : temp(r.low, u, 1)}{#if r.sea && r.low !== null}<span class="sp">{READS_WARM}</span>{/if}</td>
              </tr>
            {/each}
          </tbody>
        </table>
        {#if l.rows.length < l.n}<button class="btn" type="button" disabled={busy === g} onclick={() => void more(g)}>{busy === g ? 'Reading…' : `Show ${Math.min(40, l.n - l.rows.length)} more`}</button>{/if}
      {:else}<p class="note">No species here{ownOnly ? ` native to ${region}` : ''} is in this list.</p>{/if}
    </section>
  {/each}
  <p class="foot">Climates: CHELSA V2.1, 1981 to 2010, at your town and at each plant’s wild spots; coldest nights: NASA POWER. Native ranges: Kew’s World Checklist. Naturalised and invasive: GloNAF 2.02 (CC BY 4.0). {PLACE_CREDIT}. <a href="/about/how">How this is worked out</a></p>
{/if}

<style>
  .h1 { margin: 10px 0 0; font-size: 2rem; font-weight: 400; }
  .lead { color: var(--ink2); margin: 8px 0 12px; max-width: 66ch; }
  .town { margin: 14px 0; padding: 14px 0; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--rule); }
  .ask { border-bottom: 0; }
  .sec { margin: 0 0 6px; }
  .figs { display: flex; flex-wrap: wrap; gap: 8px 32px; margin: 8px 0; }
  .figs dt { font-size: var(--fs-sm); color: var(--ink3); }
  .figs dd { margin: 0; font-size: 1.375rem; font-variant-numeric: tabular-nums lining-nums; }
  .note, .status, .foot { font-size: var(--fs-sm); color: var(--ink3); max-width: 70ch; margin: 6px 0; }
  .status:empty { margin: 0; }
  .reg select { min-height: 44px; margin-left: 6px; }
  .town .btn { margin-top: 6px; min-height: 44px; }
  .how { margin: 12px 0; max-width: 70ch; }
  .how summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; text-decoration: underline; }
  .how li { margin: 6px 0; }
  .own { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; }
  section[id^='like-'] { margin-top: 26px; }
  .fl { width: 100%; max-width: 980px; border-collapse: collapse; font-size: var(--fs-base); font-variant-numeric: tabular-nums lining-nums; margin-bottom: 10px; }
  .fl thead th { text-align: left; vertical-align: bottom; font-size: var(--fs-sm); font-weight: 500; color: var(--ink3); border-bottom: 1px solid var(--ink); padding: 6px 12px 6px 0; }
  .fl tbody th { text-align: left; font-weight: 400; }
  .fl tbody th, .fl td { border-bottom: 1px solid var(--rule); padding: 8px 12px 8px 0; vertical-align: baseline; }
  .fl .num { text-align: right; }
  .cn, .sp, .nt, .mk { display: block; font-size: var(--fs-sm); color: var(--ink3); }
  .mk { color: var(--ink); }
  .bad { font-weight: 600; }
  @media (max-width: 700px) {
    .fl thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    .fl tr { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px 10px; border-bottom: 1px solid var(--rule); padding: 8px 0; }
    .fl tbody th { grid-column: 1 / -1; }
    .fl tbody th, .fl td { border: 0; padding: 0; }
    .fl .num { text-align: left; }
    .fl td::before { content: attr(data-label); display: block; font-size: var(--fs-sm); color: var(--ink3); }
    .fl td:last-child { grid-column: 1 / -1; }
    .fl td:last-child::before { display: inline; content: attr(data-label) ' '; }
    .fl tbody th a { display: inline-flex; min-height: 44px; align-items: flex-end; }
  }
</style>
