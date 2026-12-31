<script lang="ts">
  /** The plants native to a region recorded in flower there in a month (round 451); the words are `$lib/browse/flowering-page`'s. No area finer than the region is here or in the page's data. */
  import { OG_ALT } from '$lib/ui/ref/head';
  import Crumbs from '$lib/browse/Crumbs.svelte';
  import { FLOWER_ORDER, flowerWide, MONTH_NAMES, monthSlug } from '$lib/browse/flowering-page';
  let { data } = $props();
  const fmt = (n: number) => n.toLocaleString('en-GB');
  const FIRST = 60;
  let all = $state(false);
  $effect(() => { void data.month; void data.slug; all = false; });
  const shown = $derived(all ? data.rows : data.rows.slice(0, FIRST));
</script>

<svelte:head>
  <title>{data.head} · Cultifolio</title>
  <meta name="description" content="Plants native to {data.region} that were recorded in flower there in {MONTH_NAMES[data.month]}, from research-grade observations on iNaturalist." />
  <!-- As a region's own page does (rounds 169 and 254): a view with a query is no page of its own to a crawler. The region's address, which opens on this month, is. -->
  {#if data.given}<meta name="robots" content="noindex, nofollow" />{/if}
  <link rel="canonical" href="https://cultifolio.com/flowering/{data.slug}" />
  <meta property="og:image" content="https://cultifolio.com/og.png" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content={OG_ALT} />
  <meta property="og:title" content="{data.head} · Cultifolio" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Cultifolio" />
  <meta property="og:url" content="https://cultifolio.com/flowering/{data.slug}" />
</svelte:head>

<Crumbs parts={[{ label: 'Reference', href: '/' }, { label: 'Native plants in flower', href: '/flowering' }, { label: data.region }]} />
<h1 class="h1">{data.head}</h1>
{#if data.nameFor}<p class="note" id="kews-name">{data.region}, Kew’s name for {data.nameFor}</p>{/if}
{#if data.takesIn}<p class="note" id="kews-takes-in">{data.region}, which for Kew takes in {data.takesIn}</p>{/if}
{#if data.read}
  <nav class="months" aria-label="Month">{#each MONTH_NAMES as m, i (m)}<a href="/flowering/{data.slug}?month={monthSlug(i)}" aria-current={i === data.month ? 'page' : undefined} data-sveltekit-noscroll><span>{m.slice(0, 3)}<span class="sr">{m.slice(3)}</span></span> <span class="n">{fmt(data.counts[i])}</span></a>{/each}</nav>
  <p class="lead" id="fl-said">{data.said}</p>
  {#if data.rows.length}
    <p class="note" id="fl-order">{FLOWER_ORDER}</p>
    <table class="fl">
      <thead><tr><th scope="col">Plant</th><th scope="col" class="famc">Family</th><th scope="col" class="num">Observed in flower in {MONTH_NAMES[data.month]}</th></tr></thead>
      <tbody>{#each shown as p (p.slug)}<tr><th scope="row"><a href="/species/{p.slug}"><i>{p.name}</i></a><span class="cn">{p.common ?? ''}{#if p.family}<span class="famn">{p.common ? ' · ' : ''}{p.family}</span>{/if}</span></th><td class="famc">{p.family ?? ''}</td><td class="num">{fmt(p.n)}</td></tr>{/each}</tbody>
    </table>
    {#if shown.length < data.rows.length}<button class="btn" type="button" id="fl-all" onclick={() => (all = true)}>Show all {fmt(data.rows.length)}</button>{/if}
    <p class="note">{flowerWide(data.region)}</p>
  {/if}
  {#if data.few}<p class="note" id="fl-few">{data.few}</p>{/if}
  <p class="note">Observations: iNaturalist, research grade, marked as in flower, through <a href="https://doi.org/{data.doi}">GBIF ({data.doi})</a>, made {data.made}. Native ranges: Kew’s World Checklist. Cone-bearing plants and ferns are left out. <a href="/region/{data.slug}">Every species here native to {data.region}</a> · <a href="/flowering">Another region</a></p>
{:else}<p class="lead" id="fl-unread">The flowering observations are not read just now.</p>{/if}

<style>
  .h1 { margin: 10px 0 0; font-size: 2rem; font-weight: 400; }
  .lead { color: var(--ink2); margin: 10px 0 12px; max-width: 70ch; }
  .months { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 4px; margin: 14px 0; max-width: 760px; }
  .months a { min-height: 44px; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 1px solid var(--rule); border-radius: 8px; text-decoration: none; font-size: var(--fs-sm); }
  .months a[aria-current] { background: var(--ink); color: var(--bg, #fff); border-color: var(--ink); }
  .months a[aria-current] .n { color: inherit; }
  .months .n { font-variant-numeric: tabular-nums lining-nums; }
  .fl { width: 100%; max-width: 760px; border-collapse: collapse; font-size: var(--fs-base); font-variant-numeric: tabular-nums lining-nums; margin-bottom: 10px; }
  .fl thead th { text-align: left; vertical-align: bottom; font-size: var(--fs-sm); font-weight: 500; color: var(--ink3); border-bottom: 1px solid var(--ink); padding: 6px 8px 6px 0; }
  .fl tbody th { text-align: left; font-weight: 400; }
  .fl tbody th, .fl td { border-bottom: 1px solid var(--rule); padding: 8px 8px 8px 0; vertical-align: baseline; }
  .fl .num { text-align: right; }
  .cn, .note, .n { font-size: var(--fs-sm); color: var(--ink3); }
  .cn { display: block; }
  .famn { display: none; }
  .note { max-width: 70ch; margin: 8px 0; }
  .btn { min-height: 44px; }
  /* On a phone the family stands under the name, beside the everyday one, and the name keeps its line (Design's reply 38). */
  @media (max-width: 700px) { .months { grid-template-columns: repeat(6, minmax(0, 1fr)); } .famc { display: none; } .famn { display: inline; } .fl thead .num { width: 34%; } }
  @media (max-width: 899px) { .fl tbody th a { display: inline-flex; min-height: 44px; align-items: flex-end; } }
</style>
