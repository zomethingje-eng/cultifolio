<script lang="ts">
  import { OG_ALT } from '$lib/ui/ref/head';
  import { imgUrl } from '$core/img';
  import BrowseView from '$lib/browse/BrowseView.svelte';
  import Crumbs from '$lib/browse/Crumbs.svelte';
  import { photoAt } from '$dossier/photo-size';
  import { GROUP_SOURCE } from '$lib/browse/sources';
  let { data } = $props();
  const fmt = (n: number) => n.toLocaleString('en-GB');
  const f = $derived(data.figures);
  const title = $derived(f ? `${data.title}: ${fmt(f.total)} species · Cultifolio` : `${data.title} · Cultifolio`);
  const desc = $derived(f ? `The ${fmt(f.total)} species Cultifolio's plant reference counts as ${data.one}, in ${fmt(f.families)} ${f.families === 1 ? 'family' : 'families'}, ${fmt(f.climate)} with a habitat climate: each a group of growers' practice that Kew's description of the species agrees with.` : `${data.title} in Cultifolio's plant reference.`);
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={desc} />
  {#if data.view?.qs}<meta name="robots" content="noindex, nofollow" />{/if}
  <link rel="canonical" href="https://cultifolio.com/group/{data.slug}" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={desc} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Cultifolio" />
  <meta property="og:url" content="https://cultifolio.com/group/{data.slug}" />
  {#if data.view?.share}<meta property="og:image" content={imgUrl(photoAt(data.view.share.src, 'medium'))} /><meta property="og:image:alt" content={data.view.share.alt} />{:else}<meta property="og:image" content="https://cultifolio.com/og.png" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content={OG_ALT} />{/if}
</svelte:head>

<Crumbs parts={[{ label: "Care groups", href: '/group' }, { label: data.title }]} />
<header class="ehead">
  <h1 class="h1">{data.title}</h1>
  {#if f}
    <p class="sub">{fmt(f.total)} species in {fmt(f.families)} {f.families === 1 ? 'family' : 'families'} · {fmt(f.climate)} with a habitat climate · {f.grown === null ? 'grown, per iNaturalist: not counted' : `${fmt(f.grown)} grown, per iNaturalist${f.grownNotCounted ? `, ${fmt(f.grownNotCounted)} not counted` : ''}`}</p>
  {/if}
  <p class="src">{GROUP_SOURCE} The list is the site's reading of growers' practice, and the words are Kew's. Neither says what a plant needs. <a href="/about/how#archetypes">How the groups are taken</a>.</p>
</header>

{#if data.view}
  <BrowseView view={data.view} heading={false} />
{:else}
  <p class="note" id="group-not-held">This build of the index holds no care groups, so none is listed here; each species page names its own.</p>
{/if}

<style>
  .ehead { border-bottom: 1px solid var(--rule); padding-bottom: 12px; }
  .h1 { margin: 10px 0 0; font-size: 2.75rem; font-weight: 400; line-height: 1.15; }
  .sub { margin: 6px 0 0; color: var(--ink2); }
  .src { margin: 8px 0 0; font-size: var(--fs-sm); color: var(--mut, var(--ink3)); }
  .note { margin: 16px 0; color: var(--ink2); }
  @media (max-width: 899px) { .h1 { font-size: 1.875rem; } }
</style>
