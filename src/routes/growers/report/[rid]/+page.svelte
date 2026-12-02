<script lang="ts">
  /**
   * A grower's report in full (round 141; GROWERS round 37): everything the card holds, the words in full, the photograph
   * with its month and caption, the credit and licence, a link to the species, "Report a problem", and "Updated" where it
   * was changed.
   */
  import PageHead from '$lib/ui/PageHead.svelte';
  import ReportCard from '$lib/growers/ReportCard.svelte';
  import ProblemForm from '$lib/growers/ProblemForm.svelte';
  import { temp } from '$core/units';
  import { cardTitle, utcDay, shareTitle, shareWords } from '$lib/growers/card';
  let { data } = $props();
  const t = (c: number) => temp(c, data.units, 1);
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
</script>

<!-- Round 162 (the look hand-off's 56): a live report's sharing title is its title by rule and "a grower's report"; its
     description the grower's own words, cut at a sentence's end near 160 characters, with their credit. A waiting,
     withdrawn or taken-down report has none of these. -->
<svelte:head><title>{data.r.state === 'live' ? `${shareTitle(data.r.report)} · a grower's report` : "A grower's report"} · Cultifolio</title><meta name="robots" content={data.r.state === 'live' ? 'index' : 'noindex'} />{#if data.r.state === 'live'}<meta property="og:title" content="{shareTitle(data.r.report)} · a grower's report · Cultifolio" /><meta name="description" content={shareWords(data.r.report, data.r.grower.name)} /><meta property="og:description" content={shareWords(data.r.report, data.r.grower.name)} /><meta property="og:type" content="article" />{/if}</svelte:head>
{#if data.r.state === 'live'}
  {@const r = data.r}
  <PageHead title={r.report.kind === 'loss' ? 'Loss report' : "Grower's report"} sub="One grower's account, in their own conditions. The site does not test what it says." />
  {#if data.page}<p class="small"><a href="/species/{data.page.slug}#s-growers">The species page: <i>{data.page.name}</i> ›</a></p>{/if}
  <ReportCard report={r.report} grower={r.grower} posted={r.posted} updated={r.updated} rid={r.rid} temp={t} full headingLevel={2} helpful={r.helpful} />
  {#if r.photo}
    {@const src = r.photo}<figure class="rfig"><img {src} alt="The grower's photograph of their plant{r.report.photo?.caption ? `: ${r.report.photo.caption}` : ''}" />
      <figcaption class="small muted">{r.report.photo?.caption ? `${r.report.photo.caption} · ` : ''}{r.report.photo ? `${MON[Number(r.report.photo.month.slice(5, 7)) - 1]} ${r.report.photo.month.slice(0, 4)}` : ''} · © {r.grower.name}, CC BY 4.0</figcaption></figure>
  {/if}
  <p class="small muted" id="report-credit">© {r.grower.name}, <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener">CC BY 4.0</a>: open to reuse with credit. Posted {utcDay(r.posted)}{r.updated ? `; updated ${utcDay(r.updated)}` : ''}.</p>
  <ProblemForm rid={r.rid} />
{:else}
  <PageHead title="A grower's report" />
  <p class="empty" id="report-gone">{data.r.state === 'withdrawn' ? 'This report was withdrawn by the grower who wrote it.' : data.r.state === 'down' ? `This report was taken down by the editor: ${data.r.reason ?? 'a reason from the list'}.` : 'This report is waiting to be read by the editor; only its author can see it until then.'}</p>
  {#if data.page}<p class="small"><a href="/species/{data.page.slug}#s-growers">The species page: <i>{data.page.name}</i> ›</a></p>{/if}
{/if}

<style>
  .rfig { margin: 6px 0 14px; }
  .rfig img { max-width: 100%; max-height: 32rem; border-radius: var(--r-sm); display: block; }
</style>
