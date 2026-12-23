<script lang="ts">
  /**
   * "Set it beside where you grow" (round 359; the first-visit rework): the reader's own figure beside this habitat's, on
   * the species page, in place of the compare row of rounds 265 to 272. Four choices; one with nothing saved opens the
   * "Where you grow" sheet at its kind, and what is saved is answered here, in the same box. The words are `$core/beside`'s,
   * which a plant's own page reads too.
   *
   * Nothing below it moves (r359 e2e 1 and 2) but at the reader's own first answer: on a device that has one, the answer's
   * room is kept from the first paint, whatever is read from the device or saved after. Every sentence the box can hold is laid, unseen, in the answer's own cell (`.gh`, drawn by CSS
   * from an attribute, so it is not in the page's words), at this page's figures and the longest name the box prints
   * (NAME_MAX); a longer name is said as its kind. The links' cell is held the same way.
   *
   * With no script each choice is a link to Cultivation, where the comparisons are listed.
   */
  import { onMount } from 'svelte';
  import type { Units } from '$core/units';
  import { besideHabitat, coldBeside, lightBeside, lampBeside, outdoorsBeside, BESIDE_CLOSING, type BesideYours } from '$core/beside';
  import { dayLengths } from '$climate/day-length';
  import type { SiteMonth } from '$climate/site-climate';
  import { site as siteStore } from '$lib/ui/site.svelte';
  import { collection } from '$lib/db/open';
  import type { Accession } from '$lib/db/types';
  import { readSetting, writeSetting } from '$lib/ui/stored';
  import { readSpaces, viewOf, holdingOf, spaceFor, readSite, openWhere, whereBus, besideSaved, showOnCharts, type SpaceIn, type WhereView } from './lens-bus.svelte';

  let { climate, units, slug, plants = [], growing = 0, plantsHref }: {
    climate: { months: ReadonlyArray<{ tmin: number; dli?: number }>; at: { lat: number }; extremes?: { lows?: { t: ReadonlyArray<number | null> } | null } | null };
    units: Units;
    slug: string;
    /** The reader's plants of this species, and how many are growing, once the collection has opened. */
    plants?: Accession[];
    growing?: number;
    plantsHref: string;
  } = $props();

  const KINDS: ReadonlyArray<{ k: WhereView; label: string }> = [{ k: 'outdoors', label: 'Outdoors' }, { k: 'greenhouse', label: 'Greenhouse' }, { k: 'windowsill', label: 'Windowsill' }, { k: 'lights', label: 'Under lights' }];
  const INTRO = 'Each asks one or two figures. The answer appears here, and stays on this device unless you turn on sync.';
  const READING = 'Reading your location’s climate…', SEA = 'Your location’s cell has no land climate in the grid (it counts as sea), so nothing is compared.', UNREACHED = 'Your location’s climate was not reached just now, so nothing is compared.';
  const NAME_MAX = 24;

  const habitat = $derived(besideHabitat(climate));
  const days = $derived(dayLengths(climate.at.lat));

  let mounted = $state(false);
  let picked = $state<WhereView | null>(null);
  let pickedSpace = $state<string | null>(null);
  let last = $state<string | null>(null);
  let light = $state(false);
  onMount(() => { siteStore.load(); last = readSetting('cultifolio.lensView', 'device'); mounted = true; });

  // What the sheet saved or picked for this box, shown here.
  let seen = besideSaved.n;
  $effect(() => {
    if (besideSaved.n === seen) return;
    seen = besideSaved.n;
    if (besideSaved.view) show(besideSaved.view, besideSaved.spaceId);
  });
  /** The view is kept as the year's "Compare with" keeps it, so the two open on the same one next time. */
  function show(v: WhereView, id: string | null = null) { picked = v; pickedSpace = id; light = false; writeSetting('cultifolio.lensView', 'device', v); }

  // The reader's spaces that hold a figure their view compares.
  const holds = (v: WhereView, c: BesideYours) => (v === 'greenhouse' ? c.floorC != null : v === 'windowsill' ? c.floorC != null || c.ppfd != null : v === 'lights' ? c.lightHours != null : false);
  const usable = $derived.by(() => {
    const out: Array<SpaceIn & { v: WhereView }> = [];
    if (mounted) for (const x of readSpaces()) { const v = viewOf(x) as WhereView | null; if (v && holds(v, x.c)) out.push({ ...x, v }); }
    return out;
  });
  const holding = $derived(collection?.ready ? holdingOf(plants.filter((a) => a.status === 'growing')) : new Set<string>());
  const has = (v: WhereView) => (v === 'outdoors' ? mounted && !!siteStore.current : usable.some((x) => x.v === v));
  /** Shown: what the reader chose here; else the space their plant of this species is in; else the view used last; else the first held. */
  const view = $derived.by<WhereView | null>(() => {
    if (picked && has(picked)) return picked;
    const kept = usable.find((x) => holding.has(x.l.id));
    if (kept) return kept.v;
    const l = KINDS.find((k) => k.k === last)?.k;
    if (l && has(l)) return l;
    return (['windowsill', 'greenhouse', 'lights', 'outdoors'] as const).find(has) ?? null;
  });
  // The box has had an answer to show on this device: its room is kept from the first paint on the pages after this one.
  $effect(() => { if (view) { writeSetting('cultifolio.beside', 'device', '1'); document.documentElement.dataset.beside = '1'; } });
  const fits = $derived(usable.filter((x) => x.v === view));
  const here = $derived(fits.find((x) => x.l.id === pickedSpace) ?? spaceFor(fits, holding));

  // Outdoors: the location's months, read once a page with Growing it and the year.
  let site = $state<SiteMonth[] | 'sea' | 'unreached' | null>(null);
  let tries = $state(0);
  $effect(() => {
    void tries;
    const c = siteStore.current;
    site = null;
    if (view !== 'outdoors' || !c) return;
    let gone = false;
    void readSite(c).then((r) => { if (!gone) site = r; });
    return () => { gone = true; };
  });

  const nameOf = (x: SpaceIn & { v: WhereView }) => (x.l.name.trim().length <= NAME_MAX ? x.l.name : x.l.type === 'windowsill' || x.l.type === 'greenhouse' ? x.l.type : x.l.type === 'coldframe' ? 'cold frame' : 'space');
  const answer = $derived.by<{ cold: string | null; light: string | null } | null>(() => {
    if (view === 'outdoors') return { cold: site == null ? READING : site === 'sea' ? SEA : site === 'unreached' ? UNREACHED : (outdoorsBeside({ coldMonthC: Math.min(...site.map((m) => m.tmin)), habitat, units })?.text ?? null), light: null };
    if (!here) return null;
    const name = nameOf(here), yours = here.c, lamp = here.v === 'lights';
    return { cold: coldBeside({ name, yours, habitat, units })?.text ?? null, light: (lamp && yours.ppfd == null && yours.lightHours != null ? lampBeside(yours.lightHours, days) : lightBeside({ name, yours, habitat, lamp }))?.text ?? null };
  });
  const both = $derived(!!answer?.cold && !!answer?.light);
  /** One sentence at a time: the temperature first (a lamp's light first), the other a press away. */
  const lightFirst = $derived(here?.v === 'lights');
  const onLight = $derived(both ? light !== lightFirst : !!answer?.light);
  const text = $derived(onLight ? answer?.light : answer?.cold);

  // The room kept: every sentence at its longest, with this page's own figures.
  const LONG: BesideYours = { floorC: -28.8, ppfd: 1288, lightHours: 12.5 };
  const LONG_NAME = 'Upstairs bathroom window';
  const room = $derived([
    INTRO, UNREACHED + ' Try again',
    coldBeside({ name: LONG_NAME, yours: LONG, habitat, units })?.text,
    coldBeside({ name: LONG_NAME, yours: { ...LONG, floorC: habitat.yearLowC }, habitat, units })?.text,
    coldBeside({ name: LONG_NAME, yours: { ...LONG, floorRoom: true }, habitat, units })?.text,
    lightBeside({ name: LONG_NAME, yours: LONG, habitat })?.text,
    lightBeside({ name: LONG_NAME, yours: { ...LONG, lightHours: null }, habitat })?.text,
    lampBeside(12.5, days)?.text,
    outdoorsBeside({ coldMonthC: -28.8, habitat, units })?.text
  ].filter((t): t is string => !!t));

  const coldLink = $derived(habitat.yearLowC != null ? 'All three cold figures' : 'How cold it gets');
  const mine = $derived(growing ? `You grow ${growing === 1 ? 'one' : growing} of these ›` : '');
  const editHref = $derived(here ? `/places/${here.l.id}?edit=1&back=${encodeURIComponent(`/species/${slug}#set-beside`)}` : null);

  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  /** The sheet, asked for as soon as its host is on the page (Growing it's panels, loaded after the page is drawn); without it, Cultivation, as with no script. */
  async function ask(k: WhereView | null) {
    for (let t = 0; !whereBus.host && t < 4000; t += 50) await wait(50);
    if (!openWhere(k, true)) location.hash = '#s-cultivation';
  }
  /** A choice: its comparison where the reader has one; the sheet at that kind where not; the sheet's list where it is already shown. */
  async function press(k: WhereView) {
    for (let t = 0; !collection?.ready && t < 2000; t += 50) await wait(50);
    if (view === k) await ask(null);
    else if (has(k)) show(k);
    else await ask(k);
  }
  function charts() {
    if (!view) return;
    const fold = document.querySelector<HTMLDetailsElement>('details[data-fold="s-climate"]');
    if (fold && !fold.open) fold.open = true;
    showOnCharts(view, here?.l.id ?? null);
  }
</script>

<section class="beside" id="set-beside" aria-labelledby="set-beside-h">
  <h2 id="set-beside-h">Set it beside where you grow</h2>
  <div class="kinds">
    {#each KINDS as c (c.k)}
      <a href="#s-cultivation" class="kind" data-kind={c.k} class:on={view === c.k} role={mounted ? 'button' : undefined} aria-pressed={mounted ? view === c.k : undefined}
        onclick={(e) => { e.preventDefault(); void press(c.k); }} onkeydown={(e) => { if (e.key === ' ') { e.preventDefault(); void press(c.k); } }}>{c.label}</a>
    {/each}
  </div>
  <!-- One cell: what is shown, at its top, and unseen under it the longest sentence, the links and the note, so the room is
       one band at the foot (Design's reply 2). -->
  <div class="cell">
    <div class="gh" aria-hidden="true"><div class="cell">{#each room as t (t)}<span data-t={t}></span>{/each}</div><span class="gl links">{#each [coldLink, 'See it month by month', 'Change', 'Show its temperature', 'You grow 10 of these ›'] as t (t)}<span data-t={t}></span>{/each}</span><span class="close0" data-t={BESIDE_CLOSING}></span></div>
    <div>
    <p class="ans" id="set-beside-answer" role="status">{#if text}{text}{#if text === UNREACHED}{' '}<button type="button" class="linkish" onclick={() => tries++}>Try again</button>{/if}{:else}{INTRO}{/if}</p>
    <span class="gl links shown">
      <a href="#hardiness">{coldLink}</a>
      {#if text}
        <button type="button" class="linkish" onclick={charts}>See it month by month</button>
        {#if view === 'outdoors'}<button type="button" class="linkish" aria-label="Change your location" onclick={() => void ask('outdoors')}>Change</button>{:else if editHref}<a href={editHref} aria-label="Change its figures">Change</a>{/if}
        {#if both}<button type="button" class="linkish" onclick={() => (light = !light)}>{onLight ? 'Show its temperature' : 'Show its light'}</button>{/if}
      {/if}
      {#if mine}<a href={plantsHref} class="mine">{mine}</a>{/if}
    </span>
    <p class="close">{BESIDE_CLOSING}</p>
    </div>
  </div>
</section>

<style>
  .beside { margin: 12px 0 0; padding: 14px 16px; border: 1px solid var(--accent); border-radius: var(--r-card); background: var(--accent-soft); }
  .beside h2 { margin: 0 0 10px; font-family: var(--ui); font-size: var(--fs-lg); font-weight: 600; line-height: 1.3; letter-spacing: 0; text-transform: none; color: var(--ink); }
  .kinds { display: grid; grid-template-columns: repeat(auto-fit, minmax(136px, 1fr)); gap: 8px; }
  .kind { display: flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 10px; border: 1px solid var(--field-edge); border-radius: 10px; background: var(--card-bg); color: var(--ink); text-decoration: none; text-align: center; cursor: pointer; }
  .kind:hover { border-color: var(--ink2); }
  .kind.on { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
  /* Round 358: the room is kept on a device that has used the box (app.html marks it before the first paint, from
     the mark kept). On one that has not, the box is as tall as its two lines: the unseen sentences left a phone 150 px of blank. */
  :global(html:not([data-beside])) .gh { display: none; }
  /* One cell: what is shown, and unseen under it every sentence it could hold, so its height is the longest one's. */
  .cell { display: grid; align-items: start; margin: 10px 0 0; } .gh .cell { margin: 0; }
  .cell > * { grid-area: 1 / 1; min-width: 0; }
  .gh { visibility: hidden; pointer-events: none; }
  .gh [data-t]::before { content: attr(data-t); }
  .gh .cell, .ans { margin: 0; font-size: 1rem; line-height: 1.5; color: var(--ink); }
  .links { margin-top: 4px; font-size: var(--fs-sm); }
  .gl { display: flex; flex-wrap: wrap; align-content: flex-start; gap: 0 18px; }
  .gl > * { display: inline-flex; align-items: center; min-height: 44px; padding: 0; font: inherit; line-height: 1.4; white-space: nowrap; }
  .shown a { text-decoration: underline; text-underline-offset: 2px; }
  .close, .close0 { display: block; margin: 2px 0 0; font-size: var(--fs-sm); color: var(--ink2); }
  @media print { .beside { display: none; } }
</style>
