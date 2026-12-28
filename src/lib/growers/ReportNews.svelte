<script lang="ts">
  /**
   * One line for a report's writer, on My plants and on Growers (round 424): their report on a plant is up, or needs a line
   * more or a correction. Only where the collection holds a grower's key and a report posted with it, never in the
   * example; asked of the server once a visit, by the request My reports makes: a second page of the visit asks nothing, nor
   * does a page loaded again or gone back to, and nothing is kept to know it by. Any other device draws nothing and asks nothing. That a report is up is not said again once it has stood on the screen, here or on a device that syncs.
   *
   * Round 431: one that needs a line more or a correction, or was taken down, is said until it is posted again, withdrawn or
   * put away here. It is drawn from the collection's record (`keptOf`), which the server's answer keeps true.
   *
   * Design's reply 30: the line came once the server had answered and moved the list under it. A collection that knows a
   * report of its own is with the editor draws the line from the start and says so; the answer changes its words, and the
   * line keeps the height its longest words take (`data-room`, laid unseen in the same place).
   */
  import { collection } from '$lib/db/open';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import { news } from './news-state.svelte';
  import { SEEN, answered, keptOf, newsOf, putAway, seenOf, waitingOf } from './news';

  /** Drawn from the start for a report with the editor: My plants, which is drawn only once the collection opens. Growers is drawn by the server before it, so there the line would itself move the page: it is news alone. */
  let { waiting = false }: { waiting?: boolean } = $props();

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
      const rec = collection.settingRecord(SEEN);
      const mine = r.body.reports as Parameters<typeof newsOf>[0];
      news.items = newsOf(mine, seenOf(rec));
      const next = answered(mine, rec);
      if (next) void collection.put('setting', SEEN, { states: next.states, names: next.names, back: next.back }).catch(() => { /* not kept: read again on the next visit */ });
    })();
  });

  // Said once it has been on the screen: kept with the collection, and the line goes with the page it was read on.
  $effect(() => {
    if (!line || !news.items.length || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting) || document.visibilityState !== 'visible') return;
      io.disconnect();
      news.read = true;
      void collection.put('setting', SEEN, { states: { ...seenOf(collection.settingRecord(SEEN)), ...Object.fromEntries(news.items.map((n) => [n.rid, 'live'])) } }).catch(() => { /* not kept: said again on the next visit */ });
    });
    io.observe(line);
    return () => { io.disconnect(); if (news.read) { news.items = []; news.read = false; } };
  });
  const rec = $derived(PAGE_IN_DEMO || !collection.ready ? null : collection.settingRecord(SEEN));
  const back = $derived(keptOf(rec));
  const items = $derived([...news.items, ...back]);
  const first = $derived(items[0]);
  const waits = $derived(waiting ? waitingOf(rec) : []);
  const away = () => void collection.put('setting', SEEN, putAway(rec)).catch(() => { /* not kept: said again on the next visit */ });
  /** The longest the line can become while it stands, for a report with the editor; kept once the answer is read, so the line does not shrink on the screen. */
  let kept: string | undefined;
  const room = $derived.by(() => (kept = waits.length ? `Your report on ${waits.map((w) => w.species ?? '').sort((a, b) => b.length - a.length)[0]} needs a small correction before it can go up. Correct it Put away` : kept));
  const allUp = $derived(items.every((n) => n.kind === 'up'));
</script>

{#if first || waits.length}
  <p class="small rnews" id="report-news" role="status" data-room={room} bind:this={line}><span>
    {#if items.length > 1}{#if allUp}{items.length} reports are up.{:else}There is news of {items.length} of your reports.{/if} <a href="/growers/mine">See them</a>
    {:else if !first}{#if waits.length > 1}{waits.length} of your reports are with the editor.{:else}Your report{#if waits[0].species}{' '}on <i>{waits[0].species}</i>{/if} is with the editor.{/if}
    {:else if first.kind === 'up'}Your report on <i>{first.species}</i> is up. <a href={first.href}>See it</a>
    {:else if first.kind === 'down'}Your report{#if first.species}{' '}on <i>{first.species}</i>{/if} was taken down: <a href={first.href}>see why</a>
    {:else}Your report{#if first.species}{' '}on <i>{first.species}</i>{/if} needs {first.kind === 'slip' ? 'a small correction' : 'one more line'} before it can go up. <a href={first.href}>{first.kind === 'slip' ? 'Correct it' : 'Add to it'}</a>{/if}{#if back.length}{' '}<button class="linkish" type="button" onclick={away}>Put away</button>{/if}
  </span></p>
{/if}

<style>
  .rnews { display: grid; align-items: center; margin: 0 0 12px; padding: 8px 12px; border-left: 3px solid var(--accent); background: var(--accent-soft); border-radius: 0 var(--r-sm) var(--r-sm) 0; }
  .rnews > span, .rnews[data-room]::after { grid-area: 1 / 1; min-width: 0; overflow-wrap: anywhere; }
  .rnews[data-room]::after { content: attr(data-room); visibility: hidden; }
</style>
