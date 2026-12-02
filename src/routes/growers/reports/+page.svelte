<script lang="ts">
  /** Every grower's report, newest first (round 141; GROWERS round 37), or one species' reports. */
  import PageHead from '$lib/ui/PageHead.svelte';
  import ReportCard from '$lib/growers/ReportCard.svelte';
  import SortLinks from '$lib/growers/SortLinks.svelte';
  import { temp } from '$core/units';
  import type { Report } from '$lib/growers/report';
  let { data } = $props();
  const t = (c: number) => temp(c, data.units, 1);
  const name = $derived(data.cards?.[0] ? (data.cards[0].report as Report).species.name : null);
</script>

<svelte:head><title>{data.species && name ? `Reports on ${name}` : "Growers' reports"} · Cultifolio</title></svelte:head>
<PageHead title={data.species && name ? `Growers' reports on ${name}` : data.genus ? `Growers' reports on ${data.genus}` : "Growers' reports"} sub="Each is one grower's, signed and dated." />
<p class="small"><a href="/growers">How this works ›</a></p>
{#if data.cards?.length}<SortLinks current={data.sort} params={{ species: data.species, genus: data.genus }} />{/if}
{#if data.cards === null}
  <p class="empty">The reports could not be read just now.</p>
{:else if !data.cards.length}
  <p class="empty" id="reports-none">No reports yet.</p>
{:else}
  {#each data.cards as c (c.rid)}
    <ReportCard report={c.report as Report} grower={c.grower} photo={c.photo} posted={c.posted} updated={c.updated} rid={c.rid} helpful={c.helpful} temp={t} headingLevel={2} tally={data.tallies[c.grower.id] ?? null} />
  {/each}
{/if}
