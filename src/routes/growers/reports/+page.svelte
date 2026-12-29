<script lang="ts">
  import SiteHead from '$lib/ui/SiteHead.svelte';
  /**
   * Every grower's report, newest first (round 141; GROWERS round 37), or one species' reports. Round 191 (65.19, 65.21):
   * a species whose reports could not be read is said, the list is paged at 50, and an empty list says how the first is
   * written.
   */
  import { onMount } from 'svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import ReportCard from '$lib/growers/ReportCard.svelte';
  import PlantsWithReports from '$lib/growers/PlantsWithReports.svelte';
  import SortLinks from '$lib/growers/SortLinks.svelte';
  import { REPORT_SORTS } from '$lib/growers/sort';
  import { temp } from '$core/units';
  import type { Report } from '$lib/growers/report';
  let { data } = $props();
  const t = (c: number) => temp(c, data.units, 1);
  const name = $derived(data.plant?.name ?? (data.cards?.[0] ? (data.cards[0].report as Report).species.name : null));
  /** Round 442: the plant by its everyday name with its botanical one, as the rows that lead here say it. */
  const titled = $derived(data.species && name ? (data.plant?.common ? `${data.plant.common}, ${name}` : name) : null);
  // Open where it is short, and where a link led to it (/growers, "All 14 ›").
  let led = $state(false);
  onMount(() => { led = location.hash === '#reports-plants'; });
  const plantsOpen = $derived(led || (!!data.plants && data.plants !== 'unread' && data.plants.rows.length <= 6 && data.page === 1));
  const pageHref = (n: number) => {
    const q = new URLSearchParams();
    if (data.species) q.set('species', data.species);
    if (data.genus) q.set('genus', data.genus);
    if (data.sort !== data.usual) q.set('sort', data.sort);
    if (n > 1) q.set('page', String(n));
    const s = q.toString();
    return s ? `?${s}` : '?';
  };
</script>

<SiteHead title={titled ? `Reports on ${titled}` : "Growers' reports"} path="/growers/reports" description="Reports from growers on the plants they grow, each signed and dated with its basis. What a grower says is the grower's, never merged into the habitat's figures." />
<PageHead title={titled ? `Growers' reports on ${titled}` : data.genus ? `Growers' reports on ${data.genus}` : "Growers' reports"} sub="Each is one grower's, signed and dated." />
{#if data.plant}<p class="small" id="reports-habitat"><a href="/species/{data.plant.slug}" class="hit">Where it grows wild: its page ›</a></p>{/if}
<p class="small"><a href="/growers" class="hit">How this works ›</a></p>
{#if data.cards?.length && data.plants === 'unread'}<p class="small" id="reports-plants-unread">The plants with reports could not be read just now.</p>
{:else if data.cards?.length && data.plants && data.plants !== 'unread' && data.plants.rows.length}
  <!-- Round 436: the way in by plant, folded where it is long, so the reports stay in reach. -->
  <details id="reports-plants" open={plantsOpen}>
    <summary><h2 class="sec">Plants with reports · {data.plants.all}</h2></summary>
    {#if data.plants.all > data.plants.rows.length}<p class="small muted">The {data.plants.rows.length} with the latest reports.</p>{/if}
    <PlantsWithReports plants={data.plants.rows} />
  </details>
{/if}
{#if data.cards?.length}<SortLinks current={data.sort} usual={data.usual} sorts={REPORT_SORTS} params={{ species: data.species, genus: data.genus }} />{/if}
{#if data.sort === 'record' && data.cards?.length}<p class="small muted" id="reports-order">Each grower's first report before anyone's second. Within that, a grower's own record first, then reports with their words, then the longest held, then the newest. Where a plant was lost, the newest such report is among the three on the species page.</p>{/if}
{#if data.cards !== null && data.unread > 0}<p class="notice small" id="reports-unread">Reports on {data.unread} species could not be read just now; they are asked again on the next visit.</p>{/if}
{#if data.cards === null}
  <p class="empty" id="reports-unread-all">The reports could not be read just now. They are asked again on the next visit.</p>
{:else if !data.cards.length}
  <div class="empty" id="reports-none"><p><b>No reports yet.</b> If you grow one of these plants, a report from your own plant's record takes a few minutes, and a loss is worth as much as a success.</p><p class="small">To write the first, open one of <a href="/plants">your plants</a> and choose Write a grower's report, or <a href="/growers#growers-write" id="reports-from-memory">write from memory</a>.</p></div>
{:else}
  {#if data.pages > 1}<p class="small muted" id="reports-page">Page {data.page} of {data.pages}{data.total != null ? `, ${data.total} reports in all` : ''}.</p>{/if}
  {#each data.cards as c (c.rid)}
    <ReportCard report={c.report as Report} grower={c.grower} photo={c.photo} posted={c.posted} updated={c.updated} rid={c.rid} helpful={c.helpful} temp={t} headingLevel={2} tally={data.tallies[c.grower.id] ?? null} />
  {/each}
  {#if data.pages > 1}<nav class="pager small" aria-label="Pages">{#if data.page > 1}<a href={pageHref(data.page - 1)} rel="prev">‹ Previous</a>{/if}{#if data.page < data.pages}<a href={pageHref(data.page + 1)} rel="next" class="hit">Next ›</a>{/if}</nav>{/if}
{/if}

<style>
  .pager { display: flex; gap: 18px; margin: 14px 0; }
  summary { cursor: pointer; }
  summary h2 { display: inline; }
  .pager a { display: inline-flex; align-items: center; min-height: var(--tap); }
</style>
