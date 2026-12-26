<script lang="ts">
  import SiteHead from '$lib/ui/SiteHead.svelte';
  import { page } from '$app/state';
  /**
   * A grower's page (round 141; GROWERS round 37): the name, Known to the editor (`recognised` in the code) where the editor gave it, one line of where they
   * grow, five counts and only counts, their guides, then their reports, newest first. No levels, no titles earned by a
   * number: the counts say what was posted, and the mark says whom the editor knows.
   */
  import PageHead from '$lib/ui/PageHead.svelte';
  import ReportCard from '$lib/growers/ReportCard.svelte';
  import SortLinks from '$lib/growers/SortLinks.svelte';
  import { temp } from '$core/units';
  import { ageWords, settingWords } from '$lib/growers/card';
  import type { Report } from '$lib/growers/report';
  let { data } = $props();
  const t = (c: number) => temp(c, data.units, 1);
  const latest = $derived(data.g.cards[0]?.report as Report | undefined);
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const since = $derived(data.g.grower.first ? `${MON[Number(data.g.grower.first.slice(5, 7)) - 1]} ${data.g.grower.first.slice(0, 4)}` : null);
</script>

<SiteHead title={`${data.g.grower.name}, a grower`} path="/growers/{page.params.gid}" description={`${data.g.grower.name}'s reports and guides on Cultifolio, each signed and dated with its basis. A grower's words are their own.`} />
<PageHead title={data.g.grower.name} sub={[latest ? settingWords(latest.setting) : '', latest ? `${latest.hemisphere}ern hemisphere` : '', latest?.climate?.koppen ?? '', since ? `reporting since ${since}` : ''].filter(Boolean).join(' · ')} />
{#if data.g.grower.recognised}<p class="small" id="recognised"><span class="pill">Known to the editor</span> Marked by the editor on {data.g.grower.recognised}: a grower the editor knows. It is not a count, and no judgment of what a report says.</p>{/if}

<dl class="gcounts" id="grower-counts">
  <div><dt>Reports</dt><dd>{data.g.counts.reports}</dd></div>
  <div><dt>From their own records</dt><dd>{data.g.counts.fromRecord} of {data.g.counts.reports}</dd></div>
  <div><dt>Longest record</dt><dd>{data.g.counts.longest != null ? ageWords(data.g.counts.longest) : 'none from a record'}</dd></div>
  <div><dt>Loss reports</dt><dd>{data.g.counts.losses}</dd></div>
  <div><dt>Marked helpful</dt><dd id="grower-helpful">{data.tally.total.toLocaleString('en-GB')}{#if data.tally.total}<span class="sub">{' '}by {data.tally.readers.toLocaleString('en-GB')} reader{data.tally.readers === 1 ? '' : 's'}</span>{/if}</dd></div>
</dl>
<p class="faint small">These are counts of what this grower has posted, and how often readers marked it helpful, on reports and guides. A mark says a reader found it useful, not that it is right. The site does not rank growers or call anyone an expert.</p>
{#if data.g.cards.length + data.guides.length > 1}<SortLinks current={data.sort} />{/if}

{#if data.guides.length}
  <h2 class="sec" id="their-guides">Guides</h2>
  <ul>{#each data.guides as x (x.name)}<li><a href="/guides/{x.name}">{x.title}</a> <span class="faint small">· {x.written}{x.helpful ? ` · Helpful · ${x.helpful}` : ''}</span></li>{/each}</ul>
{/if}
<h2 class="sec" id="their-reports">Reports</h2>
{#each data.g.cards as c (c.rid)}
  <ReportCard report={c.report as Report} grower={c.grower} photo={c.photo} posted={c.posted} updated={c.updated} rid={c.rid} helpful={c.helpful} temp={t} />
{:else}<p class="empty">No live report.</p>{/each}

<style>
  .gcounts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(9rem, 100%), 1fr)); gap: 10px; margin: 12px 0 6px; }
  .gcounts div { border: 1px solid var(--rule); border-radius: var(--r-sm); padding: 10px 12px; }
  .gcounts dt { font-size: var(--fs-xs); text-transform: uppercase; letter-spacing: 0.05em; color: var(--ink3); }
  .gcounts dd { margin: 4px 0 0; font-size: var(--fs-md, 1.1rem); font-weight: 600; }
  .gcounts dd .sub { font-size: var(--fs-sm); font-weight: 400; color: var(--ink3); }
</style>
