<script lang="ts">
  /** "Published guides" (round 462): the section's HTML as the server drew it (html.ts, every word escaped there), and its look. */
  let { html }: { html: string } = $props();
</script>

<div class="published">{@html html}</div>

<style>
  .published :global {
    p { margin: 0; }
    .ghead { max-width: 40rem; color: var(--ink2); margin: 0 0 12px; }
    .plist { display: grid; gap: 10px; margin: 0 0 12px; }
    .plist .plist { margin: 10px 0 0; }
    .gmore { border: 1px solid var(--rule); border-radius: var(--r-card); background: var(--card); min-width: 0; }
    .gmore > summary { position: relative; display: grid; gap: 2px; min-height: 44px; padding: 10px 44px 10px 16px; align-content: center; cursor: pointer; list-style: none; }
    .gmore > summary::-webkit-details-marker { display: none; }
    .gmore > summary::after { content: ''; position: absolute; right: 18px; top: 16px; width: 0.5rem; height: 0.5rem; border-right: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(45deg); opacity: 0.6; }
    .gmore[open] > summary::after { transform: rotate(-135deg); top: 20px; }
    .gmore[open] > summary { padding-bottom: 2px; }
    .gmore[open] > summary .glc { display: none; }
    .glw { margin: 0; font: inherit; line-height: 1.35; overflow-wrap: anywhere; color: var(--ink2); }
    .glw b { font-weight: 600; color: var(--ink); }
    .glc { display: grid; gap: 2px; }
    .glb { font-size: var(--fs-sm); color: var(--ink2); overflow-wrap: anywhere; }
    .glb b { font-weight: 600; font-size: var(--fs-xs); color: var(--mut); }
    .pcard { min-width: 0; padding: 0 16px 12px; container-type: inline-size; }
    .pwho { font-size: var(--fs-sm); color: var(--ink2); }
    .pmark, .pcov { margin-top: 6px; }
    .prows { display: grid; margin: 10px 0 4px; font-size: var(--fs-md); }
    .prows > div { display: grid; gap: 1px 14px; padding: 7px 0; border-top: 1px solid var(--rule); }
    .prows > div:last-child { border-bottom: 1px solid var(--rule); }
    .prows dt { font-size: var(--fs-xs); font-weight: 600; color: var(--mut); }
    .prows dd { margin: 0; min-width: 0; max-width: 34rem; overflow-wrap: anywhere; }
    .pfoot { margin-top: 6px; font-weight: 600; }
    .pday { font-size: var(--fs-sm); color: var(--ink2); }
    .porig > summary, .pall > summary { cursor: pointer; min-height: 44px; display: flex; align-items: center; gap: 12px; width: fit-content; list-style: none; color: var(--accent); font-weight: 600; }
    .porig > summary::-webkit-details-marker, .pall > summary::-webkit-details-marker { display: none; }
    .porig > summary::after, .pall > summary::after { content: ''; width: 0.5rem; height: 0.5rem; margin-top: -4px; border-right: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(45deg); }
    .porig[open] > summary::after, .pall[open] > summary::after { transform: rotate(-135deg); margin-top: 4px; }
    .ptext { white-space: pre-wrap; max-width: 40rem; }
    .pold { margin: 0 0 8px; color: var(--ink2); }
    @container (min-width: 460px) { .prows > div { grid-template-columns: 8rem 1fr; } }
  }
</style>
