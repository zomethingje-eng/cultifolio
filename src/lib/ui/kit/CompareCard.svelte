<script lang="ts">
  /**
   * The comparison card (round 268, UX-5 2.3, `.lens` in the reference CSS): the green tint with a green border, three
   * figures in a row (the reader's, then the habitat's two), then the sentences the live card already writes (the
   * caller's, unchanged). Inside the tint small text is `soft` and never `faint` (the owner's ruling of 15 December:
   * faint on the tint is 4.27 to 1 in dark).
   */
  import type { Snippet } from 'svelte';
  type Fig = { label: string; value: string };
  let { figures, heading, children }: { figures: [Fig, Fig, Fig]; heading?: string; children?: Snippet } = $props();
</script>

<section class="ccard" aria-label={heading}>
  {#if heading}<p class="hd">{heading}</p>{/if}
  <dl class="figs">
    {#each figures as f, i (i)}<div class:yours={i === 0}><dt>{f.label}</dt><dd>{f.value}</dd></div>{/each}
  </dl>
  {#if children}<div class="txt">{@render children()}</div>{/if}
</section>

<style>
  .ccard { background: var(--accent-soft); border: 1px solid var(--accent); border-radius: var(--r-card, 14px); padding: 12px 14px; }
  .hd { margin: 0 0 8px; font-size: 0.75rem; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--accent); }
  .figs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin: 0; }
  .figs div { min-width: 0; }
  dt { font-size: 0.8125rem; color: var(--ink2); }
  dd { margin: 2px 0 0; font-size: 1.25rem; font-weight: 600; font-variant-numeric: tabular-nums; }
  .yours dd { color: var(--accent); }
  .txt { margin-top: 10px; color: var(--ink2); font-size: 0.9375rem; }
  .txt :global(p) { margin: 6px 0 0; }
</style>
