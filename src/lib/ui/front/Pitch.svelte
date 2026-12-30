<script lang="ts">
  /** The front page's first lines (round 360): the headline and what a look-up shows. The search box follows it. */
  import { SITE_REACH } from '$lib/ui/site-words';
  import type { Snippet } from 'svelte';
  let { nights, browse = '/?by=genus', children }: { nights: number; browse?: string; children?: Snippet } = $props();
</script>

<section class="frontpitch" aria-labelledby="front-h">
  <p class="sechead frontkick">{SITE_REACH}</p>
  <!-- Round 271 (UX-5 part 3, items 1 to 3; the owner's ruling): the three parts of the site, the second in green. Where a
       species has no native range or is a cultigen its page says so; the owner does not count this headline as a break of rule 5. -->
  <!-- Round 411: each line is the way to where it is done; the words and their size are as they were. -->
  <h1 id="front-h"><span><a href={browse}>Where each plant grows wild.</a></span> <span class="hg"><a href="/growers">How others grow it.</a></span> <span><a href="/plants">A record of your own.</a></span></h1>
  <!-- Round 449 (the owner): what a page holds beside its climate is said here, in place of a line of its own (rounds 447 and 448). "When known": no page has every part (the reviewer); a native range is on 77,093 of 77,236 pages and a climate on 58,358, so the range alone stands before it. -->
  <p class="frontwhat">Look up a species for its native range and, when known, its habitat climate, coldest nights in {nights} years, flowering, conservation status, uses and papers. Every figure cites its source.</p>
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
  /* Beside the plant's card it is four lines to 995 px and three from 1,020: between them, the face's (round 449). */
  @media (min-width: 900px) and (max-width: 1039px) { .frontwhat { min-height: 6em; } }
  @media (max-width: 640px) {
    .frontpitch { padding: 14px 0 6px; }
    /* 17rem: out of capitals (round 417) the line is 290 px in the web face and 309 to 322 in the others, so 20rem was one line or two. */
    .frontkick { font-size: 0.6875rem; max-width: 17rem; text-wrap: balance; }
    /* Each part one line: 13.8em at the longest, sized to the screen so it keeps 7% of its box free in every face. */
    h1 { font-size: min(1.75rem, calc((100vw - 47px) * 0.066)); margin-top: 6px; }
    /* Four lines' room, whether a face sets the last word on the third or the fourth, so nothing under it moves. */
    .frontwhat { font-size: 0.9375rem; line-height: 1.45; margin-top: 8px; min-height: 5.8em; }
  }
  /* Five lines' room to 359 px (round 449): between 334 and 347 px it is four or five by the face. */
  @media (max-width: 359px) { .frontwhat { min-height: 7.25em; } }
</style>
