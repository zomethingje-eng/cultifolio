<script lang="ts">
  /**
   * "Growing it" as four comparisons (round 210; the review hand-off's 80, mocks 4a and 4b): Outdoors at your location, In your
   * greenhouse, On your windowsill, Under your lights. Each panel holds the sentences the year panel's "Compare with"
   * writes for the same site or space, from the same functions and figures (`$climate/lens-outdoors`, `lens-spaces`,
   * `./lens-bus`), the like-for-like sentence first and its figure in the heavier weight; under its heading, one muted
   * line says which site or space is meant. Before a site or space is set, the panel sets it in place: the site's
   * coordinates or "Use my location" (no search by name: that needs an outside geocoder, a new source), a windowsill's
   * coldest night, the lamp table for a lamp not yet set. A set panel links to the year's charts, which turn that
   * comparison on. Two figures, side by side: no panel says what the plant needs, tolerates or will do (rule 3).
   */
  import type { Alike } from '$climate/alike';
  import { tempN, tempUnit, fToC, rain, deltaT, type Units } from '$core/units';
  import { dayLengths } from '$climate/day-length';
  import { outdoorsLines, CLOSING } from '$climate/lens-outdoors';
  import { greenhouseLines, windowsillLines, lightsLines, lampTable, lampCell, GLASS, LAMP_HOURS, type LensView } from '$climate/lens-spaces';
  import type { SiteMonth } from '$climate/site-climate';
  import { site as siteStore } from '$lib/ui/site.svelte';
  import { LOCATION_WHY } from '$lib/weather/place';
  import { collection } from '$lib/db/open';
  import { fromRecords } from '$core/few-records';
  import { accNo, type Accession } from '$lib/db/types';
  import { readSite, showOnCharts, spaceFor, readSpaces, viewOf, holdingOf, openWhere, whereBus, type SpaceIn } from './lens-bus.svelte';
  type M = { tmax: number; tmin: number; tmean: number; precipMm: number; dli?: number };
  let { months, lat, floorC = null, yearLowC = null, alike = null, land = null, annualMm = null, high = false, records = null, planted = false, units, plants = [], slug = '' }: {
    months: M[]; lat: number; floorC?: number | null; /** The mean of the yearly lows (`meanOfLows`). */ yearLowC?: number | null; alike?: Alike | null; /** Round 376: the weather cell's share of land. */ land?: number | null; annualMm?: number | null; /** Round 414: weather stations show that rain far too high. */ high?: boolean; /** Round 395: said with its lows where they are few. */ records?: number | null; /** Round 436: counted as spots, not wild spots. */ planted?: boolean; units: Units;
    /** The reader's plants of this species: of several spaces of one kind, the one holding one is shown. */
    plants?: Accession[];
    /** The page's address name, so a space's page opened from here comes back to the year panel after Save. */
    slug?: string;
  } = $props();

  const from = $derived(fromRecords(records, planted));
  const tu = $derived(tempUnit(units));
  const fmtT = (c: number) => `${tempN(c, units, 1)}\u00a0${tempUnit(units)}`;
  const fmtD = (c: number) => deltaT(c, units);
  const days = $derived(dayLengths(lat));
  /** The first sentence's lead, up to its colon, in the heavier weight; the rest as written. */
  const lead = (t: string): [string, string] => { const i = t.indexOf(': '); return i > 0 && i < 90 ? [t.slice(0, i + 1), t.slice(i + 1)] : ['', t]; };

  // Outdoors: the reader's site, its months read once a page (shared with the year panel).
  let siteData = $state<SiteMonth[] | 'sea' | 'unreached' | 'loading' | null>(null);
  let siteTry = $state(0);
  $effect(() => {
    void siteTry;
    const c = siteStore.current;
    if (!c) { siteData = null; return; }
    let gone = false;
    siteData = 'loading';
    void readSite(c).then((r) => { if (!gone) siteData = r; });
    return () => { gone = true; };
  });
  const sm = $derived(Array.isArray(siteData) ? siteData : null);
  const outLines = $derived(sm && siteStore.current ? outdoorsLines({ site: sm, siteLat: siteStore.current.lat, habitat: months, habitatLat: lat, floorC, from, habitatYearMm: annualMm, high, temp: (c) => `${tempN(c, units, 1)}\u00a0${tempUnit(units)}`, mm: (n) => rain(n, units), dtemp: (c) => deltaT(c, units, 1) }) : []);

  // Setting the site here: the same store and the same bounds as Settings.
  let latIn = $state(''), lonIn = $state('');
  let siteMsg = $state('');
  let locating = $state(false);
  function saveSite(la: number, lo: number) {
    if (!Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) { siteMsg = 'Latitude is −90 to 90 and longitude −180 to 180. Check the figures.'; return; }
    siteStore.set({ lat: +la.toFixed(4), lon: +lo.toFixed(4) });
    siteMsg = '';
    // The frost watch reads the new site, as it does when Settings saves one.
    void import('$lib/ui/frost.svelte').then((m) => m.frost.check(true)).catch(() => {});
  }
  function setTyped() {
    if (!latIn.trim() || !lonIn.trim()) { siteMsg = 'Type both figures, or use your location.'; return; }
    saveSite(Number(latIn.replace('−', '-')), Number(lonIn.replace('−', '-')));
  }
  function locate() {
    if (!navigator.geolocation) { siteMsg = 'This browser has no location service. Type the coordinates instead.'; return; }
    locating = true;
    navigator.geolocation.getCurrentPosition(
      (p) => { locating = false; saveSite(Number(p.coords.latitude.toFixed(3)), Number(p.coords.longitude.toFixed(3))); },
      (e) => { locating = false; siteMsg = e.message; },
      { timeout: 10000 }
    );
  }

  // The spaces, read as the year panel reads them; of several of one kind, the one holding a plant of this species.
  const spaces = $derived<SpaceIn[]>(readSpaces());
  const growing = $derived(collection.ready ? plants.filter((a) => a.status === 'growing') : []);
  const holding = $derived(holdingOf(growing));
  const chosen = $state<Record<string, string | null>>({ greenhouse: null, windowsill: null, lights: null });
  const fitsOf = (v: LensView) => spaces.filter((x) => viewOf(x) === v);
  const spaceOf = (v: LensView) => { const f = fitsOf(v); return f.find((x) => x.l.id === chosen[v]) ?? spaceFor(f, holding); };
  const gh = $derived(spaceOf('greenhouse')), ws = $derived(spaceOf('windowsill')), lt = $derived(spaceOf('lights'));
  /** Which plant of this species a space holds, for its muted line: "where your 2025-0003 is kept". */
  const keptHere = (x: SpaceIn) => growing.find((a) => a.locationId && collection.placeOf(a.locationId) === x.l.id) ?? null;
  const pathName = (x: SpaceIn) => collection.locationPath(x.l.id).map((l) => l.name).join(' › ');
  const ghLines = $derived(gh?.c.floorC != null ? greenhouseLines({ heldC: gh.c.floorC, held: gh.c.floorHeld, room: gh.c.floorRoom, yearLowC, from, alike, land, units, habitat: months, temp: fmtT, dtemp: fmtD }) : []);
  const wsLines = $derived(ws ? windowsillLines({ ppfd: ws.c.ppfd, hours: ws.c.lightHours, nightC: ws.c.floorC, room: ws.c.floorRoom, yearLowC, from, alike, land, units, habitat: months, temp: fmtT, dtemp: fmtD }) : []);
  const ltLines = $derived(lt ? lightsLines({ ppfd: lt.c.ppfd, hours: lt.c.lightHours, habitat: months, days, temp: fmtT, dtemp: fmtD }) : []);
  const table = $derived(lampTable(months));
  const mark = $derived(table && lt ? lampCell(table, lt.c.ppfd, lt.c.lightHours) : null);
  /**
   * Round 272 (UX-5 5.1): "Add a …" opens "Where you grow" at its kind, on this page; the link to Spaces stays for a page
   * without scripts, and for "Your spaces ›" while the collection opens.
   */
  const where = (k: 'greenhouse' | 'windowsill' | 'lights') => (e: MouseEvent) => { if (!collection.ready || e.metaKey || e.ctrlKey || e.shiftKey) return; if (openWhere(k)) e.preventDefault(); };
  // The host of "Where you grow" for the whole page (lens-bus): the sheet's chunk is loaded on the first ask.
  $effect(() => { whereBus.host = true; return () => { whereBus.host = false; }; });
  // Each ask answered once, by whichever panels are on the page (`asked`, kept across pages).
  $effect(() => { const n = whereBus.n; if (n === asked.n) return; asked.n = n; void import('$lib/ui/where/open.svelte').then((m) => m.show(whereBus.kind, whereBus.box)); });
  const editHref = (id: string, slug: string) => `/places/${id}?edit=1&back=${encodeURIComponent(`/species/${slug}#year-panel`)}`;

  // The windowsill's one figure, set here: written to the space as its page writes it (°C as stored).
  let coldIn = $state('');
  let coldMsg = $state('');
  async function setCold() {
    if (!ws) return;
    const v = Number(coldIn.trim().replace('−', '-'));
    if (!coldIn.trim() || !Number.isFinite(v)) { coldMsg = `Type a figure such as ${units === 'us' ? '41' : '5'}.`; return; }
    const c = units === 'us' ? fToC(v) : v;
    if (c < -50 || c > 50) { coldMsg = `${units === 'us' ? '−58 to 122\u00a0°F' : '−50 to 50\u00a0°C'} is the range a coldest night can be.`; return; }
    try {
      await collection.put('location', ws.l.id, { floorC: units === 'us' ? +c.toFixed(2) : v, ...(ws.l.floorRoom ? { floorRoom: false } : {}) }); // the coldest at the plant, not the room's (round 359)
      coldMsg = '';
      coldIn = '';
    } catch (e) {
      coldMsg = `Not saved: ${(collection.lastWriteError ?? (e instanceof Error ? e.message : String(e))).replace(/\.$/, '')}.`;
    }
  }
</script>

<!-- After the instance script, so r210a 4 reads the panel's words from its markup on. -->
<script module lang="ts">
  /** The last "Where you grow" ask answered (round 272): one count for every panel drawn on any page of the visit. */
  const asked = { n: 0 };
</script>

{#snippet charts(v: LensView, spaceId: string | null)}
  <p class="pmore"><button type="button" class="linkish" onclick={() => showOnCharts(v, spaceId)}>Month by month on the year&rsquo;s charts ›</button></p>
{/snippet}
{#snippet lines(ls: Array<{ k: string; text: string }>)}
  {#each ls as l, i (l.k)}{#if i === 0}{@const [b, r] = lead(l.text)}<p data-k={l.k}>{#if b}<b>{b}</b>{/if}{r}</p>{:else}<p data-k={l.k}>{l.text}</p>{/if}{/each}
{/snippet}
{#snippet choose(v: 'greenhouse' | 'windowsill' | 'lights', x: SpaceIn)}
  {#if fitsOf(v).length > 1}<label class="pwho">Which: <select value={x.l.id} onchange={(e) => (chosen[v] = (e.currentTarget as HTMLSelectElement).value)}>{#each fitsOf(v) as f (f.l.id)}<option value={f.l.id}>{pathName(f)}</option>{/each}</select></label>{/if}
{/snippet}

<div class="panels" id="growing-panels">
  <section class="panel" id="growing-outdoors" aria-labelledby="gp-out">
    <h3 id="gp-out">Outdoors at your location</h3>
    {#if !siteStore.loaded}
      <p class="pwho">Your location · opening</p>
    {:else if !siteStore.current}
      <p class="pwho">No location set on this device</p>
      <p>Set where you grow to set its year beside the habitat&rsquo;s:</p>
      <p class="prow"><button type="button" class="btn" id="gp-locate" onclick={locate} disabled={locating}>{locating ? 'Locating…' : 'Use my location'}</button></p>
      <div class="prow fields">
        <label>Latitude <input id="gp-lat" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. 51.5" bind:value={latIn} /></label>
        <label>Longitude <input id="gp-lon" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. -0.12" bind:value={lonIn} /></label>
        <button type="button" class="btn" id="gp-set-site" onclick={setTyped}>Set</button>
      </div>
      <p class="small muted">North and east are positive, south and west negative. {LOCATION_WHY} For this comparison, only the one-degree square around it is asked of this site. It is the location in <a href="/settings#site">Settings</a>, where you can type a town or a postal code.</p>
      {#if siteMsg}<p class="small" role="status">{siteMsg}</p>{/if}
    {:else}
      <p class="pwho">{siteStore.current.name ? `${siteStore.current.name} · ` : 'Your location · '}set on this device</p>
      {#if siteData === 'loading' || siteData == null}<p class="muted">Reading your location&rsquo;s climate…</p>
      {:else if siteData === 'sea'}<p>Your location&rsquo;s cell has no land climate in the grid (it counts as sea), so there is nothing to put beside the habitat&rsquo;s.</p>
      {:else if siteData === 'unreached'}<p>Your location&rsquo;s climate was not reached just now, so nothing is compared. <button type="button" class="linkish" onclick={() => siteTry++}>Try again</button></p>
      {:else}
        {@render lines(outLines)}
        <p class="small muted">Your location&rsquo;s figures: CHELSA V2.1, 1981–2010, the 0.05° cell holding your location.</p>
        {@render charts('outdoors', null)}
      {/if}
    {/if}
  </section>

  <section class="panel" id="growing-greenhouse" aria-labelledby="gp-gh">
    <h3 id="gp-gh">In your greenhouse</h3>
    <!-- While the collection opens, the same lines as a device with none, without saying none (rule 2): the rule-read
         cards below do not move as it opens (r79f). -->
    {#if !collection.ready || !gh}
      <p class="pwho">{collection.ready ? 'No greenhouse or cold frame yet' : 'Your spaces · opening'}</p>
      <p>A greenhouse or cold frame with the temperature it is held at, or bottoms out at, sets that figure beside the habitat&rsquo;s coolest nights.</p>
      <p class="pmore"><a class="hit" id="gp-add-gh" href="/places" onclick={where('greenhouse')}>{collection.ready ? 'Add a greenhouse or cold frame ›' : 'Your spaces ›'}</a></p>
    {:else}
      {@const p = keptHere(gh)}
      <p class="pwho">{pathName(gh)}{p ? ` · where your ${accNo(p)} is kept` : ''}</p>
      {@render choose('greenhouse', gh)}
      {#if gh.c.floorC == null}
        <p>Set the temperature {gh.l.name} is held at, or bottoms out at, on <a href={editHref(gh.l.id, slug)}>its page</a> to compare.</p>
      {:else}
        {@render lines(ghLines)}
        <p class="muted">{GLASS}</p>
        {@render charts('greenhouse', gh.l.id)}
      {/if}
    {/if}
  </section>

  <section class="panel" id="growing-windowsill" aria-labelledby="gp-ws">
    <h3 id="gp-ws">On your windowsill</h3>
    {#if !collection.ready || !ws}
      <p class="pwho">{collection.ready ? 'No windowsill yet' : 'Your spaces · opening'}</p>
      <p>A windowsill, or a room, shelf or bench without a lamp, with the coldest it gets, sets that figure beside the habitat&rsquo;s coolest nights.</p>
      <p class="pmore"><a class="hit" id="gp-add-ws" href="/places" onclick={where('windowsill')}>{collection.ready ? 'Add a windowsill ›' : 'Your spaces ›'}</a></p>
    {:else}
      {@const p = keptHere(ws)}
      <p class="pwho">{pathName(ws)}{wsLines.length ? (p ? ` · where your ${accNo(p)} is kept` : '') : ' · nothing set yet'}</p>
      {@render choose('windowsill', ws)}
      {#if ws.c.floorC == null}
        <p>One figure gives the first comparison:</p>
        <div class="prow fields"><label>Coldest it gets <input id="gp-cold" type="text" inputmode="decimal" autocomplete="off" bind:value={coldIn} /> {tu}</label><button type="button" class="btn" id="gp-set-cold" onclick={setCold}>Set</button></div>
        {#if coldMsg}<p class="small" role="status">{coldMsg}</p>{/if}
      {/if}
      {#if wsLines.length}{@render lines(wsLines)}{/if}
      {#if ws.c.ppfd == null || ws.c.lightHours == null}<p class="muted">Its light: a reading at the glass and the hours, set on <a href={editHref(ws.l.id, slug)}>the space&rsquo;s page</a>.</p>{/if}
      {#if wsLines.length}{@render charts('windowsill', ws.l.id)}{/if}
    {/if}
  </section>

  <section class="panel" id="growing-lights" aria-labelledby="gp-lt">
    <h3 id="gp-lt">Under your lights</h3>
    {#if lt}
      {@const p = keptHere(lt)}
      <p class="pwho">{pathName(lt)}{p ? ` · where your ${accNo(p)} is kept` : ''}</p>
      {@render choose('lights', lt)}
      {@render lines(ltLines)}
    {:else}
      <!-- Round 241 (the owner's note of 8 December 2026): the table's words on a line of their own, so the line above is one line
           opening and opened. Joined, "No space with a lamp yet · …" wrapped at 390 px where "Your spaces · opening · …" did not,
           and everything below moved 20 px as the collection opened, under a tab just tapped. -->
      <p class="pwho">{collection.ready ? 'No space with a lamp yet' : 'Your spaces · opening'}<span class="pwhat">What its habitat&rsquo;s light comes to, under open sky</span></p>
    {/if}
    {#if table}
      <div class="lampwrap"><table class="wx lamp" id="gp-lamp">
        <thead><tr><th scope="col">µmol/m²/s at the plant</th>{#each LAMP_HOURS as h (h)}<th scope="col">{h}&nbsp;h</th>{/each}</tr></thead>
        <tbody>{#each table.rows as r, i (r.label)}{#if r.share === 0.5 || r.share === 1 || r.share == null || (mark && mark[0] === i)}<tr><th scope="row">{r.label}</th>{#each r.cells as c, j (j)}<td class:mine={mark?.[0] === i && mark?.[1] === j}>{c}{#if mark?.[0] === i && mark?.[1] === j}<span class="sr"> (your lamp)</span>{/if}</td>{/each}</tr>{/if}{/each}</tbody>
      </table></div>
      <p class="muted">Its darkest month, {table.dark.toFixed(1)}&nbsp;mol/m²/day, is the least light the habitat&rsquo;s open sky gives in any month.</p>
    {:else}
      <p>The habitat&rsquo;s light is not in its figures, so no lamp table is made.</p>
    {/if}
    {#if lt}{@render charts('lights', lt.l.id)}{:else}<p class="pmore"><a class="hit" id="gp-add-lt" href="/places" onclick={where('lights')}>{collection.ready ? 'Add a shelf or tray with a lamp ›' : 'Your spaces ›'}</a></p>{/if}
  </section>
</div>
<p class="pclose" id="growing-closing">{CLOSING} Your figures stay on this device unless you turn on sync.</p>

<style>
  .panels { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin: 14px 0 8px; }
  @media (max-width: 700px) { .panels { grid-template-columns: minmax(0, 1fr); } }
  .panel { background: var(--card-bg); border: 1px solid var(--rule); border-radius: var(--r); padding: 14px 16px; min-width: 0; }
  .panel h3 { margin: 0; font-size: var(--fs-lg); font-weight: 600; color: var(--ink); }
  .panel p { margin: 0 0 8px; }
  .pwho { display: block; margin: 2px 0 10px !important; font-size: var(--fs-sm); color: var(--ink3); }
  .pwho select { font: inherit; min-height: var(--tap); }
  .pwhat { display: block; }
  .pmore { margin: 10px 0 0 !important; }
  .prow { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 8px; }
  /* Round 210, after r62ba N10 (320 px with 200% text): a field wraps under its name, and the lamp's table scrolls in
     its own box, so the page never scrolls sideways (the fields reached 399 px, the table 363). */
  .fields label { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; max-width: 100%; color: var(--ink2); }
  .fields input { width: 7em; max-width: 100%; min-height: var(--tap); font: inherit; border: 1px solid var(--rule); border-radius: var(--r-ctl); padding: 0 8px; background: var(--bg); color: var(--ink); }
  .lampwrap { max-width: 100%; overflow-x: auto; }
  .lamp { width: 100%; margin: 4px 0 8px; }
  .lamp td { text-align: right; font-variant-numeric: tabular-nums; }
  .lamp td.mine { font-weight: 700; text-decoration: underline; }
  .pclose { margin: 4px 0 10px; color: var(--ink2); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
