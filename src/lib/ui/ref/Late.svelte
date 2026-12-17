<script lang="ts">
  /**
   * Round 299: one late part of a page (late.ts). The server draws the part with its props into the page's HTML; the
   * client keeps those nodes (`{@html}` adopts the server's markup on hydration and never touches it, its value being
   * constant) and, at idle or at once on the first tap, focus or key inside, fetches the part's code and hydrates the
   * same nodes (`hydrate`): nothing is drawn again.
   *
   * The four conditions of the coordinator's approval (17 December 2026):
   * 1. A tap is never lost: a press on a control before the code arrives is kept and pressed again when it has, on the
   *    same element (hydration keeps the server's nodes); a key other than Enter or Space likewise.
   * 2. One ready signal: the part counts as waiting (lateBegin) from the page's hydration until it has hydrated, and the
   *    layout's ready mark waits for every part.
   * 3. Shared state reaches the part as it reached it before: its props are read from the page's own values, live.
   * 4. A mismatch fails loudly: the part hydrates with the props the server drew it with (the page's values as they
   *    were when the page hydrated), the DOM changes made while it hydrates are counted (noteArrival, and a console
   *    error when any), and only then are its props the page's live values.
   *
   * Reached by the client's own navigation (no server markup), the part is mounted as soon as its code arrives.
   */
  import { onMount, hydrate, mount, unmount, flushSync } from 'svelte';
  import { browser } from '$app/environment';
  import { app } from '$lib/ui/started';
  import { LOADERS, lateServer, lateBegin, lateEnd, noteArrival, type LateName } from './late';

  let { name, props }: { name: LateName; props: () => Record<string, unknown> } = $props();

  // The server's markup, drawn once, in one element of its own: an html block adopts its nodes up to the first empty
  // comment among them, and a part's markup holds such comments at its top level (the page's first draft failed to
  // hydrate there). On the client a constant ' ': an html block keeps the server's nodes on hydration only when its
  // value is not empty (with '' it steps over one node and the page's hydration fails, as the second draft's did), and,
  // the value never changing, never touches them after. Reached by the client's own navigation, the space is all it
  // draws, and the part is mounted after it.
  const html = browser ? ' ' : `<div class="late-in" style="display:contents">${lateServer.render?.(name, props()) ?? ''}</div>`;
  let el: HTMLDivElement;
  // The props as the server drew them, then the page's live values (condition 4, then 3).
  const first = browser ? props() : {};
  let live = $state(false);
  const current = $derived(props());
  const shown: Record<string, unknown> = {};
  for (const k of Object.keys(first)) Object.defineProperty(shown, k, { enumerable: true, get: () => (live ? current[k] : first[k]) });

  /** Whether a record changed what it names (a write of the value already there did not). */
  function changed(r: MutationRecord): boolean {
    if (r.type === 'attributes') return r.oldValue !== (r.target as Element).getAttribute(r.attributeName!);
    if (r.type === 'characterData') return r.oldValue !== (r.target as CharacterData).data;
    const text = (l: NodeList) => [...l].map((n) => `${n.nodeType}:${n.nodeType === 1 ? (n as Element).outerHTML : n.textContent}`).join('');
    return text(r.removedNodes) !== text(r.addedNodes);
  }

  /** A control a press means something to only once the code is here. */
  const NEEDS_CODE = 'button, [role="button"], [role="tab"], [role="switch"], [role="radio"], [role="slider"]';

  onMount(() => {
    // Counted from here: a part the page's hydration made and then dropped never counts (the layout's ready mark waits
    // on the parts that are on the page).
    lateBegin();
    const drawn = el.firstElementChild !== null;
    const target = (el.firstElementChild as HTMLElement | null) ?? el;
    let started = false, done = false;
    // The last press, where it was (a press on the month slider picks the month under it), and the keys.
    let press: { target: HTMLElement; x: number; y: number } | null = null;
    const keys: Array<{ target: HTMLElement; key: string; shiftKey: boolean }> = [];
    const onEvent = (e: Event) => {
      if (done) return;
      const t = (e.target as Element | null)?.closest<HTMLElement>(NEEDS_CODE) ?? null;
      if (e.type === 'click' && t && el.contains(t)) press = { target: t, x: (e as MouseEvent).clientX, y: (e as MouseEvent).clientY };
      if (e.type === 'keydown' && t && el.contains(t)) {
        const k = e as KeyboardEvent;
        if (k.key !== 'Enter' && k.key !== ' ') keys.push({ target: t, key: k.key, shiftKey: k.shiftKey });
      }
      start();
    };
    const EVENTS = ['pointerdown', 'focusin', 'keydown', 'click'] as const;
    for (const t of EVENTS) el.addEventListener(t, onEvent, true);
    let instance: Record<string, unknown> | null = null;

    async function start() {
      if (started) return;
      started = true;
      let part;
      try { part = await LOADERS[name](); } catch (err) { console.error(`late part ${name} did not load`, err); lateEnd(); return; }
      for (const t of EVENTS) el.removeEventListener(t, onEvent, true);
      // Condition 4: the changes the hydration itself makes to the server's nodes (`mutations`, nought when the server
      // and the client drew the same thing), counted apart from those its first effects make after it (`effects`: a
      // chart measuring its width and drawing to it, as each did after the page's own hydration before the split).
      // A change is a value that differs: Svelte writes back every numeric attribute as it hydrates, the server's
      // string being compared with the client's number (`x="12.5"` and 12.5), and such a write changes nothing; the
      // part's markup before and after is compared too, so no change escapes the count.
      let mutations = 0, effects = 0;
      if (drawn) {
        const watch = new MutationObserver(() => {});
        watch.observe(target, { subtree: true, childList: true, characterData: true, characterDataOldValue: true, attributes: true, attributeOldValue: true });
        const before = target.innerHTML;
        // A control drawn as its fallback until the app has started (round 214's link that becomes a button; started.ts)
        // hydrates here long after the start: it is hydrated as the server drew it, the start unseen, and swaps in its
        // own mount, as it did in the page's hydration before the split (the split's first draft swapped it while
        // hydrating, a change to the server's markup that condition 4 counted).
        const wasStarted = app.started;
        app.started = false;
        try { instance = hydrate(part, { target, props: shown }); } finally { app.started = wasStarted; }
        mutations = watch.takeRecords().filter(changed).length;
        if (!mutations && target.innerHTML !== before) mutations = 1;
        // Live before the part's effects run: hydrate() adopts the markup with the server's props and leaves its effects
        // pending, so an effect that reads once at its first run (the year panel's opening lens, from the reader's plants)
        // reads the page's props as they are now, not the server's (the gate of 17 December: r127b and r148b opened on
        // Nothing, the plants still the server's none).
        live = true;
        flushSync();
        effects = watch.takeRecords().filter(changed).length;
        watch.disconnect();
        if (mutations) console.error(`late part ${name}: ${mutations} changes to the server's markup while it hydrated`);
      } else {
        live = true;
        instance = mount(part, { target, props: shown });
      }
      done = true;
      let replayed = 0;
      if (press?.target.isConnected) { press.target.dispatchEvent(new MouseEvent('click', { clientX: press.x, clientY: press.y, bubbles: true, cancelable: true, view: window })); replayed++; }
      for (const k of keys) if (k.target.isConnected) { k.target.dispatchEvent(new KeyboardEvent('keydown', { key: k.key, shiftKey: k.shiftKey, bubbles: true, cancelable: true })); replayed++; }
      noteArrival({ name, mutations, effects, at: Math.round(performance.now()), how: drawn ? 'hydrated' : 'mounted', replayed });
      lateEnd();
    }

    if (!drawn) start();
    else if ('requestIdleCallback' in window) requestIdleCallback(() => start(), { timeout: 2000 });
    else setTimeout(start, 200);
    return () => { if (instance) unmount(instance); if (!done) lateEnd(); };
  });
</script>

<div class="late" data-late={name} bind:this={el}>{@html html}</div>

<style>
  .late { display: contents; }
</style>
