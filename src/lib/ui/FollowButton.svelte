<script lang="ts">
  /**
   * Keep a species on your list without a plant of it. Toggles the taxon's `followed` field; nothing else. Round 221 (the
   * review hand-off's 84.20): the button is named for the list it adds to, "Add to wanted", then "On your wanted list ✓",
   * since "Follow" said what it did only in a title a phone never shows. The link beside it keeps the list's place.
   */
  import { onMount } from 'svelte';
  import { app } from '$lib/ui/started';
  import { collection } from '$lib/db/open';
  /** Round 214 (the owner's rule of 6 December 2026, b): until the page has started, "Add to wanted" is a link to My plants, which
   *  puts the species on the wanted list when it starts, says so and offers Undo; once started, the button below. */
  let live = $state(app.started);
  onMount(() => { live = true; });
  let { slug, name, gbifKey }: { slug: string; name: string; gbifKey?: number | null } = $props();
  const on = $derived.by(() => {
    const t = collection.ready ? collection.taxon(slug) : undefined;
    return !!t?.followed;
  });
  /** Followed and not grown: it is on the Wanted list at the foot of My plants, and the button says where (round sixty). */
  const wanted = $derived(on && !(collection.ready && collection.mySpecies.get(slug)?.grown));
  let busy = $state(false);
  async function toggle() {
    if (!collection.ready || busy) return;
    busy = true;
    try {
      await collection.follow(slug, name, gbifKey, !on);
    } finally {
      busy = false;
    }
  }
</script>

<!-- aria-disabled, not disabled: a disabled button drops keyboard focus to the page while it saves (round sixty-one; the accessibility review, 2). -->
{#if !live}<a class="btn" href="/plants?want={encodeURIComponent(slug)}#wanted" title="Keep this species on your wanted list without a plant of it">Add to wanted</a>{:else}<button class="btn" type="button" aria-pressed={on} aria-disabled={!collection.ready || busy} title="Keep this species on your wanted list without a plant of it" onclick={toggle}>{on ? 'On your wanted list ✓' : 'Add to wanted'}</button>{/if}{#if wanted}<a class="wantedlink small hit" href="/plants#wanted">See the list ›</a>{/if}

<style>
  .wantedlink { margin-left: 8px; white-space: nowrap; display: inline-flex; align-items: center; min-height: var(--tap); }
</style>
