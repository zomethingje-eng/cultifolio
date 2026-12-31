<script lang="ts">
  /**
   * Round 451 (the owner's yes, 31 December 2026): a reader with a location reads whether Kew gives the plant as native to the region they
   * are in, after the page's own list of regions and from that list alone. The region is found on the device (`region-at`); nothing is sent.
   * Not found, or at sea, says nothing.
   */
  import { regionAt } from '$lib/where/region-at';
  let { lat, lon, slugs }: { lat: number; lon: number; /** The addresses of the regions Kew gives. */ slugs: readonly string[] } = $props();
  const here = $derived(Promise.all([regionAt(lat, lon), import('$lib/browse/tdwg')]).then(([at, { regionOf }]) => (at ? (regionOf(at.code) ?? null) : null)).catch(() => null));
</script>

{#await here then r}{#if r}<span class="here" id="native-here">{slugs.includes(r.slug) ? `Native to ${r.label}, where your location is.` : `Kew does not give it as native to ${r.label}, where your location is.`}</span>{/if}{/await}

<style>.here { display: block; font-size: var(--fs-sm); color: var(--ink2); }</style>
