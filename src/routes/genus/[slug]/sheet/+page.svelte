<script lang="ts">
  /**
   * The genus as one printed sheet (round 180; the review hand-off's 82.2). The heading says "in habitat" (rule 3: these
   * are the habitats' nights, not what a plant survives); each row's figures carry their sources below; the species with
   * no figure are listed by name with why (rule 2). Printing is the theme's: the site's bars are left off the paper.
   */
  import { temp, rain } from '$core/units';
  import { SEASON_HEAD } from '$core/season-key';
  import { lowTail } from '$core/low-note';
  import { rainTail } from '$core/rain-note';
  import { listReadLine, LIST_SOURCES } from '$lib/ui/ref/source-line';
  let { data } = $props();
  const u = $derived(data.units);
  const fmt = (n: number) => n.toLocaleString('en-GB');
  const total = $derived(data.rows.length + data.without.length);
  const title = $derived(`${data.genus}: the coldest night on record in each species' habitat · Cultifolio`);
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="robots" content="noindex, follow" />
  <link rel="canonical" href="https://cultifolio.com/genus/{data.slug}" />
</svelte:head>

<article class="sheet" id="genus-sheet">
  <p class="back noprint"><a href="/genus/{data.slug}">Back to <i>{data.genus}</i></a>{' · '}<button type="button" class="linkish" onclick={() => print()}>Print this sheet</button></p>
  <h1 class="q" id="sheet-h"><i>{data.genus}</i>: the coldest night on record at one typical spot in each species' habitat</h1>
  <p class="lead" id="sheet-not">A habitat's record low is the coldest night at one spot where the species grows wild. It is not what a plant in a pot survives: dryness, dormancy, the pot and the length of the cold all count, and none of them is here.</p>
  {#if data.rows.length}
    <!-- The table scrolls in its own box on a phone, not the page (round 399: it ran past the edge by 71 px at 320, and Aloe's by 98 at 390). -->
    <div class="tablewrap" role="region" aria-label="The record lows, a table" tabindex="-1">
    <table class="st">
      <thead><tr><th scope="col">Species</th><th scope="col" class="n">Record low</th><th scope="col" class="n">Records</th><th scope="col" class="n">Rain a year</th><th scope="col">Season</th></tr></thead>
      <tbody>
        {#each data.rows as r (r.slug)}
          <tr><th scope="row"><a href="/species/{r.slug}"><i>{r.name}</i></a>{#if r.common}<span class="cn"> {r.common}</span>{/if}</th><td class="n">{temp(r.low!, u, 1)}{lowTail(null, r.sea)}</td><td class="n">{r.rec == null ? 'not held' : fmt(r.rec)}</td><td class="n">{r.rain == null ? 'not held' : `${rain(r.rain, u)}${rainTail(r.wet)}`}</td><td>{r.yr ? SEASON_HEAD[r.yr] : 'not held'}</td></tr>
        {/each}
      </tbody>
    </table>
    </div>
  {/if}
  <p class="count" id="sheet-count">{fmt(data.rows.length)} of {fmt(total)} species have a record low{#if data.without.length}; {fmt(data.without.length)} have none, listed below{/if}.{#if data.last && data.last < data.rows.length}{' '}Coldest first; the last {fmt(data.last)} read warm or rest on fewer than 12 wild spots.{/if}{#if !data.lowsHeld}{' '}This build of the reference has no record lows in its table, so none is listed: not checked, not none.{/if}</p>
  {#if data.without.length}
    <h2 class="sec" id="sheet-without">No record low</h2>
    <ul class="wo">
      {#each data.without as r (r.slug)}<li><a href="/species/{r.slug}"><i>{r.name}</i></a>: {r.why}</li>{/each}
    </ul>
  {/if}
  <h2 class="sec">Sources</h2>
  <ul class="srcs" id="sheet-sources">
    <li>Record low: the lowest night in NASA POWER's daily series (1981 to 2024, public domain) at the habitat's typical spot, as each species page gives it.</li>
    <li>Wild spots: the coordinates of the GBIF occurrence records in the native range, placed to within 10&nbsp;km (30&nbsp;km where its page says so), that the habitat climate rests on (each page names its download and DOI).</li>
    <li>Rain a year and season: CHELSA V2.1, 1981 to 2010 (Karger et al., CC0), read at the same records; the season in the species page's words.</li>
    <li>Native ranges: Kew's World Checklist of Vascular Plants (Govaerts et al., CC BY 3.0).</li>
    <!-- Round 311 (the owner's ruling, C5): the sheet prints the day its figures were read, in place of the build day. -->
    {#if listReadLine(LIST_SOURCES, data.read)}<li id="read-line">{listReadLine(LIST_SOURCES, data.read)}</li>{/if}
    <li>Cultifolio, cultifolio.com/genus/{data.slug}.</li>
  </ul>
</article>

<style>
  .sheet { max-width: 860px; }
  .back { margin: 10px 0 0; font-size: var(--fs-ui); }
  h1 i, .st i, .wo i { font-family: var(--serif); }
  h1 { margin: 12px 0 6px; font-size: 1.75rem; line-height: 1.2; }
  .lead { margin: 0 0 14px; color: var(--ink2); }
  .tablewrap { overflow-x: auto; }
  .st { width: 100%; border-collapse: collapse; font-size: var(--fs-ui); }
  .st th, .st td { text-align: left; padding: 4px 8px 4px 0; border-top: 1px solid var(--rule); vertical-align: baseline; }
  .st thead th { font-weight: 600; border-top: 0; }
  .st tbody th { font-weight: 400; }
  .st .n { text-align: right; font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; }
  .cn { color: var(--ink2); }
  /* Name over everyday name on a phone, so the figures stand nearer. */
  @media (max-width: 560px) { .st tbody th { min-width: 118px; } .cn { display: block; font-size: var(--fs-sm); } .st th, .st td { padding-right: 10px; } }
  .count { margin: 10px 0 0; font-size: var(--fs-ui); color: var(--ink2); }
  .sec { margin: 18px 0 6px; }
  .wo, .srcs { margin: 0; padding-left: 18px; font-size: var(--fs-sm); color: var(--ink2); }
  @media print { .noprint { display: none; } .sheet { max-width: none; } .tablewrap { overflow: visible; } .st tr { break-inside: avoid; } }
</style>
