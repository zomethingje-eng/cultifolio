<script lang="ts">
  /**
   * Today where no watering rhythm is set on any plant or space (round 365; Design's hand-off of 22 December 2026, stage 4).
   * It said "All caught up. Nothing is past a watering rhythm you set." with none set, which reads as nothing due (rule 2).
   * It says so instead, with the two ways on: a rhythm for the space most of the plants are in, or a log without reminders,
   * which puts the question away on this device (`prefs.logOnly`) and can be undone here.
   */
  import { collection } from '$lib/db/open';
  import { plantHref } from '$lib/db/links';
  import { prefs } from '$lib/ui/prefs.svelte';
  import type { Accession } from '$lib/db/types';
  let { growing }: { growing: Accession[] } = $props();
  const n = $derived(growing.length);
  /** The space with the most of them; the plant itself where there is one and it has no space; else the list. */
  const way = $derived.by(() => {
    const by = new Map<string, number>();
    for (const a of growing) if (a.locationId && collection.location(a.locationId)) by.set(a.locationId, (by.get(a.locationId) ?? 0) + 1);
    const top = [...by].sort((a, b) => b[1] - a[1])[0];
    if (top) return { text: `Set a rhythm for ${collection.location(top[0])!.name}`, href: `/places/${top[0]}?edit=1` };
    return n === 1 ? { text: 'Set a rhythm for this plant', href: `${plantHref(growing[0])}?edit=1` } : { text: 'Set a rhythm for a plant', href: '/plants' };
  });
</script>

{#if prefs.logOnly}
  <p class="small" id="today-log-only">You keep a log without watering reminders. <a class="hit" href={way.href} onclick={() => (prefs.logOnly = false)}>Set a rhythm</a></p>
{:else}
  <div class="norhythm" id="today-no-rhythm">
    <p class="lead"><b>Your {n} {n === 1 ? 'plant has' : 'plants have'} no watering check yet.</b></p>
    <p class="small">Cultifolio sets no watering rhythm. Set one yourself for a plant or a space, or keep a log without watering reminders.</p>
    <p class="ways"><a class="btn pri" id="rhythm-set" href={way.href}>{way.text}</a> <button class="btn" type="button" id="rhythm-none" onclick={() => (prefs.logOnly = true)}>Keep a log without reminders</button></p>
  </div>
{/if}

<style>
  .norhythm { margin: 0 0 14px; }
  .lead { margin: 0 0 4px; font-size: var(--fs-md); }
  .small { font-size: var(--fs-sm); margin: 0; }
  .ways { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0 0; }
  .ways .btn { white-space: normal; overflow-wrap: anywhere; }
</style>
