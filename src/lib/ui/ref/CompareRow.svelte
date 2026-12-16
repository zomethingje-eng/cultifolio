<script lang="ts">
  // Round 269 (UX-5 4.1, point 5): the compare row under the units, every width, a static row: the whole row goes to
  // Cultivation (`#s-cultivation`), with scripts or without; the reader's own plants of the species are a link to My plants
  // above it. Two lines from the first paint; only the second line's words change, in the room of its first words, when the reader's place and plants are
  // read (round 265's row, moved here). Round 272 (session 2) opens the "where you grow" sheet from it and lists the
  // reader's places as chips; this file passes to that round once 269 is on main. Round 272: the row opens the sheet
  // (`openWhere`) where it is mounted, and is a link to Cultivation where it is not (no scripts, or not mounted yet).
  import { openWhere } from './lens-bus.svelte';
  let {
    growing = 0,
    plantsHref,
    place = null
  }: {
    /** The reader's growing plants of this species, once the collection has opened. */
    growing?: number;
    plantsHref: string;
    /** The reader's place, in short, once read from the device. */
    place?: string | null;
  } = $props();
  const FIRST = 'Outdoors, a greenhouse, a windowsill or under lights';
</script>

<div class="cmprow" id="compare-row">
  <!-- Round 272 (UX-5 5.1): opens the "where you grow" sheet where it is mounted; without it the link goes to Cultivation. -->
  <a class="cmpmain" href="#s-cultivation" onclick={(e) => { if (openWhere()) e.preventDefault(); }}>Compare with where you grow</a>
  <span class="cmpsubw">{#if growing}<a class="cmpsub cmpmine" href={plantsHref}>You grow {growing === 1 ? 'one' : growing} of these ›</a>{:else if place}<span class="cmpsub">{place}</span>{:else}<span class="cmpsub">{FIRST}</span>{/if}</span>
</div>

<style>
  /* Board 27: a greenbg card with a green border; the arrow at its end. The whole row is the link's target. */
  .cmprow { position: relative; display: grid; gap: 2px; margin: 12px 0 0; padding: 12px 44px 12px 16px; border: 1px solid var(--accent); border-radius: var(--r-card); background: var(--accent-soft); min-height: calc(2 * 1.45em + 24px); align-content: center; }
  .cmprow::after { content: '→'; position: absolute; right: 16px; top: 50%; transform: translateY(-50%); color: var(--accent); font-size: 1.25rem; }
  .cmpmain { font-weight: 600; color: var(--ink); text-decoration: none; }
  .cmpmain::after { content: ''; position: absolute; inset: 0; border-radius: var(--r-card); } /* the whole row is the link's target (r247b reads ::after) */
  .cmpmain:focus-visible { outline: none; }
  .cmpmain:focus-visible::after { outline: 2px solid var(--accent); outline-offset: 2px; }
  /* The second line holds the room of the first paint's words (two lines at 390 px) whatever replaces them, so the reader's
     place or plants, read after the page is drawn, move nothing under the row (round 280's rule; r280a 2 at 390 px). */
  .cmpsubw { display: grid; color: var(--ink2); font-size: var(--fs-sm); line-height: 1.45; }
  .cmpsubw > *, .cmpsubw::before { grid-area: 1 / 1; }
  .cmpsubw::before { content: 'Outdoors, a greenhouse, a windowsill or under lights'; visibility: hidden; }
  .cmpsub { color: var(--ink2); }
  .cmpmine { position: relative; z-index: 1; }
</style>
