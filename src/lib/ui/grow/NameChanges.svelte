<script lang="ts">
  /**
   * "Kew changed the name of" on Today (round 145; GROWERS 44 a): the plants held whose name Kew now accepts as another,
   * by rule (`$core/name-change`), listed once, each linking its page, where the two answers are. A plant leaves the list
   * when the grower answers on its page; "Seen" takes the whole list away, and only a later change brings a plant back.
   * Read from the sheets the device reads by hash bucket, so no plant's name is sent to the server; nothing is written
   * until the grower presses.
   */
  import { collection } from '$lib/db/collection.svelte';
  import { accNo, kindOf } from '$lib/db/types';
  import { plantHref } from '$lib/db/links';
  import { speciesSlug } from '$core/names';
  import { sheetsFor } from '$lib/ui/index.svelte';
  import { nameChange, nameKept, nameKeptId, pairOf, type NameChange } from '$core/name-change';
  import { KEW_DAY } from '$lib/browse/sources';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';

  type Row = { id: string; acc: string; href: string; change: NameChange };
  let found = $state<Row[]>([]);
  let askedFor = '';
  const held = $derived(collection.ready ? collection.accessions.filter((a) => a.status !== 'dead' && !a.deacc && kindOf(a) === 'species') : []);
  $effect(() => {
    const plants = held;
    const want = plants.map((a) => `${a.id}:${a.taxonName}:${a.taxonKey ?? ''}`).join('|');
    if (!plants.length || want === askedFor) return;
    askedFor = want;
    void sheetsFor(plants.map((a) => speciesSlug(a.taxonName))).then((m) => {
      if (!m || askedFor !== want) return; // not reached: nothing is said either way here; the plant's own page asks again
      found = plants.flatMap((a) => {
        const c = nameChange(a, m.get(speciesSlug(a.taxonName)));
        return c ? [{ id: a.id, acc: accNo(a), href: plantHref(a), change: c }] : [];
      });
    });
  });
  const seen = $derived(collection.settingRecord('names-seen'));
  const seenList = $derived(Array.isArray(seen?.marked) ? (seen!.marked as string[]) : []);
  const list = $derived(found.filter((r) => !nameKept(collection.settingRecord(nameKeptId(r.id)), r.change) && !seenList.includes(`${r.id}:${pairOf(r.change)}`) && collection.accession(r.id)?.taxonName && speciesSlug(collection.accession(r.id)!.taxonName) === speciesSlug(r.change.from)));
  const markSeen = () => collection.put('setting', 'names-seen', { marked: [...new Set([...seenList, ...list.map((r) => `${r.id}:${pairOf(r.change)}`)])].slice(-500) });
</script>

{#if list.length}
  <div class="nc" id="name-changes">
    <h3 class="nch">Kew changed the name of {list.length === 1 ? 'one of your plants' : `${list.length} of your plants`}</h3>
    <ul>
      {#each list as r (r.id)}
        <li><a href="{r.href}#name-change"><span class="accno">{r.acc}</span>{' '}<SpeciesName name={r.change.from} /></a><span class="to">{' '}now <SpeciesName name={r.change.to} /></span></li>
      {/each}
    </ul>
    <p class="small muted">Kew's file of {KEW_DAY}. Nothing is renamed until you choose on the plant's page. <button type="button" class="linkish" id="name-changes-seen" onclick={markSeen}>Seen</button></p>
  </div>
{/if}

<style>
  .nc { margin: 0 0 12px; }
  .nch { font-size: var(--fs-xs); letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink3); font-weight: 600; margin: 0 0 4px; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; min-height: var(--tap); padding: 6px 0; border-bottom: 1px solid var(--rule); font-size: var(--fs-md); }
  .to { color: var(--ink2); }
  .small { font-size: var(--fs-sm); margin: 6px 0 0; }
  .muted { color: var(--ink3); }
  .linkish { border: 0; background: none; padding: 0; font: inherit; color: var(--link, var(--accent)); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; min-height: 32px; }
  .accno { background: none; padding: 0; border-radius: 0; font-variant-numeric: tabular-nums lining-nums; }
</style>
