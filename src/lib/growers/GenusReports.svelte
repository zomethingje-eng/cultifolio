<script lang="ts">
  /**
   * A genus page's line on growers' reports and its guide (round 191; the review hand-off's 65.17): "3 growers' reports
   * on 2 species of Lithops ›", naming the species that have one, read after the page is drawn (/api/growers/genus);
   * the guide that covers the genus, with its author, from the server. Nothing at all where there is none, as the front
   * page does; a count that could not be read says nothing either, since the line only ever offers a way in, and the
   * reports' own page says when it cannot read them.
   */
  import { onMount } from 'svelte';
  let { genus, guide = null }: { genus: string; guide?: { name: string; title: string; by: string } | null } = $props();
  let got = $state<{ reports: number; species: Array<{ name: string; slug: string; n: number }> } | null>(null);
  onMount(() => {
    void fetch(`/api/growers/genus?g=${encodeURIComponent(genus)}`).then((r) => (r.ok ? (r.json() as Promise<{ reports?: number; species?: Array<{ name: string; slug: string; n: number }> }>) : null)).then((j) => { if (j && Array.isArray(j.species) && (j.reports ?? 0) > 0) got = { reports: j.reports!, species: j.species }; }, () => { /* no line */ });
  });
</script>

{#if guide || got}
  <div class="greports" id="genus-growers">
    {#if got}
      <p><a href="/growers/reports?genus={encodeURIComponent(genus)}" class="hit">{got.reports} grower{got.reports === 1 ? "'s report" : "s' reports"} on {got.species.length} species of <i>{genus}</i> ›</a></p>
      <p class="small" id="genus-growers-species">{#each got.species as s, i (s.slug)}{i ? ', ' : ''}<a class="hit" href="/species/{s.slug}#s-growers"><i>{s.name}</i></a> ({s.n}){/each}</p>
    {/if}
    {#if guide}<p class="small" id="genus-guide">The guide: <a href="/guides/{guide.name}">{guide.title}</a>, by {guide.by}.</p>{/if}
  </div>
{/if}

<style>
  .greports { margin: 10px 0 0; padding: 8px 12px; border-left: 3px solid var(--accent); background: var(--accent-soft); border-radius: 0 var(--r-sm) var(--r-sm) 0; }
  .greports p { margin: 2px 0; }
  .greports i { font-family: var(--serif); }
</style>
