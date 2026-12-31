<script lang="ts">
  /**
   * A guide a grower posted, in full (round 141; GROWERS round 37): everything the card holds, the words in full, the photograph
   * with its month and caption, the credit and licence, a link to the species, "Report a problem", and "Updated" where it
   * was changed.
   */
  import PageHead from '$lib/ui/PageHead.svelte';
  import ReportCard from '$lib/growers/ReportCard.svelte';
  import ProblemForm from '$lib/growers/ProblemForm.svelte';
  import { temp } from '$core/units';
  import { cardTitle, utcDay, shareTitle, shareWords, reportText } from '$lib/growers/card';
  import { page } from '$app/state';
  import { toast } from '$lib/ui/toast.svelte';
  import type { ReportPage } from '$lib/server/growers-read';
  let { data }: { data: { r: ReportPage; page: { slug: string; name: string } | null; units: Parameters<typeof temp>[1] } } = $props();
  const t = (c: number) => temp(c, data.units, 1);
  /** Round 191 (65.28): the guide as plain text, to paste into a forum; its photograph the picture when the link is shared. */
  const absolute = (u: string) => new URL(u, page.url.origin).href;
  let copied = $state(false);
  async function copyText() {
    if (data.r.state !== 'live') return;
    const r = data.r;
    const text = reportText(r.report, { name: r.grower.name, posted: r.posted, updated: r.updated, url: absolute(`/guides/${r.rid}`), temp: t });
    try { await navigator.clipboard.writeText(text); copied = true; toast.show('Copied: the guide as text, with its credit and address.'); }
    catch { textShown = text; }
  }
  let textShown = $state<string | null>(null);
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
</script>

<!-- Round 162 (the look hand-off's 56): a live guide's sharing title is its title by rule and "a grower's guide"; its
     description the grower's own words, cut at a sentence's end near 160 characters, with their credit. A waiting,
     withdrawn or taken-down guide has none of these. -->
<svelte:head><title>{data.r.state === 'live' ? `${shareTitle(data.r.report)} · a grower's guide` : "A grower's guide"} · Cultifolio</title><meta name="robots" content={data.r.state === 'live' ? 'index' : 'noindex'} />{#if data.r.state === 'live'}<link rel="canonical" href="https://cultifolio.com/guides/{data.r.rid}" /><meta property="og:title" content="{shareTitle(data.r.report)} · a grower's guide · Cultifolio" /><meta name="description" content={shareWords(data.r.report, data.r.grower.name)} /><meta property="og:description" content={shareWords(data.r.report, data.r.grower.name)} /><meta property="og:type" content="article" />{#if data.r.photo}<meta property="og:image" content={absolute(data.r.photo)} /><meta property="og:image:alt" content="{data.r.grower.name}'s photograph of their plant" />{/if}{/if}</svelte:head>
{#if data.r.state === 'live'}
  {@const r = data.r}
  <PageHead title="A grower's guide" sub="One grower's experience, in their own conditions. The site does not test what it says." />
  {#if data.page}<p class="small"><a href="/species/{data.page.slug}#s-growers" class="hit">The species page: <i>{data.page.name}</i> ›</a></p>{/if}
  <ReportCard report={r.report} grower={r.grower} posted={r.posted} updated={r.updated} rid={r.rid} temp={t} full headingLevel={2} helpful={r.helpful} />
  {#if r.photo}
    {@const src = r.photo}<figure class="rfig"><img {src} alt="The grower's photograph of their plant{r.report.photo?.caption ? `: ${r.report.photo.caption}` : ''}" />
      <figcaption class="small muted">{r.report.photo?.caption ? `${r.report.photo.caption} · ` : ''}{r.report.photo ? `${MON[Number(r.report.photo.month.slice(5, 7)) - 1]} ${r.report.photo.month.slice(0, 4)}` : ''} · © {r.grower.name}, CC BY 4.0</figcaption></figure>
  {/if}
  <p class="small muted" id="report-credit">© {r.grower.name}, <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener">CC BY 4.0</a>: open to reuse with credit. Posted {utcDay(r.posted)}{r.updated ? `; updated ${utcDay(r.updated)}` : ''}.</p>
  <p class="small copyrow"><button class="btn" type="button" id="report-copy" onclick={copyText}>{copied ? 'Copied as text' : 'Copy as text'}</button> <span class="faint">the title, the facts, the words, the credit and the address, to paste where growers talk</span></p>
  {#if textShown}<label class="field"><span class="small">Your browser would not copy it; select it here instead.</span><textarea id="report-text" rows="10" readonly>{textShown}</textarea></label>{/if}
  <ProblemForm rid={r.rid} />
{:else}
  <PageHead title="A grower's guide" />
  <p class="empty" id="report-gone">{data.r.state === 'withdrawn' ? 'This guide was withdrawn by the grower who wrote it.' : data.r.state === 'down' ? `This guide was taken down by the editor: ${data.r.reason ?? 'a reason from the list'}.` : 'This guide is waiting to be read by the editor; only its author can see it until then.'}</p>
  {#if data.page}<p class="small"><a href="/species/{data.page.slug}#s-growers" class="hit">The species page: <i>{data.page.name}</i> ›</a></p>{/if}
{/if}

<style>
  .rfig { margin: 6px 0 14px; }
  .copyrow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
  #report-text { width: 100%; font: inherit; font-size: var(--fs-sm); }
  .rfig img { max-width: 100%; max-height: 32rem; border-radius: var(--r-card); display: block; }
</style>
