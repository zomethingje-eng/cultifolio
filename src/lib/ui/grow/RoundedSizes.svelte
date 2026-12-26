<script lang="ts">
  /**
   * Sizes this site's own rounding may have changed (round 413; the reviewer's reply 108): each one listed with what it was
   * and what it became, put back only when the grower presses, with one Undo. Nothing is said where the log shows none.
   */
  import { tick } from 'svelte';
  import { collection } from '$lib/db/open';
  import { accNo, MEASURES } from '$lib/db/types';
  import { fixed, mmToIn } from '$core/units';
  import PlantName from '$lib/ui/PlantName.svelte';
  import { dayWords } from '$lib/ui/ref/source-words';
  import { prefs } from '$lib/ui/prefs.svelte';
  import { putSizesBack, undoSizes, leaveSizes, sizeKeyOf, type RoundedSize } from '$lib/db/rounded-sizes';
  let { sizes }: { sizes: RoundedSize[] } = $props();
  let stage = $state<'offered' | 'back' | 'undone' | 'left'>('offered');
  let put = $state.raw<RoundedSize[]>([]);
  let busy = $state(false), bad = $state('');
  const mm = (v: number) => `${fixed(v, v === Math.round(v) ? 0 : 1)}\u00a0mm`;
  // In the reader's unit with the millimetres beside it, which are what is kept: both sizes can read alike in inches.
  const said = (v: number) => (prefs.lengthUnits === 'in' ? `${fixed(mmToIn(v), 2).replace(/0$/, '')}\u00a0in (${mm(v)})` : mm(v));
  const what = (k: string) => (k === 'pot' ? 'pot' : (MEASURES.find((m) => m.k === k)?.label ?? k).toLowerCase());
  const n = (x: number) => (x === 1 ? 'One size' : `${x} sizes`);
  async function act(f: () => Promise<void>, next: typeof stage, focus: string) {
    if (busy) return;
    busy = true; bad = '';
    try { await f(); stage = next; await tick(); document.getElementById(focus)?.focus(); }
    catch (e) { bad = `Nothing was changed: ${collection.lastWriteError ?? (e instanceof Error ? e.message : String(e))}.`; }
    finally { busy = false; }
  }
</script>

{#snippet each()}<ul class="small">{#each sizes as s (sizeKeyOf(s))}{@const a = collection.accession(s.acc)}<li>{#if a}{accNo(a)} <i><PlantName plant={a} /></i>{', '}{/if}{dayWords(s.day)}, {what(s.key)}: {said(s.from)} became {said(s.to)}</li>{/each}</ul>{/snippet}
{#if stage === 'offered'}
  <div class="notice small" id="sizes-rounded" role="group" aria-labelledby="sizes-rounded-h">
    <p id="sizes-rounded-h">{n(sizes.length)} may have been changed by an error of ours, when {sizes.length === 1 ? 'its line was' : 'their lines were'} saved again in inches. Put {sizes.length === 1 ? 'it' : 'them'} back?</p>
    {#if sizes.length > 3}<details><summary>Which {sizes.length}</summary>{@render each()}</details>{:else}{@render each()}{/if}
    <p class="acts"><button class="btn small" type="button" id="sizes-back" aria-disabled={busy} onclick={() => act(async () => { put = await putSizesBack(sizes); }, 'back', 'sizes-done')}>Put {sizes.length === 1 ? 'it' : 'them'} back</button> <button class="linkish" type="button" id="sizes-leave" onclick={() => act(async () => leaveSizes(sizes), 'left', 'sizes-done')}>{sizes.length === 1 ? 'It is right' : 'They are right'} as {sizes.length === 1 ? 'it is' : 'they are'}</button></p>
    {#if bad}<p class="bad" role="alert">{bad}</p>{/if}
  </div>
{:else}
  <p class="notice small" id="sizes-done" tabindex="-1">{stage === 'back' ? `${n(put.length)} put back as ${put.length === 1 ? 'it was' : 'they were'}.` : stage === 'undone' ? 'Undone: the sizes are as you found them, and this is not offered again here.' : 'Left as they are. This is not offered again here.'}{#if stage === 'back' && put.length}{' '}<button class="linkish" type="button" id="sizes-undo" aria-disabled={busy} onclick={() => act(() => undoSizes(put), 'undone', 'sizes-done')}>Undo</button>{/if}{#if bad}{' '}<span class="bad" role="alert">{bad}</span>{/if}</p>
{/if}

<style>
  p { margin: 0 0 6px; }
  p:last-child { margin: 0; }
  ul { margin: 0 0 8px; padding-left: 18px; }
  .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; }
  .linkish { background: none; border: 0; padding: 0; color: var(--ink3); font: inherit; text-decoration: underline; cursor: pointer; }
</style>
