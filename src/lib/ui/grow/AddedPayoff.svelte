<script lang="ts">
  /**
   * The payoff after "Add one to my plants" (round 107; the first hand-off's round 7): on the visit the save opened, one
   * comparison of the plant's space with its species' habitat, each figure named with its source and no advice
   * (`payoff.ts`). Where the plant has no space, the card asks for one there, in one step; where the space holds no floor,
   * for the floor, saved to the space. "Close" puts it away; a reload or a shared address never shows it (the router's
   * page state, not the address).
   *
   * Round 119 (MYPLANTS 27 b): with six spaces or fewer, each is a chip, one tap places the plant and the comparison
   * shows at once in the same card; "+ New space" last opens the picker, as do more than six spaces. Under the line, the
   * fixed words of every comparison and the way to all three cold figures (round 359).
   */
  import { collection } from '$lib/db/open';
  import { units } from '$lib/ui/units.svelte';
  import { fToC, tempUnit } from '$core/units';
  import { spotIn } from '$core/spot-words';
  import { settlePlaces } from '$lib/ui/places-pending';
  import LocationPicker from '$lib/ui/LocationPicker.svelte';
  import { payoff } from './payoff';
  import { BESIDE_CLOSING, type BesideHabitat } from '$core/beside';
  import { readWords, type SourceSrc } from '$lib/ui/ref/source-line';
  // Round 309 (the reviewer's reply 15; rule 1): `src`, the species' sheet's sources and days, so the figure set beside
  // the space's says the day it was read (NASA POWER's for the average coldest night of the year, the climate's otherwise); absent from a sheet
  // built before, when the plant page's habitat line sends the reader to the species page for it.
  let { acc, locationId, habitat, phase, slug, onclose, src = null }: { acc: string; locationId: string | null | undefined; habitat: BesideHabitat | null; phase: 'loading' | 'ok' | 'none' | 'noclimate' | 'unreachable'; slug: string | null; onclose: () => void; src?: SourceSrc | null } = $props();
  const placed = $derived(locationId && collection.placeOf(locationId) ? locationId : null);
  const cond = $derived(placed ? collection.conditions(placed) : null);
  const line = $derived(placed && cond && habitat ? payoff({ space: collection.location(placed)?.name ?? collection.locationName(placed), yours: cond, habitat, units: units.current }) : null);
  const readOn = $derived(line && line.kind !== 'none' ? readWords((line.src === 'NASA POWER' ? src?.extremesDay ?? src?.climateDay : src?.climateDay) ?? null) : null);
  let where = $state<string | null>(null);
  /** Every space, depth-first, each by its full path ("Greenhouse › Bench 2"), as the picker lists them. */
  const spaces = $derived.by(() => {
    const out: Array<{ id: string; label: string }> = [];
    const seen = new Set<string>();
    const walk = (parent: string | null) => { for (const l of collection.children(parent)) { if (seen.has(l.id)) continue; seen.add(l.id); out.push({ id: l.id, label: collection.locationName(l.id) || l.name }); walk(l.id); } };
    walk(null);
    return out;
  });
  let picking = $state(false);
  async function placeIn(id: string) {
    if (busy) return;
    busy = true; msg = '';
    try { await collection.movePlantsUndoable([acc], id); }
    catch { msg = `Not saved: ${(collection.lastWriteError ?? 'the browser refused the write').replace(/\.$/, '')}.`; }
    finally { busy = false; }
  }
  let floor = $state('');
  let busy = $state(false);
  let msg = $state('');
  /** Heated to the figure, or falling to it (round 394); unset until the grower says. */
  let kind = $state<'' | 'held' | 'falls'>('');
  async function giveSpace() {
    if (busy) return;
    busy = true; msg = '';
    try {
      try { await settlePlaces('payoff-loc'); } catch { return; }
      if (!where) { msg = 'Choose a space, or make a new one, first.'; return; }
      await collection.movePlantsUndoable([acc], where);
    } catch {
      msg = `Not saved: ${(collection.lastWriteError ?? 'the browser refused the write').replace(/\.$/, '')}.`;
    } finally { busy = false; }
  }
  async function setFloor() {
    if (busy || !placed) return;
    const v = Number(floor.trim().replace(',', '.'));
    if (!floor.trim() || !Number.isFinite(v) || Math.abs(v) > 200) { msg = `Type the coldest the space gets, in ${tempUnit(units.current)}.`; return; }
    // Round 394: 5 typed for a heated greenhouse was filed as an unheated one's coldest night. Which it is, is asked, never assumed, and kept as the space's own form keeps it.
    if (!kind) { msg = 'Choose which it is: heated to this, or falls to this.'; document.querySelector<HTMLElement>('#payoff-kind input')?.focus(); return; }
    busy = true; msg = '';
    try {
      const held = kind === 'held';
      await collection.put('location', placed, { ...(held ? { floorHeld: true } : collection.location(placed)?.floorHeld ? { floorHeld: false } : {}), floorC: units.current === 'us' ? +fToC(v).toFixed(2) : v, ...(collection.location(placed)?.floorRoom ? { floorRoom: false } : {}) });
    } catch {
      msg = `Not saved: ${(collection.lastWriteError ?? 'the browser refused the write').replace(/\.$/, '')}.`;
    } finally { busy = false; }
  }
</script>

<section class="payoff card" id="payoff" aria-labelledby="payoff-h">
  <div class="head"><h2 id="payoff-h">Your plant against its habitat</h2><button class="btn small" type="button" onclick={onclose}>Close</button><!-- the site's button, not a raw grey one (round 183; 76.8) --></div>
  <!-- Round 316 (D78): drawn only once the sheet has answered (the plant page holds it until then), so no "Reading…" line. -->
  {#if phase === 'none' || phase === 'unreachable'}
    <p class="small" id="payoff-line">{phase === 'none' ? 'This name has no species page here, so there is no habitat to set beside your plant.' : 'The species page was not reached, so its habitat is not set beside your plant now; the plant page below compares them once it is.'}</p>
  {:else if phase === 'noclimate' || !habitat}
    <p class="small" id="payoff-line">This species has no habitat climate, so there is nothing to set beside your space's figures.{#if slug}{' '}<a href="/species/{slug}#s-climate">Why, on its page</a>.{/if}</p>
  {:else if !placed}
    <p class="small" id="payoff-ask">Where does it live? Give it a space, and its figures are set beside the habitat's.</p>
    {#if spaces.length <= 6 && !picking}
      <div class="chips" role="group" aria-labelledby="payoff-ask" id="payoff-chips">
        {#each spaces as sp (sp.id)}<button type="button" class="spacechip" onclick={() => placeIn(sp.id)} aria-disabled={busy}>{sp.label}</button>{/each}
        <button type="button" class="spacechip new" onclick={() => (picking = true)}>+ New space</button>
      </div>
    {:else}
      <div class="row"><LocationPicker bind:value={where} id="payoff-loc" label="Space" /><button class="btn pri" type="button" onclick={giveSpace} aria-disabled={busy}>Use this space</button></div>
    {/if}
  {:else if line && line.kind !== 'none'}
    <p id="payoff-line">{line.text}</p>
    {#if line.src}<p class="small muted" id="payoff-read">The habitat's figure: {line.src}{line.src === 'NASA POWER' && habitat ? `, ${habitat.years} years ${spotIn(habitat.outside)}` : ', the median year across the range'}{readOn ? `, ${readOn}` : ''}.</p>{/if}
    <p class="small muted" id="payoff-fixed">{BESIDE_CLOSING}{#if slug}{' '}<a href="/species/{slug}#hardiness">{habitat?.yearLowC != null ? 'All three cold figures' : 'How cold it gets'}</a>.{/if} <a href="#habitat">The plant page's habitat figures</a> hold the rest.</p>
  {:else if line}
    <p class="small" id="payoff-line">{line.text}</p>
    <div class="row"><label class="fl"><span>Coldest it gets ({tempUnit(units.current)})</span><input id="payoff-floor" type="text" inputmode="decimal" bind:value={floor} /></label>
      <fieldset class="kind" id="payoff-kind"><legend class="vh">Which it is</legend><label><input type="radio" name="payoff-kind" value="held" bind:group={kind} onchange={() => (msg = '')} /> Heated to this</label><label><input type="radio" name="payoff-kind" value="falls" bind:group={kind} onchange={() => (msg = '')} /> Falls to this</label></fieldset>
      <button class="btn pri" type="button" onclick={setFloor} aria-disabled={busy}>Use this floor</button></div>
  {/if}
  {#if msg}<p class="small" role="status" id="payoff-msg">{msg}</p>{/if}
</section>

<style>
  .payoff { margin: 12px 0; padding: 12px 14px; }
  .head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
  .head h2 { font-size: var(--fs-md); margin: 0 0 6px; }
  .row { display: flex; gap: 8px; align-items: flex-end; flex-wrap: wrap; }
  .fl { display: flex; flex-direction: column; gap: 4px; font-size: var(--fs-sm); }
  #payoff-line { margin: 0 0 6px; }
  .kind { display: flex; flex-wrap: wrap; gap: 0 14px; margin: 0; padding: 0; border: 0; font-size: var(--fs-sm); }
  .kind label { display: inline-flex; align-items: center; gap: 6px; min-height: var(--tap); }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 4px 0 2px; }
  .spacechip { min-height: var(--tap); padding: 0 14px; border: 1px solid var(--rule); border-radius: var(--r-sm); background: none; color: var(--ink); font: inherit; font-size: var(--fs-sm); cursor: pointer; }
  .spacechip:hover { background: var(--sunk); }
  .spacechip.new { border-style: dashed; color: var(--ink2); }
</style>
