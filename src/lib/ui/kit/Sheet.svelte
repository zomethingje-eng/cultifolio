<script lang="ts">
  /**
   * The sheet (round 268, UX-5 2.3; shared by rounds 269 to 275): a modal dialog that slides from the bottom on a phone
   * (from the top for search), 18 px top radius, a dimmed page behind; on desktop the same content is a centred dialog
   * 480 px wide. UX-5 1.7: focus moves in, Escape closes, focus returns to the control that opened it. Motion only
   * where the reader has not asked for less. Without scripts nothing opens it: each caller keeps its link (UX-5 1.8).
   */
  import type { Snippet } from 'svelte';
  let { open = $bindable(false), title, from = 'bottom', id, onclose, refocus, stickyFoot = false, children, foot }: {
    open?: boolean; title: string; from?: 'bottom' | 'top'; id: string; onclose?: () => void;
    /** Round 272: where focus goes on closing, when the sheet's work moved the reader elsewhere (Save in "Where you grow"
     *  lands on the year's comparison); null, or not given, returns it to the control that opened the sheet. */
    refocus?: () => HTMLElement | null;
    /** Round 369: the foot stays in view as the body scrolls (the filters' one button). */
    stickyFoot?: boolean;
    children: Snippet; foot?: Snippet;
  } = $props();
  let dlg: HTMLDialogElement;
  let opener: HTMLElement | null = null;
  $effect(() => {
    if (open && !dlg.open) { opener = document.activeElement instanceof HTMLElement ? document.activeElement : null; dlg.showModal(); }
    if (!open && dlg.open) dlg.close();
  });
  const closed = () => {
    open = false; onclose?.();
    const to = refocus?.() ?? null, o = opener; opener = null;
    if (to?.isConnected) to.focus({ preventScroll: true }); else if (o?.isConnected) o.focus({ preventScroll: true }); // it was just pressed, so it is on the screen: without this the page scrolled the 5 px of a pinned bar's scroll padding (round 369)
  };
  // A press on the dimmed page (the dialog's own box outside its panel) closes it, as Escape does.
  const backdrop = (e: MouseEvent) => { if (e.target === dlg) dlg.close(); };
</script>

<dialog class="sheet" class:top={from === 'top'} bind:this={dlg} aria-labelledby="{id}-h" onclose={closed} onclick={backdrop}>
  <div class="panel">
    <header><h2 id="{id}-h">{title}</h2><button type="button" class="x" aria-label="Close" onclick={() => dlg.close()}>×</button></header>
    <div class="body">{@render children()}</div>
    {#if foot}<footer class:sticky={stickyFoot}>{@render foot()}</footer>{/if}
  </div>
</dialog>

<style>
  .sheet { padding: 0; border: 0; background: transparent; color: var(--ink); max-width: none; max-height: none; width: 100%; margin: auto 0 0; }
  .sheet.top { margin: 0 0 auto; }
  .sheet::backdrop { background: rgb(0 0 0 / 0.45); }
  .panel { background: var(--card); border-radius: 18px 18px 0 0; box-shadow: 0 -6px 28px rgb(0 0 0 / 0.18); max-height: 88dvh; overflow: auto; padding: 6px 18px calc(18px + env(safe-area-inset-bottom)); }
  .top .panel { border-radius: 0 0 18px 18px; padding-top: calc(6px + env(safe-area-inset-top)); }
  /* Round 374: over what scrolls under it (a positioned line in the sheet was drawn over the title), and up to the panel's edge. */
  header { display: flex; align-items: center; gap: 8px; position: sticky; top: -6px; z-index: 3; background: var(--card); margin-top: -6px; padding: 14px 0 8px; }
  .top header { --in: calc(6px + env(safe-area-inset-top)); top: calc(-1 * var(--in)); margin-top: calc(-1 * var(--in)); padding-top: calc(8px + var(--in)); }
  h2 { font-family: var(--serif); font-weight: 400; font-size: 1.25rem; margin: 0; flex: 1; }
  .x { min-width: 44px; min-height: 44px; border: 0; background: none; color: var(--ink2); font-size: 1.6rem; line-height: 1; border-radius: 10px; cursor: pointer; }
  .x:hover { color: var(--ink); background: var(--sunk); }
  footer { border-top: 1px solid var(--rule); margin-top: 14px; padding-top: 12px; font-size: 0.875rem; color: var(--ink2); }
  footer.sticky { position: sticky; z-index: 3; bottom: calc(-18px - env(safe-area-inset-bottom)); background: var(--card); margin-top: 0; padding-bottom: calc(18px + env(safe-area-inset-bottom)); }
  @media (prefers-reduced-motion: no-preference) {
    .sheet[open] .panel { animation: up 0.22s ease-out; }
    .sheet.top[open] .panel { animation-name: down; }
    @keyframes up { from { transform: translateY(24px); opacity: 0.4; } }
    @keyframes down { from { transform: translateY(-24px); opacity: 0.4; } }
  }
  @media (min-width: 700px) {
    .sheet, .sheet.top { width: 480px; margin: auto; }
    .panel, .top .panel { border-radius: 18px; padding: 6px 22px 22px; max-height: 80dvh; }
    @media (prefers-reduced-motion: no-preference) { .sheet[open] .panel, .sheet.top[open] .panel { animation: fade 0.16s ease-out; } @keyframes fade { from { opacity: 0; transform: scale(0.98); } } }
  }
</style>
