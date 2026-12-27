<script lang="ts">
  /**
   * One line for a report's writer, on My plants and on Growers (round 424): their report on a plant is up, or needs a line
   * more or a correction. Only where the collection holds a grower's key and a report posted with it, never in the
   * example; asked of the server once a visit, by the request My reports makes: a second page of the visit asks nothing, nor
   * does a page loaded again or gone back to, and nothing is kept to know it by. Any other device draws nothing and asks nothing. Once it has stood on the screen it is not said again, here or on a device that syncs.
   */
  import { collection } from '$lib/db/open';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import { news } from './news-state.svelte';
  import { SEEN, newsOf, seenOf } from './news';

  /** The same visit still: this page was loaded again, or come back to. */
  const again = () => ['reload', 'back_forward'].includes((performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type ?? '');
  let line = $state<HTMLElement | null>(null);

  $effect(() => {
    if (PAGE_IN_DEMO || !collection.ready || news.asked) return;
    const keys = collection.settingRecord('reports-posted')?.keys;
    if (!collection.grower?.key || !Array.isArray(keys) || !keys.length) return;
    news.asked = true;
    if (again()) return;
    void (async () => {
      const { myReports } = await import('./client');
      const r = await myReports().catch(() => null);
      // Not answered, nothing is said: My reports says why when it is opened.
      if (r?.status !== 200 || !Array.isArray(r.body.reports)) return;
      const said = seenOf(collection.settingRecord(SEEN));
      news.items = newsOf(r.body.reports as Parameters<typeof newsOf>[0], said);
      news.states = Object.fromEntries(news.items.map((n) => [n.rid, n.kind === 'up' ? 'live' : 'down']));
    })();
  });

  // Said once it has been on the screen: kept with the collection, and the line goes with the page it was read on.
  $effect(() => {
    if (!line || !news.items.length || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting) || document.visibilityState !== 'visible') return;
      io.disconnect();
      news.read = true;
      void collection.put('setting', SEEN, { states: { ...seenOf(collection.settingRecord(SEEN)), ...news.states } }).catch(() => { /* not kept: said again on the next visit */ });
    });
    io.observe(line);
    return () => { io.disconnect(); if (news.read) { news.items = []; news.read = false; } };
  });
  const first = $derived(news.items[0]);
</script>

{#if first}
  <p class="small rnews" id="report-news" role="status" bind:this={line}>
    {#if first.kind === 'up'}Your report on <i>{first.species}</i> is up. <a href={first.href}>See it</a>
    {:else}Your report on <i>{first.species}</i> needs {first.kind === 'slip' ? 'a small correction' : 'one more line'} before it can go up. <a href={first.href}>{first.kind === 'slip' ? 'Correct it' : 'Add to it'}</a>{/if}{#if news.items.length > 1}{' '}<a href="/growers/mine">{news.items.length - 1} more in My reports</a>{/if}
  </p>
{/if}

<style>
  .rnews { margin: 0 0 12px; padding: 8px 12px; border-left: 3px solid var(--accent); background: var(--accent-soft); border-radius: 0 var(--r-sm) var(--r-sm) 0; }
</style>
