<script lang="ts">
  /**
   * A scanned label this device's collection does not hold (round sixty; worded as not here since round 177; the product review's 8): the plant page found no plant of
   * that identity on this device, and the address carries the species and the printed name in its fragment, which never
   * reached the server. The name is shown as the label printed it, as text; the species page is offered when the
   * reference has it (asked by hash group, as the plants list asks), so the link is never to a page that is not there.
   * "add one to my plants" leads out of the example first, as every add does (round seventy; triage-69 X4; S-D7b): from
   * a label opened in an example tab it opened the example's own add form, and the plant was the example's.
   */
  import { onMount } from 'svelte';
  import { entriesFor } from '$lib/ui/index.svelte';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import { labelFromHash } from './qr';
  import { shownLabel } from './foreign-label';
  import { addLeavesExample } from './example.svelte';
  import NotHere from './NotHere.svelte';
  let label = $state<{ slug: string | null; name: string | null }>({ slug: null, name: null });
  let entry = $state<{ name: string; slug: string } | null | 'unreached' | 'none'>(null);
  const addHref = $derived(entry && typeof entry === 'object' ? `/plants/new?species=${encodeURIComponent(entry.name)}` : '/plants/new');
  onMount(() => {
    label = shownLabel(labelFromHash(location.hash));
    const want = label.slug;
    if (!want) return;
    void entriesFor([want]).then((m) => { entry = m === null ? 'unreached' : (m.get(want) ?? 'none'); }, () => (entry = 'unreached'));
  });
</script>

{#if label.slug || label.name}
  <div class="foreign" id="foreign-label">
    <!-- "Not here", never whose (round 177; the review hand-off's 70.3 and 70.13): "from someone's collection" was said to
         growers scanning their own label on a device, or the iPhone's other collection, that does not hold it. -->
    <p><b>This device's collection does not hold this plant{label.name ? ':' : '.'}</b>{#if label.name}{' '}<SpeciesName name={label.name} />{/if}</p>
    <NotHere id="foreign-not-here" />
    <p class="muted">A label from another collection names a plant kept on the device that printed it.</p>
    {#if entry && typeof entry === 'object'}
      <p><a href="/species/{entry.slug}" id="foreign-species">The species page for <SpeciesName name={entry.name} /></a> · <a href={addHref} id="foreign-add" onclick={(e) => addLeavesExample(e, addHref)}>add one to my plants</a></p>
    {:else if entry === 'none'}
      <p>Its species has no page in the reference yet.</p>
    {:else if entry === 'unreached'}
      <p>The reference could not be reached just now to check its species page. <a href="/species/{label.slug}">Try the page</a></p>
    {/if}
  </div>
{/if}

<style>
  .foreign { margin: 12px 0; padding: 12px 14px; background: var(--card); border-radius: var(--r); box-shadow: var(--sh); font-size: var(--fs-md); }
  .foreign p { margin: 0; }
  .foreign p + p { margin-top: 6px; }
  .muted { color: var(--ink3); }
</style>
