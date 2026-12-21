<script lang="ts">
  /** The front page's first lines (round 360): the headline and what a look-up shows. The search box follows it. */
  import { SITE_REACH } from '$lib/ui/site-words';
  import type { Snippet } from 'svelte';
  let { nights, children }: { nights: number; children?: Snippet } = $props();
</script>

<section class="frontpitch" aria-labelledby="front-h">
  <p class="sechead frontkick">{SITE_REACH}</p>
  <!-- Round 271 (UX-5 part 3, items 1 to 3; the owner's ruling): the three parts of the site, the second in green. Where a
       species has no native range or is a cultigen its page says so; the owner does not count this headline as a break of rule 5. -->
  <h1 id="front-h"><span>Where each plant grows wild.</span> <span class="hg">How others grow it.</span> <span>A record of your own.</span></h1>
  <p class="frontwhat">Look up a plant and see the climate it comes from: every month of the year, and, for most, the coldest nights in {nights} years. Every figure shows where it came from.</p>
  {@render children?.()}
</section>

<style>
  .frontpitch { padding: 40px 0 14px; max-width: 54rem; }
  .frontkick { margin: 0; letter-spacing: 0.12em; }
  /* Under 420 px the eyebrow keeps room for two lines: in a wider fallback face (Linux's) it wraps where the web face does
     not, and the headline under it moved by a line as the web face arrived (GitHub's gate in WebKit, 17 December:
     r67h engines 4 and r69p P4). Round 360 takes that room back by setting it closer on a phone: 243 of a 320 px phone's 288 px, so no face wraps it, and larger text still may. */
  h1 { margin: 14px 0 0; font-weight: 400; font-size: 2.625rem; line-height: 1.14; text-wrap: nowrap; }
  h1 span { display: block; }
  @media (max-width: 999px) and (min-width: 641px) { h1 { font-size: 2rem; } }
  .hg { color: var(--accent); }
  .frontwhat { margin: 14px 0 0; font-size: 1.125rem; line-height: 1.5; color: var(--ink2); max-width: 40rem; }
  @media (max-width: 640px) {
    .frontpitch { padding: 14px 0 6px; }
    .frontkick { font-size: 0.6875rem; letter-spacing: 0.06em; }
    /* Each part one line: 13.8em at the longest, sized to the screen so it keeps 7% of its box free in every face. */
    h1 { font-size: min(1.75rem, calc((100vw - 47px) * 0.066)); margin-top: 6px; }
    /* Four lines' room, whether a face sets the last word on the third or the fourth, so nothing under it moves. */
    .frontwhat { font-size: 0.9375rem; line-height: 1.45; margin-top: 8px; min-height: 5.8em; }
  }
</style>
