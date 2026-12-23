<script lang="ts">
  /**
   * On a space's page (round 378; Design's reply 14 and the reviewer's reply 91, 7): the space's own figure said once, then
   * a table of what it is against each plant's habitat, the rule and the rows from `$core/space-table`.
   *
   * What it costs: the average coldest night of the year and its span are on a species' sheet, not in the index, so the
   * sheets of the plants here are read by hash group (never by name), as Today reads them: about 110 KB a group,
   * compressed, and a plant or two to a group. So they are asked only once this section is near the screen, four at a
   * time, and kept by the page and the service worker, which answers with no connection. Rows stand from the first draw,
   * in the names' order, and fill in place; they are put in order once, when every page has answered.
   */
  import { onMount, untrack } from 'svelte';
  import { goto } from '$app/navigation';
  import { collection } from '$lib/db/open';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import { plantHref } from '$lib/db/links';
  import { accNo, kindOf, type Accession } from '$lib/db/types';
  import { plantName, knownName, botanicalUnder, leadName } from '$lib/ui/plant-label';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import { units } from '$lib/ui/units.svelte';
  import { site } from '$lib/ui/site.svelte';
  import { sheetForNameOr, isUnreached, waitLeft, type Sheet, type Unreached } from '$lib/ui/index.svelte';
  import { unreachedClause, againWords } from '$lib/ui/reach-words';
  import { listReadLine } from '$lib/ui/ref/source-line';
  import { dayWords } from '$lib/ui/ref/source-words';
  import { readSite } from '$lib/ui/ref/lens-bus.svelte';
  import type { SiteMonth } from '$climate/site-climate';
  import { viewOfPath, lampAtOf } from '$climate/lens-spaces';
  import { isNamedHybrid, parseName, speciesNotStated } from '$core/names';
  import { sameName } from '$lib/ui/picked-name';
  import { BESIDE_CLOSING, ownTemp, theirs } from '$core/beside';
  import { monthNames, tiedMonths } from '$core/sheet';
  import { plural } from '$core/words';
  import { tempN, UNIT_SPACE } from '$core/units';
  import { ownFigure, spaceLight, spaceRows, type Found, type Measure, type TablePlant } from '$core/space-table';

  /** `onset`: opens the space's form at a field, for a figure not set. */
  let { id, plants, onset }: { id: string; plants: Accession[]; onset: (field: string) => void } = $props();

  const u = $derived(units.current);
  const cond = $derived(collection.conditions(id));
  const outward = (x: string) => collection.locationPath(x).reverse();
  const here = $derived(outward(id));
  const outdoors = $derived(viewOfPath(here.map((l) => l.type ?? null), cond.lightHours, lampAtOf(here)) === 'outdoors');

  /* ---- outdoors: the location's coldest month ---- */
  const at = $derived(!outdoors ? null : cond.lat != null && cond.lon != null ? { lat: cond.lat, lon: cond.lon, own: true } : site.current ? { lat: site.current.lat, lon: site.current.lon, own: false } : null);
  let near = $state(false);
  let siteTry = $state(0);
  let months = $state.raw<{ key: string; got: SiteMonth[] | 'sea' | 'unreached' } | null>(null);
  const atKey = $derived(at ? `${at.lat},${at.lon}` : '');
  $effect(() => {
    void siteTry;
    if (!near || !at) return;
    const key = atKey;
    void readSite({ lat: at.lat, lon: at.lon }).then((got) => { if (key === atKey) months = { key, got }; });
  });
  const siteGot = $derived(months?.key === atKey ? months.got : null);
  const siteMonths = $derived(Array.isArray(siteGot) ? siteGot : null);
  const siteLow = $derived(siteMonths ? Math.min(...siteMonths.map((m) => m.tmin)) : null);
  const siteAt = $derived(siteMonths ? monthNames(tiedMonths(siteMonths.map((m) => m.tmin), false, (v) => tempN(v, u, 1))) : '');

  /* ---- which figure ---- */
  const light = $derived(spaceLight(cond));
  const measures = $derived<Measure[]>([...(at ? ['month' as const] : []), ...(cond.floorC != null ? ['cold' as const] : []), ...(cond.ppfd != null ? ['light' as const] : [])]);
  const CHIP: Record<Measure, string> = { month: 'Coldest month', cold: 'Coldest night', light: 'Light' };
  let picked = $state<Measure | null>(null);
  const measure = $derived<Measure | null>(picked && measures.includes(picked) ? picked : (measures[0] ?? null));
  /** The figure the chosen measure needs is there, or being read: light needs its hours; a location at sea has no months. */
  const noSite = $derived(measure === 'month' && (siteGot === 'sea' || siteGot === 'unreached'));
  const has = $derived(measure === 'cold' || (measure === 'month' && !noSite) || (measure === 'light' && light != null));
  const room = $derived(cond.floorRoom && !cond.floorHeld);

  /* ---- the species pages ---- */
  const asSpecies = (a: Accession) => isNamedHybrid(a.taxonName) || !(kindOf(a) === 'hybrid' || (kindOf(a) === 'cultivar' && speciesNotStated({ ...parseName(a.taxonName), kind: 'cultivar' })));
  const askKey = (a: Accession) => `${a.taxonName}|${a.taxonKey ?? ''}|${a.olderOf ?? ''}`;
  let read = $state.raw(new Map<string, Sheet | 'none' | Unreached>());
  let failed = $state.raw<Unreached | null>(null);
  let asking = false;
  let gone = false;
  const wanted = $derived([...new Map(plants.filter(asSpecies).map((a) => [askKey(a), a])).entries()]);
  /** As a plant's own page finds its sheet: by its name, else under the page its name is an older name of. */
  async function sheetFor(a: Accession): Promise<Sheet | 'none' | Unreached> {
    const got = await sheetForNameOr(a.taxonName, a.taxonKey);
    return got === 'none' && a.olderOf && !sameName(a.olderOf, a.taxonName) ? sheetForNameOr(a.olderOf, null) : got;
  }
  const left = () => wanted.filter(([k]) => !read.has(k));
  async function readAll() {
    if (asking) return;
    asking = true;
    failed = null;
    let stop: Unreached | null = null;
    try {
      for (let next = left(); next.length && !gone; next = left()) {
        // A limit or a refusal stands for the rest too: they are not asked, and are said as not reached. With no
        // connection each is still tried: the service worker may hold it.
        const got: Array<readonly [string, Sheet | 'none' | Unreached]> = stop ? next.map(([k]) => [k, stop!] as const) : await Promise.all(next.slice(0, 4).map(async ([k, a]) => [k, await sheetFor(a)] as const));
        read = new Map([...read, ...got]);
        stop ??= got.map(([, r]) => r).find((r): r is Unreached => isUnreached(r) && (r.kind === 'limited' || r.kind === 'refused')) ?? null;
      }
    } finally {
      asking = false;
      failed = [...read.values()].find(isUnreached) ?? null;
    }
  }
  $effect(() => { if (near && measure && left().length) untrack(() => void readAll()); });
  let nowMs = $state(Date.now());
  $effect(() => {
    if (!failed?.retryAfter) return;
    const t = setInterval(() => { nowMs = Date.now(); if (!waitLeft(failed, nowMs)) clearInterval(t); }, 1000);
    return () => clearInterval(t);
  });
  function again() {
    if (waitLeft(failed)) return;
    read = new Map([...read].filter(([, r]) => !isUnreached(r))); // the effect above asks for what is not there
  }

  let box = $state<HTMLElement | null>(null);
  onMount(() => {
    if (typeof IntersectionObserver !== 'function' || !box) { near = true; return () => { gone = true; }; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near = true; io.disconnect(); } }, { rootMargin: '400px 0px' });
    io.observe(box);
    return () => { gone = true; io.disconnect(); };
  });

  /* ---- the rows ---- */
  const found = (a: Accession): Found => {
    if (measure === 'month' && siteLow == null) return { s: 'reading' };
    if (!asSpecies(a)) return { s: kindOf(a) === 'hybrid' ? 'hybrid' : 'cultivar' };
    const r = read.get(askKey(a));
    return r === undefined ? { s: 'reading' } : isUnreached(r) ? { s: 'unread' } : r === 'none' ? { s: 'none' } : { s: 'sheet', climate: r.climate };
  };
  const byId = $derived(new Map(plants.map((a) => [a.id, a])));
  let by = $state<'off' | 'name'>('off');
  const input = $derived<TablePlant[]>(plants.map((a) => ({ id: a.id, name: leadName(a), found: found(a), inside: measure && a.locationId ? ownFigure(measure, here, outward(a.locationId)) : null })));
  const all = $derived(measure && has ? spaceRows({ measure, space: { ...cond, siteMonthC: siteLow }, plants: input, units: u, by }) : null);
  /** Not yet read rows stand among the rest, so the count of rows on the page does not change as they answer. */
  const lines = $derived.by(() => {
    if (!all) return [];
    if (!all.reading) return [...all.rows.map((r) => ({ id: r.id, r, why: null })), ...all.out.map((o) => ({ id: o.id, r: null, why: o.why }))];
    const rows = new Map(all.rows.map((r) => [r.id, r])), out = new Map(all.out.map((o) => [o.id, o.why]));
    return [...input].sort((a, b) => a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1)).map((p) => ({ id: p.id, r: rows.get(p.id) ?? null, why: out.get(p.id) ?? null }));
  });
  const FIRST = 8;
  let whole = $state(false);
  const shown = $derived(whole || lines.length <= FIRST + 1 ? lines : lines.slice(0, FIRST)); // one row more is not worth a button
  const outAt = $derived(all && !all.reading ? all.rows.length : -1);
  const seas = $derived(all?.rows.filter((r) => r.sea).length ?? 0);
  /** Two plants under one name are told apart by their number, on a phone too, where the number's column is not drawn. */
  const twice = $derived.by(() => { const n = new Map<string, number>(); for (const a of plants) { const k = leadName(a); n.set(k, (n.get(k) ?? 0) + 1); } return n; });

  /* ---- the words above and under it ---- */
  const setAtOf = (field: 'floorC' | 'ppfd') => here.find((l) => l[field] != null) ?? null;
  const whose = (field: 'floorC' | 'ppfd') => {
    const l = setAtOf(field), on = l && !PAGE_IN_DEMO ? collection.setOn('location', l.id, field) : null;
    const parts = [...(l && l.id !== id ? [`from ${l.name}`] : []), ...(on ? [`you set this on ${dayWords(on)}`] : [])];
    return parts.length ? ` (${parts.join('; ')})` : '';
  };
  const beside = $derived(measure === 'cold' && !room ? 'the average coldest night of the year' : measure === 'light' ? "the open sky's light in the darkest month" : 'the average nightly low in the coldest month');
  const order = $derived(by === 'name' ? 'Sorted by name.' : measure === 'light' ? 'Sorted by the difference, this space darkest against the habitat first.' : measure === 'cold' && !room ? "Sorted by how far this space is outside what each plant's typical places read, coldest against the habitat first." : 'Sorted by the difference, this space coldest against the habitat first.');
  const sourceLine = $derived.by(() => {
    if (!all?.rows.length) return null;
    const night = measure === 'cold' && !room;
    const days = all.rows.map((r) => { const s = read.get(askKey(byId.get(r.id)!)); const src = s && s !== 'none' && !isUnreached(s) ? s.src : undefined; return (night ? src?.extremesDay : undefined) ?? src?.climateDay ?? null; });
    const held = days.every((d) => d), sorted = days.filter((d): d is string => !!d).sort();
    return listReadLine([night ? 'NASA POWER' : 'CHELSA'], { any: true, held, span: held ? { from: sorted[0], to: sorted.at(-1)! } : null });
  });
  function open(e: MouseEvent, a: Accession) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || (e.target as Element).closest('a') || getSelection()?.toString()) return;
    void goto(plantHref(a));
  }
</script>

{#snippet name(a: Accession)}
  {@const n = plantName(a)}{@const k = knownName(a)}
  <a href={plantHref(a)}>{#if k}{k}{:else}<i><SpeciesName name={n.sci} /></i>{#if n.cultivar}{' '}‘{n.cultivar}’{/if}{/if}</a>
  {#if k && botanicalUnder(a)}<span class="s"><i><SpeciesName name={n.sci} /></i>{#if n.cultivar}{' '}‘{n.cultivar}’{/if}</span>{/if}
  {#if (twice.get(leadName(a)) ?? 0) > 1}<span class="s phoneno">{accNo(a)}</span>{/if}
{/snippet}

<section id="space-table" bind:this={box} aria-labelledby="space-table-h">
  <div class="secrule"><h2 id="space-table-h">Beside each plant's habitat</h2><div class="line"></div></div>
  {#if measures.length > 1}
    <div class="chiprow" role="group" aria-label="What is set beside the habitat">
      {#each measures as m (m)}<button type="button" class="chipbtn" class:on={measure === m} aria-pressed={measure === m} onclick={() => (picked = m)}>{CHIP[m]}</button>{/each}
    </div>
  {/if}

  {#if !measure}
    <p class="ask" id="space-table-ask">{#if outdoors}<button type="button" class="linkish" onclick={() => onset('#e-lat')}>Set where this space is</button>, or your location in <a href="/settings#site">Settings</a>, to see its coldest month beside each plant's habitat.{:else}<button type="button" class="linkish" onclick={() => onset('#e-floor')}>Set this space's coldest night</button> to see it beside each plant's habitat.{/if}</p>
  {:else if measure === 'light' && light == null}
    <p class="ask" id="space-table-ask">Light here: {cond.ppfd}{UNIT_SPACE}µmol/m²/s when it was read. The habitat's figure is for a whole day: <button type="button" class="linkish" onclick={() => onset('#e-hours')}>set the hours of light a day</button> to see the two side by side.</p>
  {:else if noSite}
    <p class="ask" id="space-table-ask">{#if siteGot === 'sea'}No climate is held for the coordinates of {at?.own ? 'this space' : 'your location'}: they fall in the sea.{:else}The climate at {at?.own ? 'this space' : 'your location'} was not reached. <button type="button" class="linkish" onclick={() => siteTry++}>Check again</button>{/if}</p>
  {:else}
    <p class="mine" id="space-table-mine">
      {#if measure === 'cold'}<b>{cond.floorHeld ? 'Held at' : room ? 'The room at night:' : 'Its coldest night:'} {ownTemp(cond.floorC!, u)}</b>{whose('floorC')}
      {:else if measure === 'month'}<b>{at?.own ? 'Its' : "Your location's"} coldest month{siteLow == null ? '' : `, ${siteAt}: ${theirs(siteLow, u)}`}</b>{siteLow == null ? ': being read' : ' average nightly low (CHELSA V2.1, 1981–2010)'}
      {:else}<b>Its light: {light!.toFixed(1)}{UNIT_SPACE}mol/m²/day</b>, {cond.ppfd}{UNIT_SPACE}µmol/m²/s held for {cond.lightHours}{UNIT_SPACE}h{whose('ppfd')}{/if}
    </p>
    <div class="how"><p class="small muted">Set beside {beside} where each plant grows wild. <span class="order"><span id="space-table-order" class:off={!!all?.reading}>{order}</span><span class:off={!all?.reading}>Reading the species pages…</span></span></p>
      <button type="button" class="linkish" id="space-table-sort" onclick={() => (by = by === 'name' ? 'off' : 'name')}>{by === 'name' ? 'Sort by difference' : 'Sort by name'}</button></div>
    <table class="data" aria-labelledby="space-table-h" aria-describedby="space-table-mine space-table-order" aria-busy={!!all?.reading}>
      <thead><tr><th scope="col" class="no">Number</th><th scope="col">Plant</th><th scope="col">Habitat{#if measure === 'light'}<span class="s">mol/m²/day</span>{/if}</th><th scope="col">This space is</th></tr></thead>
      <tbody>
        <!-- Keyed by place, not by plant: once every page has answered the words change where they stand and no row moves. -->
        {#each shown as l, i (i)}
          {@const a = byId.get(l.id)!}
          {#if i === outAt}<tr class="part"><td class="no"></td><th scope="rowgroup" colspan="3">Not compared ({lines.length - outAt})</th></tr>{/if}
          <!-- The name is the row's link; the row takes a press beside it, as every row of plants does. -->
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
          <tr class="plant" data-plant={l.id} onclick={(e) => open(e, a)}>
            <td class="no">{accNo(a)}</td>
            <th scope="row">{@render name(a)}</th>
            {#if l.r}<td class="fig">{l.r.figure}{#if l.r.sub}{' '}<span class="s">{l.r.sub}</span>{/if}{#if l.r.sea}{' '}<span class="s">part sea</span>{/if}</td><td class="said">{l.r.said}</td>
            {:else}<td class="why" colspan="2">{l.why}</td>{/if}
          </tr>
        {/each}
      </tbody>
    </table>
    {#if shown.length < lines.length}<button type="button" class="btn all" id="space-table-all" onclick={() => (whole = true)}>Show all {plural(lines.length, 'plant')}{outAt >= 0 && lines.length > outAt ? `, ${lines.length - outAt} not compared` : ''}</button>
    {/if}
    {#if outAt < 0 || outAt >= shown.length}<div class="partroom"></div>{/if}
    <div class="foot small muted">
      {#if failed && all?.unread}<p id="space-table-unread">{all.unread} not compared: {unreachedClause(failed, 'the species pages', nowMs)}. <button type="button" class="linkish" aria-disabled={!!waitLeft(failed, nowMs)} onclick={again}>{againWords(failed, nowMs)}</button></p>{/if}
      {#if seas}<p id="space-table-sea">Part sea ({plural(seas, 'row')}): the weather cell is less than 80% land, so its nights read warmer than on land.</p>{/if}
      <p>{BESIDE_CLOSING}</p>
      {#if sourceLine}<p id="space-table-source">{sourceLine}</p>{/if}
    </div>
  {/if}
</section>

<style>
  .ask, .mine { margin: 8px 0; }
  .mine { font-size: var(--fs-md); }
  .how { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 4px 16px; }
  .how p { flex: 1 1 12rem; margin: 0; max-width: 62ch; }
  .order { display: grid; } /* the two lines in one room, so the first page's answer moves nothing */
  .order > span { grid-area: 1 / 1; }
  .order > .off { visibility: hidden; }
  .how button { flex: none; white-space: nowrap; font-size: var(--fs-sm); }
  /* `table.data` in each rule: the sheet's own (right-hand figures, small capitals in a head) is as strong as a plain `th` here. */
  table.data { table-layout: fixed; margin-top: 6px; }
  /* Room for what fills in: a name and its botanical name, a figure and its span, "within what its typical places read". */
  tr.plant { height: 84px; cursor: pointer; }
  tr.plant:hover { background: var(--sunk); }
  table.data th, table.data td { text-align: left; vertical-align: middle; padding: 4px 10px 4px 0; line-height: 1.35; }
  table.data thead th { vertical-align: bottom; }
  table.data tbody th { font-family: var(--ui); font-size: var(--fs-md); font-weight: 400; letter-spacing: 0; text-transform: none; color: var(--ink); overflow-wrap: break-word; }
  tbody th a { color: inherit; text-decoration: none; }
  tr.plant:hover th a { text-decoration: underline; }
  .s { display: block; font-size: var(--fs-sm); color: var(--ink3); font-weight: 400; }
  .fig { font-variant-numeric: tabular-nums; }
  .why { color: var(--ink2); }
  .said, .why { font-size: var(--fs-sm); }
  table.data .part th { height: 36px; padding: 8px 0 4px; font-size: var(--fs-sm); font-weight: 600; color: var(--ink2); }
  .partroom { height: 36px; } /* the room of "Not compared", held until it is known whether there is one */
  table.data .no { display: none; }
  thead th:nth-child(3) { width: 28%; }
  thead th:nth-child(4) { width: 31%; }
  .all { margin-top: 10px; }
  /* Seven lines and their gaps: the source's (three with two days in it) and the part-sea line come with the figures. */
  .foot { margin-top: 8px; min-height: calc(7 * 1.6em + 12px); }
  .foot p { margin: 0 0 4px; }
  @media (min-width: 900px) {
    tr.plant { height: 52px; }
    table.data .no { display: table-cell; width: 7.5rem; }
    .said, .why { font-size: inherit; }
    td.no { font-family: var(--mono); font-size: var(--fs-sm); color: var(--ink2); }
    .phoneno { display: none; }
    .foot { min-height: calc(3 * 1.6em + 12px); }
    .foot p { max-width: none; }
    .fig .s { display: inline; margin-left: 0.5em; }
  }
</style>
