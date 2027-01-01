<script lang="ts">
  /** A closed guide of a grower's (round 462; Design's reply 43): who and when, a mark, then the mix and the water, each whole on a line of its own. A published one's is drawn in html.ts. */
  import type { Brief } from './guide';
  let { who, src = null, mark = null, brief = [] }: { who: string; src?: string | null; mark?: string | null; brief?: Brief[] } = $props();
</script>

<span class="gl"><span class="glw"><b>{who}</b>{#if src}{' · '}{src}{/if}</span>{#if mark}<span class="glb">{mark}</span>{/if}{#each brief as b (b.label)}<span class="glb"><b>{b.label}</b> {b.text}</span>{/each}</span>

<style>
  .gl { display: grid; gap: 2px; min-width: 0; flex: 1; }
  .glw { margin: 0; font: inherit; line-height: 1.35; overflow-wrap: anywhere; color: var(--ink2); }
  .glw b { font-weight: 600; color: var(--ink); }
  .glb { font-size: var(--fs-sm); color: var(--ink2); overflow-wrap: anywhere; }
  .glb b { font-weight: 600; font-size: var(--fs-xs); color: var(--mut); }
</style>
