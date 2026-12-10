<script lang="ts">
  import { compare } from '$lib/ui/compare.svelte';
  import { onMount } from 'svelte';
  import { app } from '$lib/ui/started';
  /** `small`: in a list row or under a tile, one of many (round 250, compare from browse): a link-like button, quiet beside the name, and the species
   *  named in what a screen reader hears, as many say Compare on one page. */
  let { slug, name, small = false }: { slug: string; name: string; small?: boolean } = $props();
  /** Round 214 (the owner's rule of 6 December 2026, b): until the page has started, Compare is a link to the compare page
   *  with this species, which the server draws; once started, the button that puts it in the tray, as before. It was sent
   *  disabled until the tray was read. */
  let live = $state(app.started);
  onMount(() => { live = true; compare.load(); });
  const on = $derived(compare.has(slug));
</script>

<!-- The button says what a press does (round eighty-five; review-w W7): "In compare ✓" read as a state and took the species
     out when pressed. Once the species is in the tray it reads "Remove from compare"; the tray shows it is in. -->
{#if !live}<a class={small ? "linkish cmpsm" : "btn"} aria-label={small ? `Compare ${name}` : undefined} href="/compare?s={encodeURIComponent(slug)}" title="Put this species side by side with others">Compare</a>{:else}<button class={small ? "linkish cmpsm" : "btn"} aria-label={small ? (on ? `Remove ${name} from compare` : `Compare ${name}`) : undefined} type="button" disabled={!compare.loaded || (!on && compare.full)} title={on ? 'Take this species out of the compare tray' : compare.full ? 'Three species are already in the tray; remove one to add this' : 'Put this species side by side with up to two others'} onclick={() => compare.toggle({ slug, name })}>{on ? 'Remove from compare' : 'Compare'}</button>{/if}

<style>
  /* Small and quiet beside a name (round 250): the tap area is the coarse pointer's .linkish one. */
  .cmpsm { font-size: var(--fs-sm); }
  .cmpsm:disabled { color: var(--ink3); text-decoration: none; cursor: default; }
</style>
