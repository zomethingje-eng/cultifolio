<script lang="ts">
  import { whenLateDone } from '$lib/ui/ref/late-ready';
  import { backLayer } from '$lib/ui/back-layer.svelte';
  import { app } from '$lib/ui/started';
  import '$lib/ui/theme.css';
  import { page, updated, navigating } from '$app/state';
  import { crumb, routeCrumb, type CrumbPart } from '$lib/ui/crumb.svelte';
  import { onMount, tick } from 'svelte';
  import SiteSearch from '$lib/browse/SiteSearch.svelte';
  import { sync } from '$lib/db/open';
  import { today } from '$lib/ui/day.svelte';
  import { collection } from '$lib/db/open';
  import { frost } from '$lib/ui/frost.svelte';
  import { vault } from '$lib/db/open';
  import { onTakeOver, onArrival } from '$lib/ui/take-over';
  import { afterNavigate, goto, onNavigate } from '$app/navigation';
  import { addFaces, takeFaces } from '$lib/ui/faces';
  import { browser, version } from '$app/environment';
  import CompareBar from '$lib/ui/CompareBar.svelte';
  import InstallBar from '$lib/ui/InstallBar.svelte';
  import { install } from '$lib/ui/install.svelte';
  // Round sixty, agent F: the sample's banner, persist after the first plant, the backup nudge. By its own path, not the
  // grow barrel, which brought every grower feature and the backup module into every page (round sixty-one; the
  // accessibility review, 3).
  import GrowLayer from '$lib/ui/grow/GrowLayer.svelte';
  import ExampleChip from '$lib/ui/grow/ExampleChip.svelte'; // "Example" in the top bar while the page is in the example (round sixty-nine; triage-68 X8; R46-26)
  import { freshOnRestore, PAGE_IN_DEMO } from '$lib/db/demo';
  // The example collection as the answer to an empty grower page (round sixty-three, V2), decided on the page once it has
  // arrived, never on the tap: a tap that went straight in skipped the pages' own "Leave this page?" (the fix pass; R1, 1).
  import { addLeavesExample, example, notEnteredWords, openExample } from '$lib/ui/grow/example.svelte';
  import { toast } from '$lib/ui/toast.svelte';
  import ToastBar from '$lib/ui/ToastBar.svelte';
  import LockScreen from '$lib/ui/LockScreen.svelte'; // the app lock (round eighty-seven, t3; plan F12)
  import { lock, lockExempt } from '$lib/ui/lock.svelte';
  import { units } from '$lib/ui/units.svelte';
  import { prefs } from '$lib/ui/prefs.svelte';
  import { METRIC } from '$core/units';
  import { keepFocusClear } from '$lib/ui/focus';
  import { keepOnFirstPlant } from '$lib/ui/keep-ask';
  import { readSetting, writeSetting } from '$lib/ui/stored';
  import { syncWords } from '$lib/ui/sync-words';
  import { countView, registerNow } from '$lib/ui/worker-gate';
  import { frame } from '$lib/ui/frame.svelte';
  import { ABOUT_PAGES } from '$lib/ui/about-pages';
  import { MENU, YOURS, relOf, isHere, type MenuLink } from '$lib/ui/menu';
  import { SITE_SHORT, SEARCH_PLACEHOLDER } from '$lib/ui/site-words';
  import { SOURCE_COUNT, SOURCES_NAMED } from '$lib/ui/footer-sources';
  import { ownAddresses } from '$lib/ui/footer-own';
  let { children } = $props();
  // Seed before anything renders. A server-rendered page carries the reader's units in its data (from the cookie or the
  // language); a client-rendered page has no server data and the store reads the cookie itself. So the first paint is in
  // the reader's units, and no page needs the server for it, which the collection's pages, offline, must not.
  $effect.pre(() => units.seed(page.data.units as typeof METRIC | 'us' | undefined));
  // svelte-ignore state_referenced_locally
  if (!browser) units.seed((page.data.units as typeof METRIC | 'us' | undefined) ?? METRIC);
  // The menu: everything the app has, from anywhere, behind the mark in the corner. Closes on navigation, Escape, or a tap outside.
  let menuOpen = $state(false);
  let menuBtn = $state<HTMLButtonElement | null>(null);
  /**
   * Round 214 (the owner's rule of 6 December 2026, b): until the page has started, More (in the bar and in the phone's tab
   * bar) is a native disclosure, a details element holding the menu's links, which opens on a tap with no script. Once started it
   * is the button and panel below, with the focus, Escape, a tap outside and the back step; a menu opened before the start
   * stays open, the panel taking its place.
   */
  let live = $state(false);
  onMount(() => {
    const early = document.querySelector<HTMLDetailsElement>('details.menudet[open]');
    live = true;
    // The root layout mounts after the first page's components: from here on a control is drawn as its button (started.ts).
    app.started = true;
    if (early) void tick().then(() => { openedBy = early.classList.contains('tabdet') ? moreBtn : menuBtn; menuOpen = true; });
  });
  /**
   * Anyone can look at the example from the menu, a grower with plants too: their own collection is left as it is, and
   * Leave returns to it (round sixty-three, V2). By the app's own move to Today first, so the page being left asks about
   * what is typed on it, and not while a restore or an import is in progress; a refusal is said (the fix pass; R1, 1, 2, 7).
   */
  let demoTab = $state(false);
  onMount(() => { demoTab = PAGE_IN_DEMO; }); // the page's collection, read as it loaded (round sixty-seven; triage-66 V3)
  async function menuExample() {
    menuOpen = false;
    await menuLayer.settle(); // the menu's history entry gone first, so the step back cannot land after the move into the example
    const r = await openExample('/today');
    if (r === 'busy' || r === 'refused') toast.show(notEnteredWords(r), 10000);
  }
  // A page the back-forward cache brings back into a tab whose mode changed loads afresh (the fix pass; R1, 3).
  onMount(() => freshOnRestore());
  // Round 190: the clicks and the loads are heard on the document, in the capture phase (a load does not bubble).
  onMount(() => { document.addEventListener('click', markPressed, true); document.addEventListener('load', fadeIn, true); return () => { document.removeEventListener('click', markPressed, true); document.removeEventListener('load', fadeIn, true); }; });
  onMount(() => { lock.load(); void lock.loadSeal(); }); // the collection encrypted here: its key, or the lock screen (round ninety-nine)
  /** Behind the lock screen: every page but the about pages, which say what the lock is and how to come back without the passcode (round eighty-seven, t3). */
  const locked = $derived(lock.locked && !lockExempt(page.url.pathname));
  // The footer is made inert by its element, not by an attribute in its tag, which the about pages' tests read as written.
  $effect(() => { void collection.ready; void frame.holding; document.querySelector('footer.credits')?.toggleAttribute('inert', behind); });
  // The page under the lock still sets its own title, and a plant's page is titled by its number and species, which the
  // tab strip and the app switcher show over the lock (round eighty-seven, the stage 3 fixes; M5). While locked the title
  // is the lock's, set again whenever the page sets its own; the page's own comes back on unlocking.
  $effect(() => {
    if (!locked) return;
    const LOCKED = 'Locked · Cultifolio';
    let wanted = document.title === LOCKED ? null : document.title;
    const hold = () => { if (document.title !== LOCKED) { wanted = document.title; document.title = LOCKED; } };
    hold();
    const watch = new MutationObserver(hold);
    watch.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => { watch.disconnect(); if (wanted && document.title === LOCKED) document.title = wanted; };
  });
  let mainEl = $state<HTMLElement | null>(null);
  /** The routes about the grower's own collection: what they link to says what is grown. */
  const privateRoute = $derived(/^\/(plants|propagation|places|labels|backup|sync|settings|today|frost)(\/|$)/.test(page.url.pathname));
  /** Round 190 (76.14): the tool pages and the words pages, whose paragraphs keep to about 72 characters. */
  const measureRoute = $derived(privateRoute || /^\/(about|changes|growers|guides)(\/|$)/.test(page.url.pathname));
  /**
   * Round 190 (the review hand-off's 76.2, 76.5): a move between pages that takes more than 150 ms shows a 2 px ink bar at
   * the top of the window and marks main busy, and the link pressed is marked pressed until the page is drawn; a tap on a
   * slow connection changed nothing on the screen for seconds. A quick move shows nothing.
   */
  let navShown = $state(false);
  let pressed: Element | null = null;
  let clicked: { el: Element; t: number } | null = null;
  $effect(() => {
    if (!navigating.to) { navShown = false; pressed?.removeAttribute('data-pressed'); pressed = null; return; }
    const t = setTimeout(() => {
      navShown = true;
      if (clicked && Date.now() - clicked.t < 1000) { pressed = clicked.el; pressed.setAttribute('data-pressed', ''); }
    }, 150);
    return () => clearTimeout(t);
  });
  /** The link a move starts from, kept so it can be marked while the move waits. */
  function markPressed(e: MouseEvent) {
    const a = (e.target as Element | null)?.closest?.('a[href]');
    clicked = a ? { el: a.closest('li, .tile, .azrow, .reltile') ?? a, t: Date.now() } : null;
  }
  /** Round 190 (76.5): a photograph that arrives after the page is drawn fades in over 150 ms. */
  function fadeIn(e: Event) {
    const img = e.target;
    if (img instanceof HTMLImageElement && img.closest('main')) img.classList.add('cf-in');
  }
  /** The pages that pick species to compare: the species pages, and since round 250 the browse lists (/browse, a region's,
   *  family's, genus's or care group's page), whose rows have Compare. The Compare page shows its picks itself. */
  const comparePage = $derived(/^\/(species\/|browse$|(region|family|genus|group)\/[^/]+$)/.test(page.url.pathname));
  // Hover preloading off on these pages everywhere, not only inside <main>: the compare tray, the top bar, the frost and
  // clock lines and the footer sit outside it, and a hover on the tray's "Compare 2" sent both species to the server before
  // any click (round sixty-seven; triage-66 P3, S-F6, R45-7). The body's attribute is the one the router reads last.
  $effect.pre(() => {
    if (browser) document.body.setAttribute('data-sveltekit-preload-data', privateRoute ? 'off' : 'hover');
  });
  // How many pages this session has moved through inside the app: the back control goes to the previous one when there is one.
  let hops = 0;
  /** Whether the session's first page has arrived: its arrival is not a move, and focus stays where the browser starts it, so the first Tab reaches the skip link (round fifty-nine). */
  let arrived = false;
  afterNavigate((nav) => {
    if (browser) void frost.check();
    // A move closes the menu; the session's first arrival is not a move (round 256; r67p P6's second sighting): SvelteKit
    // reports it after the layout has mounted and set data-ready, and a tap on Menu in that gap, as under load, opened the
    // menu only for this line to close it. A menu opened before the start stays open (round 214).
    if (arrived) menuOpen = false;
    // Back and Forward move by the history's own steps: a Forward counted as a Back left the count at none, and the bar's
    // "‹" then went to the section's page, not the page before (round eighty; the phone review's 8).
    // The session's first arrival is not a move (round 184, the review hand-off's 68.12): a private page opened by address,
    // as a scanned label opens a plant, reported a `from`, counted a hop, and "‹" went back to the blank tab before it.
    if (!arrived) { /* the first page: nothing behind it in this app */ }
    else if (nav.from && nav.type !== 'popstate') hops++;
    else if (nav.type === 'popstate') hops = Math.max(0, hops + (nav.delta ?? -1));
    // A new page: focus its content, not the top bar again (a same-page hash jump keeps the browser's own focus handling).
    // Not on the first load of the session (`from` is null): the browser's own start, the top of the document, is where a
    // screen reader expects to begin, and a page that moves focus on arrival reads as having done something (round twenty-eight, 11).
    // The first call is that first load whatever `from` says: a private page loaded directly reported a `from` and took
    // focus to #main, so the first Tab skipped the skip link (round fifty-nine; measured on /plants, /places, /today).
    const first = !arrived;
    arrived = true;
    // Said for the end-to-end tests, as `data-ready` is: the session's first arrival has been handled (round 256, r256c).
    if (first) document.documentElement.dataset.arrived = '1';
    if (first || nav.type === 'enter' || !nav.from || nav.to?.url.hash) return;
    mainEl?.focus({ preventScroll: true });
  });
  // The way back is focused once the bars are live again: while the menu is open they are inert (round 219), and a
  // focus() on an inert button does nothing.
  const closeMenu = async () => {
    menuOpen = false;
    await tick();
    (openedBy ?? menuBtn)?.focus();
  };
  // Back closes the menu and stays on the page; a link in it replaces the menu's entry (round eighty-one; the phone review's 8).
  const menuLayer = backLayer('menu', () => menuOpen, () => { const inside = !!menuEl?.contains(document.activeElement); menuOpen = false; if (inside) void tick().then(() => (openedBy ?? menuBtn)?.focus()); });
  // Open: focus goes to the first item and Tab stays inside until Escape or a choice; closed: it returns to the mark.
  let menuEl = $state<HTMLElement | null>(null);
  $effect(() => {
    if (menuOpen && menuEl) visible(menuEl)[0]?.focus();
  });
  /** The menu's focusable items that are actually shown: the close button is hidden on a desktop and must not swallow the focus. */
  const visible = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('a, button, summary')].filter((x) => x.offsetParent !== null && !x.closest('details:not([open]) > :not(summary)')); // round 450: nor what a closed group holds
  function trapTab(e: KeyboardEvent, el: HTMLElement | null | undefined = menuEl) {
    if (e.key !== 'Tab' || !el) return;
    const items = visible(el);
    if (!items.length) return;
    // Every Tab is moved here, through the items listed, wrapping at each end (round 219): Safari's Tab skips links by
    // default, so a trap that acted only on the last item let focus out past a link it never reached.
    e.preventDefault();
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = at < 0 ? (e.shiftKey ? items.length - 1 : 0) : (at + (e.shiftKey ? -1 : 1) + items.length) % items.length;
    items[next].focus();
  }
  let vaultNote = $state<string | null>(null);
  /**
   * The frost bar (round eighty-two; the independent review's 18): a night within 72 hours of the forecast, or one below
   * the cold floor of a space of the grower's that the site's forecast covers (no coordinates of its own, not indoors, a
   * floor that is not a heater's set-point), dated; red only at or below freezing.
   */
  const frostFloors = $derived(collection.ready ? collection.locations.map((l) => ({ l, c: collection.conditions(l.id) })).filter((x) => x.c.floorC != null && !x.c.floorHeld && x.c.indoor !== true && x.c.lat == null).map((x) => ({ name: x.l.name, floorC: x.c.floorC! })) : []);
  /**
   * Round 458: not before the collection is read. Whether a plant may be outside is not known until then, and the bar was drawn
   * all the same: where every plant is indoors, or there is none, it was taken away a third of a second later and the page
   * jumped 45 px under the finger. A collection that cannot be opened, the example, and four seconds end the wait.
   */
  let frostWaited = $state(false);
  onMount(() => { const t = setTimeout(() => (frostWaited = true), 4000); return () => clearTimeout(t); });
  const frostBar = $derived(frost.outside === null && !frostWaited && !PAGE_IN_DEMO && !collection.failed ? null : frost.bar(frostFloors));
  /** Whether anything was typed, ticked or chosen on this page: a takeover then waits for the next navigation (round sixty-seven; triage-66 P2). */
  let typedHere = false;
  if (browser) {
    const mark = () => { typedHere = true; };
    addEventListener('input', mark, { capture: true });
    addEventListener('change', mark, { capture: true });
  }
  let takingOver = false;
  let reloadOnNext = false;
  const skipTo = (w: ServiceWorker | null) => { if (w) { takingOver = true; w.postMessage('skip'); } };
  /** The build a worker serves, asked of the worker itself; null from one too old to say, or one that does not answer in a second. */
  function buildOf(w: ServiceWorker | null): Promise<string | null> {
    if (!w) return Promise.resolve(null);
    return new Promise((done) => {
      const ch = new MessageChannel();
      const t = setTimeout(() => done(null), 1000);
      ch.port1.onmessage = (e) => { clearTimeout(t); done(typeof e.data === 'string' ? e.data : null); };
      try { w.postMessage('version', [ch.port2]); } catch { clearTimeout(t); done(null); }
    });
  }
  $effect(() => {
    if (!updated.current || !browser || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.getRegistration().then(async (reg) => {
      if (!reg) return;
      if (reg.waiting) return skipTo(reg.waiting);
      await reg.update().catch(() => { /* no update found is the usual answer; the version poll asks again */ });
      if (reg.waiting) skipTo(reg.waiting);
    });
  });
  // The new build takes over at a page boundary, never by reloading a page being worked on. Not in `beforeNavigate` any
  // more: cancelling the move there and assigning `location.href` began a full unload before the page's own leave guard
  // had decided, so a half-filled form asked twice (its "Leave this page?" and the browser's), and a write in flight met
  // an unload nobody waited for. The move now finishes as any other, guards and all, and the page it arrives on reloads
  // when nothing is typed there, after any write in flight (round sixty-nine; triage-68 P2, IND-11; the rule is `onArrival`'s).
  afterNavigate(async (nav) => {
    // A new page starts untyped (a jump within the page keeps what was typed on it); reset here, once the move has
    // happened, not before it, since a page's guard can keep the grower on the form.
    // (`url` read with care: the framework hands an `after` callback a `from` whose url is null after some moves, such
    // as a plant page's Apply, which threw here.)
    if (nav.to?.url && nav.from?.url && nav.to.url.pathname !== nav.from.url.pathname) typedHere = false;
    if (!reloadOnNext || nav.type === 'enter') return;
    const now = () => onArrival({ pending: reloadOnNext, typed: typedHere || typing(document.activeElement), writing: vault.vaultWritesInFlight() });
    let what = now();
    if (what === 'wait') { await vault.whenVaultIdle(5000); what = now(); }
    if (what === 'reload') location.reload();
  });
  /** A field that takes typing: a checkbox or a button is not one. */
  const typing = (el: Element | null) =>
    !!el && ((el instanceof HTMLInputElement && !/^(checkbox|radio|button|submit|reset|range|color|file|image)$/.test(el.type)) || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el instanceof HTMLElement && el.isContentEditable));
  // What the "+" adds is what the section is about: a space on My spaces, a batch on Propagation, a plant everywhere else (round fifty-eight; the grower review).
  const adds = $derived(
    page.url.pathname.startsWith('/places') ? { href: '/places#add', path: '', label: 'Add a space', word: 'Add' }
    : page.url.pathname.startsWith('/propagation') ? { href: '/propagation/new', path: '/propagation/new', label: 'New batch', word: 'New batch' }
    : { href: '/plants/new', path: '/plants/new', label: 'Add a plant', word: 'Add' }
  );
  // Round 119 (MYPLANTS 27 a): on a phone the plant section's "+" opens the ways in (add, photo walk, import, sow seed),
  // loaded when first opened so no page carries them unasked. Without scripts, and from 901 px, it is the add form's link.
  type WayRowsT = typeof import('$lib/ui/grow/WayRows.svelte').default;
  let addWays = $state<{ C: WayRowsT; waysFor: typeof import('$lib/ui/grow/ways').waysFor } | null>(null);
  /** The species the page is about, for the "+" (round 184, 68.11): its name and GBIF key, on a species page only. */
  const pageSpecies = $derived.by(() => {
    const d = page.route.id === '/species/[slug]' ? (page.data as { d?: { name?: { scientific?: string }; ids?: { gbif?: number | null } }; spore?: true }) : undefined, n = d?.d;
    return n?.name?.scientific ? { name: n.name.scientific, gbif: n.ids?.gbif ?? null, spore: d?.spore } : null;
  });
  const addHref = $derived(adds.path === '/plants/new' && pageSpecies ? `/plants/new?species=${encodeURIComponent(pageSpecies.name)}${pageSpecies.gbif != null ? `&key=${pageSpecies.gbif}` : ''}` : adds.href);
  let addOpen = $state(false);
  let addEl = $state<HTMLElement>();
  async function onAdd(e: MouseEvent) {
    if (addLeavesExample(e, addHref)) return;
    if (adds.path !== '/plants/new' || !matchMedia('(max-width: 900px)').matches) return;
    e.preventDefault();
    if (!addWays) {
      try {
        const [m, w] = await Promise.all([import('$lib/ui/grow/WayRows.svelte'), import('$lib/ui/grow/ways')]);
        addWays = { C: m.default, waysFor: w.waysFor };
      } catch { void goto(addHref); return; } // the module not reached: the add form, as from 901 px
    }
    addOpen = true;
    requestAnimationFrame(() => addEl?.querySelector<HTMLElement>('a')?.focus());
  }
  // The sheet is a modal dialog, as the More menu is (round 219; the review hand-off's 84.12): Tab is held inside it, it
  // has a Close button, Escape closes it from anywhere while it is open, and the page behind (the top bar, the page and
  // the tab bar) is inert, so neither Tab nor a screen reader reaches what the sheet covers. The top bar is inert while it
  // is open, so the way back is focused once the bar is live again.
  async function closeAdd(back = true) {
    addOpen = false;
    if (!back) return;
    await tick();
    document.querySelector<HTMLElement>('#topbar a.addbtn')?.focus({ preventScroll: true }); // the bar is in view: without it the page moved half a screen (round 455)
  }
  // Back closes it as it closes the menu (round 455).
  backLayer('add', () => addOpen, () => void closeAdd());
  /**
   * The sync link's state, in its name and not only its colour and a mouse's tooltip (round 219; the review hand-off's
   * 84.23): the name starts with the word shown, "Sync", and says the state; a failed or offline sync also draws a mark.
   */
  const syncSays = $derived.by(() => {
    if (!sync.configured) return 'Sync';
    const t = sync.busy ?? (sync.offline ? (sync.unreached === 'server' ? 'Sync: the server did not answer; changes are kept here' : 'Sync: offline; changes are kept here') : sync.lastError ? 'Sync: ' + (syncWords(sync.lastError)?.text ?? sync.lastError) : sync.runs ? 'Synced' : 'Sync: not checked yet');
    return /^Sync/.test(t) ? t : `Sync: ${t}`;
  });
  const syncWrong = $derived(sync.configured && !sync.busy && (sync.offline || !!sync.lastError));
  /** While the menu or the add sheet is open, the page behind it is inert (round 219; the review hand-off's 84.12, 84.24). */
  const behind = $derived(locked || addOpen || menuOpen);
  // Sync wakes with the app when a vault key is on this device; it does nothing otherwise.
  // Focus moved by keyboard is scrolled clear of the sticky and fixed bars (WCAG 2.4.11; round fifty-nine).
  onMount(() => keepFocusClear());
  // Hydrated: the end-to-end tests wait for this before typing into a bound field, since a value typed into the
  // server's HTML is dropped when the field hydrates and a click before then has no handler (round fifty-nine; a slow Windows run).
  // Round 299 (the coordinator's condition 2): the ready mark waits for every late part of the page to have hydrated
  // (late.ts), so it says one thing: the page is whole and answers.
  onMount(() => { whenLateDone().then(() => { document.documentElement.dataset.ready = '1'; }); });
  // The collection read: the end-to-end tests wait for this, not a fixed pause, before they count what a load did (the
  // "keep data" question's ask, round seventy; triage-69 P3, R47-20: under a loaded WebKit run no page finished reading
  // within the 1.2 s each was given, and nothing was asked).
  $effect(() => { if (collection.ready) document.documentElement.dataset.collection = 'open'; });
  // The "keep data" question asked from the first plant's commit as well as from a load (keep-ask.ts, `keepOnFirstPlant`),
  // while GrowLayer has not said an answer on this device; GrowLayer says it, as before.
  onMount(() => keepOnFirstPlant(collection, () => readSetting('cultifolio.persistAfterFirst', 'device') === '1'));
  // The server's placeholder for a page drawn only here ("Opening your plants…", app.html) goes once the app is drawn;
  // CSS already hides it then, and this is for a browser without :has() (round sixty; the accessibility review, 7).
  // The shell (app.html's #shell) is what a page drawn on the device (your collection's) shows before its scripts run,
  // and what stays if they do not; removed once the layout has drawn. Since round eighty-seven's review fix (M6) it is the
  // look's top bar: the word on the page's ground over a rule in the ink, 52 px tall (56 on a desktop), the theme's tokens
  // with their light values where the sheet has not come; and the head's theme colours are the look's ground.
  onMount(() => document.getElementById('shell')?.remove());
  // The bars' heights, for the page's scroll padding: anchors and Tab land clear of them at any text size (round sixty; the visitor review, 5).
  onMount(() => {
    const root = document.documentElement;
    // Written in the next frame, not in the observer's call (round 214, after merge7's gate c): a page changed from inside
    // a ResizeObserver's call is laid out again within the browser's loop of them, and WebKit threw "ResizeObserver loop
    // completed with undelivered notifications" (r62l clock 3). Every observer of the app's writes so.
    let frame = 0;
    const ro = new ResizeObserver(() => { frame ||= requestAnimationFrame(() => {
      frame = 0;
      const top = document.getElementById('topbar')?.getBoundingClientRect().height;
      const tab = document.getElementById('tabbar')?.getBoundingClientRect().height;
      if (top) root.style.setProperty('--bar-h', `${Math.round(top)}px`);
      if (tab) root.style.setProperty('--tab-h', `${Math.round(tab)}px`);
    }); });
    for (const id of ['topbar', 'tabbar']) { const el = document.getElementById(id); if (el) ro.observe(el); }
    return () => { ro.disconnect(); cancelAnimationFrame(frame); };
  });
  /**
   * The app shell offline, registered after load so it never competes with the page's own requests, and only on a device
   * that keeps something or comes back: already registered, a page of the collection, a collection held, or a second page
   * (round seventy-three; self-F 10: the install's precache was half of a first visit, spent on a reader of one species
   * page). The rule is `registerNow`'s; once registered it behaves as before.
   */
  let workerOn = false;
  /** Whether a worker served this page as it loaded: read once, before any registration, for the takeover's rule. */
  const servedAtLoad = browser && 'serviceWorker' in navigator && !!navigator.serviceWorker.controller;
  /** Pages this session has viewed: the first load and each move to another address. */
  let sessionViews = 0;
  // A face that missed the page before is drawn from the next one on (round 387).
  onNavigate(() => addFaces()); // at once: no page change waits for a face
  afterNavigate(() => { void takeFaces(); });
  let viewedPath: string | null = null;
  /** The worker registered when `registerNow` says so for this page and this device. */
  function considerWorker(path: string) {
    if (workerOn || !browser || !('serviceWorker' in navigator) || import.meta.env.DEV) return;
    if (registerNow({ registered: false, views: sessionViews, path, records: collection.ready ? collection.recordCount : null, syncing: sync.configured })) registerWorker();
  }
  afterNavigate((nav) => {
    if (!browser) return;
    const path = nav.to?.url.pathname ?? location.pathname;
    if (path !== viewedPath) { viewedPath = path; sessionViews = countView(sessionViews); }
    considerWorker(path);
  });
  // A collection held (a plant added, a species followed, an import or a restore merged, the example) or sync set up, on
  // whatever page: registered then, so the grower's next visit can be offline.
  $effect(() => {
    if (!collection.ready) return;
    if (collection.recordCount > 0 || sync.configured) considerWorker(page.url.pathname);
  });
  /** Asks the active worker to claim this page while it has no controller, with waits between (round seventy-four). */
  const CLAIM_WAITS = [500, 1000, 1500, 3000, 4000];
  function askClaim(r: ServiceWorkerRegistration, n: number) {
    if (navigator.serviceWorker.controller) return;
    r.active?.postMessage('claim');
    if (n < CLAIM_WAITS.length) setTimeout(() => askClaim(r, n + 1), CLAIM_WAITS[n]);
  }
  function registerWorker() {
    if (workerOn || !('serviceWorker' in navigator) || import.meta.env.DEV) return;
    workerOn = true;
    document.documentElement.dataset.worker = 'on';
    // A new build's worker waits until every tab of the old one has closed, which an installed app never does. So a
    // waiting worker is told to take over on every load (a returning visitor's first page after a deploy is the common
    // case, and the version poll never fires for it), and again when the poll sees a deploy mid-session. The worker keeps
    // the previous build's cache for one generation and reads it for a build file it does not have, so a tab still on
    // the old build finds its chunks (round sixty-seven; triage-66 P2).
    navigator.serviceWorker.register('/service-worker.js', { type: 'module' }).then((reg) => {
      if (reg.waiting) skipTo(reg.waiting);
      // One conditional GET of the script: the browser's own check after a navigation is not guaranteed on every load. Only
      // with a worker in charge and none installing: on a first install it can only make a second copy of the same build,
      // which the next page takes over (round sixty-four; the Firefox run, where the second page reloaded itself).
      if (reg.active && !reg.installing) reg.update().catch(() => {});
      // A first visit's page that the first worker's claim missed (WebKit, when the page was loading as the worker
      // activated) asks to be claimed: offline use then starts on this page, not the next (round seventy-four). Asked
      // again while no worker controls the page, at 0.5, 1.5, 3, 6 and 10 s: one ask still missed it in 1 run of 6 in WebKit.
      void navigator.serviceWorker.ready.then((r) => { askClaim(r, 0); }, () => {});
      reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) skipTo(w); }); });
    }).catch((e) => console.warn('service worker not registered; offline use is off', e));
    // The reload under the new worker happens at once only in the first seconds of a page, with nothing typed and no
    // write in flight; otherwise it waits for the next navigation, so a half-filled form or an audit in progress is never thrown away.
    // A worker of the build this page already runs changes nothing on it, and is not reloaded for, and neither is a page
    // no worker served (a first visit came from the server and is this build already; the first worker's `clients.claim()`
    // changes its controller too). In the first all-engines run, first visits in Safari's engine and the second page of a
    // first visit in Firefox reloaded within their first seconds, losing a plant, a place or a note just typed (round
    // sixty-four).
    // Round sixty-seven (triage-66 P2; R45-5, S-E6): the early reload waits for nothing typed and no vault write in
    // flight, or it threw away a name typed in the first seconds after a deploy; a tab that did not send `skip` itself (a
    // second tab) now moves to the new build at its next navigation instead of running the old one for good; and a
    // worker that does not say its build is not taken for another build. The rule is `onTakeOver`'s.
    const servedByOld = servedAtLoad;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!servedByOld) return;
      void buildOf(navigator.serviceWorker.controller).then((v) => {
        const what = onTakeOver({ servedByOld, askedSkip: takingOver, build: v, version, sinceStart: performance.now(), typed: typedHere || typing(document.activeElement), writing: vault.vaultWritesInFlight() });
        if (what === 'reload') location.reload();
        else if (what === 'next') reloadOnNext = true;
      });
    });
  }
  // A page the browser kept whole and shows again on Back (round 436; Chrome and Safari do so): its units as they are now.
  onMount(() => {
    const shownAgain = (e: PageTransitionEvent) => { if (e.persisted) { units.again(); prefs.again(); } };
    addEventListener('pageshow', shownAgain);
    return () => removeEventListener('pageshow', shownAgain);
  });
  onMount(async () => {
    today.start();
    prefs.load(); // whether private pages may fetch the reference's photographs: off until switched on
    // A device that already has a worker keeps it, as before: registered (and its update checked) on every load.
    const known = 'serviceWorker' in navigator && !import.meta.env.DEV
      ? (navigator.serviceWorker.controller ? Promise.resolve(registerWorker()) : navigator.serviceWorker.getRegistration().then((r) => { if (r) registerWorker(); }, () => {}))
      : Promise.resolve();
    vault.onVaultNotice((t) => (vaultNote = t));
    await collection.load();
    // The frost watch for every tab (round fifty-three, 3): read once, and again on every navigation and every return to
    // the tab when the site changed or the answer is older than half an hour, so a page left open overnight shows the
    // frost that appeared (round fifty-four, 4).
    void frost.check();
    frost.start();
    // The example decides only once sync's key is read too: a device with sync set up is a grower's (the fix pass; R1, 2).
    try { await sync.init(); } finally { example.settled = true; }
    if (sync.configured) sync.schedule(1500);
    // Said for the end-to-end tests, as `data-ready` is: the page has decided, and no worker was registered for it.
    await known;
    if (!workerOn) document.documentElement.dataset.worker = 'deferred';
  });
  /**
   * The places a reader goes, in the bar on a desktop and the tab bar on a phone (round eighty-seven; the owner's look of
   * 7 November, DESIGN-87): Reference, My plants, Today and About, the same for everyone, with or without a collection, in
   * or out of the example (round sixty-three, V1, kept). The phone's fourth is More, the menu, which holds everything else
   * (My spaces, Propagation, Compare, Labels, Settings, Backup, Sync, the about pages); a desktop has the menu at the
   * bar's end. Round sixty-three's five tabs gave My spaces and Propagation a tab each; they are one tap further now, in
   * the menu, and their own pages are as they were. "My plants" is lit on a space's and a batch's pages too: they are the
   * grower's collection, as /plants is.
   */
  const REFERENCE = (p: string) => p === '/' || /^\/(species|browse|region|genus|family|compare)(\/|$)/.test(p);
  const OWN = (p: string) => /^\/(plants|places|propagation|labels)(\/|$)/.test(p);
  const TODAY = (p: string) => p.startsWith('/today') || p.startsWith('/frost');
  const tabs: Array<{ href: string; label: string; on: (p: string) => boolean }> = [
    { href: '/', label: 'Reference', on: REFERENCE },
    { href: '/plants', label: 'My plants', on: OWN },
    { href: '/today', label: 'Today', on: TODAY }
  ];
  /* Round 155 (the look hand-off's 49): the bar is the three places at every width; About, Labels and Settings, in the
     bar from round 105 (1200 px and over), are in More with the rest. Round 273 (UX-5 amendment 11): from 1,200 px the
     bar also holds Growers and Compare (`wide`, drawn there only; More keeps them at every width). Compare is lit on its
     own page, so the bar's Reference is not lit there too; the phone's tab bar, which has no Compare, still lights it. */
  const navs: Array<{ href: string; label: string; on: (p: string) => boolean; wide?: boolean }> = [
    { ...tabs[0], on: (p: string) => REFERENCE(p) && !/^\/compare(\/|$)/.test(p) },
    tabs[1],
    tabs[2],
    { href: '/growers', label: 'Growers', on: (p: string) => /^\/growers(\/|$)/.test(p), wide: true },
    { href: '/compare', label: 'Compare', on: (p: string) => /^\/compare(\/|$)/.test(p), wide: true }
  ];
  /**
   * The footer's links, in their order (round 190: as data, so each is drawn with its dot as one unit). Round 198 (the
   * review hand-off's 72.10, 72.20): Growers and Guides first, then the about pages' one list whole, Feed beside Changes,
   * the glossary, Compare species and the source.
   */
  const footLinks = [
    { href: '/growers', label: 'Growers' }, { href: '/guides', label: "Growers' guides" },
    ...ABOUT_PAGES.flatMap((a) => (a.id === 'changes' ? [{ href: a.href, label: a.label }, { href: '/changes.atom', label: 'Feed' }] : [{ href: a.href, label: a.label }])),
    { href: '/glossary', label: 'Glossary' }, { href: '/compare', label: 'Compare species' }
  ]; // the repository is the licence line's "Source code" (round 271)
  /*
   * The top bar's search box is the browse pages' component (`SiteSearch`, the browse half of round eighty-seven), with its
   * list of answers; with no script it is a plain form that opens the front page's search for what was typed.
   */
  /**
   * Where the bar has no room for the box (a phone, a tablet: 960 px or less), the search is a button, and on a page with
   * the box (every page but the front page) the button opens the box over the bar, its list under it; leaving the box,
   * or its Cancel, closes it (round eighty-seven, the look's button and the browse box together). The front page's
   * button leads to the page's own box, as before.
   */
  let searchOpen = $state(false);
  const barBox = () => document.querySelector<HTMLInputElement>('#topbar .site-search input');
  async function openBarSearch(): Promise<boolean> {
    if (ownSearch || !barBox()) return false;
    const y = window.scrollY;
    if (searchOpen) { barBox()?.focus({ preventScroll: true }); return true; }
    searchOpen = true;
    // Held from the moment the sheet opens, so a scroll while it is drawn is put back too (round 337).
    holdPlace(y);
    await tick();
    // The field is in the sticky bar and already on screen; a plain focus() still scrolled the page under it (108 px on
    // a phone at 300 px down: round 273, r273b 2), so the reader's place moved when the sheet opened.
    barBox()?.focus({ preventScroll: true });
    if (window.scrollY !== y) window.scrollTo(0, y);
    return true;
  }
  /**
   * Round 337: on a phone WebKit moved the page 48 px when the sheet opened (at 300 px down), on the magnifier's press
   * before its click (held by the magnifier's mousedown, below) and to the focused field after preventScroll's first
   * frames (docs/REVIEW-ROUND-335.md). While the sheet is open, a scroll the reader did not make puts the page back where
   * it was. The reader's own touch, wheel or press ends the hold at once, so their scroll is never undone; so does the
   * sheet closing.
   */
  let unhold: (() => void) | null = null;
  function holdPlace(y: number): void {
    unhold?.();
    const ends = ['touchstart', 'wheel', 'pointerdown', 'keydown'] as const;
    const stop = () => {
      removeEventListener('scroll', back);
      for (const t of ends) removeEventListener(t, end, true);
      if (unhold === stop) unhold = null;
    };
    unhold = stop;
    // A key typed into the field is not a scroll; one that scrolls the page from it is (the field takes the others).
    const end = (e: Event) => { if (e.type !== 'keydown' || /^(PageUp|PageDown|Home|End)$/.test((e as KeyboardEvent).key)) stop(); };
    const back = () => {
      if (!searchOpen) { stop(); return; }
      if (window.scrollY !== y) window.scrollTo(0, y);
    };
    addEventListener('scroll', back, { passive: true });
    for (const t of ends) addEventListener(t, end, { capture: true, passive: true });
  }
  afterNavigate(() => { searchOpen = false; unhold?.(); });
  /**
   * Round 273 (UX-5 5.4): opened, the box is a sheet from the top of the page being read: "Search the reference", the
   * field with the cursor in it, Search, the hint, and Cancel. Search goes to the results as Enter does with no row
   * picked; Cancel or Escape closes it and gives the cursor back to the magnifier, the page where it was.
   */
  function closeBarSearch(): void {
    // The words go with it, as the box's own Cancel did (round eighty-seven): reopened, it starts empty.
    const b = barBox();
    if (b && b.value) { b.value = ''; b.dispatchEvent(new Event('input', { bubbles: true })); }
    searchOpen = false;
    unhold?.();
    void tick().then(() => document.querySelector<HTMLElement>('#topbar .iconbtn.searchicon')?.focus({ preventScroll: true }));
  }
  let barSearch = $state<ReturnType<typeof SiteSearch>>();
  function submitBarSearch(): void {
    if (!barSearch?.go()) barBox()?.focus();
  }
  /**
   * Back closes the panel and stays on the page (round 457; an outside review: it left the page), as it does the menu; the box waits
   * for the panel's own step to be taken back before it moves on (`settle`).
   */
  const searchLayer = backLayer('search', () => searchOpen, closeBarSearch);
  const searchDone = async () => { searchOpen = false; await searchLayer.settle(); };
  /**
   * Leaving the box closes the panel; by a press outside it, once the press is over, so a link pressed beside it is followed
   * with the panel's step taken back first (`backLayer`), not raced by it.
   */
  let pressing = false;
  $effect(() => {
    if (!searchOpen) return;
    const down = () => { pressing = true; };
    const up = () => setTimeout(() => { pressing = false; if (searchOpen && !document.querySelector('#topbar .site-search')?.contains(document.activeElement)) searchOpen = false; });
    addEventListener('mousedown', down, true);
    addEventListener('mouseup', up, true);
    return () => { pressing = false; removeEventListener('mousedown', down, true); removeEventListener('mouseup', up, true); };
  });
  /** The menu's two buttons, the bar's on a desktop and the tab bar's More on a phone: focus goes back to the one pressed. */
  let moreBtn = $state<HTMLButtonElement | null>(null);
  let openedBy: HTMLButtonElement | null = null;
  const toggleMenu = (b: HTMLButtonElement | null) => { openedBy = b; menuOpen = !menuOpen; };
  /** The search the bar's box is: the page's own box on the front page, which holds the catalogue's (round eighty-seven). */
  const ownSearch = $derived(page.url.pathname === '/' || page.url.pathname === '/search'); // round 184: the results page's box is the screen's one
  /**
   * "/" puts the cursor in the search box, from anywhere on a page, except while typing in a field (round eighty-seven;
   * DESIGN-87): the front page's own box there, the bar's elsewhere. A key with a modifier is the browser's. Not while
   * the menu or a dialog holds the focus (the photo viewer, any `aria-modal` one): it would take the cursor out of what
   * keeps it, behind it (round eighty-seven, the review of stage 1, M3).
   */
  function slashKey(e: KeyboardEvent) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (!prefs.slashSearch) return; // turned off in Settings (round 219; 84.25)
    if (menuOpen || document.querySelector('[aria-modal="true"], dialog[open]')) return;
    const t = e.target as Element | null;
    if (typing(t) || (t instanceof HTMLElement && !!t.closest('[contenteditable]'))) return;
    const box = [...document.querySelectorAll<HTMLInputElement>('main .toolrow .searchbar, main .frontsearch input, #topbar .site-search input')].find((x) => x.offsetParent !== null);
    // The one handler of the key (the box itself has none): where the bar's box is behind its button, it opens there.
    if (!box) { if (!ownSearch && barBox()) { e.preventDefault(); void openBarSearch(); } return; }
    e.preventDefault();
    const y = scrollY, inBar = !!box.closest('#topbar');
    box.focus({ preventScroll: inBar }); // the bar's box is in view as it stands (round 455)
    box.select?.();
    if (inBar && scrollY !== y) scrollTo(0, y);
  }
  $effect(() => {
    if (!collection.ready) return;
    // The hint is about the grower's own collection: the sample's twelve plants set it, and the visitor's other tabs drew a grower's tabs (round sixty-one; the records review, 17).
    // The page's collection, not the tab's flag: a Leave called off cleared the flag under a page still showing the example (round sixty-seven; triage-66 V3).
    if (PAGE_IN_DEMO) return;
    // A plant, a batch, or a species followed: the front page's own reading of the hint, and more, so the two never disagree about a grower.
    const grower = collection.accessions.length > 0 || collection.sowings.length > 0 || collection.mySpecies.size > 0;
    try {
      if (grower) localStorage.setItem('cultifolio.hasMine', '1');
      else localStorage.removeItem('cultifolio.hasMine');
      // Round 204: a plant growing, read before the first paint (app.html, html[data-growing]) so an entrance page draws
      // the collection lens's frame from its first paint and its results never move when the lens fills.
      const growing = collection.accessions.some((a) => a.status === 'growing');
      if (growing) localStorage.setItem('cultifolio.growing', '1');
      else localStorage.removeItem('cultifolio.growing');
      // Round 318: two plants or more, read before the first paint (app.html, html[data-plants2]) so My plants draws its two
      // columns from the first paint; cleared here once the collection holds fewer.
      if (collection.accessions.length >= 2) localStorage.setItem('cultifolio.plants2', '1');
      else localStorage.removeItem('cultifolio.plants2');
      // Round 318 (reviewer reply 39, 4): how many plants are growing, 1 to 9 (9 for more than eight, as the growers page
      // lists eight and says how many more), read before the first paint (app.html, html[data-growing-n]) so the growers
      // page holds its list's room; cleared here once none grows.
      const growingN = collection.accessions.filter((a) => a.status === 'growing').length;
      if (growingN) localStorage.setItem('cultifolio.growingN', String(Math.min(growingN, 9)));
      else localStorage.removeItem('cultifolio.growingN');
      // Round 280: whether the header draws Sync, for app.html to hold its room before the first paint (html[data-sync-link]).
      if (sync.configured || collection.recordCount > 0) localStorage.setItem('cultifolio.syncLink', '1');
      else localStorage.removeItem('cultifolio.syncLink');
      // Round 379: the species page's comparison box keeps the kind of sentence it last showed (SetBeside.svelte), for its
      // room before the first paint. Gone here once there is no figure and no location to compare; a floor set or synced
      // before the box has ever answered is its usual kind.
      const c = collection.locations.map((l) => collection.conditions(l.id));
      if (!c.some((x) => x.floorC != null || x.ppfd != null || x.lightHours != null) && !readSetting('cultifolio.frost.site', 'collection')) writeSetting('cultifolio.beside', 'device', null);
      else if (!readSetting('cultifolio.beside', 'device') && c.some((x) => x.floorC != null)) writeSetting('cultifolio.beside', 'device', 'year');
      if (growing) document.documentElement.dataset.growing = '1';
      else delete document.documentElement.dataset.growing;
    } catch {
      /* the hint is a convenience: without it the front page opens on the catalogue until the collection does */
    }
  });
  // The crumb: the trail a detail page set, drawn only where it is one (two parts or more). Round 105 (the first hand-off's
  // round 3): a list page's crumb was its section's name ("Species", "Today", "Cultifolio"), and About's and Settings' their
  // own one word, a label beside the wordmark that repeated the place lit in the bar and looked like a trail; it is gone.
  // Round 331: until (or unless) the page sets its trail, the route's own, which the server draws too (crumb.svelte.ts); a
  // held one (a plant's, a batch's, a space's, whose name only the device has) keeps a fixed width, so the name moves nothing.
  const fromRoute = $derived(routeCrumb(page.route.id, page.params as Record<string, string>, page.url));
  // Round 388: a species page's, whose names are the reference's, comes with the page's own data (its +page.server.ts).
  // Round 457 (an outside review): a genus of one species has no page of its own, and its address sends straight back here. The
  // trail names it with no link, and "‹" goes to the nearest step that has one, the family.
  const ofSpecies = $derived(page.data as { trail?: CrumbPart[]; genusAt?: { of: number } | null; siblingCount?: number });
  const lone = $derived((ofSpecies.genusAt?.of ?? ofSpecies.siblingCount ?? 0) < 2); // as the page's own trail reads it
  const parts = $derived(crumb.parts.length ? crumb.parts : (ofSpecies.trail?.map((c) => (lone && c.href?.startsWith('/genus/') ? { label: c.label } : c)) ?? fromRoute.parts));
  const held = $derived(fromRoute.held);
  const isDetail = $derived(parts.length > 1);
  const back = $derived(isDetail ? ([...parts.slice(0, -1)].reverse().find((c) => c.href)?.href ?? '/') : null);
</script>

<svelte:head>
  <!-- The body face's preload is not drawn here: the server's hook puts it into the HTML of a page the server drew
       ($lib/server/font-preload), outside Svelte's tree, so hydration has nothing to compare and a page drawn on the device
       never asks a font it may not use (round 204's correction). -->
  <!-- Round 190 (track A's round 175 left it to the layout): the changes' feed named on every page, as a reader expects. -->
  <link rel="alternate" type="application/atom+xml" title="Cultifolio: what changed" href="/changes.atom" />
  <!-- No <title> here: every page sets its own, and this one won on the server, so every species page was served as
       "Cultifolio" to crawlers and link previews (round fifty-nine; the accessibility and words review). -->
</svelte:head>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && menuOpen) closeMenu(); else if (e.key === 'Escape' && addOpen && !e.defaultPrevented) { e.preventDefault(); void closeAdd(); } else slashKey(e); }} />

<!-- The first thing focusable in the document, ahead of the top bar's eight or so stops; it sat after the bar and the
     menu, where a keyboard reached it last (round fifty-eight; the accessibility review). -->
<a class="skip" href="#main">Skip to content</a>

{#if locked}<LockScreen />{/if}

<!-- The top bar is the page's banner; the crumb is a breadcrumb trail, an ordered list in its own nav (round fifty-eight; the accessibility review). -->
<!-- Round eighty-seven (the owner's look): the name of the site, the search, the four places and a rule of ink under them.
     The menu, Back, the crumb, the example's mark, sync and "+" keep their places and their names. -->
<header id="topbar" data-cover="top" inert={locked || addOpen}>
  <!-- Round ninety-one (the owner's icon): the mark beside the name, in the text's colour, hidden from assistive technology
       (the name is the link's). Its drawing is static/app/favicon.svg's figure alone (icon-handoff's mark.svg). -->
  <a class="wordmark" class:withback={!!back} href="/"><svg class="mark" xmlns="http://www.w3.org/2000/svg" viewBox="14 4 100 104" fill="currentColor" aria-hidden="true" focusable="false"><path d="M64 104 C52 90 36 86 18 90 L18 54 C36 50 52 54 64 68 Z"/><path d="M64 104 C76 90 92 86 110 90 L110 54 C92 50 76 54 64 68 Z"/><path d="M61.6 72 C61 60 61.6 48 61.6 36 L66.4 36 C66.4 48 67 60 66.4 72 Z"/><path d="M64 42 C52 30 56 14 64 8 C72 14 76 30 64 42 Z"/><path d="M63 58 C44 56 30 40 34 26 C50 30 62 44 63 58 Z"/><path d="M65 52 C84 50 98 34 94 20 C78 24 66 38 65 52 Z"/></svg><span class="wmtext">Cultifolio</span></a>
  {#if back}<a class="iconbtn" href={back} aria-label="Back" onclick={(e) => { if (hops > 0) { e.preventDefault(); history.back(); } }}>‹</a>{/if}
  {#if isDetail}
  <nav class="crumb" class:detail={isDetail} class:held aria-label="Breadcrumb">
    <ol>
      {#each parts as c, i}
        <li>{#if i}<span class="sep" aria-hidden="true">›</span>{/if}{#if c.href && i < parts.length - 1}<a href={c.href}>{c.label}</a>{:else}<span class:last={i === parts.length - 1 && parts.length > 1} aria-current={i === parts.length - 1 ? 'page' : undefined}>{c.label}</span>{/if}</li>
      {/each}
    </ol>
  </nav>
  {/if}
  <ExampleChip />
  <!-- The search, on every page but the front page, whose own box searches the same catalogue and more (the grower's own
       plants): the browse pages' box and its list of answers (round eighty-seven), a form that opens the front page's
       search with no script. Where the bar has no room (960 px or less) it is a button that opens the box over the bar. -->
  {#if !ownSearch}
    <!-- Its keys are the box's own; the wrapper hears only an Escape the box left alone, and closes the opened bar. -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="site-search" class:open={searchOpen} onfocusout={(e) => { if (!pressing && !e.currentTarget.contains(e.relatedTarget as Node | null)) searchOpen = false; }} onkeydown={(e) => { if (e.key === 'Escape' && searchOpen && !e.defaultPrevented) closeBarSearch(); }}>{#if searchOpen}<p class="sheettop"><span class="sheeth" aria-hidden="true">Search the reference</span> <button class="linkish" type="button" id="search-sheet-cancel" onmousedown={(e) => e.preventDefault()} onclick={closeBarSearch}>Cancel</button></p>{/if}<div class="sheetrow"><SiteSearch bind:this={barSearch} settle={searchDone} />{#if searchOpen}<button class="btn pri" type="button" id="search-sheet-go" onmousedown={(e) => e.preventDefault()} onclick={submitBarSearch}>Search</button>{/if}</div>{#if searchOpen}<p class="sheethint" id="search-sheet-hint">A plant, a genus, a family or a region.</p>{/if}</div>
  {:else}
    <!-- On the front page the bar's search is the way to the page's own box, which searches the catalogue and the grower's
         plants: it takes the cursor there, so the search is on the first screen under the lead (round eighty-seven). -->
    <a class="site-search site-search-box tobox" href="#search" onclick={(e) => { const box = document.querySelector<HTMLInputElement>('main .toolrow .searchbar, main .frontsearch input'); if (box) { e.preventDefault(); box.scrollIntoView({ block: 'center' }); box.focus({ preventScroll: true }); } }}><span class="ph">{SEARCH_PLACEHOLDER}</span><kbd aria-hidden="true">/</kbd></a>
  {/if}
  <!-- Round 337: its press takes no focus where it opens the sheet: WebKit scrolled the page 48 px on it, before the click. -->
  <a class="iconbtn searchicon" href="/#search" aria-label="Search the reference" onmousedown={(e) => { if (!ownSearch && barBox()) e.preventDefault(); }} onclick={(e) => { const box = document.querySelector<HTMLInputElement>('main .toolrow .searchbar, main .frontsearch input'); if (box) { e.preventDefault(); box.scrollIntoView({ block: 'center' }); box.focus(); } else if (!ownSearch && barBox()) { e.preventDefault(); void openBarSearch(); } }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4-4"></path></svg></a>
  <!-- The places, from every page, in the bar that is always there; the phone has them in the tab bar instead. The
       current one says so to a screen reader, not only in colour (round fifty-eight; the accessibility review). -->
  <nav class="topseg plain" aria-label="Main">
    {#each navs as pl}<a href={pl.href} class:on={pl.on(page.url.pathname)} class:wide={pl.wide} aria-current={pl.on(page.url.pathname) ? 'page' : undefined}>{pl.label}</a>{/each}
  </nav>
  <!-- A disclosure of links, not an ARIA menu: expanded and controls say all of it, and "has a popup" promised menu keys it never had (round fifty-eight; the accessibility review). -->
  {#if live}<button class="menubtn" type="button" bind:this={menuBtn} aria-expanded={menuOpen} aria-controls="menu" onclick={() => toggleMenu(menuBtn)}>More<span class="sr"> menu</span></button>{:else}<details class="menudet bardet"><summary class="menubtn">More<span class="sr"> menu</span></summary>{@render earlyMenu('bar')}</details>{/if}
  <!-- Round 105 (the first hand-off's round 3): Sync only once sync is set up or the collection holds a record, so a first
       visit sees no sync control for nothing to sync (/sync stays in "More"); Sync and Add say their names beside the
       sign from 901 px, the visible word the start of each one's accessible name (WCAG 2.5.3). -->
  <!-- Round 280 (the layout-shift audit, 4): until the collection opens, the link's room is held where the device's hint
       (html[data-sync-link], set by app.html before first paint) says it will be drawn, unseen and out of reach; it used to
       arrive once the records were counted and move the search box and More by its width. -->
  {#if collection.ready ? sync.configured || collection.recordCount > 0 : true}<a class="iconbtn sync" class:hint={!collection.ready} aria-hidden={!collection.ready ? 'true' : undefined} tabindex={!collection.ready ? -1 : undefined} href="/sync" title={syncSays} aria-label={syncSays} class:on={sync.configured} class:busy={!!sync.busy} class:err={!!sync.lastError}><span class="sign" aria-hidden="true">⟳</span><span class="iw" aria-hidden="true">Sync</span>{#if syncWrong}<span class="syncmark" aria-hidden="true">!</span>{/if}</a>{/if}
  <!-- Not on the add page itself: pressed there it threw the half-filled form away for an empty one (round forty-nine, 3).
       It adds what the section is about, and says which (round fifty-eight; the grower review). -->
  <!-- In the example it leads out of it first, to the same form in the grower's own collection: a first plant added there
       was the example's, and deleted with it (round sixty-seven; triage-66 V1). -->
  {#if page.url.pathname !== adds.path}<a class="iconbtn addbtn" href={addHref} title={adds.label} aria-label={adds.label} aria-haspopup={adds.path === '/plants/new' ? 'dialog' : undefined} aria-expanded={adds.path === '/plants/new' ? addOpen : undefined} onclick={onAdd}><span aria-hidden="true">+</span><span class="iw" aria-hidden="true">{adds.word}</span></a>{/if}
</header>
{#if addOpen && addWays}
  <div class="scrim" onclick={() => closeAdd()} aria-hidden="true"></div>
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div id="addways" role="dialog" aria-modal="true" aria-label="Add" tabindex="-1" bind:this={addEl} onkeydown={(e) => { if (e.key === 'Escape') { e.preventDefault(); void closeAdd(); } else trapTab(e, addEl); }}>
    <div class="addhead"><span class="kick">Add</span><button class="iconbtn" type="button" aria-label="Close" onclick={() => closeAdd()}>×</button></div>
    <addWays.C ways={addWays.waysFor(pageSpecies)} compact onpick={() => closeAdd(false)} />
  </div>
{/if}
{#snippet menuLink(m: MenuLink)}
  <!-- The current page said to a screen reader, not only in colour (round sixty-seven; triage-66 P6, R45-25). -->
  {@const on = isHere(m.href, page.url.pathname)}<a href={m.href} class:on aria-current={on ? 'page' : undefined} rel={relOf(m.href)}>{m.label}</a>
{/snippet}
<!-- Round 450 (the owner's ask of 30 December 2026): five rows where nineteen links stood, three of them groups. A group is
     a native disclosure, so it opens before the page starts too; one `name`, so one is open at a time. The menu opens with
     all closed, and the group that holds the page being read is marked as a link to it is. -->
{#snippet menuRows(of: string)}
  {#each MENU as m (m.label)}
    {#if 'items' in m}<details class="mgroup" name="menu-{of}"><summary class:on={m.items.some((x) => isHere(x.href, page.url.pathname))}>{m.label}</summary>
      {#each m.items as x (x.href)}{@render menuLink(x)}{/each}
      {#if m.label === YOURS && !demoTab}{#if of === 'open'}<button class="menuexample" type="button" id="menu-example" onclick={menuExample}>See the example collection</button>{:else}<a href="/plants?example=1">See the example collection</a>{/if}{/if}
    </details>{:else}{@render menuLink(m)}{/if}
  {/each}
{/snippet}
{#snippet earlyMenu(of: string)}
  <!-- The menu's rows, for the native disclosure before the page starts (round 214): the same as the panel's, the
       example's entry a link to My plants that enters it there; Install needs the page's script and is left out. -->
  <nav class="menu-early" aria-label="Everything">{@render menuRows(of)}</nav>
{/snippet}
{#if menuOpen}
  <div class="scrim" onclick={closeMenu} aria-hidden="true"></div>
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <nav id="menu" aria-label="Everything" bind:this={menuEl} onkeydown={trapTab}>
    <div class="menuhead"><span class="kick">Cultifolio</span><button class="iconbtn" type="button" aria-label="Close menu" onclick={closeMenu}>×</button></div>
    {@render menuRows('open')}
    <!-- Round 190 (track A's round 177, 70.7): Install, where the browser offers it; nothing otherwise, or inside the app. -->
    {#if install.available}{#await import('$lib/ui/InstallButton.svelte') then { default: InstallButton }}<InstallButton label="Install the app" cls="menuexample" id="menu-install" />{:catch}{/await}{/if}
  </nav>
{/if}
{#if vaultNote}<p class="vaultnote">{vaultNote}</p>{/if}
<!-- Another tab's change that this tab could not read in: said, with the reload that reads it (round eighty-four; A16). -->
{#if collection.readBehind && !vaultNote}<p class="vaultnote" role="alert" id="read-behind">{collection.readBehind} <button class="reloadbtn" type="button" onclick={() => location.reload()}>Reload</button></p>{/if}
<!-- The frost watch, reachable from every tab (round fifty-three, 3): the risk at the site, as the Today tab says it, on every page but that one. A refusal is said on the front page and the Today tab, not on every page. -->
<!-- This device's clock reads earlier than its own last change (round fifty-nine): said, not acted on. Two readings, by
     whether a sync answer has confirmed the clock: confirmed, the changes were made under a fast clock; not, the clock
     itself may be the one that is wrong. Either way an edit made now saves and shows; "Nothing is lost" was not true of
     every case and is not said (round sixty; the lead's wording, the outside review's A17). -->
{#if collection.clockBehindAt && privateRoute}{@const when = new Date(collection.clockBehindAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}<p class="clockbar" role="status" id="clockbar">{#if collection.clockTrusted}Some changes on this device are dated in the future, up to {when}. Its clock was probably fast when they were made. They count here. Once synced, any change dated more than two days after its sync bundle arrived is parked on every device: kept, not applied, and offered with Apply on the Sync page. What you edit now still saves.{:else}This device's date is earlier than its last change ({when}). What you edit now still saves. Set the date right when you can.{/if}</p>{/if}
<!-- Round 190 (track A's round 179, 74.2): the bar can be put away from where it stands, as Today offers; it comes back for a
     colder night (frost.bar's rule). -->
{#if frostBar && !page.url.pathname.startsWith('/today') && page.url.pathname !== '/'}<div class="frostrow" class:warn={frostBar.tone === 'warn'}><a class="frostbar" class:warn={frostBar.tone === 'warn'} href={frostBar.href ?? '/today#frost'} id="frostbar">{frostBar.text} <span class="go">{frostBar.go ?? 'Today ›'}</span></a><button class="frostaway" type="button" id="frostbar-away" onclick={() => frost.putAway()}>Hide until colder</button></div>{/if}

<!-- On the pages about your own plants, links are not preloaded on hover: a preload of a species page sends that species' name to the
     server before any click, which the bucket lookups exist to avoid; a tap or click is a visit the grower chose (round thirteen, 2). -->
{#if navShown}<div id="navbar" aria-hidden="true"></div>{/if}
<main class="wrap" class:measure={measureRoute} id="main" tabindex="-1" inert={behind} bind:this={mainEl} data-sveltekit-preload-data={privateRoute ? 'off' : 'hover'} aria-busy={navShown ? 'true' : undefined}>
  <ToastBar />
  <!-- The install bar's room at the top; the bar itself after the page's content, so Tab reaches it last (round 426). -->
  {#if install.due && install.available}<div id="install-room"></div>{/if}
  <GrowLayer />
  {@render children()}
  <InstallBar />
</main>

<!-- The compare tray and its pill on the species pages, where species are picked, only (round eighty-four; P4): on a
     plant's page, a space and Today it stood over the grower's own lines ("Since watered"), and the menu, the footer and
     the Compare page itself reach the picks from anywhere. -->
{#if comparePage}<CompareBar preload={privateRoute ? 'off' : 'hover'} />{/if}

<!-- Three lines, about the reader: the sources, every one, then what is kept, then the links (round fifty-eight; it was eight lines on a phone, about the server, and its list left four sources out). -->
<!-- On a page about your own plants the footer waits for the collection: drawn mid-screen under "Opening…" and then
     pushed off by the list, it was a layout shift of 0.2 to 0.29 on every load of /plants and /today (round sixty; the
     accessibility review, 2). And for the page's own content, when the page holds it (`frame.hold`): with 400 plants
     the collection was open before the list was drawn, and the shift came back (round eighty-four; P2, A12, B4). -->
{#if (!privateRoute || collection.ready) && (!frame.holding || !!collection.failed)}
<footer class="credits">
  <!-- The owner's words (round eighty-seven, approved 8 November), then the links; the sources every page draws on, each
       figure and photograph naming its own (round fifty-eight). "No text about a species", as /about says it, where the
       approved line said "no text on a species page": the pages' templates were written with Claude (/about/how#written). -->
  <!-- Round 155 (the look hand-off's 49, the owner's decision): the first line is the site's, not its maker's; that the app is
       built with an AI coding agent is said on /about/how (#written). The links as one group. -->
  <p class="made">{SITE_SHORT} Every figure names its source and the day it was read. No text about a species is generated.</p>
  <!-- Round 271 (the reviewer's reply 10, choice 2 and its addition): the licence on every page, as board 26 draws it, and
       the source it offers to anyone who uses the site over a network (the AGPL's section 13). The licence's name links its
       text in the repository; /about names it without a link of its own. -->
  <p class="licence">Open source under the <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/LICENSE" rel="noopener">GNU AGPL 3.0</a> · <a href="https://github.com/zomethingje-eng/cultifolio" rel="noopener">Source code</a></p>
  <!-- Round 190 (the review hand-off's 76.21): each link and the dot after it one unit that never breaks, so a phone's
       second line never starts with a dot; Feed beside Changes (track A's round 175 left it to the layout). -->
  <p class="plain links1 linkrow">{#each footLinks as l, i (l.href)}{i ? ' ' : ''}<a href={l.href}>{l.label}</a>{/each}</p>
  <!-- Round 333 (the reviewer's reply 39, part 2): the footer says how many sources there are and where each is named,
       not the list: the number is /about/data's count of its rows ($lib/ui/footer-sources). -->
  <p>Sources: {SOURCE_COUNT}, {SOURCES_NAMED} on <a href="/about/data#licences">the data page</a>. Each figure and photograph names its own. No account. This site sets two cookies, for your units and your hemisphere. No analytics and no tracking cookies.{#if ownAddresses(page.url)}{' '}This page's fonts, photographs and scripts all come from this site's own addresses.{/if} Your collection stays on this device{#if sync.configured}, and in a vault only your key opens{:else}{' '}unless you turn on sync{/if}.</p>
</footer>
{/if}

<!-- When a label does not fit its column whole, the bar shows its icons, each tab named by its label: a label never breaks
     inside a word ("Spec/ies", "Prop/agati/on" at 320 px with 200% text). Measured on the bar's own resize and once the
     web font is in (round sixty-two; the outside review's A11). -->
<!-- In sight at all times (round 407; Design's reply 22): from round fifty-eight it left on the way down a page, and took the
     site's whole navigation with it. -->
<nav id="tabbar" aria-label="Tabs" inert={behind} data-cover="bottom" {@attach (bar: HTMLElement) => {
  const tight = () => [...bar.querySelectorAll<HTMLElement>('a > span:not(.sr), button > span:not(.sr)')].some((s) => s.offsetParent !== null && s.scrollWidth > s.clientWidth + 1);
  const fit = () => {
    // Taken off only when there, so a fit that changes nothing invalidates no style.
    if ('icons' in bar.dataset) delete bar.dataset.icons;
    if ('small' in bar.dataset) delete bar.dataset.small;
    // First a smaller step, closer set: "Propagation" was 72 px in a 68 px column at 360 px with normal text, and five
    // bare icons on the commonest phone width was the fallback taking over too soon (round sixty-two; the verification
    // review's grower 1). Icons only when even that step breaks a word.
    if (!tight()) return;
    bar.dataset.small = '1';
    if (tight()) bar.dataset.icons = '1';
  };
  // Not measured here, during hydration: reading a label's width then laid the whole page out once more before its first
  // frame (round eighty-five; the cold front page's blocking time, outside review A). The observer's first call, made
  // after the browser's own layout of the frame, measures it.
  // Fitted in the next frame, outside the observer's loop: the fit changes the labels it observes (as the bars above).
  let frame = 0;
  const ro = new ResizeObserver(() => { frame ||= requestAnimationFrame(() => { frame = 0; fit(); }); });
  ro.observe(bar);
  for (const a of bar.querySelectorAll('a, button')) ro.observe(a); // a label's own width changes as the web font comes in, not the bar's
  void document.fonts?.ready.then(fit);
  return () => { ro.disconnect(); cancelAnimationFrame(frame); };
}}>
  {#each tabs as pl (pl.href)}
    <a href={pl.href} class:on={pl.on(page.url.pathname)} aria-current={pl.on(page.url.pathname) ? 'page' : undefined}><!-- aria-current: round fifty-eight; the accessibility review -->
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        {#if pl.label === 'Reference'}<path d="M12 3v18M5 8c4 0 7 2 7 6M19 8c-4 0-7 2-7 6M7 15c3 0 5 1.5 5 4M17 15c-3 0-5 1.5-5 4" />
        {:else if pl.label === 'My plants'}<path d="M6 21h12M9 21V10a3 3 0 0 1 6 0v11M12 10V4M9 6c0 0 3-2 3-2s3 2 3 2" />
        {:else}<circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" />{/if}
      </svg>
      <span>{pl.label}</span>
    </a>
  {/each}
  <!-- More: the menu, everything the tab bar does not hold (round eighty-seven). Named "More menu", so its visible word is in its name. -->
  {#if live}<button class="moretab" class:on={menuOpen} type="button" bind:this={moreBtn} aria-expanded={menuOpen} aria-controls="menu" onclick={() => toggleMenu(moreBtn)}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
    <span>More</span><span class="sr">{' menu'}</span>
  </button>{:else}<details class="menudet tabdet"><summary class="moretab">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
    <span>More</span><span class="sr">{' menu'}</span>
  </summary>{@render earlyMenu('tab')}</details>{/if}
</nav>

<style>
  /* Round 280: the Sync link's held room before the collection opens: unseen, and not drawn at all without the hint. */
  .iconbtn.sync.hint { visibility: hidden; pointer-events: none; }
  :global(html:not([data-sync-link])) .iconbtn.sync.hint { display: none; }
  .iconbtn.sync { color: var(--ink3); }
  .vaultnote { margin: 0; padding: 8px 16px; background: var(--bad); color: #fff; font-size: var(--fs-md); }
  .reloadbtn { background: none; border: 1px solid currentColor; border-radius: var(--r); color: inherit; font: inherit; font-weight: 600; padding: 0 12px; min-height: var(--tap); margin-left: 6px; cursor: pointer; }
  .clockbar { margin: 0; padding: 7px 16px; background: var(--warm-soft); color: var(--warm-ink); font-size: var(--fs-md); line-height: 1.4; border-bottom: 1px solid var(--rule); }
  .frostrow { display: flex; align-items: stretch; background: var(--bad-soft); border-bottom: 1px solid var(--rule); }
  .frostrow.warn { background: var(--warm-soft); }
  .frostrow .frostbar { flex: 1; border-bottom: 0; }
  .frostaway { flex: none; border: 0; background: none; padding: 0 16px; min-height: 44px; font: inherit; font-size: var(--fs-sm); color: var(--ink2); text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
  .frostbar { display: block; padding: 7px 16px; background: var(--bad-soft); color: var(--ink); font-size: var(--fs-md); line-height: 1.4; border-bottom: 1px solid var(--rule); text-decoration: none; }
  .frostbar:hover { text-decoration: underline; }
  .frostbar .go { white-space: nowrap; color: var(--bad); font-weight: 600; margin-left: 4px; }
  /* A cold night above freezing, or a space's floor reached above it: amber, not the red of a frost (round eighty-two). */
  .frostbar.warn { background: var(--warm-soft); }
  .frostbar.warn .go { color: var(--warm-ink); }
  .iconbtn.sync.on { color: var(--accent); }
  .iconbtn.sync.busy .sign { display: inline-block; animation: spin 1.2s linear infinite; }
  /* Sync's and Add's names beside the sign from 901 px (round 105); under it the sign alone, its name the label's. */
  .iconbtn .iw { display: none; }
  @media (min-width: 901px) { .iconbtn .iw { display: inline; margin-left: 5px; font-size: var(--fs-md); } .iconbtn.sync, .iconbtn.addbtn { padding-inline: 8px 10px; } }
  /* Round 332 (item 4 of its list): on a plant's page the back arrow and the crumb crowd the bar, and Sync and Add shrank
     to make room (Add 59 to 41 px at 1280), so Add moved 18 px as the collection opened. They keep their width; the crumb
     and the search box, which can, give way. More is already flex: none. */
  #topbar .iconbtn.sync, #topbar .iconbtn.addbtn { flex: none; }
  .iconbtn.sync.err { color: var(--bad); }
  .iconbtn.sync .syncmark { display: inline-grid; place-items: center; width: 14px; height: 14px; margin-left: 2px; border-radius: 50%; background: var(--bad); color: var(--bg); font-size: 11px; font-weight: 700; line-height: 1; }
  @keyframes spin { to { transform: rotate(360deg); } }
  /* Opaque, not a blur: a sticky bar that lets headings ghost through reads as two lines of text. Round eighty-seven: a
     rule of ink under it, the name of the site at its start, the search, the places; 56 px on a desktop, 52 on a phone. */
  #topbar { position: sticky; top: 0; z-index: 60; background: var(--bg); border-bottom: 1px solid var(--ink); display: flex; align-items: center; gap: 8px; padding: 2px max(16px, env(safe-area-inset-right)) 2px max(16px, env(safe-area-inset-left)); margin-inline: calc(-1 * max(16px, env(safe-area-inset-left))) calc(-1 * max(16px, env(safe-area-inset-right))); min-height: 52px; }
  /* Its content lines up with the page's column: the column's edge is (the body's width less the column) / 2 in from the
     body's, and the bar reaches 16 px past the body on each side. */
  @media (min-width: 701px) { #topbar { min-height: 56px; gap: 12px; padding-inline: max(16px, env(safe-area-inset-left), calc((100% - var(--maxw)) / 2 + 16px)); } }
  .wordmark { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; font-size: 1.0625rem; letter-spacing: 0.01em; color: var(--ink); text-decoration: none; display: inline-flex; align-items: center; min-height: max(40px, var(--tap)); padding-right: 4px; }
  .wordmark:hover { text-decoration: none; color: var(--ink); }
  /* The mark (round ninety-one): about 22 px tall, 8 px before the name, in the name's colour; it never shrinks away. */
  .wordmark .mark { flex: none; height: 22px; width: auto; aspect-ratio: 100 / 104; margin-right: 8px; }
  /* On a phone a detail page's bar is the site's mark, Back and the page's name (round 186, the review hand-off's 71.8:
     a page opened from a search had no sign of whose site it was); the word itself is read, not drawn. */
  /* Up to 700 px since round 426, where the next rule for a detail page begins: from 481 px the word had a part of its room, and a
     plant's page at 500 px read "Cultif". */
  @media (max-width: 700px) { .wordmark.withback { padding-right: 0; min-width: var(--tap); justify-content: center; } .wordmark.withback .mark { margin-right: 0; } .wordmark.withback .wmtext { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; } }
  /* Under 360 px (a 320 px phone) there is no room for it beside Back, the name and the +: the + was pushed 20 px off the
     screen (r87s3 3), so the mark goes there, as before round 186. */
  @media (max-width: 359.98px) { .wordmark.withback { display: none; } }
  /* Padded as the body is, by the safe area where there is one: in landscape on a notched iPhone the menu button sat under
     the notch and "Add a plant" under the rounded corner, the bar padded 16 px inside a 47 px margin (round eighty-one;
     the phone review's 7). */
  .crumb { font-size: var(--fs-sm); line-height: max(40px, var(--tap)); min-height: max(40px, var(--tap)); color: var(--mut); font-weight: 400; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 0 1 auto; min-width: 0; } /* the line's height when a held trail's name is still empty (round 331: the trail 0 px tall at the first frame, 40 at rest) */
  /* Round 148: on a wide screen the wordmark is whole and the trail takes what is left: at 1280 px on /desk it read
     "Cultifo" beside "Settings › The ed…". (A trail that gave way first lost a species' name: r85u's W14.) */
  @media (min-width: 961px) { .wordmark { flex-shrink: 0; } }
  /* A finger's hit area (40 px) around a short word: the line box, not the glyph, is the target. */
  .crumb a { color: var(--mut); display: inline-block; padding: 0 2px; }
  .crumb a:hover { color: var(--ink); text-decoration: underline; }
  .crumb .sep { margin: 0 5px; color: var(--mut); }
  /* The trail as a list that reads as the one line it was (round fifty-eight; the accessibility review). Each part before
     the last is whole, and the last (the page's own name) takes what is left and ends in an ellipsis when cut: the
     section's link is a box the ellipsis cannot enter, so a narrow bar cut "SPECIES" to "SPECIE" with no mark, and at
     320 px the name was all ellipsis (round eighty-five; review-w W14, review-p P7). */
  .crumb ol { display: flex; align-items: baseline; margin: 0; padding: 0; list-style: none; min-width: 0; }
  .crumb li { flex: none; white-space: nowrap; }
  .crumb li:last-child { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  /* On a phone (480 px or less) a page's own name is the trail: Back leads to the part before it. */
  @media (max-width: 480px) {
    .crumb { flex: 1 1 auto; }
    /* A section's own page on a phone: the name of the site and the tab bar's lit tab say where the reader is; the trail is
       read, not drawn, so the bar keeps its room at 200% text (round eighty-seven). */
    .crumb:not(.detail) ol { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .crumb.detail li:not(:last-child) { display: none; }
    .crumb.detail li:last-child .sep { display: none; }
    /* Round 256 (the UX hand-off's 93.9.1): beside the Example pill a phone's bar had room for two letters of the page's
       name ("2..", "G."); the name is read, not drawn, while the pill shows. The pill stays: nothing here is kept. */
    :global(html[data-demo]) .crumb ol { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  }
  /* A page's own name, not the section's, is the trail on a desktop too (the bar names the section): the trail is read
     whole by a screen reader and drawn in the room the search leaves. */
  @media (max-width: 700px) and (max-height: 480px) {
    .crumb ol { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  }
  .crumb li a { text-decoration: none; } /* not the prose link's underline, which the theme gives every link in a list item (round fifty-eight; the accessibility review) */
  .crumb .last { color: var(--ink2); }
  .crumb .last :global(i) { font-family: var(--serif); }
  /* The search: the browse pages' component when it is mounted (it takes `.site-search`), a plain form until then. */
  .site-search { flex: 1 1 320px; max-width: 480px; min-width: 0; margin: 0 0 0 auto; }
  .site-search:not(.open) .sheetrow { display: contents; } /* round 273: the sheet's row is the box alone in the bar */
  .site-search.tobox { color: var(--mut); text-decoration: none; cursor: text; }
  .site-search.tobox .ph { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .site-search.tobox:hover { border-color: var(--ink); text-decoration: none; color: var(--mut); }
  .iconbtn.searchicon { display: none; }
  @media (max-width: 700px) { .site-search { display: none; } .iconbtn.searchicon { display: inline-flex; margin-left: auto; color: var(--ink); } }
  /* A tablet's bar (701 to 960 px) has no room for the box beside the places and a page's name: the search is its button
     there, and a detail page's bar is Back and the page's name, as a phone's is (round eighty-seven; W14, P7's crumb). */
  @media (min-width: 701px) and (max-width: 960px) { .site-search { display: none; } .iconbtn.searchicon { display: inline-flex; margin-left: auto; color: var(--ink); } .wordmark.withback { padding-right: 0; min-width: var(--tap); justify-content: center; } .wordmark.withback .mark { margin-right: 0; } .wordmark.withback .wmtext { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; } .crumb { flex: 1 1 auto; } }
  /* The box opened by that button lies over the bar, the bar's own height, until it is left (round eighty-seven). */
  /* Round 273 (UX-5 5.4): opened, a sheet from the top of the page, over the bar and below it, its height its own. */
  @media (max-width: 960px) {
    .site-search.open { display: flex; flex-direction: column; align-items: stretch; gap: 8px; position: absolute; top: 0; left: 0; right: 0; bottom: auto; z-index: 2; max-width: none; margin: 0; padding: 12px max(16px, env(safe-area-inset-right)) 14px max(16px, env(safe-area-inset-left)); background: var(--bg); border-bottom: 1px solid var(--rule); box-shadow: 0 8px 24px rgb(0 0 0 / 0.12); }
    .site-search.open :global(.sitesearch) { max-width: none; }
    .site-search.open :global(.sitesearch .cancel) { display: none; } /* the sheet has its own Cancel, beside its title */
    .site-search.open .sheettop { margin: 0; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .site-search.open .sheeth { font-family: var(--serif, inherit); font-size: var(--fs-lg); color: var(--ink); }
    .site-search.open .sheettop .linkish { min-height: var(--tap); }
    .site-search.open .sheetrow { display: flex; align-items: center; gap: 8px; position: relative; }
    .site-search.open .sheetrow .btn { flex: none; min-height: var(--tap); }
    /* The list drops from under the field across the screen, not from under the bar, which the sheet covers. */
    .site-search.open .sheetrow :global(.sitesearch .list) { position: absolute; top: calc(100% + 6px); left: calc(-1 * max(16px, env(safe-area-inset-left))); right: auto; width: 100vw; bottom: auto; max-height: calc(100dvh - 140px); border-bottom: 1px solid var(--ink); } /* its lower edge, in ink (round 412): the page goes on under it */
    .site-search.open .sheethint { margin: 0; font-size: var(--fs-sm); color: var(--ink2); }
  }
  /* The places as words, plain, the current one in ink and underlined (round eighty-seven). */
  #topbar .topseg { display: flex; gap: 20px; flex: none; margin: 0 0 0 8px; font-size: var(--fs-md); }
  #topbar .topseg > a { color: var(--link); text-decoration: none; display: inline-flex; align-items: center; min-height: max(36px, var(--tap)); padding: 0; white-space: nowrap; }
  #topbar .topseg > a:hover { text-decoration: underline; text-underline-offset: 3px; color: var(--hov); }
  #topbar .topseg > a.on { color: var(--ink); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 6px; }
  #topbar:not(:has(.site-search)) .topseg { margin-left: auto; }
  /* Round 273 (UX-5 amendment 11): Growers and Compare in the bar from 1,200 px; below that they stay under More. */
  #topbar .topseg > a.wide { display: none; }
  @media (min-width: 1200px) { #topbar .topseg > a.wide { display: inline-flex; } }
  /* Round 405: in the example its pill takes their room (the bar ran 35 px past a 1200 to 1366 px window); they are under More. */
  :global(html[data-demo]) #topbar .topseg > a.wide { display: none; }
  /* The two places take 150 px of the bar, which the trail and the search field share by shrinking: the trail gives a
     quarter of its share, so a species' name keeps 88 px of the 108 it had (51 at an even share; r85u's W14 asks 60). */
  @media (min-width: 1200px) { #topbar .crumb { flex-shrink: 0.25; } }
  /* Round 331: the search field gives way first, down to 10rem, and only then the trail: at 1280 px "Species › Compare" was
     cut to "Species › Comp…" beside a 248 px field, on the server's page and at rest alike. The field keeps room to read
     (r331a 6); a trail longer than what is left still ends in an ellipsis. */
  @media (min-width: 961px) { #topbar .site-search { flex-shrink: 8; min-width: 10rem; } }
  /* Round 331: above a phone's width too, a detail page's trail draws its own name alone, as a phone's does (480 px and
     under): the bar lights the section, Back leads to the part before, and a species page names its family and genus under
     the bar. The earlier parts stay in the list, read by a screen reader and not drawn. The bar is never wider than --maxw
     (1080 px), so with a grower's Sync drawn the whole trail was cut at every width: "Species › Comp…" on /compare and
     "Cactaceae ›… › Copiapoa cine…" on a species page (the pictures of 19 December). And a held trail's name, arriving
     before the report's own word, moved that word (900 px, a plant's report: r331a 4). */
  @media (min-width: 481px) {
    #topbar .crumb.detail li:not(:last-child) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    #topbar .crumb.detail li:last-child .sep { display: none; }
  }
  /* And where it shares the bar with the search box (961 px and up), the name takes its own width, up to a held trail's
     (240 px at 1280), and does not shrink: the search box gives way down to its 10rem. Shrinking by a part of a pixel drew
     the ellipsis ("Comp…" with the box at 282 px, the pictures of 19 December). */
  @media (min-width: 961px) { #topbar .crumb.detail:not(.held) { flex: 0 0 auto; max-width: clamp(10rem, 18vw, 15rem); } } /* a held trail keeps its fixed width (below) */
  /* Round 331: a held trail (a plant's, a batch's, a space's: its last name is the device's) is drawn by the server with that
     name empty; where the search box shares the bar (961 px and up) its width is fixed, so the name's arrival moves neither the
     box nor the links. A long name ends in an ellipsis, as any trail's does. At 960 px and under the trail already fills what
     is left before the search button, whose place is the bar's end, so nothing beside it moves there. */
  @media (min-width: 961px) { #topbar .crumb.held { flex: 0 0 clamp(10rem, 18vw, 15rem); } } /* 240 px at 1280: a plant's "My plants › 2026-0001 · Copiapoa cinerea" whole, and the search box keeps room to read (at 22rem it kept 48 px) */
  /* The example's chip beside a plant's trail (round 410): at 1024 px with a scroll bar the bar was 35 px too wide, Add off its
     edge. In the example alone the trail is shorter there, and Sync and Add are their signs, as under 901 px. */
  @media (min-width: 961px) and (max-width: 1100px) { :global(html[data-demo]) #topbar .crumb.held { flex-basis: 8rem; } :global(html[data-demo]) #topbar .iconbtn .iw { display: none; } }
  /* Labels and Settings, in the bar on a wide desktop only (round 105); "More" holds them everywhere. */
  /* Closer set where the bar is narrow (round eighty-four; P3). */
  @media (max-width: 960px) { #topbar .topseg { gap: 14px; } }
  @media (max-width: 700px) { #topbar .topseg { display: none; } }
  /* Short and narrow (a phone in landscape, a laptop at 200% zoom: 640 x 400) has no tab bar, which steps away under
     480 px tall: the places are in the top bar there (round eighty-four; A17). */
  @media (max-width: 700px) and (max-height: 480px) { #topbar .topseg { display: inline-flex; gap: 10px; margin-left: auto; } .iconbtn.searchicon { margin-left: 0; } }
  @media (max-width: 600px) and (max-height: 480px) { #topbar { gap: 4px; } #topbar .topseg { gap: 8px; } .wordmark { display: none; } }
  /* Round 219 (the review hand-off's 84.9): at 400% zoom (320 by 256 CSS px) the bar ran off the screen by 48 px, and by
     124 to 172 px with the example's chip and Sync in it. In a window this small the places and Sync are left to the
     menu, which holds both, and anything else wraps to a second row rather than past the edge. */
  @media (max-width: 480px) and (max-height: 480px) { #topbar { flex-wrap: wrap; row-gap: 2px; } #topbar .topseg, #topbar .iconbtn.sync { display: none; } }
  .menubtn { flex: none; background: none; border: 0; padding: 0 2px; font: inherit; font-size: var(--fs-md); color: var(--link); cursor: pointer; min-height: max(36px, var(--tap)); }
  .menubtn:hover { text-decoration: underline; text-underline-offset: 3px; color: var(--hov); }
  .menubtn[aria-expanded='true'] { color: var(--ink); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 6px; }
  /* On a phone the tab bar's More is the menu; where the tab bar steps away (short windows), the bar's own. */
  /* Round 318 (the audit's second pass): and so is the bar's disclosure that stands for it until the page starts. Its
     summary (summary.menubtn, below) outranked the rule above, so the server's page drew More in the bar at 37 px, and the
     search icon moved 44 px right when the started page hid it. The tab bar's own disclosure (.tabdet) is the menu
     there without scripts. */
  @media (max-width: 700px) and (min-height: 481px) { .menubtn, .bardet { display: none; } }
  .iconbtn { border: 1px solid transparent; background: none; color: var(--ink2); font: inherit; font-size: var(--fs-base); font-weight: 600; padding: 4px 8px; border-radius: var(--r); line-height: 1.2; min-width: max(40px, var(--tap)); min-height: max(40px, var(--tap)); display: inline-flex; align-items: center; justify-content: center; text-align: center; }
  .iconbtn:hover { background: var(--sunk); color: var(--ink); text-decoration: none; }
  /* Round 214: More as a native disclosure until the page starts, drawn as the button it becomes. */
  .menudet > summary { list-style: none; }
  .menudet > summary::-webkit-details-marker { display: none; }
  .bardet { flex: none; }
  summary.menubtn { display: flex; align-items: center; }
  .menudet[open] > summary.menubtn { color: var(--ink); text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 6px; }
  .scrim { position: fixed; inset: 0; z-index: 55; background: rgba(0, 0, 0, 0.18); }
  #addways .addhead { display: flex; align-items: center; justify-content: space-between; padding: 0 4px 4px 12px; }
  #addways { position: fixed; z-index: 65; top: 57px; right: max(12px, env(safe-area-inset-right)); width: min(320px, calc(100vw - 24px)); background: var(--bg); border: 1px solid var(--ink); border-radius: var(--r); padding: 10px; }
  /* The menu: a list of links under a rule, at the bar's right on a desktop; the phone's opens from the left edge. */
  #menu, .menu-early { position: fixed; z-index: 65; top: 57px; right: max(12px, env(safe-area-inset-right)); width: 240px; background: var(--bg); border: 1px solid var(--ink); border-radius: var(--r); padding: 6px 0; display: flex; flex-direction: column; }
  /* No taller than the window, and scrolled by a finger on it, not the page under it (round eighty-one; the phone review's 6). */
  #menu, .menu-early { max-height: calc(100vh - 57px - 8px - env(safe-area-inset-bottom)); max-height: calc(100dvh - 57px - 8px - env(safe-area-inset-bottom)); overflow-y: auto; overscroll-behavior: contain; }
  /* A thumb's height, 44 px, as the touch token: the items were 41 px (round sixty-seven; triage-66 P6, R45-25). */
  #menu a, .menu-early a, .mgroup > summary { display: flex; align-items: center; padding: 6px 16px; color: var(--link); font-weight: 400; font-size: var(--fs-md); min-height: 44px; }
  #menu a:hover, .menu-early a:hover, .mgroup > summary:hover { background: var(--sunk); text-decoration: underline; }
  /* A link's look for the one item that is a button (it switches the tab into the example before it loads). */
  #menu .menuexample { display: block; width: 100%; text-align: start; padding: 6px 16px; border: 0; background: none; color: var(--link); font: inherit; font-weight: 400; font-size: var(--fs-md); min-height: 44px; cursor: pointer; }
  #menu .menuexample:hover { background: var(--sunk); text-decoration: underline; }
  #menu a.on, .menu-early a.on, .mgroup > summary.on { color: var(--ink); font-weight: 600; }
  /* Round 450: the groups. */
  .menudet .mgroup > summary, #menu .mgroup > summary { text-decoration: none; }
  .mgroup > summary { justify-content: space-between; gap: 12px; list-style: none; cursor: pointer; }
  .mgroup > summary::-webkit-details-marker { display: none; }
  /* The site's one mark for "opens here", the sections' chevron (Design's reply 37), drawn by its two edges: down where shut,
     up where open. Here for the menu's rows, the front page's "More ways" and a phone's "Set it beside where you grow". */
  :global(:is(.mgroup, .ways, .bfold) > summary)::after { content: ''; flex: none; width: 7px; height: 7px; margin: -4px 3px 0; border: solid var(--ink2); border-width: 0 1.6px 1.6px 0; transform: rotate(45deg); }
  :global(:is(.mgroup, .ways, .bfold)[open] > summary)::after { margin-top: 4px; transform: rotate(-135deg); }
  @media (min-width: 701px) { :global(.bfold > summary)::after { display: none; } }
  .mgroup[open] { padding-bottom: 6px; }
  #menu .mgroup > :is(a, .menuexample), .menu-early .mgroup > a { padding-left: 32px; }
  .mgroup:not(:first-child), .mgroup ~ :global(a) { border-top: 1px solid var(--rule2); }
  #menu .menuhead { display: none; align-items: center; justify-content: space-between; padding: 0 4px 4px 16px; }
  @media (max-width: 700px) { #menu, .menu-early { top: 0; left: 0; right: auto; bottom: 0; max-height: none; width: min(78vw, 300px); border-radius: 0; border-width: 0 1px 0 0; padding-top: max(8px, env(safe-area-inset-top)); overflow-y: auto; } #menu .menuhead { display: flex; } }
  /* Round 318 (the audit's second pass): main holds its first block's top margin (flow-root), where the margin fell
     through main and set main's own top. A page drawn on the device changes its first block as it starts (My plants, a
     space), so main's box moved 14 to 22 px and the browser counted main's whole area as a shift (My plants 0.3355 at
     1280); the content was new, so a reader saw a page drawn, not a jump. Content stays where it was: only main's box
     now starts under the bar. Its bottom padding already kept a last margin from the footer. The flow root is set with no
     specificity (:where), so a page that makes main a grid (the front page, *:has(> section.frontpitch)) wins whatever
     order the two stylesheets load in: at equal weight the layout's later sheet won, and the hero card fell under the
     pitch (r271b 1, 18 December). */
  main { padding-block: 0 3rem; max-width: var(--maxw); }
  :global(:where(main)) { display: flow-root; }
  footer.credits { border-top: 1px solid var(--rule); margin: 44px auto 0; padding: 18px 0 40px; max-width: var(--maxw); font-size: var(--fs-sm); line-height: 1.6; color: var(--mut); overflow-anchor: none; } /* never a scroll anchor: what goes in above it must not carry the view down with it (round eighty; the phone review's 1) */
  footer.credits .made { font-size: 0.8125rem; max-width: 70ch; }
  footer.credits p:last-child { margin-top: 10px; font-size: var(--fs-xs); }
  /* Round 333: the sources line's link ("the data page") in the small last line: 12 px of padding gave 19.2 + 24 = 43.2 px
     (r247b's 44 on a phone); 13 px, the margin taking it back, so the line looks as it did. */
  footer.credits p:last-child a { padding-block: 13px; margin-block: -13px; }
  @media (max-width: 700px) { footer.credits { padding-bottom: calc(64px + 2rem + env(safe-area-inset-bottom)); } }
  main:focus { outline: none; }
  /* Off the screen by its own height, whatever the text size: `top: -40px` left a strip of it showing at 200% text (round fifty-nine). */
  .skip { position: absolute; left: 16px; top: 0; z-index: 90; background: var(--ink); color: var(--bg); padding: 8px 14px; min-height: var(--tap); border-radius: var(--r); font-weight: 600; font-size: var(--fs-md); transform: translateY(calc(-100% - 4px)); }
  .skip:focus { transform: translateY(8px); outline: 2px solid var(--accent); }
  footer.credits p { margin: 0 0 4px; }
  /* A finger's 44 px by padding that the margin takes back, so each link's hit area is its word and 10 px either side and
     the words sit evenly between their dots: a 40 px minimum width centred the short words in wide boxes, and "Data" and
     "Changes" stood further from their dots than the rest (the review of stage 2's pages, 8). The dots before Data and
     Changes are written `{' · '}`: at the head of an `{#if}` the space before a dot was trimmed, "About· Data". */
  footer.credits a { display: inline-block; padding: 12px 10px; margin: -12px -10px; color: var(--link); text-decoration: none; }
  /* Round 155: the links as one group wrap to three lines on a phone; each line is a 44 px target's height, so a link's
     padding never lies over the line above (the keyboard check, WCAG 2.4.11, found About under Formats' padding). */
  /* Round 260 (the UX hand-off's 94.3): a link row (.linkrow), no dot after each link. Each link stays a 44 px tap on a
     phone (smoke-2's finger-wide rule holds the footer's links to it), a box of its own: no negative margin, so no row's
     tap area covers the row above (smoke-3's round fifty-nine found a focused link under the next with a.tap's). */
  /* Each link a box at least 44 px both ways (r247b's rule on a phone), 9 px either side of its word, the boxes side by
     side with no gap between them, so the words stand 18 px apart and no box lies over another; the row starts 9 px
     to the left so the first word keeps the footer's edge. */
  footer.credits .links1 { margin: 6px -9px 0; gap: 0; }
  footer.credits .links1 a { white-space: nowrap; display: inline-flex; align-items: center; justify-content: center; min-height: var(--tap); min-width: var(--tap); padding: 0 9px; margin: 0; }
  footer.credits a:hover { text-decoration: underline; text-underline-offset: 3px; }
  #tabbar { display: none; }
  @media (max-width: 700px) {
    /* Round 155 (the look hand-off's 49): the footer, always after main, keeps the tab bar's room; main kept it too, so on a
       phone 140 px or more of empty page lay between the last section and the footer. Now one section's padding. */
    main { padding-bottom: var(--pad-section); }
    footer.credits { margin-top: 0; }
    /* As many equal columns as tabs shown, each allowed to shrink below its word: at 150 to 200% text "Today" went off
       the screen past a fixed bar nobody can scroll (round sixty; the accessibility review, 5). A word too long for its
       column wraps under its icon rather than pushing the next tab out. Round eighty-seven: four, on the paper, under a
       rule of ink; the current one in ink and heavier. */
    #tabbar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 70; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); background: var(--bg); border-top: 1px solid var(--ink); padding-bottom: env(safe-area-inset-bottom); }
    #tabbar a, #tabbar .moretab { color: var(--ink2); font: inherit; font-size: 0.8125rem; font-weight: 400; min-height: 56px; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 4px 2px; text-align: center; line-height: 1.15; background: none; border: 0; cursor: pointer; }
    /* Words whole: a label wraps between its words ("My / plants") and never inside one (round sixty-two; A11). */
    #tabbar a span, #tabbar .moretab > span:not(.sr) { max-width: 100%; overflow-wrap: normal; word-break: normal; hyphens: manual; }
    #tabbar svg { flex: none; }
    /* The smaller step: one size down, no side padding; a label still wraps only between its words (round sixty-two). */
    #tabbar:global([data-small]) a, #tabbar:global([data-small]) .moretab { font-size: var(--fs-xs); letter-spacing: 0; padding-left: 0; padding-right: 0; }
    /* A label that would not fit whole: every tab is its icon, larger, and the label stays its accessible name, read but
       not drawn (round sixty-two; A11). */
    #tabbar:global([data-icons]) a span, #tabbar:global([data-icons]) .moretab > span:not(.sr) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    #tabbar:global([data-icons]) svg { width: 26px; height: 26px; }
    #tabbar a:hover { text-decoration: none; }
    #tabbar a.on, #tabbar .moretab.on { color: var(--ink); font-weight: 600; }
    /* Room at the end of the page for the compare pill above the tab bar (round fifty-eight; the grower review). */
    :global(body:has(.cmppill)) footer.credits { padding-bottom: calc(64px + 2rem + 56px + env(safe-area-inset-bottom)); }
  }
  /* Under 480 px tall the bottom bar would take a sixth of the screen: the places stay one tap away in the menu. */
  @media (max-height: 480px) { #tabbar { display: none !important; } footer.credits { padding-bottom: 0 !important; } }
</style>
