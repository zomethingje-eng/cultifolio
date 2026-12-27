<script lang="ts">
  /**
   * Flowering by month (round eighty-seven, stage 2; links agent): iNaturalist's research-grade observations of wild plants
   * annotated "Flowering", counted by the month they were observed in: from GBIF's download of them since round ninety-two
   * (`$dossier/flowering-gbif`, `--fill flowering-gbif`), from iNaturalist's API before (`$dossier/flowering`). Twelve
   * cells, January first, each its count and a bar to the busiest month's; the source and the day read under them. "Not
   * asked" until a fill counts the page, "not checked" where iNaturalist did not answer, never "none" (rule 2). Under
   * twelve observations it is marked "from few records", as the habitat climate is, and shown as read. The months are the
   * calendar's, as observed: never moved to the reader's hemisphere, as the climate chart keeps the habitat's.
   *
   * Round 243 (the second review's flowering by hemisphere): from a download that holds the side of the equator, the two
   * sides are counted apart and drawn one at a time, a switch between them where both hold observations: the reader's
   * side first where the page knows it (`readerLat`), else the side with more. Hydrangea macrophylla's January was
   * Australia's and New Zealand's summer summed with Japan's winter. No month is moved.
   *
   * Round 418: `published`, a flora's own flowering time as the server drew it, straight under the counted months and above
   * the small print on how they were counted (Design's reply 28): two rows of two sources, never added.
   */
  import type { Dossier } from '$dossier/schema';
  import { floweringView, floweringCaption, floweringWhat, floweringZero, floweringMonthsWords, floweringSidesWords, floweringFew, floweringFewLine, sideName, sideWhy, oneSideWords } from './links-words';
  import Term from './Term.svelte';
  let { dossier, readerLat = null, published = '' }: { dossier: Pick<Dossier, 'ids' | 'flowering' | 'climate'> & { occurrences?: { keys?: unknown[] } }; readerLat?: number | null; published?: string } = $props();
  const v = $derived(floweringView(dossier, readerLat));
  /** The sides, where any observation has a latitude; the side the reader pressed, else the one drawn first. */
  const sides = $derived(v.state === 'read' && v.sides && (v.sides.north.total || v.sides.south.total) ? v.sides : null);
  const both = $derived(!!sides && sides.north.total > 0 && sides.south.total > 0);
  const SIDES = ['north', 'south'] as const;
  let picked = $state<'north' | 'south' | null>(null);
  const side = $derived(sides ? (both ? (picked ?? sides.first) : sides.north.total ? 'north' : 'south') : null);
  /** What the chart draws: the side shown, else the whole. */
  const shown = $derived(v.state !== 'read' ? null : sides && side ? sides[side] : { months: v.months, total: v.total, few: v.few });
</script>

<section class="flower" aria-labelledby="flowering-t" id="flowering">
  <h3 class="fh" id="flowering-t">Flowering by month{#if shown && shown.few && shown.total}<span class="sr">, </span><span class="few" id="flowering-few">from few records: {shown.total}</span>{/if}</h3>
  {#if v.state === 'not-asked'}
    <p class="small muted" id="flowering-not-asked">Not asked: {v.why}.</p>
    {@html published}
  {:else if v.state === 'not-checked'}
    <p class="small muted" id="flowering-not-checked">Not checked: iNaturalist was asked on {v.read} and did not answer ({v.why}).</p>
    {@html published}
  {:else if shown}
    {#if sides && both}
      <!-- Round 243: the two sides of the equator, one drawn at a time; the reader's first where known. -->
      <div class="seg sides" role="group" aria-label="Side of the equator">
        {#each SIDES as s (s)}<button type="button" id="flowering-{s}" class:on={side === s} aria-pressed={side === s} onclick={() => (picked = s)}>{s === 'north' ? 'North' : 'South'}<span class="sr">{' of the equator, '}</span><span class="sn">{sides[s].total.toLocaleString('en-GB')}</span></button>{/each}
      </div>
      <p class="small muted" id="flowering-first">{sideWhy(sides)}</p>
    {:else if sides}
      <p class="small muted" id="flowering-one">{oneSideWords(sides)}</p>
    {/if}
    {#if shown.total && shown.few}
      <!-- Under twelve, the months in a sentence, no chart (round 106; the first hand-off's round 4). -->
      <p class="small" id="flowering-line">{floweringFewLine(shown.months)}.</p>
    {:else if shown.total}
      <ol class="months" aria-label="Flowering observations by month, January to December{side ? `, ${sideName(side).toLowerCase()}` : ''}" data-side={side ?? undefined}>
        {#each shown.months as m (m.m)}<li><span class="n">{m.n}</span><span class="bar" aria-hidden="true"><i style="height:{Math.round(m.share * 100)}%"></i></span><span class="mo">{m.m}</span></li>{/each}
      </ol>
    {:else}
      <p class="small" id="flowering-zero">{floweringZero(v.source)}</p>
    {/if}
    {@html published}
    {#if v.source === 'gbif'}
      <p class="small muted cap" id="flowering-source" data-source="gbif">{floweringCaption(v)} <a href={v.href} rel="noopener">https://doi.org/{v.doi}</a>: {v.total.toLocaleString('en-GB')} observation{v.total === 1 ? '' : 's'}, <Term k="researchGrade">research grade</Term>{floweringWhat(v.source).slice('research grade'.length)}{#if v.total}{' '}{sides ? floweringSidesWords(sides) : floweringMonthsWords(v.south)}{/if}</p>
    {:else}
      <p class="small muted cap" id="flowering-source" data-source="api">{floweringCaption(v)}: <a href={v.href} rel="noopener">{v.total.toLocaleString('en-GB')} observation{v.total === 1 ? '' : 's'}</a>, <Term k="researchGrade">research grade</Term>{floweringWhat(v.source).slice('research grade'.length)}{#if v.total}{' '}{floweringMonthsWords(v.south)}{/if}</p>
    {/if}
    {#if shown.few && shown.total}<p class="small muted">{floweringFew(shown.total)}</p>{/if}
  {/if}
</section>

<style>
  .flower { margin: 10px 0 0; }
  .fh { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin: 0 0 6px; font-size: var(--fs-head, 0.8125rem); font-weight: 600; color: var(--mut); }
  .few { padding: 0 7px; border: 1.5px dashed var(--warm); border-radius: var(--r); color: var(--warm-ink); letter-spacing: 0.02em; text-transform: none; font-weight: 400; }
  .months { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 2px; margin: 0; padding: 0; list-style: none; max-width: 520px; border-bottom: 1px solid var(--ink); }
  .months li { display: flex; flex-direction: column; align-items: stretch; min-width: 0; text-align: center; }
  .n { font-size: var(--fs-xs); font-variant-numeric: tabular-nums lining-nums; color: var(--ink2); overflow-wrap: anywhere; }
  .bar { display: flex; align-items: flex-end; height: 48px; }
  .bar i { display: block; width: 100%; min-height: 1px; background: var(--link); }
  .mo { font-size: var(--fs-xs); color: var(--mut); padding-top: 2px; border-top: 1px solid var(--rule); }
  .cap { margin: 6px 0 0; }
  /* The site's segmented control (theme.css `.seg`, as "My months" and the units are), one side pressed. */
  .sides { margin: 0 0 4px; }
  .sides button { gap: 6px; }
  .sn { font-variant-numeric: tabular-nums lining-nums; font-weight: 400; opacity: 0.75; }
  #flowering-first { margin: 0 0 8px; }
  p { margin: 4px 0 0; }
</style>
