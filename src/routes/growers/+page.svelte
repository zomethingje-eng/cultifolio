<script lang="ts">
  import SiteHead from '$lib/ui/SiteHead.svelte';
  /**
   * Growers (round 141; GROWERS round 37): how growers' reports and guides work, in brief, and every grower who has a live
   * report, by their latest report. Never ordered by a count, and nobody ranked: a grower's page counts what they posted.
   */
  import PageHead from '$lib/ui/PageHead.svelte';
  import { utcDay } from '$lib/growers/card';
  let { data } = $props();
</script>

<SiteHead title="Growers" path="/growers" description="Growers who post on Cultifolio, each with the reports and guides they signed and dated. A grower's words are their own." />
<PageHead title="Growers" sub="What people who grow these plants have recorded and written, signed and dated." />
{#if !data.open}<p class="notice" id="growers-not-yet">Growers' reports are not being taken yet. This is how they will work once posting opens.</p>{/if}

<section class="how" aria-labelledby="how-h">
  <h2 class="sec" id="how-h">How this works</h2>
  <ul class="rules">
    <li>A grower's report is one grower's account of one plant or batch, built from their own record in the app ("from their record") or written from memory, and it says which. Losses count as much as successes.</li>
    <li>A guide is a longer account of one species, or a group grown alike, signed by a named grower and added by the editor.</li>
    <li>A grower's first report is read by the editor before it appears; their later ones appear at once. A photograph is always looked at first. Words with a web address, an email address or a phone number wait.</li>
    <li>Nobody tests what a report says. There are no comments: a grower who sees it differently writes their own. Counts across growers start at the third report, and each says how many reports it counts.</li>
    <li>Everything here is the growers' own, open to reuse with credit under CC BY 4.0. Nothing here changes the habitat's figures on a species page.</li>
  </ul>
</section>

<p class="links small"><a href="/growers/reports">Every report{data.reports != null ? ` (${data.reports})` : ''} ›</a> <a href="/guides">Every guide ({data.guides}) ›</a></p>

<h2 class="sec" id="growers-list">Growers, by their latest report</h2>
{#if data.growers === null}
  <p class="empty">The growers could not be read just now.</p>
{:else if !data.growers.length}
  <p class="empty" id="growers-none">No grower has posted yet.</p>
{:else}
  <ul class="glist">
    {#each data.growers as g (g.id)}
      <li><a href="/growers/{g.id}">{g.name}</a>{#if g.recognised} <span class="pill small">Recognised</span>{/if} <span class="faint small">· {g.reports} report{g.reports === 1 ? '' : 's'} · latest {utcDay(g.latest)}</span></li>
    {/each}
  </ul>
{/if}

<style>
  .glist { padding-left: 1.1em; }
  .glist li { margin: 4px 0; }
  .links { display: flex; flex-wrap: wrap; gap: 6px 18px; }
</style>
