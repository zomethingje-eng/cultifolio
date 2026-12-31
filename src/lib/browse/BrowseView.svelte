<script module lang="ts">
  /** Whether the page a filter leads to opens with its filter sheet up, as the page it was ticked on had it (round 457). */
  let sheetGoesOn = false;
</script>

<script lang="ts">
  import { listReadLine, LIST_SOURCES } from '$lib/ui/ref/source-line';
  import CompareButton from '$lib/ui/CompareButton.svelte';
  import { imgUrl } from '$core/img';
  /**
   * The browse engine's page (round eighty-seven, C1 to C4): the rail of choices, each with its count, and the results as
   * tiles or a list, from the view the server worked out ($lib/browse/load.server). Every choice is a link the server
   * answers; a box ticked follows its link in place (replacing the address, so Back leaves the view), and without
   * scripts the rail is a form with a Show button. /browse and every entrance page draw this one component.
   *
   * Styled in the round's look with the theme's tokens (DESIGN-87): thin rules, tables, no cards; a figure in tabular
   * lining figures; the scientific names in the serif (SpeciesName).
   *
   * Stage 2 (round eighty-seven, C6 to C9): "Pin this view" and, on arrival from a pin, what changed since (PinState);
   * the map picker in the rail and the results as a map (view=map); the record low as a column and an order where the
   * index holds it, "not in this index" where it does not; on a region's, a genus's or a family's page the collection
   * lens's marks and its Yours and Not yours (`lens`, worked out in the browser); and on a phone the count and the
   * view's switch held at the top while the results scroll.
   */
  import { afterNavigate, goto } from '$app/navigation';
  import { onMount, tick } from 'svelte';
  import { app } from '$lib/ui/started';
  import { readSetting, writeSetting } from '$lib/ui/stored';
  import PinButton from './PinButton.svelte';
  import PinSince from './PinSince.svelte';
  import MapPicker from './MapPicker.svelte';
  import { underLayers } from '$lib/ui/back-layer.svelte';
  import ResultsMap from './ResultsMap.svelte';
  import Tip from './Tip.svelte';
  import Sheet from '$lib/ui/kit/Sheet.svelte';
  import { PinState } from './pinned.svelte';
  import type { LensState } from './lens-state.svelte';
  import { photoAt } from '$dossier/photo-size';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import type { BrowseView } from './view';
  import type { Snippet } from 'svelte';
  import { climateTitle } from './climate-words';
  import { GROWN_WORDS, RANGE_SOURCE, GROWN_SOURCE, CLIMATE_SOURCE, LOW_SOURCE, NIGHT_SOURCE, GROUP_SOURCE, LIFE_SOURCE } from './sources';
  import { units } from '$lib/ui/units.svelte';
  import { temp, rain as rainOf } from '$core/units';
  import { rowAbout, rowRun, rowCold, readIn } from './row-run';
  import { lowTail, NO_LOW, FIRST_FIGURE } from '$core/low-note';
  import { rainTail } from '$core/rain-note';
  import { SEASON_HEAD } from '$core/season-key';
  import { lowOrderWords } from './words';
  import { facetWords, type FacetKey } from './habitat-filters';
  import { focusNext } from '$lib/ui/focus';

  let { view, heading = true, actions, lens }: { view: BrowseView; heading?: boolean; /** A seam for more actions on a view. */ actions?: Snippet; /** The collection lens of an entrance page (C8). */ lens?: LensState } = $props();
  const pinState = new PinState(() => view.pin);
  let scripted = $state(false);
  onMount(() => { pinState.start(); scripted = true; if (location.hash === '#bv-rail') railOpen = true; });
  /** Round 450: "Pick on a map", in the menu and on the front page, is this page's address with #map: the map opened, over whatever width; the address is the page's own again as it closes. */
  let atMap = $state(false);
  afterNavigate(({ to }) => { atMap = to?.url.hash === '#map'; });
  function mapShut() { atMap = false; if (location.hash === '#map') void goto(location.pathname + location.search, { replaceState: true, noScroll: true, keepFocus: true }); }
  /** The lens's marks: the page's species the grower grows, while it is on. */
  const mine = $derived(lens?.mine ?? null);
  /** The results this page shows, all, or the grower's or the others' where the lens says so (in this tab alone). Round 433: "Yours" is every
      species of the list they grow, on whatever page of results it stands; without one of theirs in it, the list is shown whole. */
  const shown = $derived(lens && mine?.size ? lens.show : 'all');
  const items = $derived(shown === 'mine' ? lens!.items(view) : shown === 'not' ? view.items.filter((it) => !mine!.has(it.slug)) : view.items);
  /**
   * Tiles or List, as last chosen on this device (round 457; an outside review), as My plants keeps its own: an address that
   * names neither is drawn so, from the same results. One that says "list" or "map" is what it says. On a page the server
   * drew it is read once the page has started, as the server is told nothing of it.
   */
  type Look = 'tiles' | 'list';
  const LOOK = 'cultifolio.browseView';
  const readLook = (): Look => (readSetting(LOOK, 'device') === 'list' ? 'list' : 'tiles');
  let look = $state<Look>(app.started ? readLook() : 'tiles');
  onMount(() => { look = readLook(); });
  const seen = $derived(view.query.view === 'tiles' ? look : view.query.view);
  const plain = (e: MouseEvent) => !(e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented);
  function keepLook(e: MouseEvent, to: Look) {
    if (!plain(e)) return;
    look = to;
    writeSetting(LOOK, 'device', to);
    if ((e.currentTarget as HTMLAnchorElement).href === location.href) e.preventDefault(); // drawn here already
  }
  const own = $derived(shown === 'mine' && seen !== 'map');
  /** The record low in the reader's units, one decimal, as the species page gives it (`temp`; the units store the layout
      seeds from the page's data, the cookie or the language): it was always °C (the review of stage 2's pages, 4). */
  const lowWords = (c: number) => temp(c, units.current, 1).replace(/^-/, '\u2212');
  const fmt = (n: number) => n.toLocaleString('en-GB');
  const words = $derived({ lows: view.lows, low: lowWords });
  /** Round 200 and 202: the habitat and kind filters' heads, each named as the habitat's figure or as Kew's words. */
  const HABITAT_HEAD: Record<FacetKey, string> = { cold: "Habitat's record low", night: "Habitat's coldest month, mean night", rain: "Habitat's rain a year", season: "Habitat's season", group: "Plant group", life: "Kew's life form" };
  /** What a species a filter cannot place lacks, as the note says it. */
  const UNPLACED: Record<FacetKey, (n: number) => string> = {
    cold: (n) => `${fmt(n)} ${n === 1 ? 'species has' : 'species have'} no record low here`,
    night: (n) => `${fmt(n)} ${n === 1 ? 'species has' : 'species have'} no figure for the coldest month's nights here`,
    rain: (n) => `${fmt(n)} ${n === 1 ? 'species has' : 'species have'} no yearly rain figure here`,
    season: (n) => `${fmt(n)} ${n === 1 ? 'species has' : 'species have'} no rain season here`,
    group: (n) => `${fmt(n)} ${n === 1 ? 'species is' : 'species are'} in no plant group`,
    life: (n) => `${fmt(n)} ${n === 1 ? 'species has' : 'species have'} no life form in Kew's file`
  };
  /** A choice in the reader's units, as the list's figures are (the server's label is in the cookie's units); Kew's words as Kew's, capitalised. */
  const bandWords = (key: FacetKey, id: string) => (key === 'life' ? id.charAt(0).toUpperCase() + id.slice(1) : facetWords(key, id, units.current));
  const habitatFilters = $derived(view.rail.habitat.filter((h) => h.key !== 'group' && h.key !== 'life'));
  const kindFilters = $derived(view.rail.habitat.filter((h) => h.key === 'group' || h.key === 'life'));
  const nightHeld = $derived(view.rail.habitat.some((h) => h.key === 'night' && !h.absent));
  const count = (l: { n?: number; plus?: boolean }) => (l.n === undefined ? '' : `${l.plus ? '+' : ''}${fmt(l.n)}`);
  /** The count's row as drawn, for the list's heads that stand under it (round 455). */
  let countH = $state(0);
  let headEl = $state<HTMLElement | null>(null);
  $effect(() => {
    const el = headEl;
    if (!el) return;
    const seen = new ResizeObserver(() => requestAnimationFrame(() => (countH = el.offsetHeight)));
    seen.observe(el);
    return () => seen.disconnect();
  });
  let railOpen = $state(sheetGoesOn);
  sheetGoesOn = false;
  /** Under 900 px, where the filters open as a sheet; a window widened past it closes the sheet. */
  let narrow = $state(false);
  $effect(() => {
    const mq = matchMedia('(max-width: 899px)');
    const set = () => { narrow = mq.matches; if (!mq.matches) railOpen = false; };
    set(); mq.addEventListener('change', set);
    return () => mq.removeEventListener('change', set);
  });
  /** Held until the sheet has closed: taken away as it closed, it never gave the reader's place back (Firefox). */
  let sheetUp = $state(false);
  $effect(() => { if (railOpen) sheetUp = true; });
  const inSheet = $derived(scripted && narrow && (railOpen || sheetUp));
  let filtersBtn = $state<HTMLElement | null>(null);
  /** For each filter in use, how many species have no figure for it and are left out (rule 2), at the sheet's foot. */
  const leftOut = $derived(view.rail.habitat.filter((h) => h.unplaced && h.choices.some((x) => x.on)).map((h) => `${UNPLACED[h.key](h.unplaced!)}, and ${h.unplaced === 1 ? 'is' : 'are'} left out.`));
  let copied = $state(false);
  const active = $derived(view.pills.length);
  const r = $derived(view.rail);
  /** The grown count's standing (round eighty-seven, the review of stage 1, S1): not counted is said, never shown as 0. */
  const grownFlag = $derived(r.flags.find((x) => x.key === 'grown'));
  /** The order now, in the order line's words (round 332: the phone's one-line order says it). */
  const orderNow = $derived(
    view.query.sort === 'grownc' && view.sorts.grownc ? 'most grown, habitat climate first'
    : view.query.sort === 'grown' && view.sorts.grown ? 'most grown'
    : view.query.sort === 'low' && view.sorts.low ? 'record low, coldest first'
    : view.query.sort === 'night' && view.sorts.night ? "coldest month's nights, coldest first"
    : 'A–Z'
  );

  /** The box of the rail with this name and value, and where it stands on the screen. */
  const boxOf = (name: string, value: string) => [...document.querySelectorAll<HTMLInputElement>('#bv-rail input')].find((x) => x.name === name && x.value === value);
  const topOf = (el: Element | null | undefined) => el?.getBoundingClientRect().top;
  /**
   * The first filter ticked on a genus's, a family's, a region's or a group's page leads to /browse, another page (round 457; an
   * outside review: it took that page's own step in the history, shut the phone's filters and lost the reader's place). It is a
   * step of its own, so Back is the page it was ticked on; the sheet, the place and the keyboard's place go on with it.
   */
  async function leaveBy(href: string, el: HTMLInputElement) {
    const { name, value } = el, up = inSheet && railOpen;
    const boxTop = topOf(el)!, pageTop = topOf(document.querySelector('.bv'));
    sheetGoesOn = up;
    try { await underLayers(() => goto(href, { noScroll: true, keepFocus: true })); } finally { sheetGoesOn = false; }
    // This page is gone: what follows is of the page that came, its sheet drawn a frame or two after it.
    let box: HTMLInputElement | undefined, panel: HTMLElement | null | undefined;
    for (let i = 0; i < 60; i++) {
      await tick();
      box = boxOf(name, value);
      panel = document.querySelector<HTMLElement>('dialog.sheet[open] .panel');
      if (!up || panel) break;
      await new Promise((f) => requestAnimationFrame(f));
    }
    if (up) {
      const now = topOf(document.querySelector('.bv'));
      if (pageTop !== undefined && now !== undefined) scrollBy({ top: now - pageTop, behavior: 'instant' });
      if (box && panel) panel.scrollTop += topOf(box)! - boxTop;
    } else if (box) scrollBy({ top: topOf(box)! - boxTop, behavior: 'instant' });
    box?.focus({ preventScroll: true });
  }
  /** A chosen filter's "×" is that box unticked (round 457; an outside review): in place of the address, the page where it is; the keyboard goes to the next one, or to the count. */
  async function letGo(e: MouseEvent, i: number) {
    if (!plain(e)) return;
    e.preventDefault();
    await goto((e.currentTarget as HTMLAnchorElement).href, { replaceState: true, noScroll: true, keepFocus: true });
    await tick();
    const left = document.querySelectorAll<HTMLElement>('.bv .pills li:not(.clear) a'), to = left[Math.min(i, left.length - 1)] ?? document.querySelector<HTMLElement>('.bv .count');
    to?.focus({ preventScroll: true });
  }

  /** A box ticked or a choice picked follows its own link, in place of the address (C9: replaceState for ticks). */
  function follow(e: Event) {
    const el = e.target as HTMLInputElement;
    const href = el?.dataset?.href;
    if (!href) return;
    e.preventDefault();
    if (new URL(href, location.href).pathname !== location.pathname) { void leaveBy(href, el); return; }
    // A ticked genus moves up its list, and a box moved in the page loses the keyboard's place: given back to it (round 455).
    void underLayers(() => goto(href, { replaceState: true, noScroll: true, keepFocus: true })).then(() => { if (el.isConnected && [document.body, document.getElementById('main')].includes(document.activeElement as HTMLElement)) el.focus({ preventScroll: true }); });
  }
  async function share(e: MouseEvent) {
    const url = new URL(view.shareHref, location.href).href;
    if (navigator.share && matchMedia('(hover: none)').matches) { e.preventDefault(); try { await navigator.share({ url, title: document.title }); } catch { /* closed */ } return; }
    if (navigator.clipboard) { e.preventDefault(); try { await navigator.clipboard.writeText(url); copied = true; setTimeout(() => (copied = false), 2500); } catch { /* the link itself stays */ } }
  }
</script>

<!-- Narrowed to the grower's own species (or the others), a link fetched ahead of a press would name one of theirs to the
     server: nothing here is fetched ahead then, as on every list of the reader's own plants (round 407). -->
{#if scripted && atMap}<MapPicker picker={view.picker} onshut={mapShut} />{/if}
<div class="bv" data-sveltekit-preload-data={shown !== 'all' ? 'off' : undefined}>
  <div class="phonebar">
    <!-- Round 214 (the owner's rule of 6 December 2026, b): until the page has started, Filters is a link to the rail, which
         the phone's style shows while it is the address's target; the rail is a form with its own Show. Once started, the
         button below; a rail opened by the link stays open. -->
    {#if scripted}<button class="filters" type="button" bind:this={filtersBtn} aria-expanded={railOpen} aria-controls="bv-rail" onclick={() => (railOpen = !railOpen)}>Filters{active ? ` (${active})` : ''}</button>{:else}<a class="filters" href="#bv-rail">Filters{active ? ` (${active})` : ''}</a>{/if}
    <!-- Round 416 (Design's hand-off of 26 December): under 700 px the count stands on one row with Filters and the view's switch:
         a long one is its number alone, and a filtered one says of how many. -->
    <span class="cnt" class:long={view.of !== undefined || view.total >= 1000} aria-hidden="true"><b>{fmt(view.total)}</b>{#if view.of !== undefined}{' '}<span class="of">of {fmt(view.of)}</span>{/if} <span class="sp">species</span></span>
    <nav class="views pv plain" aria-label="View">
      <a href={view.views.tiles} onclick={(e) => keepLook(e, 'tiles')} aria-current={seen === 'tiles' ? 'page' : undefined}>Tiles</a>
      <a href={view.views.list} onclick={(e) => keepLook(e, 'list')} aria-current={seen === 'list' ? 'page' : undefined}>List</a>
      <a href={view.views.map} aria-current={seen === 'map' ? 'page' : undefined}>Map</a>
    </nav>
  </div>

  {#snippet rail()}
  <form id="bv-rail" class="rail" class:open={railOpen} class:insheet={inSheet} method="get" action="/browse" aria-label="Filters" onchange={follow}>
    <!-- Round 200 and 202 (the review hand-off's 77, step one; drawn first in the rail, as mock 11 has them): the habitat's
         figures, named as the habitat's, never the plant's; then the kind of plant, the site's groups and Kew's words; what
         a filter cannot place is counted and said (rule 2). -->
    {#snippet facet(h: (typeof view.rail.habitat)[number])}
      <section aria-labelledby="bv-{h.key}" class="habfilter" id="bv-filter-{h.key}">
        <h3 id="bv-{h.key}" class="sub">{HABITAT_HEAD[h.key]}</h3>
        {#if h.absent}<p class="note">Not in this build of the index. Each species page gives its own.</p>
        {:else}
          <ul class="choices">
            {#each h.choices as x (x.value)}
              <li><label><input type="checkbox" name={h.key} value={x.value} checked={x.on} data-href={x.href} /> <span class="lab">{bandWords(h.key, x.value ?? '')}</span> <span class="n">{count(x)}</span></label></li>
            {/each}
          </ul>
          {#if h.more}<p class="more plain"><a href={h.more}>All {fmt(h.with ?? 0)} of Kew's words</a></p>{/if}
          {#if h.unplaced}<p class="note unplaced">{UNPLACED[h.key](h.unplaced)}: not counted here{h.choices.some((x) => x.on) ? ', and left out' : ''}.{#if h.key === 'cold' && nightHeld}{' '}<a href="#bv-filter-night">Use the coldest month's nights instead</a>.{/if}</p>{/if}
          <!-- Round 376 (the reviewer's reply 92). -->
          {#if h.key === 'cold' && view.partSea}<p class="note" id="bv-part-sea">{fmt(view.partSea)} of these {view.partSea === 1 ? 'has its' : 'have their'} record low from a weather cell that is part sea, which reads warm.</p>{/if}
        {/if}
      </section>
    {/snippet}
    <section aria-labelledby="bv-habitat" class="group">
      <h2 id="bv-habitat" class="sec">Habitat</h2>
      {#each habitatFilters as h (h.key)}{@render facet(h)}{/each}
    </section>
    {#if kindFilters.length}<section aria-labelledby="bv-kind" class="group">
      <h2 id="bv-kind" class="sec">Kind of plant</h2>
      {#each kindFilters as h (h.key)}{@render facet(h)}{/each}
    </section>{/if}

    <section aria-labelledby="bv-native">
      <h2 id="bv-native" class="sec">Native to</h2>
      {#if scripted && !atMap}<MapPicker picker={view.picker} />{/if}
      <p class="line plain">
        {#each r.line as l, i}{#if i}<span aria-hidden="true">{" › "}</span>{/if}<a href={l.href}>{l.label}</a>{/each}
      </p>
      {#if r.countries.length}
        <p class="countries">Whole country:
          {#each r.countries as c, i}{#if i}<span aria-hidden="true">{" · "}</span>{/if}<a href={c.href} aria-current={c.on ? 'true' : undefined}>{c.label}</a> <span class="n">{fmt(c.n ?? 0)}</span>{/each}
        </p>
      {/if}
      <ul class="choices">
        {#each r.ticked as o (o.code)}
          <li><label><input type="checkbox" name="r" value={o.code} checked data-href={o.href} /> <span class="lab">{o.label}</span> <span class="n">{count(o)}</span></label></li>
        {/each}
        {#each r.options as o (o.code)}
          <li>
            <label><input type="checkbox" name="r" value={o.code} checked={o.on} data-href={o.href} /> <span class="lab">{o.label}</span> <span class="n">{count(o)}</span></label>
            {#if o.open}<a class="into plain" href={o.open} aria-label="The regions of {o.label}">›</a>{/if}
          </li>
        {/each}
      </ul>
      {#if r.modes}
        <fieldset class="modes">
          <legend>Native to</legend>
          <label><input type="radio" name="m" value="any" checked={r.modes.any.on} data-href={r.modes.any.href} /> any of these <span class="n">{fmt(r.modes.any.n ?? 0)}</span></label>
          <label><input type="radio" name="m" value="all" checked={r.modes.all.on} data-href={r.modes.all.href} /> all of these <span class="n">{fmt(r.modes.all.n ?? 0)}</span></label>
        </fieldset>
      {/if}
    </section>

    {#if r.families.length}<section aria-labelledby="bv-family">
      <h2 id="bv-family" class="sec">Family</h2>
      <ul class="choices">
        {#each r.families as f (f.label)}
          <li><label><input type="checkbox" name="f" value={f.value} checked={f.on} data-href={f.href} /> <span class="lab">{f.label}</span> <span class="n">{count(f)}</span></label></li>
        {/each}
      </ul>
      {#if r.moreFamilies}<p class="more plain"><a href={r.moreFamilies}>All {fmt(r.familiesWith)} families</a></p>{/if}
    </section>{/if}

    {#if r.genera.length}<section aria-labelledby="bv-genus">
      <h2 id="bv-genus" class="sec">Genus</h2>
      <ul class="choices">
        {#each r.genera as g (g.label)}
          <li><label><input type="checkbox" name="g" value={g.value} checked={g.on} data-href={g.href} /> <span class="lab"><i class="sci">{g.label}</i></span> <span class="n">{count(g)}</span></label></li>
        {/each}
      </ul>
      {#if r.moreGenera}<p class="more plain"><a href={r.moreGenera}>All {fmt(r.generaWith)} genera</a></p>{/if}
    </section>{/if}

    <section aria-labelledby="bv-only">
      <h2 id="bv-only" class="sec">Show only</h2>
      <ul class="choices">
        {#each r.flags as x (x.key)}
          <li><label class:off={x.disabled}><input type="checkbox" name={x.key} value="1" checked={x.on} disabled={x.disabled} data-href={x.href} /> <span class="lab">{x.label}</span> <span class="n">{x.uncounted ? 'not counted' : x.disabled ? '' : count(x)}</span></label>{#if x.key === 'grown'}<Tip label="About Grown" text={`${GROWN_SOURCE} The one meaning of "grown" on these pages.`} />{/if}</li>
        {/each}
      </ul>
      {#if grownFlag?.uncounted}<p class="note">Grown is not counted in this build of the reference: its species list has no count of iNaturalist's cultivated observations.</p>
      {:else if grownFlag?.notCounted}<p class="note">{fmt(grownFlag.notCounted)} of these species are not counted for Grown, and ticking it leaves them out.</p>{/if}
      {#if r.flags.find((x) => x.key === 'only')?.disabled}<p class="note">"Native only to" asks for a region ticked first.</p>{/if}
    </section>
    {#if view.query.sort !== 'grownc'}<input type="hidden" name="sort" value={view.query.sort} />{/if}
    {#if view.query.view !== 'tiles'}<input type="hidden" name="view" value={view.query.view} />{/if}
    <noscript><button class="show" type="submit">Show</button></noscript>
    <p class="note">Each number is what ticking it gives. "+" is how many a region adds to the regions ticked. Beside a ticked region, the number is how many of these are native to it.</p>
  </form>
  {/snippet}
  <!-- Round 369 (Design's hand-off of 22 December, stage 7): on a phone the filters are a sheet from the foot of the screen, over
       the list where the reader is; from 900 px they stand beside the list as they did, and before the page has started the
       rail opens in its place. -->
  {#if inSheet}
    <Sheet bind:open={railOpen} title="Filters" id="bv-filters" stickyFoot onclose={() => (sheetUp = false)} refocus={() => filtersBtn}>
      {@render rail()}
      {#snippet foot()}
        {#each leftOut as l (l)}<p class="leftout">{l}</p>{/each}
        <button class="btn pri showall" type="button" id="bv-show" onclick={() => (railOpen = false)}>Show {fmt(view.total)} species</button>
      {/snippet}
    </Sheet>
  {:else}{@render rail()}{/if}

  <!-- Round 455 (the owner, 31 December 2026): beside the filters the count stays in view at the top of its column, so a box ticked far down
       says what it gave. The column is as tall as the filters for it, and the wide list's own heads stand under it. -->
  <div class="main" style:--count-h={countH ? `${countH}px` : undefined}>
    <div class="head" class:said={!heading} bind:this={headEl}>
      {#if heading}<h1 class="count" tabindex="-1"><span class="num">{fmt(view.total)}</span> species</h1>{:else}<h2 class="count" tabindex="-1"><span class="num">{fmt(view.total)}</span> species</h2>{/if}
      <p class="title">{view.title}</p>
    </div>
    {#if view.pills.length}
      <ul class="pills plain" aria-label="Filters chosen">
        {#each view.pills as pl, i (pl.label)}<li>{pl.label} <a href={pl.href} aria-label="Remove {pl.label}" onclick={(e) => letGo(e, i)}>×</a></li>{/each}
        {#if view.clear}<li class="clear"><a href={view.clear}>Clear all</a></li>{/if}
      </ul>
    {/if}
    <!-- Round 407: the lens may stand under the results: that they are narrowed is said here, with the way back. -->
    {#if lens && shown !== 'all'}<p class="wide" id="bv-lens-show">{seen === 'map' ? 'The map shows every species here. Tiles and List can show yours alone.' : own ? `${fmt(items.length)} of ${fmt(view.total)}: the species you grow.` : items.length ? 'This page of results without the species you grow.' : 'You grow every species on this page of results.'} <button class="linkish" type="button" onclick={() => { lens.show = 'all'; void focusNext('.bv .count'); }}>Show all</button></p>{/if}
    {#if view.grown.asked && view.grown.state === 'none'}<p class="wide">Grown, per iNaturalist, is not counted in this build of the reference, so this view is not narrowed by it.</p>
    {:else if view.query.grown && view.grown.notCounted}<p class="wide">{fmt(view.grown.notCounted)} more {view.grown.notCounted === 1 ? 'species is' : 'species are'} not counted for Grown, and {view.grown.notCounted === 1 ? 'is' : 'are'} not among these.</p>{/if}
    {#if view.gone?.length}<p class="wide" id="bv-gone">{view.gone.length === 1 ? `The region ${view.gone[0]} this address names is` : `The regions ${view.gone.slice(0, -1).join(', ')} and ${view.gone.at(-1)} this address names are`} not in the reference. The view is shown without {view.gone.length === 1 ? 'it' : 'them'}.</p>{/if}
    {#each view.wide as w (w.href)}<p class="wide">{w.label} are not counted here: <a href={w.href}>see them there</a>.</p>{/each}

    <!-- What a reader does with a list in hand: here from 700 px, and under the results on a phone (round 416), so the first plants
         stand on its first screen. One of the two is drawn, by width; the other is out of the page for every reader. -->
    {#snippet acts(foot: boolean)}
      <PinButton state={pinState} {foot} />
      {@render actions?.()}
      <a href={view.shareHref} onclick={share}>{copied ? 'Link copied' : 'Share link'}</a>
      <a href={view.csv} download>Download CSV</a>
      <a class="srcs" href={view.sources} download>Its columns and sources</a>
    {/snippet}
    <div class="tools plain">
      <nav class="views wide-only" aria-label="View">
        <a href={view.views.tiles} onclick={(e) => keepLook(e, 'tiles')} aria-current={seen === 'tiles' ? 'page' : undefined}>Tiles</a>
        <a href={view.views.list} onclick={(e) => keepLook(e, 'list')} aria-current={seen === 'list' ? 'page' : undefined}>List</a>
        <a href={view.views.map} aria-current={seen === 'map' ? 'page' : undefined}>Map</a>
      </nav>
      {#if seen !== 'map' && !own}
        {#snippet orders()}{#if view.sorts.grownc}{' '}<a class="hit" href={view.sorts.grownc} aria-current={view.query.sort === 'grownc' ? 'true' : undefined}>most grown, habitat climate first</a>{/if}{#if view.sorts.grown}{' '}<a class="hit" href={view.sorts.grown} aria-current={view.query.sort === 'grown' ? 'true' : undefined}>most grown</a>{/if}{' '}<a class="hit" href={view.sorts.az} aria-current={view.query.sort === 'az' || (!view.sorts.grown && (view.query.sort === 'grown' || view.query.sort === 'grownc')) ? 'true' : undefined}>A–Z</a>{#if view.sorts.night}{' '}<a class="hit" href={view.sorts.night} aria-current={view.query.sort === 'night' ? 'true' : undefined}>coldest month's nights, coldest first</a>{/if}{#if view.sorts.low}{' '}<a class="hit" href={view.sorts.low} aria-current={view.query.sort === 'low' ? 'true' : undefined}>record low, coldest first</a>{/if}{#if !view.sorts.grown}{' '}<span>(most grown is not counted in this build)</span>{/if}{/snippet}
        <span class="sort linkrow wide-sort"><span>Order:</span>{@render orders()}</span>
        <!-- Round 332 (r260b-region 1, after round 319's fixture index): under 900 px the order's links, each 44 px tall,
             took three lines and put a region's first plant below the first screen; there the order is one line that opens. -->
        <details class="sortd"><summary>Order: <b>{orderNow}</b></summary><span class="sort-in linkrow">{@render orders()}</span></details>
      {/if}
      <span class="acts head-acts">{@render acts(false)}</span>
    </div>

    <!-- Round 404: in the order by the record low, where each is read, and which follow the others. -->
    {#if view.query.sort === 'low' && view.sorts.low && view.total > view.sortUnplaced && seen !== 'map' && !own}<p class="wide" id="bv-low-order">{lowOrderWords(view.regions, view.query.only, view.lowsLast, view.total - view.sortUnplaced)}</p>{/if}
    <!-- Round 202 (77.11): in a cold order, the species with no such figure are said, not passed over (rule 2). -->
    {#if view.sortUnplaced && view.total && seen !== 'map' && !own}<p class="wide" id="bv-sort-unplaced">{fmt(view.sortUnplaced)} of these {view.sortUnplaced === 1 ? 'has' : 'have'} no {view.query.sort === 'night' ? "figure for the coldest month's nights" : 'record low'} in the index and {view.sortUnplaced === 1 ? 'follows' : 'follow'}, A to Z.</p>{/if}
    <!-- Round 202 (77.1): a way to jump within a long ordered list. -->
    {#if view.jumps.length && seen !== 'map' && !own}<nav class="jumps plain" aria-label="Jump to">Jump to: {#each view.jumps as j, i (j.href + j.label)}{#if i}{' '}{/if}<a href={j.href} aria-current={j.on ? 'true' : undefined}>{j.label}</a>{/each}</nav>{/if}

    {#snippet since()}{#if pinState.panel}<PinSince from={pinState.panel.from} added={pinState.panel.added} removed={pinState.panel.removed} onclose={() => (pinState.panel = null)} />{/if}{/snippet}
    {#if !pinState.panel?.foot}{@render since()}{/if}
    <!-- Round 433: what the first of a tile's two figures is, once over them; the wide list's columns have their heads. -->
    {#if seen !== 'map' && items.some((it) => it.night != null)}<p class="first" class:rows={seen === 'list'} id="bv-first">{FIRST_FIGURE}</p>{/if}
    {#snippet cold(it: (typeof items)[number], cls: string)}{@const c = rowCold(it, words)}{#if c.short}<span class={cls}><span aria-hidden="true">{c.short}</span><span class="sr">{c.whole.join(', ')}</span></span>{/if}{/snippet}

    {#if !view.total}
      <div class="nothing" role="status">
        <p class="lead">No species are all of these.</p>
        {#if view.fixes.length}
          <p>Loosen one:</p>
          <ul class="fixes plain">{#each view.fixes as f (f.href)}<li><a href={f.href}>{f.label}</a> <span class="n">{fmt(f.n ?? 0)}</span></li>{/each}</ul>
        {/if}
      </div>
    {:else if seen === 'map' && view.map}
      <ResultsMap map={view.map} total={view.total} />
    {:else if seen === 'list'}
      <!-- Round 256 (the UX hand-off's 93.4): at 1280 px the table ran 36 px past its column, every number column's header
           held to one line; the headers wrap now, each "?" kept with its header's last word. Not in a scroller: the head is
           sticky to the page, and inside an overflow box it stuck to the box and covered the first row. -->
      <div class="listwrap">
      <table class="list">
        <thead><tr>
          <th scope="col">Species</th><th scope="col">Family</th>
          <th scope="col">Native <span class="nw">to <Tip label="About Native to" text={`${RANGE_SOURCE} "Only here": native to the regions ticked and nowhere else.`} /></span></th>
          <th scope="col">Habitat <span class="nw">climate <Tip label="About Habitat climate" text={CLIMATE_SOURCE} /></span></th>
          <th scope="col" class="num">Record <span class="nw">low <Tip label="About Record low" text={view.lows ? LOW_SOURCE : 'This build of the index has no record lows. Each species page gives its own, with its source.'} /></span></th>
          <th scope="col" class="num">Coldest month's nights, <span class="nw">average <Tip label="About Coldest month's nights" text={NIGHT_SOURCE} /></span></th><!-- round 202 -->
          <th scope="col" class="num">Rain a year</th><th scope="col">Season</th><!-- round 200 -->
          <th scope="col" class="num"><span class="nw">Grown <Tip label="About Grown" text={`${GROWN_SOURCE} "Not counted" where the species list does not count the species.`} /></span></th>
          {#if mine}<th scope="col">Yours</th>{/if}
        </tr></thead>
        <tbody>
          {#each items as it (it.slug)}
            <tr class:yours={mine?.has(it.slug)}>
              <th scope="row"><a href="/species/{it.slug}"><SpeciesName name={it.name} /></a>{#if it.common}<span class="com">{it.common}</span>{/if}<span class="cmp"><CompareButton slug={it.slug} name={it.name} small /></span><span class="run"><span class="about">{rowAbout(it)}</span>{@render cold(it, 'figs')}<span class="figs">{rowRun(it, { ...words, rain: (mm) => rainOf(mm, units.current), fmt, yours: !!mine?.has(it.slug) }).at(-1)}</span></span></th><!-- round 250: compare from browse; round 256 (95): the phone's row, its cells said in two lines (.run) -->
              <td data-label="Family">{it.family ?? ''}</td>
              <td data-label="Native to">{it.where}{#if it.only}<span class="only"> · only here</span>{/if}</td>
              <td data-label="Habitat climate" class:mut={!it.climateKnown} title={climateTitle(it.climate)}>{it.climateCell}</td>
              <td data-label="Record low" class="num" class:mut={!view.lows || it.low == null}>{!view.lows ? 'not in this index' : it.low == null ? (!it.climateKnown ? it.climateCell : it.night != null ? NO_LOW : 'not in the index') : `${lowWords(it.low)}${lowTail(it.rec, it.sea)}${readIn(it.lowIn)}`}</td>
              <td data-label="Coldest month's nights, average" class="num" class:mut={it.night == null}>{it.night === undefined ? 'not in this index' : it.night === null ? (it.climateKnown ? 'not in the index' : it.climateCell) : lowWords(it.night)}</td>
              <td data-label="Rain a year" class="num" class:mut={it.rain == null}>{it.rain === undefined ? 'not in this index' : it.rain === null ? (it.climateKnown ? 'not in the index' : it.climateCell) : `${rainOf(it.rain, units.current)}${rainTail(it.wet)}`}</td>
              <td data-label="Season" class:mut={!it.yr}>{it.yr === undefined ? 'not in this index' : it.yr === null ? (it.climateKnown ? 'not in the index' : it.climateCell) : SEASON_HEAD[it.yr]}</td>
              <td data-label="Grown" class="num">{it.grown === null ? 'not counted' : fmt(it.grown)}</td>
              {#if mine}<td data-label="Yours">{mine.has(it.slug) ? 'you grow this' : ''}</td>{/if}
            </tr>
          {/each}
        </tbody>
      </table>
      </div>
    {:else}
      <ul class="tiles plain">
        {#each items as it, i (it.slug)}
          <li class:yours={mine?.has(it.slug)}>
            <a href="/species/{it.slug}">
              {#if it.thumb}<img src={imgUrl(photoAt(it.thumb, 'small'))} width="240" height="240" alt="" loading={i < 4 ? 'eager' : 'lazy'} />{:else}<span class="noph">{view.photosRead ? 'no open photograph on file' : 'photograph not read'}</span>{/if}
              <span class="nm"><SpeciesName name={it.name} /></span>
              {#if it.common}<span class="com">{it.common}</span>{/if}
              <span class="meta">{it.where}{#if it.only}{' · only here'}{/if}</span>
              <!-- Round 433: "climate known" stood over the very figures; it is said where a tile has none, and every other state as before. -->
              {#if !(it.climateKnown && (it.night ?? it.low ?? it.rain) != null)}<span class="meta" title={climateTitle(it.climate)}>{it.climate}</span>{/if}
              <!-- Round 425: the same cold figure on every tile, the record low always beside it (round 433: on one line). -->
              {@render cold(it, 'meta cold')}
              {#if it.rain != null || it.yr || it.grown}<span class="meta">{[it.rain != null ? `${rainOf(it.rain, units.current)} of rain a year${rainTail(it.wet)}` : '', it.yr ? SEASON_HEAD[it.yr].charAt(0).toLowerCase() + SEASON_HEAD[it.yr].slice(1) : '', it.grown ? `${fmt(it.grown)} grown` : ''].filter(Boolean).join(' · ')}</span>{/if}
              {#if mine?.has(it.slug)}<span class="you">You grow this</span>{/if}
            </a>
            {#if it.credit}<span class="cred">{it.credit}</span>{/if}
          </li>
        {/each}
      </ul>
    {/if}

    <span class="acts foot-acts plain">{@render acts(true)}</span>
    {#if pinState.panel?.foot}{@render since()}{/if}
    {#if view.total && seen !== 'map'}
      <nav class="pager plain" aria-label="Pages of results">
        {#if own}<span>{fmt(items.length)} of {fmt(view.total)} · yours</span>{:else}
        <span>{fmt(view.pages.from)}–{fmt(view.pages.to)} of {fmt(view.total)}</span>
        {#if view.pages.prev}<a href={view.pages.prev} rel="prev">Previous {48}</a>{/if}
        {#if view.pages.next}<a href={view.pages.next} rel="next">Next {Math.min(48, view.total - view.pages.to)}</a>{/if}{/if}
      </nav>
    {/if}
    {#if listReadLine(LIST_SOURCES, view.read)}<p class="foot" id="read-line">{listReadLine(LIST_SOURCES, view.read)}</p>{/if}
    <p class="foot">Grown: {GROWN_WORDS}; "not counted" where the species list does not count it. {RANGE_SOURCE} {GROWN_SOURCE} {CLIMATE_SOURCE} {view.lows ? LOW_SOURCE : 'Record low: not in this index.'}{view.sorts.night ? ` ${NIGHT_SOURCE}` : ''}{view.rail.habitat.some((h) => h.key === 'group' && !h.absent) ? ` ${GROUP_SOURCE}` : ''}{view.rail.habitat.some((h) => h.key === 'life' && !h.absent) ? ` ${LIFE_SOURCE}` : ''}{view.built ? ` Counts ${view.built}.` : ''} The CSV has every result, not only this page's.</p>
  </div>
</div>

<style>
  .bv { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 32px; align-items: start; margin-top: 16px; font-variant-numeric: tabular-nums lining-nums; }
  .phonebar { display: none; }
  .views.pv { display: none; }
  .sec { margin: 18px 0 4px; font-size: var(--fs-head); font-weight: 600; color: var(--mut, var(--ink3)); }
  .rail section:first-child .sec { margin-top: 0; }
  /* Round 202: each habitat or kind filter under its group's head, as mock 11 draws it. */
  .sub { margin: 10px 0 2px; font-size: var(--fs-small, 0.875rem); font-weight: 600; color: var(--ink); }
  .group .habfilter:first-of-type .sub { margin-top: 4px; }
  .jumps { margin: 6px 0 10px; font-size: var(--fs-small, 0.875rem); line-height: 2; }
  .jumps a { display: inline-block; min-width: 24px; padding: 0 4px; text-align: center; }
  .jumps a[aria-current] { font-weight: 600; text-decoration: none; color: var(--ink); }
  .rail { font-size: var(--fs-ui); }
  .choices { list-style: none; margin: 0; padding: 0; }
  .choices li { display: flex; align-items: center; border-top: 1px solid var(--rule2, var(--rule)); }
  .choices label { flex: 1; display: flex; align-items: center; gap: 8px; min-height: 32px; cursor: pointer; min-width: 0; }
  .choices label.off { color: var(--mut, var(--ink3)); cursor: default; }
  .lab { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .n { color: var(--mut, var(--ink3)); font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; }
  .into { padding: 4px 8px; min-width: 24px; text-align: center; }
  .line, .countries, .more, .note { margin: 4px 0; font-size: var(--fs-head); color: var(--ink2); }
  .note { color: var(--mut, var(--ink3)); }
  .modes { border: 0; margin: 8px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 14px; }
  .modes legend { font-size: var(--fs-head); color: var(--mut, var(--ink3)); padding: 0; }
  .modes label { display: flex; align-items: center; gap: 6px; min-height: 32px; }
  .show { margin-top: 12px; }
  .showall { width: 100%; }
  .leftout { margin: 0 0 8px; }
  .head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; border-bottom: 1px solid var(--ink); padding-bottom: 6px; }
  .count { margin: 0; font-size: 1.625rem; font-weight: 400; line-height: 1.2; }
  .title { margin: 0; color: var(--ink2); }
  .pills { list-style: none; display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 0; padding: 0; font-size: var(--fs-head); }
  .pills li { border: 1px solid var(--edge, var(--field-edge)); border-radius: 999px; padding: 1px 2px 1px 8px; display: flex; align-items: center; gap: 2px; }
  .pills li a { padding: 0 6px; }
  .pills li.clear { border: 0; }
  #bv-lens-show button { scroll-margin-top: 64px; } /* clear of the phone's own bar, reached from the lens below */
  .wide { margin: 10px 0 0; font-size: var(--fs-ui); color: var(--ink2); }
  .first { margin: 0 0 8px; font-size: var(--fs-sm); color: var(--ink2); }
  @media (min-width: 900px) { .first.rows { display: none; } }
  @media screen and (min-width: 900px) and (min-height: 500px) {
    .main { align-self: stretch; --held: var(--count-h, 46px); }
    .head { position: sticky; top: var(--bar-h, 0px); z-index: 4; background: var(--bg); padding-top: 6px; margin-top: -6px; }
  }
  .tools { display: flex; flex-wrap: wrap; gap: 6px 18px; align-items: center; margin: 12px 0; font-size: var(--fs-ui); }
  .views { display: flex; border: 1px solid var(--edge, var(--field-edge)); border-radius: var(--r-ctl); overflow: hidden; }
  .views a { padding: 3px 12px; }
  .views a[aria-current] { background: var(--ink); color: var(--bg); }
  /* Round 241 (REVIEW-2's 88, axe link-in-text-block): the order's links stand in a line of words, so they are underlined as
     running text's are; the current one is not a link to follow, ink and bold. The "Whole country:" line is no longer plain for
     the same reason. */
  /* Round 332: the order as one line that opens, under 900 px (below); drawn as the site's other one-line folds are
     (theme.css, details.why): the arrow drawn and not said, turned when open. */
  .sortd { display: none; }
  .sortd > summary { list-style: none; display: inline-flex; align-items: center; gap: 6px; }
  .sortd > summary::-webkit-details-marker { display: none; }
  .sortd > summary::before { content: '›'; content: '›' / ''; display: inline-block; transition: transform 0.15s; }
  .sortd[open] > summary::before { transform: rotate(90deg); }
  .sortd > summary b { font-weight: 600; color: var(--ink); }
  :is(.sort, .sort-in) a { text-decoration: underline; text-decoration-color: currentColor; text-decoration-thickness: 1px; text-underline-offset: 2px; }
  :is(.sort, .sort-in) a[aria-current] { font-weight: 600; color: var(--ink); text-decoration: none; }
  .acts { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-left: auto; }
  .foot-acts, .cnt .of { display: none; }
  .tiles { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 170px), 1fr)); gap: 18px 16px; }
  .tiles li { min-width: 0; }
  .tiles a { display: flex; flex-direction: column; gap: 1px; color: inherit; text-decoration: none; }
  /* Round 190 (the review hand-off's 76.22): a hover underlines the tile's name only; the site's hover on a .plain list
     underlined every line of the tile. The name's line comes in over 120 ms. */
  .tiles a:hover, .tiles a:focus-visible { text-decoration: none; }
  .tiles a .nm { text-decoration: underline; text-decoration-color: transparent; text-underline-offset: 2px; transition: text-decoration-color 120ms ease; }
  .tiles a:hover .nm, .tiles a:focus-visible .nm { text-decoration-color: currentColor; }
  .you { font-size: var(--fs-sm); font-weight: 600; color: var(--link, var(--accent)); }
  .tiles li.yours img, .tiles li.yours .noph { outline: 2px solid var(--link, var(--accent)); outline-offset: -2px; }
  .list tr.yours th { box-shadow: inset 3px 0 0 var(--link, var(--accent)); padding-left: 6px; }
  .into, .pills a, .views a, .line a, .more a, .fixes a { text-decoration: none; }
  .into:hover, .pills a:hover, .line a:hover, .more a:hover, .fixes a:hover { text-decoration: underline; }
  .tiles img, .noph { display: block; width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; border-radius: var(--r-card); /* round 163: the species page's photograph's corner */ background: var(--rule2, var(--rule)); }
  .noph { display: flex; align-items: center; justify-content: center; text-align: center; padding: 8px; box-sizing: border-box; font-size: var(--fs-sm); color: var(--mut, var(--ink3)); background: none; border: 1px solid var(--rule); }
  .nm { margin-top: 6px; font-size: var(--fs-base); }
  .com, .meta, .cred { font-size: var(--fs-head); color: var(--ink2); overflow-wrap: anywhere; }
  .meta { color: var(--mut, var(--ink3)); }
  .cred { display: block; font-size: var(--fs-sm); color: var(--mut, var(--ink3)); margin-top: 2px; }
  .list { width: 100%; border-collapse: collapse; font-size: var(--fs-ui); }
  .list thead th { position: sticky; top: calc(var(--bar-h, 0px) + var(--held, 0px)); background: var(--bg); text-align: left; font-size: var(--fs-sm); font-weight: 500; color: var(--mut, var(--ink3)); border-bottom: 1px solid var(--ink); padding: 6px 8px 6px 0; }
  .list td, .list tbody th { border-bottom: 1px solid var(--rule2, var(--rule)); padding: 7px 8px 7px 0; vertical-align: top; text-align: left; font-weight: 400; }
  .list .com { display: block; }
  .list .run { display: none; } /* the phone's lines; the cells say it here */
  .list .cmp { display: block; margin-top: 4px; } /* round 250: Compare under the name */
  @media (pointer: coarse) { .list .cmp { margin-top: 12px; } } /* its tap area (.linkish, 44 px) clear of the name above */
  .list .num { text-align: right; }
  /* Round 256: a header wraps, its "?" with its last word; a figure keeps its unit by its no-break space (round 246). */
  .list .nw { white-space: nowrap; }
  .list tbody th { min-width: 10.5rem; } /* a two-word name on one line at 1280 px */
  .list .mut, .list .only { color: var(--mut, var(--ink3)); }
  .pager { display: flex; flex-wrap: wrap; gap: 6px 18px; margin: 16px 0 0; font-size: var(--fs-ui); color: var(--ink2); }
  .nothing { border-top: 1px solid var(--rule); padding: 16px 0; }
  .nothing .lead { margin: 0 0 6px; font-size: 1.0625rem; }
  .fixes { list-style: none; margin: 0; padding: 0; }
  .fixes li { border-top: 1px solid var(--rule2, var(--rule)); padding: 7px 0; display: flex; gap: 10px; }
  .foot { margin: 22px 0 0; padding-top: 10px; border-top: 1px solid var(--rule); font-size: var(--fs-sm); color: var(--mut, var(--ink3)); }
  .sci, .bv :global(.sciname) { font-family: var(--serif); }
  /* Round 409 (Design's reply 23): on a phone the bar right above says the same count, and the page's own heading the rest: the
     heading is kept for a screen reader and for the focus "Show all" gives it. On paper the bar is not printed, so it shows. */
  @media screen and (max-width: 899px) { .head.said { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; } }
  @media (max-width: 899px) {
    .bv { grid-template-columns: minmax(0, 1fr); gap: 0; margin-top: 8px; }
    .phonebar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; position: sticky; top: var(--bar-h, 0px); z-index: 5; background: var(--bg); padding: 6px 0; border-bottom: 1px solid var(--rule); }
    /* The count and the view's switch held at the top as the results scroll (C9); the switch is in the bar, not the tools. */
    .views.pv { display: flex; }
    .views.wide-only { display: none; }
    .sort.wide-sort { display: none; }
    .sortd { display: block; flex-basis: 100%; }
    .sortd > summary { min-height: 44px; }
    .views.pv a { min-height: 44px; display: inline-flex; align-items: center; }
    .filters { min-height: 44px; padding: 0 14px; border: 1px solid var(--edge, var(--field-edge)); border-radius: var(--r-ctl); background: var(--field, var(--bg)); color: var(--ink); font: inherit; }
    .rail { display: none; padding: 8px 0 16px; border-bottom: 1px solid var(--ink); }
    .rail.open, :global(html:not([data-ready])) .rail:target { display: block; }
    a.filters { display: inline-flex; align-items: center; text-decoration: none; }
    /* A tip's 44 px target is centred on its "?" (Tip.svelte), and the last "?" of a line sits at the rail's right edge:
       its target reached 391.4 px on a 390 px phone, so the open sheet made the page a pixel wider than the screen.
       Chromium widened its viewport to match; Safari's engine scrolled sideways (round eighty-seven, the owner's predeploy:
       r87b 4). Clipped across, not down, so a target keeps its height and a tip's words, which open leftwards inside the
       rail, are whole. */
    .rail { overflow-x: clip; }
    .rail.insheet { padding: 0 0 8px; border-bottom: 0; }
    .choices label, .modes label { min-height: 44px; }
    .into { min-width: 44px; min-height: 44px; display: flex; align-items: center; justify-content: center; }
    .acts { margin-left: 0; }
    .tools a, .pager a { min-height: 44px; display: inline-flex; align-items: center; }
    .views a { min-height: 40px; }
    .tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 12px; }
    .list thead { display: none; }
    .list, .list tbody, .list tr, .list tbody th { display: block; }
    .list tr { border-bottom: 1px solid var(--rule); padding: 6px 0; }
    .list tbody th { border: 0; padding: 0; min-width: 0; }
    /* Round 256 (the UX hand-off's 95, board 16): three lines a species, not nine labelled ones: the name with Compare at
       its right, a 44 px button; the English name, family and range; the figures as one run with their words (row-run.ts).
       The cells are the table's from 900 px. */
    .list td { display: none; }
    .list tbody th { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 8px; }
    .list tbody th > a { grid-column: 1; }
    .list .com { display: none; }
    .list .cmp { grid-column: 2; grid-row: 1; margin: 0; }
    .list .cmp :global(.cmpsm), .list .cmp :global(button) { display: inline-flex; align-items: center; min-height: 44px; min-width: 44px; padding: 0 4px; }
    .list .run { display: block; grid-column: 1 / -1; font-size: var(--fs-sm); line-height: 1.4; }
    .list .run .about { display: block; color: var(--mut, var(--ink3)); }
    .list .run .figs { display: block; }
  }
  @media (max-width: 699px) {
    .phonebar { flex-wrap: nowrap; gap: 6px 10px; }
    .cnt { flex: 1; min-width: 0; text-align: center; line-height: 1.2; }
    .cnt.long .sp { display: none; }
    .cnt .of { display: inline; white-space: nowrap; }
    .filters { flex: none; padding: 0 10px; white-space: nowrap; }
    .views.pv { flex: none; }
    .views.pv a { padding: 3px 10px; }
    .head-acts { display: none; }
    .tools { margin: 2px 0 6px; } /* the order's line alone, 44 px tall */
    .foot-acts { display: flex; margin: 14px 0 0; font-size: var(--fs-ui); }
    .foot-acts a { min-height: 44px; display: inline-flex; align-items: center; }
    .foot-acts .srcs { flex-basis: 100%; }
  }
  @media print { .phonebar, .rail, .tools, .foot-acts, .pager { display: none; } .bv { display: block; } }
</style>
