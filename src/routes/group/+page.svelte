<script lang="ts">
  import { OG_ALT } from '$lib/ui/ref/head';
  import Crumbs from '$lib/browse/Crumbs.svelte';
  import { GROUP_SOURCE, GROUP_WHAT } from '$lib/browse/sources';
  let { data } = $props();
  const fmt = (n: number) => n.toLocaleString('en-GB');
  const desc = "The plant groups of Cultifolio's reference, each with its species: the groups growers sort plants into. None says what a plant needs.";
</script>

<svelte:head>
  <title>Plant groups · Cultifolio</title>
  <meta name="description" content={desc} />
  <link rel="canonical" href="https://cultifolio.com/group" />
  <meta property="og:image" content="https://cultifolio.com/og.png" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content={OG_ALT} />
  <meta property="og:title" content="Plant groups · Cultifolio" />
  <meta property="og:description" content={desc} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Cultifolio" />
  <meta property="og:url" content="https://cultifolio.com/group" />
</svelte:head>

<Crumbs parts={[{ label: 'Reference', href: '/' }, { label: "Plant groups" }]} />
<h1 class="h1">Plant groups</h1>
<p class="lead" id="group-what">{GROUP_WHAT}</p>
{#if data.held}
  <p class="lead">{data.groups.length} groups; {fmt(data.none)} of the {fmt(data.total)} species are in none.</p>
{:else}
  <p class="lead" id="groups-not-held">This build of the index holds no plant groups, so no group is counted here; each species page names its own.</p>
{/if}
<table class="fl">
  <thead><tr><th scope="col">Group</th><th scope="col" class="num">Species here</th></tr></thead>
  <tbody>
    {#each data.groups as g (g.slug)}
      <tr><th scope="row"><a href="/group/{g.slug}">{g.title}</a></th><td class="num" data-label="Species here">{data.held ? fmt(g.n) : 'not in this index'}</td></tr>
    {/each}
  </tbody>
</table>
<p class="foot">{GROUP_SOURCE} <a href="/about/how#archetypes">How the groups are taken</a>.</p>

<style>
  .h1 { margin: 10px 0 0; font-size: 2rem; font-weight: 400; }
  .lead { color: var(--ink2); margin: 8px 0 12px; }
  .fl { width: 100%; max-width: 560px; border-collapse: collapse; font-size: var(--fs-base); font-variant-numeric: tabular-nums lining-nums; }
  .fl thead th { text-align: left; font-size: var(--fs-sm); font-weight: 500; color: var(--mut, var(--ink3)); border-bottom: 1px solid var(--ink); padding: 6px 8px 6px 0; }
  .fl td, .fl tbody th { border-bottom: 1px solid var(--rule2, var(--rule)); padding: 6px 8px 6px 0; text-align: left; font-weight: 400; }
  .fl .num { text-align: right; }
  .foot { font-size: var(--fs-sm); color: var(--mut, var(--ink3)); margin-top: 16px; }
  @media (max-width: 899px) { .fl tbody th a { display: inline-flex; min-height: 44px; align-items: center; } }
</style>
