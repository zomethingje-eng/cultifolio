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
  let { slug, name, gbifKey, short = false }: { slug: string; name: string; gbifKey?: number | null; /** Round 450: in a phone's one row, "Wanted"; its name is the whole of it. */ short?: boolean } = $props();
  const on = $derived.by(() => {
    const t = collection.ready ? collection.taxon(slug) : undefined;
    return !!t?.followed;
  });
  /** Round 442: a species you grow is on no wanted list (My plants leaves it out), so once you have a plant of it the button's place leads to it: "On your wanted list ✓" stood after "I have it now". */
  const grown = $derived(collection.ready && !!collection.mySpecies.get(slug)?.grown);
  /** Followed and not grown: it is on the Wanted list at the foot of My plants, and the button says where (round sixty). */
  const wanted = $derived(on && !grown);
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
{#snippet wantedWords()}{#if short}<span class="sr">Add to{' '}</span>Wanted{:else}Add to wanted{/if}{/snippet}
{#if !live}<a class="btn held" class:short href="/plants?want={encodeURIComponent(slug)}#wanted" title="Keep this species on your wanted list without a plant of it"><span>{@render wantedWords()}</span></a>{:else if grown}<a class="btn held" class:short href="/plants?q={encodeURIComponent(name)}"><span>{#if short}<span class="sr">In your plants:{' '}</span>Yours{:else}In your plants{/if}</span></a>{:else}<button class="btn held" class:short type="button" aria-pressed={on} aria-disabled={!collection.ready || busy} title="Keep this species on your wanted list without a plant of it" onclick={toggle}><span>{#if on}{short ? 'Wanted ✓' : 'On your wanted list ✓'}{:else}{@render wantedWords()}{/if}</span></button>{/if}{#if wanted && !short}<a class="wantedlink small hit" href="/plants#wanted">See the list ›</a>{/if}

<style>
  /* The room of the wider of its first two labels from the first paint, so what stands beside it does not move when the collection opens. */
  .held { display: inline-grid; align-items: center; justify-items: center; }
  .held > span, .held::before, .held::after { grid-area: 1 / 1; }
  .held::before { content: 'Add to wanted'; visibility: hidden; }
  .held::after { content: 'In your plants'; visibility: hidden; }
  .short::before { content: 'Wanted ✓'; }
  .short::after { content: none; }
  .wantedlink { margin-left: 8px; white-space: nowrap; display: inline-flex; align-items: center; min-height: var(--tap); }
</style>
