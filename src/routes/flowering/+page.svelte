<script lang="ts">
  /** /flowering (round 451): which region, by a town or by the list. */
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { OG_ALT } from '$lib/ui/ref/head';
  import Crumbs from '$lib/browse/Crumbs.svelte';
  import TownSearch from '$lib/ui/TownSearch.svelte';
  import { site } from '$lib/ui/site.svelte';
  import { regionAt } from '$lib/where/region-at';
  let { data } = $props();
  const fmt = (n: number) => n.toLocaleString('en-GB');
  const DESC = 'Native plants recorded in flower, by region and month, from research-grade observations on iNaturalist.';
  const bySlug = $derived(new Map(data.continents.flatMap((a) => a.regions.map((r) => [r.code, r] as const))));
  let held = $state<string | null>(null);
  let msg = $state('');
  onMount(() => { site.load(); held = site.current ? (site.current.place ?? site.current.name ?? 'your location') : null; });
  async function open(lat: number, lon: number, short: string) {
    msg = `Finding the region ${short} is in…`;
    const at = await regionAt(lat, lon), r = at && bySlug.get(at.code);
    if (!at) { msg = `The region ${short} is in was not found just now. Choose it from the list.`; return; }
    if (!r) { msg = `No plant native to the region ${short} is in has enough records to say. Choose another from the list.`; return; }
    void goto(`/flowering/${r.slug}`);
  }
</script>

<svelte:head>
  <title>Native plants in flower · Cultifolio</title>
  <meta name="description" content={DESC} />
  <link rel="canonical" href="https://cultifolio.com/flowering" />
  <meta property="og:image" content="https://cultifolio.com/og.png" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content={OG_ALT} />
  <meta property="og:title" content="Native plants in flower · Cultifolio" />
  <meta property="og:description" content={DESC} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Cultifolio" />
  <meta property="og:url" content="https://cultifolio.com/flowering" />
</svelte:head>

<Crumbs parts={[{ label: 'Reference', href: '/' }, { label: 'Native plants in flower' }]} />
<h1 class="h1">Native plants in flower</h1>
{#if data.read}
  <p class="lead">Which plants native to a region were recorded in flower there, month by month. Regions are Kew’s: a state, a province or a country.</p>
  <TownSearch id="fl-town" onpick={(p) => void open(p.lat, p.lon, p.short)} />
  {#if held}<p class="held"><button class="btn" type="button" id="fl-held" onclick={() => void open(site.current!.lat, site.current!.lon, held!.split(',')[0])}>Use {held}</button></p>{/if}
  <p class="note" role="status" id="fl-msg">{msg}</p>
  <p class="note" id="fl-count">The number is of native plants with 10 or more flowering observations there.</p>
  {#each data.continents as a (a.label)}
    <section><h2 class="sec">{a.label}</h2>
      <ul class="plain">{#each a.regions as r (r.slug)}<li><a href="/flowering/{r.slug}"><span>{r.label}{#if 'nameFor' in r}<span class="n">, Kew’s name for {r.nameFor}</span>{/if}{#if 'takesIn' in r}<span class="n">, which for Kew takes in {r.takesIn}</span>{/if}</span></a> <span class="n">{fmt(r.enough)}</span></li>{/each}</ul></section>
  {/each}
  <p class="note">A region with no such plant is not in the list: that is too few records, not no flowers.</p>
{:else}<p class="lead" id="fl-unread">The flowering observations are not read just now.</p>{/if}

<style>
  .h1 { margin: 10px 0 0; font-size: 2rem; font-weight: 400; }
  .lead { color: var(--ink2); margin: 8px 0 12px; max-width: 66ch; }
  .sec { margin: 22px 0 6px; }
  .plain { list-style: none; margin: 0; padding: 0; columns: 3 230px; column-gap: 32px; }
  .plain li { break-inside: avoid; display: flex; align-items: center; gap: 8px; min-height: 44px; border-top: 1px solid var(--rule); }
  .plain a { flex: 1; min-height: 44px; display: flex; align-items: center; }
  .n, .note { font-size: var(--fs-sm); color: var(--ink3); }
  .note { max-width: 70ch; }
  .btn { min-height: 44px; }
  .held { margin: 12px 0 0; } /* clear of the box above it (round 457) */
</style>
