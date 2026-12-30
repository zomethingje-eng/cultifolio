<script lang="ts">
  /** The front page's first lines (round 360): the headline and what a look-up shows. The search box follows it. */
  import { SITE_REACH } from '$lib/ui/site-words';
  import type { Snippet } from 'svelte';
  let { nights, sources, browse = '/?by=genus', children }: { nights: number; sources: number; browse?: string; children?: Snippet } = $props();
</script>

<section class="frontpitch" aria-labelledby="front-h">
  <p class="sechead frontkick">{SITE_REACH}</p>
  <!-- Round 271 (UX-5 part 3, items 1 to 3; the owner's ruling): the three parts of the site, the second in green. Where a
       species has no native range or is a cultigen its page says so; the owner does not count this headline as a break of rule 5. -->
  <!-- Round 411: each line is the way to where it is done; the words and their size are as they were. -->
  <h1 id="front-h"><span><a href={browse}>Where each plant grows wild.</a></span> <span class="hg"><a href="/growers">How others grow it.</a></span> <span><a href="/plants">A record of your own.</a></span></h1>
  <p class="frontwhat">Look up a plant and see the climate it comes from: every month of the year, and, for most, the coldest nights in {nights} years. Every figure shows where it came from.</p>
  <!-- Round 448 (the reviewer): no page has every part, and no page draws on every source. Round 447 (the owner: the words said little of what a page holds). From 641 px: on a phone the search box stays on the first screen, and the list of what a page holds is further down. -->
  <p class="frontholds">Where our {sources} sources hold them, pages also give native range, flowering months, photographs, conservation status, recorded uses and published papers.</p>
  {@render children?.()}
</section>

<style>
  .frontpitch { padding: 40px 0 14px; max-width: 54rem; }
  .frontkick { margin: 0; }
  /* On a phone the line over the headline (longer since round 353) is two lines at every width and in every face: left to
     its box it was one line at 430 px in the web face and two before it arrived, and the headline moved (r360b 6). */
  h1 { margin: 14px 0 0; font-weight: 400; font-size: 2.625rem; line-height: 1.14; text-wrap: nowrap; }
  h1 span { display: block; }
  /* A finger's 44 px, laid behind the three lines, so a press on one line is never the next one's. */
  h1 { isolation: isolate; }
  h1 a { display: block; width: fit-content; position: relative; color: inherit; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 0.2em; text-decoration-skip-ink: auto; text-decoration-color: var(--rule); }
  h1 a::after { content: ''; position: absolute; z-index: -1; left: 0; right: 0; top: 50%; height: var(--tap); transform: translateY(-50%); }
  h1 a:hover { text-decoration-color: currentColor; }
  /* To 1,099 px (round 396; the outside review's C 30): from 1,000 to 1,057 px the first line ran under the plant's card. */
  @media (max-width: 1099px) and (min-width: 641px) { h1 { font-size: 2rem; } }
  @media (max-width: 999px) and (min-width: 900px) { h1 { font-size: min(2rem, 3.2vw); } }
  .hg { color: var(--accent); }
  .frontwhat { margin: 14px 0 0; font-size: 1.125rem; line-height: 1.5; color: var(--ink2); max-width: 40rem; }
  .frontholds { margin: 10px 0 0; font-size: 1rem; line-height: 1.5; color: var(--ink2); max-width: 40rem; }
  /* From 1,033 to 1,068 px it is two lines in one face and three in another (round 447: GitHub's stand-in, at 1,024 px with the words of that round): three lines' room there. */
  @media (min-width: 900px) and (max-width: 1099px) { .frontholds { min-height: 4.5em; } }
  @media (max-width: 640px) {
    .frontholds { display: none; }
    .frontpitch { padding: 14px 0 6px; }
    /* 17rem: out of capitals (round 417) the line is 290 px in the web face and 309 to 322 in the others, so 20rem was one line or two. */
    .frontkick { font-size: 0.6875rem; max-width: 17rem; text-wrap: balance; }
    /* Each part one line: 13.8em at the longest, sized to the screen so it keeps 7% of its box free in every face. */
    h1 { font-size: min(1.75rem, calc((100vw - 47px) * 0.066)); margin-top: 6px; }
    /* Four lines' room, whether a face sets the last word on the third or the fourth, so nothing under it moves. */
    .frontwhat { font-size: 0.9375rem; line-height: 1.45; margin-top: 8px; min-height: 5.8em; }
  }
</style>
