<script lang="ts">
  /**
   * One home for the collection (round 121; MYPLANTS 29): Plants, Spaces and Batches as one switch at the head of each,
   * each with its count. Their addresses stay (/plants, /places, /propagation), so no link breaks; the switch is links,
   * the one shown marked as the current page.
   */
  import { page } from '$app/state';
  import { collection } from '$lib/db/open';
  const tabs = $derived([
    { href: '/plants', label: 'Plants', n: collection.ready ? collection.accessions.filter((a) => a.status === 'growing').length : null },
    { href: '/places', label: 'Spaces', n: collection.ready ? collection.locations.length : null },
    { href: '/propagation', label: 'Propagation', n: collection.ready ? collection.sowings.filter((s) => s.status === 'active').length : null }
  ]);
  const at = (href: string) => page.url.pathname === href;
</script>

<nav class="cswitch" aria-label="Your collection">
  {#each tabs as t (t.href)}
    <a href={t.href} class:on={at(t.href)} aria-current={at(t.href) ? 'page' : undefined}>{t.label}{#if t.n != null}<span class="n"><span class="sr">, </span>{t.n}</span>{/if}</a>
  {/each}
</nav>

<style>
  /* Round 190 (the review hand-off's 76.7): page tabs, so underlined text, not a raised tab on a grey track: the one
     shown in the ink with a 2 px ink line under it, the others in the muted ink on the section's own rule. */
  .cswitch { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0; margin: 0 0 12px; border-bottom: 1px solid var(--rule); }
  /* Round 268: "Propagation" (was Batches) and its count do not fit a third of 320 px with the text at 200%; the count
     goes under the name there, and a name wider than its third breaks rather than push the page sideways (r67h 3). */
  .cswitch a { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 0 4px; min-width: 0; text-align: center; overflow-wrap: anywhere; hyphens: auto; min-height: var(--tap); color: var(--ink2); text-decoration: none; font-size: var(--fs-md); border-bottom: 2px solid transparent; margin-bottom: -1px; transition: color 120ms ease, border-color 120ms ease; }
  .cswitch a:hover { color: var(--ink); border-bottom-color: var(--rule); }
  .cswitch a.on { color: var(--ink); font-weight: 600; border-bottom-color: var(--ink); }
  .n { font-size: var(--fs-sm); color: var(--ink3); font-weight: 400; font-variant-numeric: tabular-nums; }
</style>
