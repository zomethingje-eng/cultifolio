<script lang="ts">
  /**
   * The °C | °F switch of a species page (from the glance row's head, `Glance.svelte`, where it stood until round 106; in
   * the Climate section's head since). Both units shown, the current one marked: a lone "°F" beside a figure in °C read as
   * a contradiction (round sixty; visitor 13). Until round 214 it worked by script only, so it was hidden until the app
   * was drawn (round eighty-four; A13). Now it is a form sent to /api/units by GET, which sets the cookie and sends the reader
   * back to this page drawn in those units, so it works before the page has started and with scripts off; once started, a
   * press is answered here, as before (the owner's rule of 6 December 2026, b).
   */
  import { units } from '$lib/ui/units.svelte';
  /** The page the form returns to: the site sends no referrer, so the form carries it (a path on this site; the route
   *  checks it again). */
  let { back = '/' }: { back?: string } = $props();
  const u = $derived(units.current);
</script>

<!-- Round 241 (REVIEW-2's 88, axe aria-allowed-role): a form may not be a group, so the group is the span inside it. -->
<form class="useg" method="get" action="/api/units"><input type="hidden" name="back" value={back} /><span class="usegi" role="group" aria-label="Units">
  <button type="submit" name="units" value="metric" class:on={u !== 'us'} aria-pressed={u !== 'us'} aria-label="°C · mm, Celsius and millimetres" onclick={(e) => { e.preventDefault(); units.set('metric'); }}>°C<span class="lng"> · mm</span></button><span aria-hidden="true">|</span><button type="submit" name="units" value="us" class:on={u === 'us'} aria-pressed={u === 'us'} aria-label="°F · in, Fahrenheit and inches" onclick={(e) => { e.preventDefault(); units.set('us'); }}>°F<span class="lng"> · in</span></button></span>
</form>

<style>
  /* The look's segmented control (the review of stage 2's pages, 8): a 3:1 edge, the paper, a thin rule between its two
     halves, the chosen half ink on paper turned round. */
  .useg { margin: 0; display: inline-flex; align-items: center; gap: 0; border: 1px solid var(--edge); border-radius: var(--r-ctl); overflow: hidden; background: var(--bg); color: var(--ink3); } /* round 190 (76.7): the joined control at 8 px */
  .useg button { min-width: var(--tap); min-height: var(--tap); padding: 0 10px; border: 0; background: none; color: var(--ink2); font-family: var(--ui); font-size: var(--fs-sm); font-weight: 400; cursor: pointer; }
  .useg button.on { background: var(--ink); color: var(--bg); font-weight: 600; }
  .useg button:focus-visible { outline: 2px solid var(--accent); outline-offset: -3px; }
  .usegi { display: inline-flex; align-items: center; align-self: stretch; }
  .usegi > span { align-self: stretch; width: 1px; background: var(--rule); font-size: 0; color: transparent; }
  /* Round 186 (71.3): on a phone the year panel's controls are one line, so the halves read °C and °F (their names say the rest). */
  @media (max-width: 700px) { .useg .lng { display: none; } .useg button { padding: 0 8px; } }
  @media (forced-colors: active) { .useg button.on { forced-color-adjust: none; background: Highlight; color: HighlightText; } }
</style>
