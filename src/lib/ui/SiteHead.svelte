<script lang="ts">
  /**
   * One document head for every public page that is not a species (round 188; the review hand-off's 73.2 and 73.10): its title,
   * description, canonical address and the preview a pasted link unfurls, with the site's own card and its size where
   * the page has no photograph of its own. Growers', guides', changes and about pages had a title and at most a
   * description; a pasted /about/how unfurled as a bare link. The title is the brand's only where the whole fits
   * (`brandTitle`).
   */
  import { OG_ALT, brandTitle } from '$lib/ui/ref/head-site';

  let { title, description, path, image = null, robots = null, type = 'website' }: {
    /** The page's own title, without " · Cultifolio". */
    title: string;
    description: string;
    /** The page's own address, from the root: "/about/how". */
    path: string;
    /** A photograph of the page's own with its words, else the site's card. */
    image?: { src: string; alt: string } | null;
    robots?: string | null;
    type?: 'website' | 'article';
  } = $props();
  const url = $derived(`https://cultifolio.com${path}`);
</script>

<svelte:head>
  <title>{brandTitle(title)}</title>
  <meta name="description" content={description} />
  {#if robots}<meta name="robots" content={robots} />{/if}
  <link rel="canonical" href={url} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:type" content={type} />
  <meta property="og:site_name" content="Cultifolio" />
  <meta property="og:url" content={url} />
  {#if image}
    <meta property="og:image" content={image.src} />
    <meta property="og:image:alt" content={image.alt} />
  {:else}
    <meta property="og:image" content="https://cultifolio.com/og.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content={OG_ALT} />
  {/if}
  <meta name="twitter:card" content="summary_large_image" />
</svelte:head>
