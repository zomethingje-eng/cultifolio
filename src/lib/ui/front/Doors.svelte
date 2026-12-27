<script lang="ts">
  /**
   * Round 360 (Design's screens 01 and 02): what a reader can do here, nine doors in three groups. From 900 px each door
   * carries a small picture made of the site's own figures and its whole line; on a phone each is a row with a shorter
   * line, which drops detail and never a word that keeps it true (the reviewer's reply 75). Every count is the index's.
   */
  import { rangeText, spanOf, within } from '$core/alike-words';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import YearChart from './YearChart.svelte';
  import { temp, rain, deltaT } from '$core/units';
  import { units } from '$lib/ui/units.svelte';
  import { pairHref, type PairSide } from '$lib/ui/front-pair';
  import { lowTail } from '$core/low-note';
  import { rainTail } from '$core/rain-note';
  import { FIGURE_SOURCES } from '$lib/browse/rain-words';
  import type { Preview } from '$lib/ui/front-plants';
  import type { Today } from '$lib/server/todays-plant';

  let { today, total, withClimate, nights, regions, families, groups, pair, example }: {
    today: Today | null; total: number; withClimate: number; nights: number; regions: number | null; families: number | null;
    groups: ReadonlyArray<{ label: string; n: number }>; pair: [PairSide, PairSide] | null; example: Preview | null;
  } = $props();
  const n = (x: number) => x.toLocaleString('en-US');
  /**
   * "Look up a plant" puts the cursor in the page's search box (round 396; the outside review's C 15: it opened the day's
   * plant). Without scripts it is a link to the box.
   */
  function lookUp(e: MouseEvent) {
    const box = document.getElementById('search');
    if (!box || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    box.scrollIntoView({ block: 'center' });
    box.focus({ preventScroll: true });
  }
  const u = $derived(units.current);
  const t = (c: number) => temp(c, u, 1).replace(/^-/, '−');
  const at = $derived(today ? `/species/${today.slug}` : '/browse');
  const years = $derived(nights === 44 ? 'Forty-four' : String(nights));
  /** The third door's example: a windowsill whose coldest night is 13 °C, beside today's plant's average coldest night. */
  const SILL = 13;
  const gap = $derived(today ? SILL - today.meanLowC : 0);
  const sill = $derived(Math.abs(gap) < 0.05 ? 'the same as' : `${deltaT(Math.abs(gap), u, 1)} ${gap > 0 ? 'warmer' : 'colder'} than`);
  /** Round 374: the sentence's own rule (`$core/beside`): within what its typical places read, neither warmer nor colder is said. */
  const inside = $derived.by(() => { const s = today && within(today.alike, SILL, u, today.meanLowC) ? spanOf(today.alike, today.meanLowC) : null; return s ? `is within what ${s.most ? 'most of ' : ''}its typical places read, ${rangeText(s.lo, s.hi, u, 1)}` : null; });
  const batch = $derived(example?.rows.find((r) => / sown, /.test(r.what)) ?? null);
  const plant = $derived(example?.rows.find((r) => r !== batch) ?? null);
</script>

{#snippet figsrc()}<span class="m fs">{FIGURE_SOURCES}</span>{/snippet}
{#snippet door(title: string, long: string, short: string)}
  <span class="dt">{title}</span>
  <span class="long">{long}</span><span class="short">{short}</span>
{/snippet}

<section class="does" id="front-do" aria-labelledby="front-do-h">
  <h2 class="sechead dh" id="front-do-h">What you can do here</h2>
  <div class="grp">
    <div class="gh"><h3>I have a plant</h3><p>See where it comes from, then set that beside the place you keep it.</p></div>
    <div class="ds">
      <a class="d" id="front-look-up" href="#search" onclick={lookUp}>
        <span class="pic" aria-hidden="true">{#if today}<span class="sci"><SpeciesName name={today.name} /></span>{#if today.common}<span class="m">{today.common}</span>{/if}<span>{t(today.low.c)} coldest night on record{today.low.note ? `, ${today.low.note}` : ''} · {rain(today.rainMm, u)} of rain a year{rainTail(today.rainHigh)}</span>{@render figsrc()}{/if}</span>
        {@render door('Look up a plant', 'Its wild habitat in six figures: cold, heat, rain, light, humidity and elevation. Each shows its source.', 'Six habitat figures, each with its source.')}
      </a>
      <a class="d" href="{at}{today ? '#s-climate' : ''}">
        <span class="pic" aria-hidden="true">{#if today}<YearChart months={today.months} small />{/if}</span>
        {@render door('See its year', `Twelve months of days, nights, rain, light, humidity and wind. ${years} years of coldest nights, for most.`, `Twelve months of climate and, for most, ${nights} years of coldest nights.`)}
      </a>
      <a class="d hot" href="{at}{today ? '#s-cultivation' : ''}">
        <span class="pic" aria-hidden="true">{#if today}<span class="m">Example</span><span>A windowsill whose coldest night is {t(SILL)}{#if inside}{' '}{inside}.{:else}: {sill} the average coldest night of the year where it grows wild ({t(today.meanLowC)}).{/if}</span>{/if}</span>
        {@render door('Set it beside where you grow', "Your town's own climate, month by month, or a figure from your greenhouse, windowsill or lamp, beside the plant's habitat.", "Your town's climate, or a figure from your greenhouse, windowsill or lamp.")}
      </a>
    </div>
  </div>
  <div class="grp">
    <div class="gh"><h3>I am choosing a plant</h3><p>Find plants by the place they come from, or by a habitat like yours. Or start with what is <a href="/region#where" id="front-native">native where you live</a>.</p></div>
    <div class="ds">
      <a class="d" href="/browse">
        <span class="pic" aria-hidden="true">{#each groups.slice(0, 3) as g (g.label)}<span class="row"><span>{g.label}</span><span>{n(g.n)}</span></span>{/each}</span>
        {@render door('Find plants by place or habitat', `Filter ${n(total)} species by record low, rain, season or region. ${regions != null && families != null ? `${n(regions)} regions, ${n(families)} families, a map, a spreadsheet.` : 'A map, a spreadsheet.'}`, 'What is native where you live, or by cold, rain or region.')}
      </a>
      <a class="d" id="front-pair-compare" href={pair ? pairHref(pair[0].slug, pair[1].slug) : '/compare'}>
        <span class="pic two" aria-hidden="true">{#if pair}{#each pair as p (p.slug)}<span><span class="sci"><SpeciesName name={p.name} /></span><span>{p.coldRecord != null ? `${t(p.coldRecord)} record low${lowTail(null, p.seaLand != null)}` : ''}</span><span>{rain(p.rainMm, u)} of rain a year{rainTail(p.rainHigh)}</span></span>{/each}{@render figsrc()}{/if}</span>
        {@render door('Compare plants', `Two or three habitats row by row, and the six closest climates among ${n(withClimate)} species.`, `Habitats row by row. The closest climates among ${n(withClimate)}.`)}
      </a>
      <a class="d" href={at}>
        <span class="pic" aria-hidden="true">{#if today}<span class="m">Example</span><span class="sci"><SpeciesName name={today.name} /></span><span class="ok">On your wanted list ✓</span>{/if}</span>
        {@render door('Keep a wanted list', 'One tap on any plant. The list stays on your device unless you turn on sync, with each plant beside its habitat.', 'One tap on any plant. On your device unless you turn on sync.')}
      </a>
    </div>
  </div>
  <div class="grp">
    <div class="gh"><h3>I keep a collection</h3><p>A private record on your own device unless you turn on sync, with each plant beside its habitat.</p></div>
    <div class="ds" data-sveltekit-preload-data="off">
      <a class="d" href="/plants">
        <span class="pic" aria-hidden="true">{#if plant && example}<span class="m">Example</span><span>{plant.name}</span><span class="m">{plant.what}</span><span>{example.plants} plants in {example.spaces} spaces</span>{/if}</span>
        {@render door('Keep your own record', 'Plants, spaces, a watering log, photographs and measurements. Import a list or walk the shelf with a camera.', 'Plants, spaces, a watering log, photographs.')}
      </a>
      <a class="d" href="/today">
        <span class="pic" aria-hidden="true"><span>What needs a look, space by space</span><span class="m">Frost watch: set a town to see the coming nights</span></span>
        {@render door('Today and frost watch', 'What needs a look, space by space, and the forecast lows for your town.', 'What needs a look, and the forecast lows.')}
      </a>
      <a class="d" href="/propagation">
        <span class="pic" aria-hidden="true">{#if batch}<span class="m">Example</span><span>Seed batch: {batch.what}</span>{/if}<span>Labels with a QR code</span><span class="m">Encrypted sync, key held by you</span></span>
        {@render door('Propagation, labels, backup', 'Seed and cutting batches, printable labels, backups, and sync between your phone and computer.', 'Seed batches, printable labels, backup and sync.')}
      </a>
    </div>
  </div>
</section>

<style>
  .does { padding: 24px 0 0; }
  .dh { margin: 0; color: var(--accent); }
  .grp { margin-top: 16px; }
  .gh h3 { margin: 0 0 6px; font-family: var(--serif); font-weight: 400; font-size: 1.375rem; line-height: 1.2; }
  .gh p { margin: 0; font-size: var(--fs-md); color: var(--ink2); }
  .ds { border: 1px solid var(--rule); border-radius: var(--r-card); background: var(--card-bg); overflow: hidden; }
  .d { position: relative; display: block; min-height: 60px; box-sizing: border-box; padding: 9px 34px 9px 14px; color: var(--ink); text-decoration: none; }
  .d + .d { border-top: 1px solid var(--rule2); }
  .d::after { content: '›'; position: absolute; right: 14px; top: 50%; transform: translateY(-50%); color: var(--accent); font-weight: 600; }
  .d:hover .dt { text-decoration: underline; }
  .hot { background: var(--accent-soft); }
  .dt { display: block; font-weight: 600; }
  .long, .short { font-size: var(--fs-sm); line-height: 1.4; color: var(--ink2); }
  .long, .pic { display: none; }
  @media (max-width: 899px) { .gh p { display: none; } }
  @media (min-width: 900px) {
    .grp { display: grid; grid-template-columns: 180px minmax(0, 1fr); gap: 24px; margin-top: 20px; }
    .gh h3 { font-size: 1.625rem; }
    .ds { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; border: 0; background: none; overflow: visible; }
    .d, .d + .d { border: 1px solid var(--rule); border-radius: var(--r-card); background: var(--card-bg); padding: 14px; display: flex; flex-direction: column; gap: 8px; }
    .d::after { content: none; }
    .ds .d.hot { background: var(--accent-soft); border-color: var(--accent); }
    .pic { display: flex; flex-direction: column; justify-content: center; gap: 3px; min-height: 96px; box-sizing: border-box; padding: 8px 12px; border-radius: var(--r-ctl); background: var(--sunk); font-size: var(--fs-sm); line-height: 1.35; overflow: hidden; }
    .hot .pic { background: var(--card-bg); }
    .pic .sci { font-family: var(--serif); font-size: 1rem; }
    .pic .m { color: var(--mut); }
    .pic .ok { color: var(--accent); font-weight: 600; }
    .pic .row { display: flex; justify-content: space-between; gap: 8px; }
    .pic.two { display: grid; grid-template-columns: 1fr 1fr; align-content: center; gap: 12px; }
    .pic.two > span { display: flex; flex-direction: column; gap: 3px; }
    .pic .fs { font-size: var(--fs-xs); }
    .pic.two > .fs { grid-column: 1 / -1; margin-top: -8px; }
    .dt { font-family: var(--serif); font-size: 1.125rem; line-height: 1.25; }
    .long { display: block; font-size: 0.875rem; }
    .short { display: none; }
  }
</style>
