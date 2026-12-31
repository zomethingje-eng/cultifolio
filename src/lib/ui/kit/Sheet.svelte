<script lang="ts">
  /**
   * The sheet (round 268, UX-5 2.3; shared by rounds 269 to 275): a modal dialog that slides from the bottom on a phone
   * (from the top for search), 18 px top radius, a dimmed page behind; on desktop the same content is a centred dialog
   * 480 px wide. UX-5 1.7: focus moves in, Escape closes, focus returns to the control that opened it. Motion only
   * where the reader has not asked for less. Without scripts nothing opens it: each caller keeps its link (UX-5 1.8).
   * Round 455: every sheet is a layer Back closes (back-layer), and the page behind an open one stays still (theme.css).
   */
  import type { Snippet } from 'svelte';
  import { goto } from '$app/navigation';
  import { backLayer } from '../back-layer.svelte';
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
  let panel: HTMLElement;
  let opener: HTMLElement | null = null;
  /** Round 395: the place on the page a link inside the sheet leads to, while the sheet closes over it. */
  let going: HTMLElement | null = null;
  let goingTo = '';
  // svelte-ignore state_referenced_locally
  const layer = backLayer(`sheet-${id}`, () => open, () => (open = false));
  $effect(() => {
    if (open && !dlg.open) { opener = document.activeElement instanceof HTMLElement ? document.activeElement : null; dlg.showModal(); panel.scrollTop = 0; } // at its head: the panel kept the place it was left at (round 395)
    if (!open && dlg.open) dlg.close();
  });
  // The sheet's own step in the history is taken back first, then the link is followed on the page as any link to a place on it,
  // so Back from the place returns to where the sheet was opened (round 455).
  async function land(at: HTMLElement) {
    await layer.settle();
    await goto(goingTo, { noScroll: true, keepFocus: true }); // the app's own step: a browser's own jump, just after a step back, ended at the page's top in Safari's engine
    const head = at.matches('h1, h2, h3, summary, a, button') ? at : (at.querySelector<HTMLElement>('h2, h3') ?? at);
    if (!head.matches('a, button, summary')) head.tabIndex = -1;
    at.scrollIntoView();
    head.focus({ preventScroll: true });
  }
  const closed = () => {
    open = false; onclose?.();
    if (going) { void land(going); going = null; opener = null; return; }
    const to = refocus?.() ?? null, o = opener; opener = null;
    if (to?.isConnected) to.focus({ preventScroll: true }); else if (o?.isConnected) o.focus({ preventScroll: true }); // it was just pressed, so it is on the screen: without this the page scrolled the 5 px of a pinned bar's scroll padding (round 369)
  };
  // A press on the dimmed page (the dialog's own box outside its panel) closes it, as Escape does.
  // Round 395: a link to a place on the page itself closes the sheet and lands there, with the reader's place in the page; it
  // moved the page behind the open sheet. One rule for every such link in every sheet. The folds over the place are opened,
  // and the link is followed as it would be (the address, and Back). A modified press opens a tab, as on the page. A link to a
  // place inside the sheet moves the sheet alone: followed as an address it would close it (round 455).
  const pressed = (e: MouseEvent) => {
    if (e.target === dlg) return dlg.close();
    const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const to = document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (!to) return;
    e.preventDefault();
    if (dlg.contains(to)) { to.scrollIntoView({ block: 'nearest' }); return; }
    for (let f = to.closest('details'); f; f = f.parentElement?.closest('details') ?? null) f.open = true;
    going = to; goingTo = a.hash;
    dlg.close();
  };
</script>

<dialog class="sheet" class:top={from === 'top'} bind:this={dlg} aria-labelledby="{id}-h" onclose={closed} onclick={pressed}>
  <div class="panel" bind:this={panel}>
    <header><h2 id="{id}-h">{title}</h2><button type="button" class="x" aria-label="Close" onclick={() => dlg.close()}>×</button></header>
    <div class="body">{@render children()}</div>
    {#if foot}<footer class:sticky={stickyFoot}>{@render foot()}</footer>{/if}
  </div>
</dialog>

<style>
  .sheet { padding: 0; border: 0; background: transparent; color: var(--ink); max-width: none; max-height: none; width: 100%; margin: auto 0 0; }
  .sheet.top { margin: 0 0 auto; }
  .sheet::backdrop { background: rgb(0 0 0 / 0.45); }
  .panel { background: var(--card); border-radius: 18px 18px 0 0; box-shadow: 0 -6px 28px rgb(0 0 0 / 0.18); max-height: 88dvh; overflow: auto; overscroll-behavior: contain; padding: 6px 18px calc(18px + env(safe-area-inset-bottom)); }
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
