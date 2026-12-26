<script lang="ts">
  /**
   * "This month where they grow wild" (its heading since round 365), the foot of Today's jobs (round 179; the review hand-off's 74, decision 7, mock 7):
   * one row a species grown, where the reader keeps it, and the habitat's month with its figures, a line where the month
   * is a turn in that habitat's year (`$climate/habitat-month`), five rows and then "Show all N species". A species with no
   * habitat climate is listed, with why; sheets that did not answer are said as not read. Read from the sheets the device
   * reads by hash bucket, so no plant's name is sent to the server. It says what a habitat is doing, never what to do.
   */
  import { collection } from '$lib/db/open';
  import { kindOf, type Accession } from '$lib/db/types';
  import { speciesSlug } from '$core/names';
  import { sheetsOr, isUnreached, type Sheet } from '$lib/ui/index.svelte';
  import { units } from '$lib/ui/units.svelte';
  import { readerLat } from '$lib/ui/site.svelte';
  import { temp, rain } from '$core/units';
  import { climateReason } from '$dossier/range-via';
  import { MON } from '$core/runs';
  import { habitatMonth, rowOrder, HABITAT_ROWS, type HabitatMonth } from '$climate/habitat-month';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import HemiChoice from '$lib/ui/HemiChoice.svelte';
  import { tick } from 'svelte';

  let { month }: { month: number } = $props();

  type Group = { slug: string; name: string; species: boolean; plants: Accession[]; added: string | null };
  const groups = $derived.by<Group[]>(() => {
    if (!collection.ready) return [];
    const by = new Map<string, Group>();
    for (const a of collection.accessions) {
      if (a.status !== 'growing' || a.deacc || !a.taxonName) continue;
      const slug = speciesSlug(a.taxonName);
      const g = by.get(slug) ?? { slug, name: a.taxonName, species: kindOf(a) !== 'hybrid', plants: [], added: null };
      g.plants.push(a);
      const d = collection.madeOn('accession', a.id);
      if (d && (!g.added || d > g.added)) g.added = d;
      by.set(slug, g);
    }
    return [...by.values()];
  });

  let sheets = $state<Map<string, Sheet> | null>(null);
  let failed = $state(false);
  let asked = '';
  $effect(() => {
    const slugs = groups.filter((g) => g.species).map((g) => g.slug);
    const want = slugs.join('|');
    if (!slugs.length || want === asked) return;
    asked = want;
    void sheetsOr(slugs).then((m) => {
      if (asked !== want) return;
      if (isUnreached(m)) { failed = true; asked = ''; return; } // asked again on the next change or visit
      failed = false; sheets = m;
    }, () => { if (asked === want) { failed = true; asked = ''; } });
  });

  const where = (g: Group) => {
    const names = [...new Set(g.plants.map((a) => (a.locationId ? collection.location(a.locationId)?.name : null) ?? 'no space'))];
    const place = names.length > 2 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(', ');
    return g.plants.length > 1 ? `${place} · ${g.plants.length} plants` : place;
  };
  /** Why a species has no habitat month: the sheet's own status, or the reference's answer. */
  const why = (g: Group): string => {
    if (!g.species) return 'a hybrid: no habitat of its own';
    if (failed && !sheets) return 'not read: the reference did not answer';
    if (!sheets) return 'reading';
    const s = sheets.get(g.slug);
    if (!s) return 'no species page under this name';
    const c = s.climate;
    if (c.status === 'ok') return 'no habitat climate';
    if (c.status === 'pending') return 'no habitat climate: not worked out yet';
    if (c.status === 'refused') return 'no habitat climate: a source did not answer when its page was built';
    return `no habitat climate${c.detail ? `: ${climateReason(c.detail)}` : ''}`;
  };

  type Row = Group & { hm: HabitatMonth | null; shows: boolean; turn: boolean; where: string };
  const lat = $derived(readerLat(collection.locations));
  /** The question goes with its answer (round 380): focus goes to the section's heading. */
  const answered = () => void tick().then(() => document.getElementById('habitat-months-h')?.focus());
  const rows = $derived.by<Row[]>(() => rowOrder(groups.map((g) => {
    const s = sheets?.get(g.slug);
    const hm = s && g.species ? habitatMonth(s, month, lat) : null;
    return { ...g, hm, shows: !!hm, turn: !!hm?.turn, where: where(g) };
  })));
  let all = $state(false);
  const shown = $derived(all ? rows : rows.slice(0, HABITAT_ROWS));
  const rest = $derived(rows.slice(HABITAT_ROWS));
  const restNone = $derived(rest.filter((r) => !r.hm).length);
  const noneAll = $derived(rows.filter((r) => !r.hm).length);
  const u = $derived(units.current);
  /** The rows are ordered by what the sheets say: until they answer, as many empty rows of the same height are drawn, so no row moves under the reader when they do. */
  const settled = $derived(sheets !== null || failed || !groups.some((g) => g.species));
</script>

{#if rows.length}
  <section class="hm" id="habitat-months" aria-labelledby="habitat-months-h">
    <h2 id="habitat-months-h" tabindex="-1">This month where they grow wild</h2>
    <!-- With no hemisphere said, the calendar's own month at each habitat, and the question (round 380): it was "for you", as the north. -->
    {#if lat == null}<p class="small muted lead" id="habitat-months-ask">{MON[month - 1]} at each habitat. <HemiChoice id="habitat-months-hemi" onpick={answered} /></p>
    {:else}<p class="small muted lead">{MON[month - 1]} for you. Each habitat's figures are for the same point in its own year.</p>{/if}
    <ul>
      {#if !settled}{#each shown as r (r.slug)}<li class="ph" aria-hidden="true"></li>{/each}{:else}
      {#each shown as r (r.slug)}
        <li data-slug={r.slug}>
          <p class="who">{#if r.species}<a href="/species/{r.slug}#year-readout"><SpeciesName name={r.name} /></a>{:else}<SpeciesName name={r.name} />{/if}{' '}<span class="where">{r.where}</span></p>
          {#if r.hm}
            <p class="figs">{r.hm.atName} there{lat == null && r.hm.south != null ? ` (${r.hm.south ? 'southern' : 'northern'} hemisphere)` : ''}: days <b class="heat">{temp(r.hm.m.tmax, u, 1)}</b>, nights <b class="cold">{temp(r.hm.m.tmin, u, 1)}</b>, rain <b class="rain">{rain(r.hm.m.precipMm, u)}</b>{r.hm.high ? ', reads high' : ''}</p>
            {#if r.hm.turn}<p class="turn">{r.hm.turn}</p>{/if}
          {:else}
            <p class="none">{why(r)}</p>
          {/if}
        </li>
      {/each}{/if}
    </ul>
    {#if rest.length && !all}
      <p class="more"><button type="button" class="linkish" id="habitat-months-more" onclick={() => (all = true)}>Show all {rows.length} species</button>{#if restNone}<span class="muted">{' · '}{restNone === 1 ? 'one has' : `${restNone} have`} no habitat month to show</span>{/if}</p>
    {:else if all && noneAll && rest.length}
      <p class="more muted">{noneAll === 1 ? 'One has' : `${noneAll} have`} no habitat month to show.</p>
    {/if}
    <p class="small muted src" id="habitat-months-src">The median month across each habitat's grid cells, CHELSA V2.1, 1981–2010, as each species page gives it; each species page says the day its figures were read. {lat == null ? "Months are the habitat's own until you say which hemisphere you grow in." : 'Months are moved six for your hemisphere where the species page moves them.'} It says what the habitat is doing, not what to do.</p>
  </section>
{/if}

<style>
  .hm { margin: 0 0 20px; padding: 14px 16px; border: 1px solid var(--rule); border-radius: 8px; }
  h2 { font-size: var(--fs-lg); margin: 0; }
  .lead { margin: 2px 0 6px; }
  ul { list-style: none; margin: 0; padding: 0; }
  /* Room for the name, the figures and a turn from the first frame: the figures arrive with the sheets, and a row that
     grew then moved Today's stops under it. */
  li { padding: 8px 0; border-bottom: 1px solid var(--rule); overflow-wrap: anywhere; min-height: calc(3 * 1.5 * var(--fs-sm) + 16px); }
  li p { margin: 0; }
  /* Round 274b (UX-5 6.3, board 29): each figure in its measure's colour, as the species page draws them. */
  .figs b.heat { color: var(--m-heat); }
  .figs b.cold { color: var(--m-cold); }
  .figs b.rain { color: var(--m-rain); }
  .who { font-size: var(--fs-md); }
  .who a { color: var(--ink); }
  .where { font-size: var(--fs-sm); color: var(--ink3); }
  .figs { font-size: var(--fs-sm); }
  .turn { font-size: var(--fs-sm); color: var(--ink2); }
  .none { font-size: var(--fs-sm); color: var(--ink3); }
  .more { margin: 8px 0 0; font-size: var(--fs-sm); }
  .more .linkish { min-height: var(--tap); }
  .src { margin: 8px 0 0; }
  .small { font-size: var(--fs-sm); }
  .muted { color: var(--ink3); }
</style>
