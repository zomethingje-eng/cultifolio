<script lang="ts">
  /**
   * A word of art with its one-line meaning (round 103; the launch review's round 2, b): the word is a button that opens a
   * short tip, read from `terms.ts`, whose words are the glossary's on /about/how (a test holds the two together), with a
   * link to the glossary's entry. A press, Enter or Space opens and closes it; Escape and a press elsewhere close it; a
   * pointer resting on the word shows it while it rests, and nothing is reached by hover alone (WCAG 1.4.13). The tip
   * describes the button while it is open (`aria-describedby`), and is said as it opens (a status region).
   *
   * Round 214 (the owner's rule of 6 December 2026, b): until the page has started, the word is a link to its glossary
   * entry, which the browser follows on a tap; once started it is the button above. Both are drawn alike.
   *
   * Round 381 (Design's reply 14, 9): a tip is a hover's idea and a phone has no hover. Under a finger, or where nothing
   * can hover, a press opens the sheet with the same words (`TermSheet.svelte`, asked for on the first one); with a pointer
   * or a keyboard on a desktop the tip stays, held inside the screen, or inside the sheet the word stands in.
   */
  import { mount, onMount, unmount, type Snippet } from 'svelte';
  import { app } from '$lib/ui/started';
  import { TERMS, termHref, type TermKey } from './terms';
  let { k, children }: { k: TermKey; children?: Snippet } = $props();
  const t = $derived(TERMS[k]);
  const uid = $props.id();
  const tipId = `tip-${uid}`;
  let pinned = $state(false);
  let hovered = $state(false);
  const open = $derived(pinned || hovered);
  let root: HTMLElement | undefined = $state();
  let live = $state(app.started);
  /** Nothing here hovers (a phone, a tablet): the word says it opens a dialog, not that it expands. */
  let noHover = $state(false);
  onMount(() => { live = true; noHover = matchMedia('(hover: none)').matches; });

  /** The press under way was a finger's: a laptop's touch screen is asked press by press, whatever else it has. */
  let finger = false;
  let btn: HTMLButtonElement | undefined = $state();
  function press() {
    const sheet = finger || noHover;
    finger = false;
    if (sheet) return void inSheet();
    pinned = !pinned;
    if (!pinned) hovered = false;
  }
  let asking = false;
  async function inSheet() {
    if (asking) return;
    asking = true;
    try {
      const { default: TermSheet } = await import('./TermSheet.svelte');
      if (!btn?.isConnected) { asking = false; return; } // the page was left while the sheet's code came
      const c = mount(TermSheet, { target: document.body, props: { k, back: btn, done: () => { if (asking) { asking = false; void unmount(c); } } } });
    } catch { asking = false; pinned = true; } // its code did not come (offline): the tip says the same words
  }

  /** The tip held inside the screen, and inside whatever box would cut it (a sheet's panel), before it is painted. */
  let tip: HTMLElement | undefined = $state();
  function hold() {
    if (!tip) return;
    tip.style.left = tip.style.top = tip.style.bottom = '';
    let l = 0, r = document.documentElement.clientWidth, b = innerHeight;
    for (let e = tip.parentElement; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).overflowX !== 'visible') { const x = e.getBoundingClientRect(); l = Math.max(l, x.left); r = Math.min(r, x.right); b = Math.min(b, x.bottom); }
    tip.style.maxWidth = `${Math.max(160, Math.min(300, r - l - 16))}px`;
    const at = tip.getBoundingClientRect(), dx = Math.max(l + 8 - at.left, Math.min(0, r - 8 - at.right));
    if (dx) tip.style.left = `${dx}px`;
    // Over the word where there is no room under it and there is above.
    const word = btn?.getBoundingClientRect();
    if (word && at.bottom > b && word.top > at.height + 6) { tip.style.top = 'auto'; tip.style.bottom = 'calc(100% + 6px)'; }
  }
  $effect(() => {
    if (!open) return;
    hold();
    addEventListener('resize', hold);
    return () => removeEventListener('resize', hold);
  });

  function key(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) {
      pinned = false;
      hovered = false;
      e.stopPropagation();
    }
  }
  $effect(() => {
    if (!pinned) return;
    const away = (e: PointerEvent) => { if (root && !root.contains(e.target as Node)) pinned = false; };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { pinned = false; hovered = false; } };
    document.addEventListener('pointerdown', away, true);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away, true); document.removeEventListener('keydown', esc); };
  });
</script>

<!-- The wrapper holds the tip too, so a pointer moving from the word onto the tip keeps it open (WCAG 1.4.13, hoverable).
     Its pointer handlers only preview what the button opens; every interaction is the button's, so it needs no role. -->
<!-- The tip's region is always there, empty until opened: its words are said as they arrive, and a closed tip adds nothing
     to the page's text (a search engine's, a screen reader's reading of the line, a copy of it). The three are written with
     no space between them, so the word sits in its sentence as if plain ("Köppen–Geiger, worked out", not "Köppen–Geiger ,"). -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<span class="term" bind:this={root} onpointerenter={(e) => { if (e.pointerType === 'mouse') hovered = true; }} onpointerleave={(e) => { if (e.pointerType === 'mouse') hovered = false; }}>{#if live}<button type="button" class="tw" bind:this={btn} aria-expanded={noHover ? undefined : open} aria-haspopup={noHover ? 'dialog' : undefined} aria-describedby={open ? tipId : undefined} onpointerdown={(e) => { finger = e.pointerType === 'touch'; }} onclick={press} onkeydown={key}>{#if children}{@render children()}{:else}{t.label}{/if}</button>{:else}<a class="tw" href={termHref(k)}>{#if children}{@render children()}{:else}{t.label}{/if}</a>{/if}<span class="tip" bind:this={tip} id={tipId} role="status" hidden={!open}>{#if open}{t.tip} <a href={termHref(k)}>More<span class="visually-hidden"> on {t.label}</span></a>{/if}</span></span>

<style>
  .term { position: relative; display: inline; }
  /* The word reads as itself, marked by a dotted underline: a button by its role, not by its look. */
  .tw { all: unset; cursor: help; color: inherit; text-decoration: underline dotted; text-decoration-thickness: 1px; text-underline-offset: 3px; text-decoration-color: currentColor; }
  .tw:focus-visible { outline: 2px solid var(--focus, var(--accent)); outline-offset: 2px; border-radius: 2px; }
  .tip { position: absolute; z-index: 30; left: 0; top: calc(100% + 6px); width: max-content; max-width: min(300px, 80vw); padding: 8px 10px; border: 1px solid var(--rule); border-radius: var(--r); background: var(--card); color: var(--ink2); box-shadow: 0 4px 14px rgb(0 0 0 / 0.14); font: 400 var(--fs-sm) / 1.45 var(--ui); letter-spacing: 0; text-transform: none; text-align: left; white-space: normal; }
  /* Round 186 (the review hand-off's 71.10): under a finger the word takes 44 px of height and at least 44 of width as an
     invisible margin, so its line keeps its height ("DLI" was 18 by 18 px on a card that is itself a button). */
  @media (pointer: coarse) { .tw::after { content: ''; position: absolute; left: 50%; top: 50%; width: max(100%, var(--tap)); height: var(--tap); transform: translate(-50%, -50%); } }
  .tip[hidden] { display: none; }
  .tip a { font-weight: 600; }
  .visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
