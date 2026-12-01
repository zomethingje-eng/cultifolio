<script lang="ts">
  /** Every guide (round 141; GROWERS round 37): longer signed accounts by named growers, added by the editor. */
  import PageHead from '$lib/ui/PageHead.svelte';
  import SortLinks from '$lib/growers/SortLinks.svelte';
  let { data } = $props();
</script>

<svelte:head><title>Guides · Cultifolio</title></svelte:head>
<PageHead title="Guides" sub="Longer accounts of one species, or of a group grown alike, each written and signed by a named grower." />
<p class="small"><a href="/growers">How this works ›</a></p>
{#if !data.guides.length}
  <p class="empty" id="guides-none">No guide yet.</p>
{:else}
  {#if data.guides.length > 1}<SortLinks current={data.sort} />{/if}
  <ul class="gl">{#each data.guides as g (g.name)}<li><a href="/guides/{g.name}">{g.title}</a> <span class="faint small">· by {g.by} · {g.covers.map((c) => c.name).join(', ')} · {g.written}{g.helpful ? ` · Helpful · ${g.helpful}` : ''}</span></li>{/each}</ul>
{/if}
