<script lang="ts">
  import { OG_ALT } from '$lib/ui/ref/head';
  import Crumbs from '$lib/browse/Crumbs.svelte';
  import { REGIONS_CITED_PAGE } from '$lib/browse/words';
  import { RANGE_SOURCE } from '$lib/browse/sources';
  import WhereLive from '$lib/browse/WhereLive.svelte';
  let { data } = $props();
  const fmt = (n: number) => n.toLocaleString('en-GB');
  const regionN = $derived(Object.fromEntries(data.continents.flatMap((a) => [[a.code, a.n], ...a.regions.flatMap((b) => [[b.code, b.n], ...b.parts.map((c) => [c.code, c.n])])])) as Record<string, number>);
  const desc = $derived(`The plants of ${fmt(data.total)} species pages by where they are native, in TDWG's regions: ${data.continents.length} continents, their regions and ${data.level3} botanical countries, with each count from Kew's World Checklist.`);
</script>

<svelte:head>
  <title>Plants by region · Cultifolio</title>
  <meta name="description" content={desc} />
  {#if data.asked}<meta name="robots" content="noindex, nofollow" />{/if}
  <link rel="canonical" href="https://cultifolio.com/region" />
  <meta property="og:image" content="https://cultifolio.com/og.png" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content={OG_ALT} />
  <meta property="og:title" content="Plants by region · Cultifolio" />
  <meta property="og:description" content={desc} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Cultifolio" />
  <meta property="og:url" content="https://cultifolio.com/region" />
</svelte:head>

<Crumbs parts={[{ label: 'Reference', href: '/' }, { label: 'Regions' }]} />
<h1 class="h1">Plants by region</h1>
<!-- Round 415: the reader's own place first; the by-country list this page had at its foot is the list under the box. -->
<WhereLive regions={regionN} countryN={data.countryN} countries={data.countries} asked={data.asked} found={data.found} near={data.near} />
<p class="lead">Where each species is native, by Kew's World Checklist, in the regions of TDWG's scheme: continents, their regions, and the {fmt(data.level3)} "botanical countries" Kew gives ranges in. A species counts in every region it is native to.</p>

<div class="cols">
  {#each data.continents as l1 (l1.code)}
    <section class="l1" aria-labelledby="c-{l1.code}">
      <h2 id="c-{l1.code}" class="sec"><a class="plain" href="/region/{l1.slug}">{l1.label}</a> <span class="n">{fmt(l1.n)}</span></h2>
      {#each l1.regions as l2 (l2.code)}
        <h3 class="l2"><a href="/region/{l2.slug}">{l2.label}</a> <span class="n">{fmt(l2.n)}</span></h3>
        <ul class="l3 plain">
          {#each l2.parts as l3 (l3.code)}<li><a href="/region/{l3.slug}">{l3.label}</a> <span class="n">{l3.n ? fmt(l3.n) : 'none here'}</span></li>{/each}
        </ul>
      {/each}
    </section>
  {/each}
</div>

<p class="foot">{#if data.unplaced}{fmt(data.unplaced)} {data.unplaced === 1 ? 'species has' : 'species have'} no native region TDWG names in the reference, and {data.unplaced === 1 ? 'is' : 'are'} in no region's count.{' '}{/if}{RANGE_SOURCE} {REGIONS_CITED_PAGE}{data.built ? ` Counts ${data.built}.` : ''}</p>

<style>
  .h1 { margin: 10px 0 0; font-size: 2rem; font-weight: 400; line-height: 1.2; }
  .lead { max-width: 70ch; color: var(--ink2); margin: 8px 0 18px; padding-bottom: 14px; border-bottom: 1px solid var(--ink); }
  .cols { columns: 3 280px; column-gap: 40px; }
  .l1 { break-inside: avoid-column; margin-bottom: 18px; }
  .sec { margin: 0 0 6px; } /* round 163: the site's section title (theme.css), not a label in capitals */
  .sec a { color: inherit; }
  .l2 { margin: 10px 0 2px; font-size: var(--fs-base); font-weight: 600; border-top: 1px solid var(--rule); padding-top: 6px; }
  .l3 { list-style: none; margin: 0; padding: 0; font-size: var(--fs-ui); }
  .l3 li { padding: 3px 0; border-top: 1px solid var(--rule2, var(--rule)); display: flex; gap: 8px; }
  .l3 li a { flex: 1; min-width: 0; }
  .n { color: var(--mut, var(--ink3)); font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; }
  .foot { font-size: var(--fs-head); color: var(--mut, var(--ink3)); max-width: 80ch; }
  .foot { margin-top: 24px; padding-top: 10px; border-top: 1px solid var(--rule); }
  @media (max-width: 899px) { .l3 li a { min-height: 44px; display: flex; align-items: center; } .h1 { font-size: 1.75rem; } }
  /* Round 186 (the review hand-off's 71.11): on any touch screen every region's link is a 44 px row, the headings' too. */
  @media (max-width: 899px), (pointer: coarse) { .l3 li { align-items: center; } }
  @media (pointer: coarse) { .l3 li a { min-height: 44px; display: flex; align-items: center; } .l2 a, .sec a { display: inline-flex; align-items: center; min-height: 44px; } }
</style>
