<script lang="ts">
  /** The coverage as counted, drawn once it has answered: `Coverage.svelte` loads this then, with the counts. */
  import type { Coverage } from '$lib/browse/coverage';
  import { countText as n } from '$lib/ui/about-counts';
  let { as, cov }: { as: 'sentence' | 'table'; cov: Coverage } = $props();
  const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : '');
  const without = (c: { species: number; ok: number }) => c.species - c.ok;
</script>

{#if as === 'sentence'}
  {@const a = cov.all}
  <p id="coverage-now">Of the reference's {n(a.species)} species pages, {n(without(a))} have no habitat climate. For {n(a.none)}, no wild record was placed well enough inside a verified native range, the range could not be verified, or the plant is a cultigen or a seagrass; {n(a.refused)} were refused by a source; {n(a.pending)} are not built yet or have no GBIF key, so their records were not asked. Each page says which. {#if a.okNoLow === null}Which of the {n(a.ok)} with a climate show no cold figures is not counted in this build.{:else}Of the {n(a.ok)} with a climate, {n(a.okNoLow)} have no cold figures: none were read at the typical spot, the cell is mostly sea, or they were set aside.{/if} <a href="/about/how#coverage">Coverage by family</a>.</p>
{:else}
  <div class="tablewrap" role="region" aria-label="Coverage by family" tabindex="-1">
    <table id="coverage-table">
      <thead><tr><th scope="col">Family</th><th scope="col">Species</th><th scope="col">With a habitat climate</th><th scope="col">No record placed in range</th><th scope="col">Refused</th><th scope="col">Not built or not asked</th></tr></thead>
      <tbody>
        {#each cov.families as f (f.family)}
          <tr><th scope="row"><a href="/family/{f.slug}">{f.family}</a> <span class="door">({f.door})</span></th><td>{n(f.species)}</td><td>{n(f.ok)} <span class="door">{pct(f.ok, f.species)}</span></td><td>{n(f.none)}</td><td>{n(f.refused)}</td><td>{n(f.pending)}</td></tr>
        {/each}
        <tr class="all"><th scope="row">The whole reference</th><td>{n(cov.all.species)}</td><td>{n(cov.all.ok)} <span class="door">{pct(cov.all.ok, cov.all.species)}</span></td><td>{n(cov.all.none)}</td><td>{n(cov.all.refused)}</td><td>{n(cov.all.pending)}</td></tr>
      </tbody>
    </table>
  </div>
{/if}

<style>
  table { border-collapse: collapse; font-size: var(--fs-sm); font-variant-numeric: tabular-nums lining-nums; }
  th, td { padding: 4px 10px 4px 0; text-align: right; border-bottom: 1px solid var(--rule); vertical-align: top; }
  th[scope='row'], thead th:first-child { text-align: left; }
  thead th { font-weight: 600; }
  .door { color: var(--mut, var(--ink3)); }
  tr.all th, tr.all td { font-weight: 600; }
  .tablewrap { overflow-x: auto; max-width: 100%; }
</style>
