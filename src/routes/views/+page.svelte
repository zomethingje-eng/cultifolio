<script lang="ts">
  import { OG_ALT } from '$lib/ui/ref/head';
  import Crumbs from '$lib/browse/Crumbs.svelte';
  import type { FacetKey } from '$lib/browse/habitat-filters';
  let { data } = $props();
  const fmt = (n: number) => n.toLocaleString('en-GB');
  /** What a species the filter cannot place lacks in the index, in the browse page's words. */
  const LACKS: Record<FacetKey, string> = {
    cold: 'no record low',
    night: "no coldest month's night",
    rain: 'no rain a year',
    season: 'no season',
    group: 'no plant group',
    life: "no life form of Kew's"
  };
  const desc = "Ready-made views of Cultifolio's plant reference: each a browse address, named by the rule that made it, with the species it gives today.";
</script>

<svelte:head>
  <title>Ready-made views · Cultifolio</title>
  <meta name="description" content={desc} />
  <link rel="canonical" href="https://cultifolio.com/views" />
  <meta property="og:image" content="https://cultifolio.com/og.png" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content={OG_ALT} />
  <meta property="og:title" content="Ready-made views · Cultifolio" />
  <meta property="og:description" content={desc} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Cultifolio" />
  <meta property="og:url" content="https://cultifolio.com/views" />
</svelte:head>

<Crumbs parts={[{ label: 'Reference', href: '/' }, { label: 'Ready-made views' }]} />
<h1 class="h1">Ready-made views</h1>
<p class="lead">Each is a browse address with a name. Under it are its filters, in the words the browse page heads it with. The count is what the address gives today, of the {fmt(data.total)} species.</p>
<ul class="views plain" id="ready-views">
  {#each data.views as v (v.id)}
    <li id="view-{v.id}">
      <a class="hit" href={v.href}>{v.name}</a>
      {#if v.held}
        <span class="n">{fmt(v.n)} species</span>
        <span class="rule">{v.title}</span>
        {#each v.unplaced as u (u.key)}<span class="un">Not counted: {fmt(u.n)} with {LACKS[u.key]} in the index.</span>{/each}
      {:else}
        <span class="n mut">not in this index</span>
      {/if}
    </li>
  {/each}
</ul>
<p class="random"><a class="hit" href="/random" data-sveltekit-preload-data="off" data-sveltekit-reload>A species at random ›</a> <span class="mut">any of the {data.pool ? `${fmt(data.pool)} with a photograph and a habitat climate` : fmt(data.total)}, each as likely as the next.</span></p>
<p class="foot">How the filters are read: <a href="/about/how#ready-views">the views and the random species</a>; <a href="/about/how#browse-filters">the browse page&#39;s filters</a>.</p>

<style>
  .h1 { margin: 10px 0 0; font-size: 2rem; font-weight: 400; }
  .lead { color: var(--ink2); margin: 8px 0 16px; max-width: 70ch; }
  .views { margin: 0; padding: 0; max-width: 760px; }
  .views li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; border-bottom: 1px solid var(--rule2, var(--rule)); padding: 10px 0; }
  .views a { font-size: var(--fs-md); }
  .n { font-variant-numeric: tabular-nums lining-nums; color: var(--ink2); font-size: var(--fs-sm); }
  .rule { flex-basis: 100%; font-size: var(--fs-sm); color: var(--ink2); }
  .un { flex-basis: 100%; font-size: var(--fs-sm); color: var(--mut, var(--ink3)); }
  .mut { color: var(--mut, var(--ink3)); }
  .random { margin: 18px 0 0; }
  .foot { font-size: var(--fs-sm); color: var(--mut, var(--ink3)); margin-top: 16px; }
</style>
