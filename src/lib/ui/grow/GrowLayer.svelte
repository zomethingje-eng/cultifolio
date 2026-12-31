<script lang="ts">
  /**
   * What round sixty adds across the private pages, placed once in the layout: the sample collection's banner, on every
   * page before anything runs, and the rest once a page has opened a collection (`GrowLate`). Round 452: the rest acts
   * only then, so it is asked for then, and a reader's page does not wait for it. Not had, a page is without its
   * reminders until the next.
   */
  import { collection } from '$lib/db/open';
  import DemoBar from './DemoBar.svelte';
</script>

<DemoBar />
{#if collection.ready}{#await import('./GrowLate.svelte') then { default: GrowLate }}<GrowLate />{:catch}{/await}{/if}
