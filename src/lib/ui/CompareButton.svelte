<script lang="ts">
  import { compare } from '$lib/ui/compare.svelte';
  import { onMount } from 'svelte';
  import { app } from '$lib/ui/started';
  let { slug, name }: { slug: string; name: string } = $props();
  /** Round 214 (the owner's rule of 6 December 2026, b): until the page has started, Compare is a link to the compare page
   *  with this species, which the server draws; once started, the button that puts it in the tray, as before. It was sent
   *  disabled until the tray was read. */
  let live = $state(app.started);
  onMount(() => { live = true; compare.load(); });
  const on = $derived(compare.has(slug));
</script>

<!-- The button says what a press does (round eighty-five; review-w W7): "In compare ✓" read as a state and took the species
     out when pressed. Once the species is in the tray it reads "Remove from compare"; the tray shows it is in. -->
{#if !live}<a class="btn" href="/compare?s={encodeURIComponent(slug)}" title="Put this species side by side with others">Compare</a>{:else}<button class="btn" type="button" disabled={!compare.loaded || (!on && compare.full)} title={on ? 'Take this species out of the compare tray' : compare.full ? 'Three species are already in the tray; remove one to add this' : 'Put this species side by side with up to two others'} onclick={() => compare.toggle({ slug, name })}>{on ? 'Remove from compare' : 'Compare'}</button>{/if}
