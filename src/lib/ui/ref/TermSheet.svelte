<script lang="ts">
  /**
   * A term's meaning in the sheet (round 381; Design's reply 14, 9): what a tip says on a desktop, for a finger, which has
   * no hover to preview it with. The words are the tip's (`terms.ts`), the glossary's. Its code is asked for on the first
   * tap, and `Term.svelte` mounts it on the page's body, so a word inside a card or another sheet lends it no style and
   * the one sheet serves every term.
   */
  import { beforeNavigate } from '$app/navigation';
  import Sheet from '$lib/ui/kit/Sheet.svelte';
  import { TERMS, termHref, type TermKey } from './terms';
  let { k, back, done }: { k: TermKey; /** the word pressed, where the focus returns */ back: HTMLElement | undefined; done: () => void } = $props();
  const t = $derived(TERMS[k]);
  let open = $state(true);
  // "More" and Back both leave the page the sheet was opened on, and it stands outside that page: it goes with it.
  beforeNavigate(() => done());
</script>

<Sheet bind:open id="term-sheet" title={t.label} refocus={() => back ?? null} onclose={() => setTimeout(done)}>
  <p id="term-sheet-words">{t.tip}</p>
  <p><a href={termHref(k)}>More in the glossary<span class="vh"> on {t.label}</span></a></p>
</Sheet>

<style>
  p { margin: 0 0 12px; line-height: 1.5; }
  a { display: inline-flex; align-items: center; min-height: var(--tap, 44px); font-weight: 600; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
