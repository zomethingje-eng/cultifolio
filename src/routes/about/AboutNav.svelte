<script lang="ts">
  /**
   * The about pages' own row of links (round eighty-seven; plan D5, D6), one row on every one of them, the page being read
   * marked. A plain row of links, as the look asks of a list in a nav (`plain`: underlined on hover), not the segmented
   * pill the two pages had. Round 198 (the review hand-off's 72.20): the row is the one list ($lib/ui/about-pages), the
   * order More and the footer use too, Privacy and Posting terms in it; More's "All about pages" leads here (#about-pages).
   */
  import { ABOUT_PAGES } from '$lib/ui/about-pages';
  import { onMount } from 'svelte';
  let { at }: { at: string } = $props();
  /**
   * Round 260 (the UX hand-off's 94.4): under 700 px the row is one line that scrolls sideways, with the fading edge of
   * `.scroll-x.cue`, where it wrapped to three rows (133 px at 390 px, "Posting terms" alone on the third); the page being
   * read is scrolled into view, and the edge goes once the row is scrolled to its end.
   */
  let row = $state<HTMLElement | null>(null);
  let atEnd = $state(false);
  const measure = () => { if (row) atEnd = row.scrollLeft + row.clientWidth >= row.scrollWidth - 2; };
  onMount(() => {
    const on = row?.querySelector<HTMLElement>('a.on');
    if (row && on && row.scrollWidth > row.clientWidth) row.scrollLeft = Math.max(0, on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2);
    measure();
  });
</script>

<nav class="aboutnav scroll-x cue" class:end={atEnd} id="about-pages" aria-label="About pages" bind:this={row} onscroll={measure}>
  <ul>
    {#each ABOUT_PAGES as l (l.id)}
      <li><a class="plain hit" class:on={l.id === at} href={l.href} aria-current={l.id === at ? 'page' : undefined}>{l.label}</a></li>
    {/each}
  </ul>
</nav>

<style>
  .aboutnav { margin: 0 0 18px; border-bottom: 1px solid var(--rule); }
  .aboutnav ul { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0 20px; }
  /* 44 px under a finger, the words whole at 200% text: the row wraps, a link never breaks inside a word. */
  .aboutnav a { display: inline-flex; align-items: center; min-height: var(--tap); color: var(--link, var(--accent)); text-decoration: none; white-space: nowrap; font-size: var(--fs-md); }
  .aboutnav a:hover { color: var(--hov, var(--ink)); text-decoration: underline; }
  .aboutnav a.on { color: var(--ink); font-weight: 600; box-shadow: inset 0 -2px 0 var(--ink); }
  .aboutnav a.on:hover { text-decoration: none; }
  /* Wide enough for one row, nothing scrolls and no edge fades (the row fits from 700 px up). */
  @media (min-width: 700px) { nav.aboutnav.cue { -webkit-mask-image: none; mask-image: none; overflow-x: visible; } }
  @media (max-width: 699.98px) { .aboutnav ul { flex-wrap: nowrap; } .aboutnav li:last-child { padding-right: 28px; } }
</style>
