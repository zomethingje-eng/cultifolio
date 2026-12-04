<script lang="ts">
  import { OG_ALT } from '$lib/ui/ref/head';
  import { imgUrl } from '$core/img';
  import BrowseView from '$lib/browse/BrowseView.svelte';
  import Crumbs from '$lib/browse/Crumbs.svelte';
  import { photoAt } from '$dossier/photo-size';
  let { data } = $props();
  const v = $derived(data.view);
  const fmt = (n: number) => n.toLocaleString('en-GB');
  const title = $derived(`${v.title}: ${fmt(v.total)} · Cultifolio`);
  // Round 188 (73.10): "58,372 every species in the reference in …" was the view's title lower-cased into a count.
  const desc = $derived(`${v.filtered ? `${v.title}: ${fmt(v.total)} species` : `All ${fmt(v.total)} species`} in Cultifolio's plant reference. Native ranges from Kew's World Checklist, habitat climate and growers' counts, each with its source.`);
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={desc} />
  <!-- A filtered view is one of countless combinations: for readers and their links, not for search engines (C2). -->
  <!-- Round 169 (61.11): nofollow too, so a crawler that reads the page and not robots.txt does not walk on through every filter, sort and page. -->
  {#if v.filtered || v.qs}<meta name="robots" content="noindex, nofollow" />{/if}
  <link rel="canonical" href="https://cultifolio.com/browse{v.filtered ? v.qs : ''}" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={desc} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Cultifolio" />
  <meta property="og:url" content="https://cultifolio.com/browse{v.qs}" />
  {#if v.share}<meta property="og:image" content={imgUrl(photoAt(v.share.src, 'medium'))} /><meta property="og:image:alt" content={v.share.alt} />{:else}<meta property="og:image" content="https://cultifolio.com/og.png" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta property="og:image:alt" content={OG_ALT} />{/if}
</svelte:head>

<Crumbs parts={[{ label: 'Reference', href: '/' }, { label: 'Browse' }]} />
<BrowseView view={v} />
