<script lang="ts">
  /**
   * A genus page's line on growers' guides (round 191; the review hand-off's 65.17): "3 growers' guides to
   * 2 species of Lithops ›", naming the species that have one, read after the page is drawn (/api/growers/genus);
   * the guide that covers the genus, with its author, from the server. Nothing at all where there is none, as the front
   * page does; a count that could not be read says nothing either, since the line only ever offers a way in, and the
   * guides' own page says when it cannot read them. Round 458: a guide whose grower says they grow other species of the genus
   * the same way is named here, and said to be written about its own species.
   */
  import { onMount } from 'svelte';
  let { genus, guide = null }: { genus: string; guide?: { name: string; title: string; by: string } | null } = $props();
  type Also = { rid: string; species: string; rest: string; by: string; n: number };
  let got = $state<{ reports: number; species: Array<{ name: string; slug: string; n: number }>; also: Also[]; died: string } | null>(null);
  onMount(() => {
    void fetch(`/api/growers/genus?g=${encodeURIComponent(genus)}`).then((r) => (r.ok ? (r.json() as Promise<{ reports?: number; species?: Array<{ name: string; slug: string; n: number }>; also?: Also[]; died?: string }>) : null)).then((j) => { if (j && Array.isArray(j.species) && (j.reports ?? 0) > 0) got = { reports: j.reports!, species: j.species, also: j.also ?? [], died: j.died ?? '' }; }, () => { /* no line */ });
  });
</script>

{#if guide || got}
  <div class="greports" id="genus-growers">
    {#if got}
      <p><a href="/guides?genus={encodeURIComponent(genus)}" class="hit">{got.reports} grower{got.reports === 1 ? "'s guide" : "s' guides"} to {got.species.length} species of <i>{genus}</i>{got.died} ›</a></p>
      <p class="small" id="genus-growers-species">{#each got.species as s, i (s.slug)}{i ? ', ' : ''}<a class="hit" href="/species/{s.slug}#s-growers"><i>{s.name}</i></a> ({s.n}){/each}</p>
      {#if got.also.length}
        <ul class="small" id="genus-also">{#each got.also as g (g.rid)}<li><a class="hit" href="/guides/{g.rid}"><i>{g.species}</i>{g.rest ? `, ${g.rest}` : ''}</a>, by {g.by}. Written about <i>{g.species}</i>. The grower says they grow {g.n.toLocaleString('en-GB')} other species of <i>{genus}</i> the same way.</li>{/each}</ul>
      {/if}
    {/if}
    {#if guide}<p class="small" id="genus-guide">A longer guide: <a href="/guides/{guide.name}">{guide.title}</a>, by {guide.by}.</p>{/if}
  </div>
{/if}

<style>
  .greports { margin: 10px 0 0; padding: 8px 12px; border-left: 3px solid var(--accent); background: var(--accent-soft); border-radius: 0 var(--r-sm) var(--r-sm) 0; }
  .greports p { margin: 2px 0; }
  .greports i { font-family: var(--serif); }
</style>
