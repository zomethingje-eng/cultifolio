<script lang="ts">
  import SiteHead from '$lib/ui/SiteHead.svelte';
  /** Every guide (round 141; GROWERS round 37): longer signed accounts by named growers, added by the editor. */
  import PageHead from '$lib/ui/PageHead.svelte';
  import SortLinks from '$lib/growers/SortLinks.svelte';
  import { FIRST_READ } from '$lib/growers/first-read';
  let { data } = $props();
</script>

<SiteHead title="Guides" path="/guides" description="Guides written by growers, each signed and dated with its basis. What a grower says is the grower's, never merged into the habitat's figures." />
<PageHead title="Guides" sub="Longer accounts of one species, or of a group grown alike, each written and signed by a named grower." />
<p class="small"><a href="/growers" class="hit">How this works ›</a></p>
{#if !data.guides.length}
  <div class="empty" id="guides-none"><p><b>No guide yet.</b> A guide is a longer account of one species, or of a group grown alike, by a grower who has grown it for years.</p><p class="small">The editor adds each one, signed by its grower and open to reuse with credit; a text already published elsewhere is republished only with its rights holder's written leave, and says where it first appeared. To write about your own plant, write a report instead: open one of <a href="/plants">your plants</a> and choose Write a grower's report. {FIRST_READ} Their later ones appear at once.</p></div>
{:else}
  {#if data.guides.length > 1}<SortLinks current={data.sort} />{/if}
  <ul class="gl">{#each data.guides as g (g.name)}<li><a href="/guides/{g.name}">{g.title}</a> <span class="faint small">· by {g.by} · {g.covers.map((c) => c.name).join(', ')} · {g.written}{g.helpful ? ` · Helpful · ${g.helpful}` : ''}</span></li>{/each}</ul>
{/if}
