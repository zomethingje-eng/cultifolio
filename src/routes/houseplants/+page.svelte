<script lang="ts">
  import { OG_ALT } from '$lib/ui/ref/head';
  import Crumbs from '$lib/browse/Crumbs.svelte';
  let { data } = $props();
  const fmt = (n: number) => n.toLocaleString('en-GB');
  const desc = $derived(`The ${fmt(data.plants.length)} species of Cultifolio's reference that Wikipedia calls houseplants, each with its page: where it grows wild and the climate there.`);
</script>

<svelte:head>
  <title>Houseplants · Cultifolio</title>
  <meta name="description" content={desc} />
  <link rel="canonical" href="https://cultifolio.com/houseplants" />
  <meta property="og:image" content="https://cultifolio.com/og.png" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content={OG_ALT} />
  <meta property="og:title" content="Houseplants · Cultifolio" />
  <meta property="og:description" content={desc} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Cultifolio" />
  <meta property="og:url" content="https://cultifolio.com/houseplants" />
</svelte:head>

<Crumbs parts={[{ label: 'Reference', href: '/' }, { label: 'Houseplants' }]} />
<h1 class="h1">Houseplants</h1>
{#if data.plants.length}
  <p class="lead" id="houseplants-n">{fmt(data.plants.length)} species, those most often seen in cultivation first.</p>
  <p class="lead" id="houseplants-source">{data.source}</p>
  <table class="fl">
    <thead><tr><th scope="col">Plant</th><th scope="col">Family</th><th scope="col" class="num">Seen in cultivation</th></tr></thead>
    <tbody>
      {#each data.plants as p (p.slug)}
        <tr><th scope="row"><a href="/species/{p.slug}"><i>{p.name}</i></a>{#if p.common}<span class="cn">{p.common}</span>{/if}</th><td data-label="Family">{p.family ?? ''}</td><td class="num" data-label="Seen in cultivation">{p.grown === null ? 'not counted' : fmt(p.grown)}</td></tr>
      {/each}
    </tbody>
  </table>
  <p class="foot">{data.grownSource}</p>
{:else}
  <p class="lead" id="houseplants-none">None of the listed species is in this build of the reference.</p>
{/if}

<style>
  .h1 { margin: 10px 0 0; font-size: 2rem; font-weight: 400; }
  .lead { color: var(--ink2); margin: 8px 0 12px; max-width: 66ch; }
  .fl { width: 100%; max-width: 760px; border-collapse: collapse; font-size: var(--fs-base); font-variant-numeric: tabular-nums lining-nums; }
  .fl thead th { text-align: left; font-size: var(--fs-sm); font-weight: 500; color: var(--mut, var(--ink3)); border-bottom: 1px solid var(--ink); padding: 6px 8px 6px 0; }
  .fl tbody th { text-align: left; font-weight: 400; }
  .fl tbody th, .fl td { border-bottom: 1px solid var(--rule); padding: 8px 8px 8px 0; vertical-align: baseline; }
  .fl .num { text-align: right; }
  .cn { display: block; font-size: var(--fs-sm); color: var(--ink3); }
  .foot { margin: 12px 0 0; font-size: var(--fs-sm); color: var(--mut, var(--ink3)); max-width: 66ch; }
  @media (max-width: 899px) { .fl tbody th a { display: inline-flex; min-height: 44px; align-items: flex-end; } }
</style>
