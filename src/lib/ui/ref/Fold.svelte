<script lang="ts">
  // Round 265 (UX-3's round 109, item 4): one section of the species page, a details element whose summary holds its h2. Served
  // open; under the phone width the inline line closes it before it is drawn unless the reader opened it before or the
  // address points into it (src/lib/ui/ref/fold-rule.ts). From 700 px it stays open and its heading does not toggle it.
  import type { Snippet } from 'svelte';
  import { foldSection, foldsHere, FOLD_SCRIPT } from './fold-rule';

  let {
    id,
    heading,
    line = null,
    picture,
    anchors = [],
    hid = id,
    hclass = 'sec',
    opener = null,
    card,
    row = false,
    children
  }: {
    /** The section's key, kept on the device when the reader opens it. */
    id: string;
    heading: Snippet;
    /** The closed line (item 4), made by closed-lines.ts; none draws no line. */
    line?: string | null;
    /** Under the line, the year's strip or the decades' bars. */
    picture?: Snippet;
    /** The ids a link may name inside the section, for the line before the first paint. */
    anchors?: string[];
    /** The h2's own id, where it is not the section's key (s-photos-open, hard-t). */
    hid?: string;
    hclass?: string;
    /** The record's shape (item 7): the heading stands outside, then `card`, always shown on a phone, then a fold whose
     * row is this text ("Open the full record"). From 700 px the row is not drawn and the section is open as before. */
    opener?: string | null;
    card?: Snippet;
    /** Round 270 (UX-5 4.3): from 900 px a row that opens in place (its line beside the heading), as on a phone. */
    row?: boolean;
    children: Snippet;
  } = $props();

  const list = $derived([...new Set([id, hid, ...anchors])].join(' '));
  // From 700 px the heading is a heading: a click on it does not close the section; a row's heading opens it from 900 px.
  const wide = (e: MouseEvent) => {
    if (!foldsHere(row)) e.preventDefault();
  };
</script>

{#if opener}
  <h2 class={hclass} id={hid}>{@render heading()}</h2>
  {#if card}<div class="fcard">{@render card()}</div>{/if}
  <details class="sfold opener" data-fold={id} data-anchors={list} open use:foldSection={id}>
    <summary onclick={wide}><span class="optext">{opener}</span><span class="cltext">Close the full record</span></summary>
    {@html `<script>${FOLD_SCRIPT}</script>`}
    {@render children()}
  </details>
{:else}
  <details class="sfold" data-fold={id} data-anchors={list} data-row={row ? '1' : undefined} open use:foldSection={id}>
    <summary onclick={wide}>
      <h2 class={hclass} id={hid}>{@render heading()}</h2>
      {#if line}<span class="cline">{line}</span>{/if}
      {#if picture}<span class="cpic">{@render picture()}</span>{/if}
      <span class="cclose" aria-hidden="true">Close</span>
    </summary>
    {@html `<script>${FOLD_SCRIPT}</script>`}
    {@render children()}
  </details>
{/if}

<style>
  .sfold > summary {
    list-style: none;
    display: block;
  }
  .sfold > summary::-webkit-details-marker {
    display: none;
  }
  .cline,
  .cpic {
    display: none;
  }
  .fcard,
  .cclose {
    display: none;
  }
  @media (min-width: 701px) {
    .sfold > summary {
      cursor: auto;
    }
    .opener > summary {
      display: none;
    }
  }
  .opener > summary .cltext,
  .opener[open] > summary .optext {
    display: none;
  }
  .opener[open] > summary .cltext {
    display: inline;
  }
  @media (max-width: 700px) {
    .fcard {
      display: block;
      border: 1px solid var(--rule);
      border-radius: var(--r-ctl);
      padding: 12px 14px;
      margin: 8px 0;
    }
    .opener > summary {
      font-weight: 600;
    }
    .sfold > summary {
      cursor: pointer;
      position: relative;
      padding: 0.75rem 2rem 0.75rem 0;
      min-height: 44px;
    }
    .sfold > summary :global(h2) {
      margin: 0;
    }
    .sfold > summary::after {
      content: '';
      position: absolute;
      right: 0.5rem;
      top: 1.15rem;
      width: 0.55rem;
      height: 0.55rem;
      border-right: 2px solid currentColor;
      border-bottom: 2px solid currentColor;
      transform: rotate(45deg);
      opacity: 0.6;
    }
    .sfold[open] > summary::after {
      transform: rotate(-135deg);
      top: 1.4rem;
    }
    /* Item 5: an open section's heading stays under the top bar while the reader is in it, with Close at its end; the
       band's colour reaches both edges of the screen behind it. */
    .sfold {
      /* Round 358: over html's scroll padding, which holds the top bar already; the bar was counted twice, and with the row of
         chips a section landed under the line the marked chip is read at. */
      scroll-margin-top: calc(var(--chips-h, 0px) + 4px);
    }
    .sfold:not(.opener)[open] > summary {
      position: sticky;
      top: calc(var(--bar-h, 53px) + var(--chips-h, 0px)); /* round 358: under the section chips */
      z-index: 5;
      background: var(--bandc, var(--bg));
      box-shadow: 0 0 0 100vmax var(--bandc, var(--bg));
      clip-path: inset(0 -100vmax);
      padding-right: 4.5rem;
    }
    .sfold:not(.opener)[open] > summary .cclose {
      display: block;
      position: absolute;
      right: 1.75rem;
      top: 0.95rem;
      font-size: var(--fs-sm);
      /* Round 269 (board 27): Close in the link's colour, underlined, as a control reads. */
      color: var(--link);
      text-decoration: underline;
      text-underline-offset: 2px;
    }
    .sfold:not([open]) .cline {
      display: block;
      margin-top: 0.2rem;
      font-size: 0.9375rem;
      color: var(--ink2);
      overflow-wrap: break-word;
    }
    .sfold:not([open]) .cpic {
      display: block;
      margin-top: 0.4rem;
    }
  }
  /* Round 270 (UX-5 4.3): from 900 px a row section is a row with its line and a chevron, and opens in place. */
  @media (min-width: 900px) {
    .sfold[data-row] > summary {
      cursor: pointer;
      position: relative;
      padding: 0.75rem 2.5rem 0.75rem 0;
      min-height: 44px;
      border-bottom: 1px solid var(--rule);
    }
    .sfold[data-row][open] > summary {
      border-bottom: 0;
    }
    .sfold[data-row] > summary :global(h2) {
      margin: 0;
    }
    .sfold[data-row] > summary::after {
      content: '';
      position: absolute;
      right: 0.75rem;
      top: 1.35rem;
      width: 0.55rem;
      height: 0.55rem;
      border-right: 2px solid currentColor;
      border-bottom: 2px solid currentColor;
      transform: rotate(45deg);
      opacity: 0.6;
    }
    .sfold[data-row][open] > summary::after {
      transform: rotate(-135deg);
      top: 1.6rem;
    }
    .sfold[data-row]:not([open]) .cline {
      display: block;
      margin-top: 0.2rem;
      font-size: 0.9375rem;
      color: var(--ink2);
    }
  }
  @media print {
    .cline,
    .cpic,
    .sfold > summary::after {
      display: none;
    }
  }
</style>
