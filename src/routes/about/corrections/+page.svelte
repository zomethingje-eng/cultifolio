<script lang="ts">
  import SiteHead from '$lib/ui/SiteHead.svelte';
  /**
   * Corrections (round 145; GROWERS 44 b): the public end of the log (rule 6). The list the editor keeps in the repo
   * (corrections/corrections.json): each line the page, what was wrong, whose error it was and what was done. Problems a
   * reader reports reach the editor's desk; one not yet looked at is not yet checked, never "no problems" (rule 2), and
   * the page says so.
   */
  import PageHead from '$lib/ui/PageHead.svelte';
  import AboutNav from '../AboutNav.svelte';
  import { corrections, doneWords, reasonShown, whoseWords } from '$lib/corrections';
  import { dayText } from '$lib/changes/rounds';
  import { HAND } from '$lib/core/hand-list';
  import { COUNTS_ON, countText } from '$lib/ui/about-counts';
  import DeskOpen from '$lib/ui/DeskOpen.svelte';
  const c = corrections();
</script>

<SiteHead title="Corrections" path="/about/corrections" description="What was wrong on Cultifolio's species pages, whose error it was, and what was done about it." />
<PageHead title="Corrections" kick="About" places={false} sub="What was wrong on a species page, whose error it was, and what was done." />
<AboutNav at="corrections" />

<p class="lead">Every figure here comes from a public source, and sources make mistakes, as this site does. When something is found wrong, it is listed here: the source's error as the source's, this site's as this site's. A reader can report a problem from any species page, beside "Cite this page"; it goes to the editor, who checks it against the source. Nothing a reader sends changes a figure by itself. Where other sources contradict one source's figure for a plant, that figure can be kept off its page; the list names the figure, the reason and the sources that contradict it.</p>
<p id="desk-open"><DeskOpen /></p>

{#if c.entries.length}
  <ol class="corr" id="corrections-list">
    {#each c.entries as e, i (e.day + i)}
      <li>
        <span class="day mono">{e.day}</span>
        <span class="pg">{#if e.page}<a href="/species/{e.page}">/species/{e.page}</a>{:else}The site as a whole{/if}</span>
        <span class="what">{e.what}</span>
        <span class="whose">{whoseWords(e)} · {doneWords(e)}{#if e.done === 'fixed'}{': '}<a href="/changes#round-{e.round}">what changed</a>{/if}.</span>
      </li>
    {/each}
  </ol>
  <p id="corrections-unchecked">Problems reported and not yet looked at are not yet checked, so they are not on this list.</p>
{:else}
  <p id="corrections-none">No correction is listed yet: the list starts on {dayText(c.from)}. Problems reported and not yet looked at are not yet checked, which is not the same as none. Changes made before the list began are on <a href="/changes">Changes</a>, each with its round's record.</p>
{/if}

<!-- Round 176 (the review hand-off's 67): the hand list, the one short list of exceptions to the rules that choose a page's heading name and photographs, every entry with its reason and day (rule 6). -->
<h2 id="hand-list">The hand list</h2>
<p class="lead">A few exceptions to the rules that choose a page's English heading, its photographs and its GBIF key are kept by hand. The list sets a name back or a photograph aside, or puts a photograph first; it never adds a name or a photograph. A GBIF key given by hand is the owner's decision, and its page says so. Each entry says why and on what day.</p>
<h3 id="hand-names">Names kept from heading a page ({HAND.names.length})</h3>
{#if HAND.names.length}
  <ul class="corr" id="hand-names-list">
    {#each HAND.names as n, i (n.name + i)}
      <li><span class="day mono">{n.day}</span><span class="what">"{n.name}"{n.page ? ` on /species/${n.page}` : ', on every page'}</span><span class="whose">{reasonShown(n.why)}</span></li>
    {/each}
  </ul>
{:else}<p>None.</p>{/if}
<!-- Round 308 (the owner's ruling of 17 December 2026 on the reviewer's reply 25): a rule sets back every name holding its word, on every page, where an entry names one name. The count is the index step's, of the day the about pages' counts were written. -->
<h3 id="hand-rules">Words that set a name back ({HAND.rules?.length ?? 0})</h3>
{#if HAND.rules?.length}
  <p id="hand-rules-what">A name holding one of these words never leads a page, and is not among the first three names shown. This holds on every page, now and later, so no page needs an entry of its own. The name stays in the page's data and in the search; under the page's heading it is shown fourth, behind "more", where the page has three other names or more, and not at all where it has fewer.</p>
  <ul class="corr" id="hand-rules-list">
    {#each HAND.rules as r (r.word)}
      {@const rf = COUNTS_ON.ruleFirst?.[r.word]}
      <li><span class="day mono">{r.day}</span><span class="what">Every English name holding "{r.word}"{#if rf}; on {rf.on} it set the first name back on {countText(rf.n)} page{rf.n === 1 ? '' : 's'}{/if}</span><span class="whose">{reasonShown(r.why)}</span></li>
    {/each}
  </ul>
{:else}<p>None.</p>{/if}
<h3 id="hand-photos">Photographs ({HAND.photos.length})</h3>
{#if HAND.photos.length}
  <ul class="corr" id="hand-photos-list">
    {#each HAND.photos as p, i (p.src + p.id + i)}
      <li><span class="day mono">{p.day}</span><span class="what">{p.src} {p.id}: {p.do === 'lead' ? 'leads' : 'not shown'}{p.page ? ` on /species/${p.page}` : ''}</span><span class="whose">{reasonShown(p.why)}</span></li>
    {/each}
  </ul>
{:else}<p id="hand-photos-none">No photograph is on the list yet.</p>{/if}
<!-- Round 192 (the review hand-off's 67.8; the owner's decision of 4 December 2026): the list's one kind that adds a match. -->
<h3 id="hand-keys">GBIF keys matched by hand ({HAND.keys.length})</h3>
<p>A page Kew accepts that GBIF's backbone holds under no name the rule reads can be given one GBIF key by hand, by the owner's decision. Its page reads that key's records and photographs, says the match is by hand, and leaves out record by record the names GBIF files under the key that Kew's file is not shown to hold as this plant.</p>
{#if HAND.keys.length}
  <ul class="corr" id="hand-keys-list">
    {#each HAND.keys as k (k.pageId + k.key)}
      <li><span class="day mono">{k.day}</span><span class="what"><a href="/species/{k.page}">/species/{k.page}</a> reads GBIF's key <a href="https://www.gbif.org/species/{k.key}" rel="noopener">{k.key}</a>, {k.label}{k.except?.length ? `; ${k.except.length} keys GBIF files under it left out` : ''}</span><span class="whose">{reasonShown(k.why)}</span></li>
    {/each}
  </ul>
{:else}<p>None.</p>{/if}

<style>
  .lead { max-width: 42rem; }
  .corr { list-style: none; margin: 0; padding: 0; max-width: 48rem; }
  .corr li { display: grid; gap: 2px; padding: 10px 0; border-bottom: 1px solid var(--rule); }
  .day { color: var(--ink3); font-size: var(--fs-sm); }
  .whose { color: var(--ink2); font-size: var(--fs-sm); }
  #corrections-none, #corrections-unchecked { max-width: 42rem; }
</style>
