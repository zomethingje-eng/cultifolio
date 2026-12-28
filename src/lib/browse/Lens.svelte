<script lang="ts">
  /**
   * The collection lens's own section on a region's, a genus's or a family's page (round eighty-seven, C8; LensRegion in
   * the round's mockups, in its look): how many of the page's species the grower grows now and which plants of theirs
   * belong here, each linked to its own page, with All, Yours and Not yours for the results (in this tab only), and
   * a way to turn the lens off. On a region's page, the regions next door with how many of each the grower grows.
   *
   * Shown only to a device whose collection holds a plant growing; worked out in this browser (`LensState`), never on
   * the server.
   */
  import { collection } from '$lib/db/open';
  import { accNo, type Accession } from '$lib/db/types';
  import { plantHref as hrefOf } from '$lib/db/links';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import type { LensState, LensShow } from './lens-state.svelte';
  import { focusNext } from '$lib/ui/focus';

  let { state: ls, total, here, next = [], below = false }: { state: LensState; total: number; here: string; next?: Array<{ key: string; label: string; slug: string; n: number }>; /** Drawn under the results it filters (round 407): a choice then takes the reader up to them, to the line that says it. */ below?: boolean } = $props();
  const show = (s: LensShow) => { ls.show = s; if (below && s !== 'all') void up(); };
  /** Safari's engine gives the button the focus and leaves the page where it was, so the scroll is asked for too. */
  const up = async () => { await focusNext('#bv-lens-show button'); document.querySelector('#bv-lens-show button')?.scrollIntoView({ block: 'nearest' }); };
  const fmt = (n: number) => n.toLocaleString('en-GB');
  // Read once the collection has opened, and again when its plants change.
  $effect(() => { void collection.ready; void collection.failed; void collection.accessions; void ls.read(); });
  const l = $derived(ls.lens);
  const plants = $derived(l ? l.species.reduce((n, s) => n + s.plants.length, 0) + l.genusOnly.length : 0);
  const mine = $derived(l?.species.length ?? 0);
  const plantHref = (a: { id: string }) => hrefOf(a as Accession);
</script>

<!-- Round 204 (the coordinator's decision of 5 December 2026): the lens's frame holds its room, so the results under it
     never move when the reference's entries come. A device whose collection holds a plant growing draws the frame at once:
     from the server's page where the device's own hint says so (html[data-growing], set before the first paint), else as
     the collection opens; every line in it keeps its height, the lead's set by an unseen copy at the page's own total, and
     what varies (the plants, next door, the notes) is behind "Your plants here", opened only by the reader. -->
{#if ls.status === 'opening' || ls.status === 'reading' || (ls.status === 'ready' && l)}
  {@const done = ls.status === 'ready' && !!l}
  <section class="lens" data-sveltekit-preload-data="off" class:opening={ls.status === 'opening'} aria-labelledby="lens-h" aria-busy={done ? undefined : 'true'}>
    <div class="hd">
      <h2 id="lens-h" class="sec">In your collection now</h2>
      <button type="button" class="linkish" aria-pressed={!ls.on} disabled={!done} onclick={() => { ls.on = !ls.on; ls.show = 'all'; }}>{ls.on ? 'Turn the lens off' : 'Turn the lens on'}</button>
    </div>
    {#if ls.on}
      <p class="lead">
        {#if done}<span>You grow <b>{fmt(mine)}</b> of the {fmt(total)} species {here}.</span>{:else}<span class="wait">Matching your plants to this page…</span>{/if}
        <span class="sizer" aria-hidden="true">You grow <b>{fmt(total)}</b> of the {fmt(total)} species {here}.</span>
      </p>
      <div class="show" role="group" aria-label="Results to show">
        <button type="button" aria-pressed={ls.show === 'all'} disabled={!done || !mine} onclick={() => show('all')}>All</button>
        <button type="button" aria-pressed={ls.show === 'mine'} disabled={!done || !mine} onclick={() => show('mine')}>Yours</button>
        <button type="button" aria-pressed={ls.show === 'not'} disabled={!done || !mine} onclick={() => show('not')}>Not yours</button>
      </div>
      {#if ls.show !== 'all'}<p class="note">{ls.show === 'mine' ? 'Every species here that you grow, A to Z. Worked out in this browser: the server is asked for nothing.' : 'Of this page of results only: the lens filters what this page shows, in this browser, and asks the server for nothing.'}</p>{/if}
      <details class="more">
        <summary>Your plants here</summary>
        {#if done && l}
          <p class="of">{plants ? `As ${fmt(plants)} of your ${fmt(l.growing)} growing plants.` : `None of your ${fmt(l.growing)} growing plants.`}</p>
          {#if l.species.length || l.genusOnly.length}
            <ul class="plain mine">
              {#each l.species as s (s.slug)}
                <li><a href="/species/{s.slug}"><SpeciesName name={s.name} /></a> <span class="acc">{#each s.plants as a, i (a.id)}{#if i}{', '}{/if}<a href={plantHref(a)}>{accNo(a)}</a>{/each}</span></li>
              {/each}
              {#each l.genusOnly as a (a.id)}
                <li><a href={plantHref(a)}>{accNo(a)}</a> <span class="acc"><SpeciesName name={a.taxonName} />, filed under the genus alone</span></li>
              {/each}
            </ul>
          {/if}
          {#if next.length}
            <p class="next plain"><span class="lbl">Next door:</span> {#each next as x, i (x.key)}{#if i}<span aria-hidden="true">{' · '}</span>{/if}<a href="/region/{x.slug}">{x.label}</a>, you grow {fmt(ls.others[x.key]?.species.length ?? 0)} of its {fmt(x.n)}{/each}</p>
          {/if}
          {#if l.notHeld}<p class="note">{fmt(l.notHeld)} of your growing plants {l.notHeld === 1 ? 'is' : 'are'} of a name the reference holds no page for, so {l.notHeld === 1 ? 'it is' : 'they are'} in no lens.</p>{/if}
        {:else}<p class="of wait">Matching your plants to this page…</p>{/if}
        <p class="foot">Worked out in this browser from your collection, which stays on this device. The server sends this page alike to everyone and never learns which plants you hold.</p>
      </details>
    {/if}
  </section>
{:else if ls.status === 'unreached'}
  <p class="lensnote">Your plants could not be matched to this page: the reference was not reached.</p>
{:else if ls.status === 'refused'}
  <p class="lensnote">This browser refused the storage your collection is kept in, so this page cannot show which of these you grow.</p>
{/if}

<style>
  .lens { border-top: 1px solid var(--ink); border-bottom: 1px solid var(--rule); padding: 8px 0 10px; margin: 14px 0 0; font-size: var(--fs-ui); }
  .hd { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 16px; }
  .sec { margin: 0; font-size: var(--fs-head); font-weight: 600; color: var(--mut, var(--ink3)); }
  .lead { margin: 6px 0; font-size: 1rem; display: grid; font-variant-numeric: tabular-nums; }
  /* The lead's room: the sentence and its unseen copy at the page's total share one cell, so the sentence, at a count no
     greater than the total, never takes more lines than the room held for it (round 204). */
  .lead > span { grid-area: 1 / 1; }
  .lead .sizer { visibility: hidden; }
  .opening { display: none; }
  :global(html[data-growing='1']) .opening { display: block; }
  .wait { color: var(--mut, var(--ink3)); }
  .more { margin-top: 8px; }
  .more summary { cursor: pointer; color: var(--link, var(--accent)); }
  .of { margin: 6px 0; }
  .show button:disabled { cursor: default; opacity: 0.6; }
  .mine { list-style: none; margin: 0; padding: 0; columns: 2 280px; column-gap: 24px; }
  .mine li { padding: 3px 0; border-top: 1px solid var(--rule2, var(--rule)); break-inside: avoid; }
  .acc { color: var(--ink2); font-size: var(--fs-head); font-family: var(--mono, inherit); }
  .next, .note, .foot, .lensnote { margin: 8px 0 0; color: var(--ink2); }
  .lbl { color: var(--mut, var(--ink3)); }
  .note, .foot { font-size: var(--fs-sm); color: var(--mut, var(--ink3)); }
  .show { display: inline-flex; border: 1px solid var(--edge, var(--field-edge)); border-radius: 4px; overflow: hidden; margin-top: 8px; }
  .show button { border: 0; background: var(--field, var(--bg)); color: var(--ink); font: inherit; padding: 4px 14px; cursor: pointer; min-height: 32px; }
  .show button[aria-pressed='true'] { background: var(--ink); color: var(--bg); }
  .lens :global(.sciname) { font-family: var(--serif); }
  @media (max-width: 899px) { .show button, .linkish, .mine a { min-height: 44px; } .more summary { min-height: 44px; display: flex; align-items: center; } .mine a { display: inline-flex; align-items: center; } }
</style>
