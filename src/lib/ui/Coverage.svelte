<script lang="ts">
  /**
   * Round 196 (the review hand-off's 72): how much of the reference has a habitat climate and cold figures, and why the rest
   * has none, read from /api/coverage once the page runs (`$lib/browse/coverage`), the reference as it stands (rule 5).
   * Until it answers, and offline, nothing is counted, and the page says so, never a count of another day or none (rule 2).
   * `sentence` for /about's "What this is not"; `table` for /about/how's coverage of the families growers ask about.
   * What draws the counts comes with them (joined with rounds 429 to 433), and not in the page's first download: nothing of it
   * can be shown before the answer.
   */
  import { onMount, type Component } from 'svelte';
  import type { Coverage } from '$lib/browse/coverage';
  let { as }: { as: 'sentence' | 'table' } = $props();
  let cov = $state.raw<Coverage | null>(null);
  let Now = $state.raw<Component<{ as: 'sentence' | 'table'; cov: Coverage }> | null>(null);
  let asked = $state(false);
  onMount(() => {
    void Promise.all([import('$lib/browse/coverage').then((c) => c.liveCoverage()), import('./CoverageNow.svelte')])
      .then(([c, m]) => { Now = m.default; cov = c; })
      .catch(() => { /* not read: said so */ })
      .finally(() => (asked = true));
  });
</script>

{#if cov && Now}
  <Now {as} {cov} />
{:else if as === 'sentence'}
  <p id="coverage-now">{asked ? 'How many pages have no habitat climate could not be read just now: it is not counted here.' : 'How many pages have no habitat climate is read from the reference once this page runs.'} <a href="/about/how#coverage">Coverage by family</a>.</p>
{:else}
  <p id="coverage-table">{asked ? 'The coverage could not be read just now: it is not counted here.' : 'The coverage is read from the reference once this page runs.'}</p>
{/if}
