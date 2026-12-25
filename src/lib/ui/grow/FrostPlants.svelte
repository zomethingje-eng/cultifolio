<script lang="ts">
  /**
   * Under Today's forecast (round 179; the review hand-off's 74.2): the plants in a space not known to be indoors whose
   * habitat's coldest night on record is above the forecast low, as two figures side by side with their sources. Never
   * "at risk", never what to do: the grower reads the two. And the cold-night bar put away until a colder night, or
   * brought back. Read from the sheets the device reads by hash bucket; no plant's name is sent.
   */
  import { collection } from '$lib/db/open';
  import { kindOf, type Accession } from '$lib/db/types';
  import { plantHref } from '$lib/db/links';
  import { speciesSlug } from '$core/names';
  import { lowNoteOf } from '$core/low-note';
  import { sheetsOr, isUnreached, type Sheet } from '$lib/ui/index.svelte';
  import { listReadLine, LIST_SOURCES } from '$lib/ui/ref/source-line';
  import { spanOf, sheetReadRow } from '$dossier/read-day';
  import { units } from '$lib/ui/units.svelte';
  import { temp } from '$core/units';
  import { frost } from '$lib/ui/frost.svelte';
  import { whyNoLow } from './no-low';
  import PlantWho from './PlantWho.svelte';

  let { low, date }: { low: number; date: string } = $props();

  const outdoors = $derived(collection.ready ? collection.accessions.filter((a) => a.status === 'growing' && !a.deacc && kindOf(a) !== 'hybrid' && (!a.locationId || collection.conditions(a.locationId).indoor !== true)) : []);
  /** Round 394: plants with no space are counted among those that may be outside; said, with the way to give each one. */
  const unplaced = $derived(collection.ready ? collection.accessions.filter((a) => a.status === 'growing' && !a.deacc && (!a.locationId || !collection.location(a.locationId))) : []);
  let sheets = $state<Map<string, Sheet> | null>(null);
  let failed = $state(false);
  let asked = '';
  $effect(() => {
    const slugs = [...new Set(outdoors.map((a) => speciesSlug(a.taxonName)))];
    const want = slugs.join('|');
    if (!slugs.length || want === asked) return;
    asked = want;
    void sheetsOr(slugs).then((m) => { if (asked !== want) return; if (isUnreached(m)) { failed = true; asked = ''; } else { failed = false; sheets = m; } }, () => { failed = true; asked = ''; });
  });
  type Row = { a: Accession; rec: number; years: number; from: string };
  const rows = $derived.by<Row[]>(() => {
    if (!sheets) return [];
    const out: Row[] = [];
    for (const a of outdoors) {
      const c = sheets.get(speciesSlug(a.taxonName))?.climate;
      if (c?.status !== 'ok' || !c.extremes || c.extremesStatus) continue; // a series set aside is no record low
      if (c.extremes.minAbs > low) out.push({ a, rec: c.extremes.minAbs, years: c.extremes.years, from: lowNoteOf(c) });
    }
    return out.sort((x, y) => y.rec - x.rec);
  });
  /** Reply 101: the species no figure can be set beside the forecast for, each once, with why: never left out without a word. */
  const without = $derived.by(() => {
    const out = new Map<string, { name: string; page: boolean; why: string }>();
    for (const a of sheets ? outdoors : []) {
      const slug = speciesSlug(a.taxonName), s = sheets!.get(slug), why = whyNoLow(s?.climate);
      if (why) out.set(slug, { name: a.taxonName, page: !!s, why });
    }
    return [...out].sort((x, y) => (x[1].name < y[1].name ? -1 : 1));
  });
  // Round 311: the listed plants' species' sheets, for the line's span of days read (only what the list shows).
  const listedSheets = $derived(sheets ? [...new Set(rows.map((r) => speciesSlug(r.a.taxonName)))].map((k) => sheetReadRow(sheets!.get(k))) : []);
  const u = $derived(units.current);
  const where = (a: Accession) => (a.locationId ? collection.location(a.locationId)?.name ?? 'its space' : 'no space');
</script>

{#if unplaced.length}
  <p class="small" id="frost-unplaced">{unplaced.length === 1 ? 'One plant has no space, so it is read as one that may be outside.' : `${unplaced.length} plants have no space, so they are read as plants that may be outside.`} {unplaced.length === 1 ? 'Give it a space' : 'Give each a space'}: {#each unplaced.slice(0, 5) as a, i (a.id)}{i ? ', ' : ''}<a href="{plantHref(a)}?space=1"><PlantWho plant={a} /></a>{/each}{#if unplaced.length > 5}, <a href="/plants">{unplaced.length - 5} more on My plants</a>{/if}.</p>
{/if}
{#if outdoors.length}
  <div class="fp" id="frost-plants">
    {#if rows.length}
      <p class="small"><b>Forecast low {temp(low, u, 1)}</b> ({date}, MET Norway). Plants in a space not marked indoors whose habitat's coldest night on record is above it:</p>
      <ul>
        {#each rows as r (r.a.id)}
          <li><a href={plantHref(r.a)}><PlantWho plant={r.a} /></a> <span class="muted">{where(r.a)}</span>: coldest night on record at its habitat {temp(r.rec, u, 1)} (NASA POWER, {r.years} years at a typical spot in its range{r.from ? `, ${r.from}` : ''})</li>
        {/each}
      </ul>
      <p class="small muted">Two figures side by side: the forecast at your location, and the lowest night the habitat's record holds. Neither says what a plant in a pot survives.</p>
      <!-- Round 311 (the owner's D52): the record lows' sources and the span of days the listed species were read. -->
      {#if listReadLine(LIST_SOURCES, spanOf(listedSheets))}<p class="small muted" id="frost-read">{listReadLine(LIST_SOURCES, spanOf(listedSheets))}</p>{/if}
    {:else if failed}
      <p class="small muted">The habitats' record lows were not read: the reference did not answer. Nothing is said either way.</p>
    {:else if sheets}
      <p class="small muted" id="frost-plants-none">No plant in a space not marked indoors has a habitat whose coldest night on record is above the forecast low of {temp(low, u, 1)}{outdoors.some((a) => { const c = sheets?.get(speciesSlug(a.taxonName))?.climate; return c?.status !== 'ok' || !c.extremes || !!c.extremesStatus; }) ? ' (among those whose habitat has a record low; some have none)' : ''}.</p>
    {/if}
    {#if without.length}
      <details class="nocold" id="frost-nocold">
        <summary>No cold figure for {without.length === 1 ? 'this species' : `${without.length} of your species`}: {without.slice(0, 3).map(([, w]) => w.name).join(', ')}{without.length > 3 ? ` and ${without.length - 3} more` : ''}</summary>
        <ul>{#each without as [slug, w] (slug)}<li>{#if w.page}<a href="/species/{slug}">{w.name}</a>{:else}{w.name}{/if}: {w.why}</li>{/each}</ul>
        <p class="small muted">The forecast is set beside nothing for {without.length === 1 ? 'it' : 'them'} here. That says nothing of whether the night is safe.</p>
      </details>
    {/if}
  </div>
{/if}
{#if frost.nearNight() && frost.outside !== false}
  {#if frost.away != null && frost.nearNight()!.tmin >= frost.away}
    <p class="small muted" id="frost-away">The cold-night bar is put away until a night below {temp(frost.away, u, 1)} is forecast. <button class="linkish" type="button" id="frost-back" onclick={() => frost.bringBack()}>Bring it back</button></p>
  {:else}
    <p class="small muted"><button class="linkish" type="button" id="frost-put-away" onclick={() => frost.putAway()}>Put the cold-night bar away</button> until a colder night is forecast. Today and the front page still list every night.</p>
  {/if}
{/if}

<style>
  .fp { margin: 10px 0 0; }
  .nocold { margin: 6px 0; }
  .nocold summary { font-size: var(--fs-sm); padding: 6px 0; cursor: pointer; }
  ul { margin: 4px 0; padding-left: 18px; font-size: var(--fs-sm); }
  li { margin: 2px 0; overflow-wrap: anywhere; }
  .small { font-size: var(--fs-sm); }
  .muted { color: var(--ink3); }
</style>
