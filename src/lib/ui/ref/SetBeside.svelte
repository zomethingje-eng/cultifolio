<script lang="ts">
  /**
   * "Set it beside where you grow" (round 359; the first-visit rework): the reader's own figure beside this habitat's, on
   * the species page, in place of the compare row of rounds 265 to 272. Four choices; one with nothing saved opens the
   * "Where you grow" sheet at its kind, and what is saved is answered here, in the same box. The words are `$core/beside`'s,
   * which a plant's own page reads too.
   *
   * Nothing below it moves but at the reader's own press. Round 379 (Design's reply 14, 5): the box is as tall as its
   * answer, where every sentence it could hold kept the room of the longest (150 px of blank on a phone). The device keeps
   * which kind of sentence it last showed, with whether it held two figures and a long name (`cultifolio.beside`), and
   * app.html marks it before the first paint (html[data-beside]). That kind's sentence is laid here unseen at this page's own
   * figures and this width (`.gh`, drawn by CSS from an attribute, so it is not in the page's words) until the answer
   * stands, and then goes. A count of lines was the other way, and one page's count is another's by up to three lines out,
   * since each page's sentence holds more or less. Where the kind is another on this page the box corrects once.
   *
   * The two figures are in the page's two inks, the chart's line's and the text's, and stand as two marks on a line
   * (`beside-marks.ts`): no red or green here, since a hue reads as a verdict and the site gives none.
   *
   * With no script each choice is a link to Cultivation, where the comparisons are listed.
   */
  import { onMount } from 'svelte';
  import type { Units } from '$core/units';
  import { besideHabitat, coldBeside, lightBeside, lampBeside, outdoorsBeside, said as nameSaid, BESIDE_CLOSING, type Beside, type BesideYours } from '$core/beside';
  import { besideNames, besideParts, besidePlaces, itsMark } from './beside-marks';
  import { dayLengths } from '$climate/day-length';
  import type { SiteMonth } from '$climate/site-climate';
  import { foldSection, FOLD_SCRIPT, PHONE_QUERY } from './fold-rule';
  import { site as siteStore } from '$lib/ui/site.svelte';
  import { collection } from '$lib/db/open';
  import type { Accession } from '$lib/db/types';
  import { readSetting, writeSetting } from '$lib/ui/stored';
  import { readSpaces, viewOf, holdingOf, spaceFor, readSite, openWhere, whereBus, besideSaved, showOnCharts, type SpaceIn, type WhereView } from './lens-bus.svelte';

  let { climate, units, slug, plants = [], growing = 0, plantsHref, flora = false }: { /** Round 432: the page quotes a flora on where the plant grows. */ flora?: boolean;
    climate: { records?: number | null; planted?: boolean; months: ReadonlyArray<{ tmin: number; dli?: number }>; at: { lat: number }; extremes?: { lows?: { t: ReadonlyArray<number | null> } | null } | null };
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
  /** Round 395: outdoors, the way to the sheet, which takes the reader's own coldest night and holds the location too. */
  const ADD_COLD = 'Add your coldest night';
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
  const holds = (v: WhereView, c: BesideYours) => (v === 'greenhouse' ? c.floorC != null : v === 'windowsill' ? c.floorC != null || c.ppfd != null : v === 'lights' ? c.lightHours != null : c.floorC != null); // round 395: outdoors, a garden's own coldest night
  const usable = $derived.by(() => {
    const out: Array<SpaceIn & { v: WhereView }> = [];
    if (mounted) for (const x of readSpaces()) { const v = viewOf(x) as WhereView | null; if (v && holds(v, x.c)) out.push({ ...x, v }); }
    return out;
  });
  const holding = $derived(collection?.ready ? holdingOf(plants.filter((a) => a.status === 'growing')) : new Set<string>());
  const has = (v: WhereView) => (v === 'outdoors' && mounted && siteStore.current ? true : usable.some((x) => x.v === v));
  /** Shown: what the reader chose here; else the space their plant of this species is in; else the view used last; else the first held. */
  const view = $derived.by<WhereView | null>(() => {
    if (picked && has(picked)) return picked;
    if (!collection?.ready) return null; // round 379: one answer unasked, not the location's and then a space's
    const kept = usable.find((x) => holding.has(x.l.id));
    if (kept) return kept.v;
    const l = KINDS.find((k) => k.k === last)?.k;
    if (l && has(l)) return l;
    return (['windowsill', 'greenhouse', 'lights', 'outdoors'] as const).find(has) ?? null;
  });
  const fits = $derived(usable.filter((x) => x.v === view));
  const here = $derived(fits.find((x) => x.l.id === pickedSpace) ?? spaceFor(fits, holding));

  // Outdoors: the location's months, read once a page with Growing it and the year.
  let site = $state<SiteMonth[] | 'sea' | 'unreached' | null>(null);
  let tries = $state(0);
  $effect(() => {
    void tries;
    const c = siteStore.current;
    site = null;
    if (view !== 'outdoors' || !c || here) return;
    let gone = false;
    void readSite(c).then((r) => { if (!gone) site = r; });
    return () => { gone = true; };
  });

  const nameOf = (x: SpaceIn & { v: WhereView }) => (x.l.name.trim().length <= NAME_MAX ? x.l.name : x.l.type === 'windowsill' || x.l.type === 'greenhouse' ? x.l.type : x.l.type === 'coldframe' ? 'cold frame' : 'space');
  const answer = $derived.by<{ cold: Beside | null; light: Beside | null; say?: string } | null>(() => {
    // Round 395: the reader's own coldest night outdoors where a garden space holds one; else the location's averages.
    if (view === 'outdoors' && !here) return { cold: site == null || typeof site === 'string' ? null : outdoorsBeside({ coldMonthC: Math.min(...site.map((m) => m.tmin)), habitat, units }), light: null, say: site == null ? READING : site === 'sea' ? SEA : site === 'unreached' ? UNREACHED : undefined };
    if (!here) return null;
    const name = nameOf(here), yours = here.c, lamp = here.v === 'lights';
    return { cold: coldBeside({ name, yours, habitat, units }), light: lamp && yours.ppfd == null && yours.lightHours != null ? lampBeside(yours.lightHours, days) : lightBeside({ name, yours, habitat, lamp, flora }) };
  });
  const both = $derived(!!answer?.cold && !!answer?.light);
  /** One sentence at a time: the temperature first (a lamp's light first), the other a press away. */
  const lightFirst = $derived(here?.v === 'lights');
  const onLight = $derived(both ? light !== lightFirst : !!answer?.light);
  const said = $derived(onLight ? answer?.light : answer?.cold);
  const text = $derived(said?.text ?? answer?.say);
  const marks = $derived(said?.at ? besidePlaces(said.at) : null);
  /** Whose each mark is, under it (Design's reply 15). */
  const names = $derived(marks ? besideNames(said!.k === 'outdoors' ? 'your location' : said!.k === 'night' ? 'your room at night' : onLight && lightFirst ? 'your lamp' : `your ${nameSaid(nameOf(here!))}`, marks, itsMark(said!.k)) : null);

  /** The answer stands (or there is none to come): the unseen sentence goes. */
  const settled = $derived(mounted && !!collection?.ready && text !== READING);
  // What the next page's first paint keeps room for; while the location's climate is read, this page's.
  $effect(() => {
    if (!mounted) return;
    const root = document.documentElement.dataset;
    if (text === READING) { root.beside = 'outdoors'; return; }
    const long = said && here && text?.includes(here.l.name.trim()) && here.l.name.trim().length > 14;
    const hint = said ? `${said.at?.within ? 'within' : said.k}${both ? ' both' : ''}${long ? ' long' : ''}${names?.stack ? ' stack' : ''}` : null;
    if (hint) { root.beside = hint; if (readSetting('cultifolio.beside', 'device') !== hint) writeSetting('cultifolio.beside', 'device', hint); }
    else if (collection?.ready && !view) { delete root.beside; writeSetting('cultifolio.beside', 'device', null); }
  });

  // The unseen sentences, one a kind, at this page's figures. A name is a gap CSS fills, short or long as the hint says.
  const NAME = 'windowsill';
  const room = $derived.by(() => {
    const H = { habitat, units }, off: BesideYours = { floorC: null, ppfd: null, lightHours: null };
    const cold = (floorC: number, floorRoom = false) => coldBeside({ name: NAME, yours: { ...off, floorC, floorRoom }, ...H });
    const far = cold((habitat.yearLowC ?? 10) + 30), near = habitat.yearLowC == null ? null : cold(habitat.yearLowC), inside = !!near?.at?.within;
    const out: Array<[string, Beside | null]> = [
      [habitat.yearLowC == null ? 'year within nearest' : inside ? 'year nearest' : 'year nearest within', far],
      ['within', inside ? near : null],
      ['night', cold(12.5, true)],
      ['light', lightBeside({ name: NAME, yours: { ...off, ppfd: 296, lightHours: 8 }, habitat, flora })],
      ['reading', lightBeside({ name: NAME, yours: { ...off, ppfd: 296 }, habitat })],
      ['lamp', lampBeside(14, days)],
      ['outdoors', outdoorsBeside({ coldMonthC: 12.5, ...H })]
    ];
    return out.flatMap(([k, b]) => (b ? [{ k, line: !!b.at, t: b.text.split(NAME) }] : []));
  });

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

<!-- Round 450 (the owner, 30 December 2026): on a phone a small button that opens the box where it stands, by the sections' own
     rule: closed before the first paint, open where the reader opened it before, or an address or a link names it. Wider, the
     box as it was, its heading a heading. -->
<section class="beside" id="set-beside" aria-labelledby="set-beside-h">
  <details class="bfold" data-fold="set-beside" data-anchors="set-beside set-beside-h" open use:foldSection={'set-beside'}>
  <summary onclick={(e) => { if (!matchMedia(PHONE_QUERY).matches) e.preventDefault(); }}><h2 id="set-beside-h">Set it beside where you grow</h2></summary>
  {@html `<script>${FOLD_SCRIPT}</script>`}
  <div class="kinds">
    {#each KINDS as c (c.k)}
      <a href="#s-cultivation" class="kind" data-kind={c.k} class:on={view === c.k} role={mounted ? 'button' : undefined} aria-pressed={mounted ? view === c.k : undefined}
        onclick={(e) => { e.preventDefault(); void press(c.k); }} onkeydown={(e) => { if (e.key === ' ') { e.preventDefault(); void press(c.k); } }}>{c.label}</a>
    {/each}
  </div>
  <!-- One cell: what is shown, and until it stands, unseen under it, a sentence of its kind with its links and the note. -->
  <div class="cell">
    {#if !settled}<div class="gh" aria-hidden="true">{#each room as g (g.k)}<div data-k={g.k}><p class="ans">{#each g.t as t, i (i)}{#if i}<span class="nm"></span>{/if}<span data-t={t}></span>{/each}</p>{#if g.line}<span class="pl"></span><span class="pn"></span>{/if}</div>{/each}<span class="gl links">{#each [coldLink, 'See it month by month', 'Change'] as t (t)}<span class:ch={t === 'Change'} data-t={t}></span>{/each}<span class="ocn" data-t={ADD_COLD}></span><span class="two" data-t="Show its light"></span><span class="own" data-t="You grow one of these ›"></span></span><p class="close0" data-t={BESIDE_CLOSING}></p></div>{/if}
    <div class="said" class:wait={!settled}>
    <p class="ans" id="set-beside-answer" role="status">{#if text}{#each besideParts(text, said?.at) as s, i (i)}{#if s.k === 'flora'}<a href="#flora-brief">{s.t}</a>{:else if s.k}<b class={s.k}>{s.t}</b>{:else}{s.t}{/if}{/each}{#if text === UNREACHED}{' '}<button type="button" class="linkish" onclick={() => tries++}>Try again</button>{/if}{:else}{INTRO}{/if}</p>
    {#if marks}<span class="pl" id="set-beside-marks" role="img" aria-label={names!.said}>{#if marks.lo != null}<i class="span" style:left="{marks.lo}%" style:width="{marks.hi! - marks.lo}%"></i>{/if}<i class="its" style:left="{marks.its}%"></i><i class="yo" style:left="{marks.yours}%"></i></span><span class="pn" class:stack={names!.stack} aria-hidden="true"><span style:left="{marks.yours}%" style:transform="translateX(-{marks.yours}%)">{names!.yours}</span><span class="b" style:left="{marks.its}%" style:transform="translateX(-{marks.its}%)">{names!.its}</span></span>{/if}
    <span class="gl links shown">
      <a href="#hardiness">{coldLink}</a>
      {#if text}
        <button type="button" class="linkish" onclick={charts}>See it month by month</button>
        {#if view === 'outdoors' && !here}<button type="button" class="linkish" id="beside-add-cold" onclick={() => void ask('outdoors')}>{ADD_COLD}</button>{:else if editHref}<a href={editHref} aria-label="Change its figures">Change</a>{/if}
        {#if both}<button type="button" class="linkish" onclick={() => (light = !light)}>{onLight ? 'Show its temperature' : 'Show its light'}</button>{/if}
      {/if}
      {#if mine}<a href={plantsHref} class="mine">{mine}</a>{/if}
    </span>
    <p class="close">{BESIDE_CLOSING}</p>
    </div>
  </div>
  </details>
</section>

<style>
  .beside { margin: 12px 0 0; }
  .bfold { padding: 14px 16px; border: 1px solid var(--rule); border-radius: var(--r-card); background: var(--card-bg); }
  .bfold > summary { display: block; list-style: none; cursor: auto; }
  .bfold > summary::-webkit-details-marker { display: none; }
  @media (max-width: 700px) {
    .beside { margin-top: 6px; }
    .bfold > summary { display: inline-flex; align-items: center; gap: 0.5em; cursor: pointer; }
    .bfold[open] > summary { display: flex; justify-content: space-between; margin-bottom: 10px; }
    .bfold:not([open]) { padding: 0; border: 0; background: none; }
    .bfold:not([open]) > summary { min-height: 44px; box-sizing: border-box; padding: 0 14px; border: 1px solid var(--field-edge); border-radius: 999px; background: var(--card-bg); }
    .beside .bfold h2 { margin: 0; }
    .beside .bfold:not([open]) h2 { color: var(--accent); font-size: var(--fs-md); }
  }
  .beside h2 { margin: 0 0 10px; font-family: var(--ui); font-size: var(--fs-lg); font-weight: 600; line-height: 1.3; letter-spacing: 0; text-transform: none; color: var(--ink); }
  .kinds { display: grid; grid-template-columns: repeat(auto-fit, minmax(136px, 1fr)); gap: 8px; }
  .kind { display: flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 10px; border: 1px solid var(--field-edge); border-radius: 10px; background: var(--card-bg); color: var(--ink); text-decoration: none; text-align: center; cursor: pointer; }
  .kind:hover { border-color: var(--ink2); }
  .kind.on { background: var(--ink); border-color: var(--ink); color: var(--bg); } /* as the page's Brief and Full switch */
  .cell { display: grid; margin: 10px 0 0; }
  .cell > * { grid-area: 1 / 1; min-width: 0; }
  .ans { margin: 0; font-size: 1rem; line-height: 1.5; color: var(--ink); }
  .ans b { font-weight: 600; }
  .ans .its { color: var(--m-cold); }
  /* The two figures on one line: the habitat's a round mark in the chart's ink over its typical places' span, the reader's an upright one in the text's. */
  .pl { position: relative; display: block; height: 18px; margin: 8px 6px 2px; }
  .pl::before { content: ''; position: absolute; left: 0; right: 0; top: 8px; height: 2px; background: var(--edge); }
  .pl i { position: absolute; box-sizing: border-box; }
  .pl .span { top: 4px; height: 10px; border-radius: 5px; background: color-mix(in srgb, var(--m-cold) 30%, var(--card-bg)); }
  .pl .its { top: 3px; width: 12px; height: 12px; margin-left: -6px; border-radius: 50%; background: var(--m-cold); }
  .pl .yo { top: 0; width: 4px; height: 18px; margin-left: -2px; border-radius: 1px; background: var(--ink); box-shadow: 0 0 0 1px var(--card-bg); }
  .pn { position: relative; display: block; height: 1.3em; margin: 0 6px; font-size: var(--fs-sm); line-height: 1.3; color: var(--ink2); }
  .pn.stack, :global(html[data-beside~='stack']) .gh .pn { height: 2.6em; }
  .pn span { position: absolute; top: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pn.stack .b { top: 1.3em; }
  /* The unseen sentence: drawn only where the device says which kind it last showed, and only that kind's. */
  .gh { visibility: hidden; pointer-events: none; }
  :global(html:not([data-beside])) .gh, .gh [data-k], .gh .two, .gh .own, .gh .ocn, :global(html[data-beside~='outdoors']) .gh .ch { display: none; }
  :global(html[data-beside~='outdoors']) .gh .ocn { display: inline-flex; }
  :global(html[data-beside~='year']) .gh [data-k~='year'],
  :global(html[data-beside~='within']) .gh [data-k~='within'],
  :global(html[data-beside~='nearest']) .gh [data-k~='nearest'],
  :global(html[data-beside~='night']) .gh [data-k~='night'],
  :global(html[data-beside~='light']) .gh [data-k~='light'],
  :global(html[data-beside~='reading']) .gh [data-k~='reading'],
  :global(html[data-beside~='lamp']) .gh [data-k~='lamp'],
  :global(html[data-beside~='outdoors']) .gh [data-k~='outdoors'] { display: contents; }
  .gh [data-t]::before { content: attr(data-t); }
  .gh .nm::before { content: 'windowsill'; }
  :global(html[data-beside~='long']) .gh .nm::before { content: 'Upstairs bathroom window'; }
  :global(html[data-beside~='both']) .gh .two, :global(html[data-grows-this]) .gh .own { display: inline-flex; }
  /* The note stands at the room's foot from the first paint, where it will be under the answer; the links, which differ with the answer, come with it. */
  .said, .gh { display: flex; flex-direction: column; }
  :global(html[data-beside]) .wait .shown { visibility: hidden; }
  .links { margin-top: 4px; font-size: var(--fs-sm); }
  .gl { display: flex; flex-wrap: wrap; align-content: flex-start; gap: 0 18px; }
  .gl > * { display: inline-flex; align-items: center; min-height: 44px; padding: 0; font: inherit; line-height: 1.4; white-space: nowrap; }
  .shown a { text-decoration: underline; text-underline-offset: 2px; }
  .close, .close0 { display: block; margin: auto 0 0; padding-top: 2px; font-size: var(--fs-sm); color: var(--ink2); }
  @media print { .beside { display: none; } }
</style>
