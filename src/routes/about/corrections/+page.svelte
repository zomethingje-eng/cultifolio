<script lang="ts">
  /**
   * Corrections (round 145; GROWERS 44 b): the public end of the log (rule 6). The list the editor keeps in the repo
   * (corrections/corrections.json): each line the page, what was wrong, whose error it was and what was done. Problems a
   * reader reports reach the editor's desk; one not yet looked at is not yet checked, never "no problems" (rule 2), and
   * the page says so.
   */
  import PageHead from '$lib/ui/PageHead.svelte';
  import AboutNav from '../AboutNav.svelte';
  import { setCrumb } from '$lib/ui/crumb.svelte';
  import { corrections, doneWords } from '$lib/corrections';
  import { dayText } from '$lib/changes/rounds';
  $effect(() => {
    setCrumb([{ label: 'About', href: '/about' }, { label: 'Corrections' }]);
    return () => setCrumb([]);
  });
  const c = corrections();
</script>

<svelte:head><title>Corrections · Cultifolio</title><meta name="description" content="What was wrong on Cultifolio's species pages, whose error it was, and what was done about it." /></svelte:head>
<PageHead title="Corrections" sub="What was wrong on a species page, whose error it was, and what was done." />
<AboutNav at="corrections" />

<p class="lead">Every figure here comes from a public source, and sources make mistakes, as this site does. When something is found wrong, it is listed here: the source's error as the source's, this site's as this site's. Once the editor's desk is open, a reader can report a problem from any species page, beside "Cite this page"; it goes to the editor, who checks it against the source. Nothing a reader sends changes a figure by itself.</p>

{#if c.entries.length}
  <ol class="corr" id="corrections-list">
    {#each c.entries as e, i (e.day + i)}
      <li>
        <span class="day mono">{e.day}</span>
        <span class="pg">{#if e.page}<a href="/species/{e.page}">/species/{e.page}</a>{:else}The site as a whole{/if}</span>
        <span class="what">{e.what}</span>
        <span class="whose">{e.whose === 'source' ? `${e.source}'s error` : "This site's error"} · {doneWords(e)}.</span>
      </li>
    {/each}
  </ol>
{:else}
  <p id="corrections-none">No correction is listed yet: the list starts on {dayText(c.from)}. Problems reported and not yet looked at are not yet checked, which is not the same as none. Changes made before the list began are on <a href="/changes">Changes</a>, each with its round's record.</p>
{/if}

<style>
  .lead { max-width: 42rem; }
  .corr { list-style: none; margin: 0; padding: 0; max-width: 48rem; }
  .corr li { display: grid; gap: 2px; padding: 10px 0; border-bottom: 1px solid var(--rule); }
  .day { color: var(--ink3); font-size: var(--fs-sm); }
  .whose { color: var(--ink2); font-size: var(--fs-sm); }
  #corrections-none { max-width: 42rem; }
</style>
