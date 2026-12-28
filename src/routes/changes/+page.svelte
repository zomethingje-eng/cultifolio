<script lang="ts">
  import SiteHead from '$lib/ui/SiteHead.svelte';
  /**
   * The round records as a changelog (round eighty-seven; plan D6): each round's date, a few plain lines of what changed
   * for a reader, and a link to its full record, newest first. The lines are `$lib/changes/rounds`, written from the
   * records; the front page's "Changed lately" reads the same list (`changedLately`).
   *
   * Round 342 (the reviewer's reply 52): each round's reader sentence (`reader`, the one plain sentence the front page's
   * "Changed lately" and the Atom entry's title read) stands under its heading, before its lines. No version of this page
   * had drawn it, though the round files said it did; without it the lines lost their subject ("a slow font could move
   * the letter up…": which letter).
   *
   * Round 405: the page was one list of every round. It opens with the rounds that ask a reader to look at their own
   * records (`check`) and those that moved printed figures (`figures`); the rounds are folded by month. Round 412: every
   * month is folded, the newest too, and the check says where on the site it is done (`checkAt`). Round 433: the newest five rounds stand
   * after the check, a line each. An address naming a round (#round-392: the front page, the feed) opens its month (`revealHash`).
   */
  import { onMount } from 'svelte';
  import { revealHash, printOpens } from '$lib/ui/about-fold';
  import PageHead from '$lib/ui/PageHead.svelte';
  import AboutNav from '../about/AboutNav.svelte';
  import { ROUNDS, byMonth, recordHref, dayText, REPO } from '$lib/changes/rounds';
  onMount(() => { const a = revealHash(), b = printOpens(); return () => { a(); b(); }; });
</script>

<SiteHead title="Changes" path="/changes" description="What changed on Cultifolio, round by round: a few plain lines for each, with a link to the full record." />
<!-- The feed's link is the layout's, on every page (round 190). -->

<PageHead title="Changes" kick="About" places={false} sub="The site is reviewed and corrected in rounds. Each round's full record is in the source; these are a few lines of each, for a reader." />

<AboutNav at="changes" />

<!-- Round 433 (an outside review): "Last changed" on the front page led here and the newest rounds stood in a closed month. -->
{#snippet short(r: (typeof ROUNDS)[number], text: string, at?: (typeof ROUNDS)[number]['checkAt'])}<li>{text}{#if at}{' '}<a href={at.href}>{at.label}</a>{` ${at.text}`}{/if} <span class="on">{dayText(r.date)}, <a href="#round-{r.n}">round {r.n}</a></span></li>{/snippet}
<div class="short">
  <h2 id="changes-check">Do you need to check something?</h2>
  <ul>{#each ROUNDS as r (r.n)}{#if r.check}{@render short(r, r.check, r.checkAt)}{/if}{/each}</ul>
  <h2 id="changes-newest">The newest rounds</h2>
  <ul>{#each ROUNDS.slice(0, 5) as r (r.n)}{@render short(r, r.reader)}{/each}</ul>
  <h2 id="changes-figures">Figures that changed</h2>
  <ul>{#each ROUNDS as r (r.n)}{#if r.figures}{@render short(r, r.figures)}{/if}{/each}</ul>
</div>

<article class="changes">
  {#each byMonth() as m (m.month)}
    <details class="month">
      <summary><h2>{m.month}</h2> <span class="cnt">{m.rounds.length} round{m.rounds.length === 1 ? '' : 's'}</span></summary>
      {#each m.rounds as r (r.n)}
        <section id="round-{r.n}" aria-labelledby="round-{r.n}-h">
          <h3 id="round-{r.n}-h"><span class="n">Round {r.n}</span> <time datetime={r.date}>{dayText(r.date)}</time></h3>
          <p class="reader">{r.reader}</p>
          <ul>
            {#each r.lines as line, i (i)}<li>{line}</li>{/each}
          </ul>
          <p class="rec"><a href={recordHref(r.n)} rel="noopener">The full record of round {r.n}</a></p>
        </section>
      {/each}
    </details>
  {/each}
  <p class="older">Each date is the day the round's record was finished. Older rounds, and round 83, which kept no record of its own, are in <a href={`${REPO}/tree/main/docs`} rel="noopener">the records in the source</a> and its history.</p>
</article>
<p class="small muted" id="changes-feed">These rounds as a feed, for a feed reader: <a href="/changes.atom">changes.atom</a> (Atom, one entry a round). A public file: no account, nothing kept about who reads it.</p>

<style>
  .changes, .short { max-width: 72ch; }
  .short { margin-bottom: 18px; }
  .short h2, summary h2 { margin: 0; font-family: var(--serif); font-size: var(--fs-2xl); font-weight: 400; }
  .short h2 { margin: 14px 0 6px; }
  .on { color: var(--ink2); font-size: var(--fs-md); }
  summary { cursor: pointer; min-height: var(--tap); padding: 8px 0; border-top: 1px solid var(--ink); }
  summary h2 { display: inline; }
  .cnt { margin-left: 8px; color: var(--ink2); font-size: var(--fs-md); }
  section { border-top: 1px solid var(--rule); padding: 12px 0 4px; }
  h3 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; margin: 0 0 6px; font-family: var(--serif); font-size: var(--fs-lg); font-weight: 400; }
  h3 time { font-size: var(--fs-md); font-weight: 400; color: var(--mut, var(--ink3)); font-variant-numeric: tabular-nums lining-nums; }
  .reader { margin: 0 0 6px; line-height: 1.5; }
  ul { margin: 0 0 6px; padding-left: 1.1rem; }
  li { margin: 4px 0; line-height: 1.5; }
  .rec { margin: 4px 0 10px; font-size: var(--fs-md); }
  .older { margin-top: 18px; padding-top: 12px; border-top: 1px solid var(--rule); color: var(--ink2); font-size: var(--fs-md); }
  /* The repository's address breaks rather than pushing the page sideways at 320 px and 200% text. */
  a { overflow-wrap: anywhere; }
</style>
