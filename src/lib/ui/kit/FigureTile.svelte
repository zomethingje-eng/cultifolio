<script lang="ts" module>
  export type Measure = 'cold' | 'heat' | 'rain' | 'light' | 'air' | 'ground';
</script>

<script lang="ts">
  /**
   * The figure tile (round 268, UX-5 2.3): a card cell with a 3 px top rule in its measure's colour, the measure's name
   * in small capitals in that colour (so the colour always sits beside its name, UX-5 1.7), the figure, and one line
   * saying what it is. The figure and its line are the caller's, with their source as the caller already gives it.
   */
  let { measure, name, figure, line }: { measure: Measure; name: string; figure: string; line?: string } = $props();
</script>

<div class="ftile" style="--m: var(--m-{measure})">
  <p class="nm">{name}</p>
  <p class="fig">{figure}</p>
  {#if line}<p class="ln">{line}</p>{/if}
</div>

<style>
  .ftile { background: var(--card); border: 1px solid var(--rule); border-top: 3px solid var(--m); border-radius: 0 0 10px 10px; padding: 10px 12px 12px; min-width: 0; }
  p { margin: 0; }
  .nm { color: var(--m); font-size: 0.75rem; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; }
  .fig { font-size: 1.375rem; font-weight: 600; font-variant-numeric: tabular-nums; margin-top: 2px; }
  .ln { color: var(--ink2); font-size: 0.8125rem; margin-top: 2px; }
</style>
