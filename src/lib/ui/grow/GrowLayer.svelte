<script lang="ts">
  /**
   * What round sixty adds across the private pages, placed once in the layout (round sixty; the product review's 3 and 5,
   * the self-review's 18): the sample collection's banner, the browser's promise to keep the data asked for once after the
   * first plant is saved, and a one-line nudge to take a backup once there are ten plants and none has been taken (five
   * until round 107). Each
   * acts only on a collection a page has already opened; none opens it on a public page.
   */
  import { page, navigating } from '$app/state';
  import { collection } from '$lib/db/open';
  import { sync } from '$lib/db/open';
  import { PAGE_IN_DEMO } from '$lib/db/demo'; // the page's collection, read as it loaded: a Leave called off cleared the tab's flag under a page still showing the example (round sixty-seven; triage-66 V3)
  import { readSetting, writeSetting } from '$lib/ui/stored';
  import { toast } from '$lib/ui/toast.svelte';
  import { askToKeep, askToKeepNow } from '$lib/ui/keep-ask';
  import { install, standalone } from '$lib/ui/install.svelte';
  import { localDate } from '$core/dates';
  import DemoBar from './DemoBar.svelte';
  import { iosInBrowser } from './ios';
  import { backupReminder, pageSaysKeeping, nudgeHidden, nudgeDue, nudgePutAwayAt } from '$lib/ui/backup-reminder.svelte';
  import { readSince } from '$lib/ui/backup-since';
  import { frost } from '$lib/ui/frost.svelte';
  import { example } from './example.svelte';
  import { KEEP_SHORT, KEEP_SYNC } from '$lib/ui/keep-words';

  const PERSIST = 'cultifolio.persistAfterFirst';
  const n = $derived(collection.ready ? collection.accessions.length : 0);
  // The promise asked for once more when there is something to keep, on any browser: a browser weighs it by what the
  // site holds, and a grower who has just saved a plant is the one it is for. The answer is said once, and becomes the
  // "persisted" the pages already read.
  let asked = false;
  /** The browser's answer, waiting to be said: it is said once the page has settled, and only then counted as said. */
  let answer = $state<boolean | null>(null);
  // Through the one door every ask takes (round sixty-seven; triage-66 P1): the month since the last ask, whichever page
  // asked, written before the browser is called. Firefox answers only when the person does, for good if the question is
  // dismissed, and this ask, gated only by the "answer said" key below, came back on every full page load. Null is "not
  // asked": nothing to say.
  $effect(() => {
    if (!collection.ready || n < 1 || asked || PAGE_IN_DEMO) return;
    asked = true;
    if (readSetting(PERSIST, 'device') === '1') return;
    void askToKeep('first').then((ok) => {
      if (ok === null) return;
      collection.persisted = ok;
      answer = ok;
    }, () => {});
  });
  // Inside an installed app, the browser is asked again on the first load each day while it has not promised; and when the
  // app is installed from a tab (round 177; the review hand-off's 70.8). Chromium decides without a question. The answer
  // becomes `persisted`, so the storage line goes once the browser has promised, and only then.
  let dayAsked = false;
  $effect(() => {
    if (!collection.ready || n < 1 || PAGE_IN_DEMO || dayAsked || !standalone()) return;
    dayAsked = true;
    void askToKeepNow('standalone-day', localDate()).then((ok) => { if (ok !== null) collection.persisted = ok; }, () => {});
  });
  $effect(() => { if (install.kept !== null && collection.ready) collection.persisted = install.kept; });
  // Said once the navigation has settled, and marked as said only then: shown on the add page as the plant page was
  // loading, it was put away with that navigation and never said again (round sixty-one; the harness review, 18).
  $effect(() => {
    // Round 119 (MYPLANTS 27 b): not over a toast that offers something, such as the first plant's "Added as · Undo",
    // which it replaced at once on a new device; said when that one has gone.
    if (answer === null || navigating.to || toast.action || !example.settled) return; // sync's key read first: the words turn on it (round 380)
    answer = null;
    // A refusal asks for a backup only where no line on the page does, and only while there is neither a backup nor sync
    // (round eighty-two; the independent review's 15: said on My plants straight after a restore, beside two more).
    // Where the plants are, whatever the browser answered (round 380; the reviewer's reply 91): "This browser has promised
    // to keep your plants" read as a guarantee, and a cleared site or a private window erases them all the same. The
    // answer itself is on Backup and Settings, under what the browser says.
    const ask = lastBackup === null && !sync.configured && !pageSaysKeeping(page.url.pathname);
    toast.show(sync.configured ? KEEP_SYNC : ask ? `${KEEP_SHORT} Keep a backup.` : 'Saved in this browser only, unless you turn on sync.', 10000, ask ? { label: 'Back up', run: () => { location.href = '/backup'; } } : null);
    writeSetting(PERSIST, 'device', '1'); // asked again next time if the browser refuses the write: harmless
  });
  /**
   * The tenth plant with no backup taken and no sync (round 107; the fifth before): one line on My plants, put away on
   * this device for good on request (for the tab before), so it reminds once. Not on
   * Today, whose own line already says "no backup yet" (round eighty-two; the independent review's 15). A restore that
   * left the device the file counts as a backup (backup/io.ts `countedAsBackup`).
   *
   * Decided here and drawn by My plants, in its notices' place under the search, with its list (round eighty-four; P2,
   * A12): drawn here, above every page's title, it arrived after the title and pushed the page down. Only on the list:
   * a plant's page and the add form, which it also reached, keep their first screen for the plant.
   */
  let lastBackup = $state<string | null | undefined>(undefined);
  let hidden = $state(false);
  /** A write since the page opened: the count since the backup is read again (round 177). */
  let wrote = $state(0);
  $effect(() => (collection.ready ? collection.onLocalChange(() => { wrote++; }) : undefined));
  $effect(() => {
    void page.url.pathname; // read again on each page: a backup taken a page ago puts the line away
    void wrote;
    if (!collection.ready || n < 1 || PAGE_IN_DEMO) return; // from the first plant: the browser's answer reads it too
    hidden = nudgeHidden();
    // The last backup and what changed since, together (round 177; 70.1): the line says what a backup now would add.
    void readSince((ms) => collection.photosSince(ms)).then((x) => { backupReminder.since = x; lastBackup = x.last; }, () => { lastBackup = null; backupReminder.sinceFailed = true; }); // round 318: a failure ends Today's hold
  });
  // The cold-night bar only where a growing plant is not known to be indoors (round 179; the review hand-off's 74.2): in a
  // space that is not indoors, or in none. The example's collection says nothing about the grower's.
  $effect(() => {
    if (!collection.ready) return;
    const out = collection.accessions.filter((a) => a.status === 'growing' && !a.deacc && (!a.locationId || collection.conditions(a.locationId).indoor !== true));
    const none = out.filter((a) => !a.locationId || !collection.location(a.locationId));
    frost.outside = PAGE_IN_DEMO ? null : out.length > 0;
    frost.unplaced = !PAGE_IN_DEMO && none.length && none.length === out.length ? { n: none.length, id: none[0].id } : null; // round 394: why the bar is there, when that is all
  });
  const where = $derived(page.url.pathname === '/plants');
  const since = $derived(backupReminder.since);
  const nudge = $derived(where && nudgeDue({ plants: n, lastBackup, synced: sync.configured, putAway: hidden || backupReminder.hidden, putAwayAt: backupReminder.hidden ? Date.now() : nudgePutAwayAt(), changes: since?.changes, photos: since?.photos }) && !PAGE_IN_DEMO && !backupReminder.page);
  // Settled once the last backup is read, or when no line can be due whatever it says.
  const known = $derived(collection.ready && (lastBackup !== undefined || n < 1 || PAGE_IN_DEMO || sync.configured));
  $effect(() => { backupReminder.nudge = nudge; backupReminder.known = known; });
  // Round 116 (MYPLANTS 26): the "keep your plants" sheet, on its own once after the first plant in Safari on an iPhone
  // or iPad, again a week on while nothing has been done; from the list's line at any time. Read once the last backup is.
  const iosSafari = $derived(typeof navigator !== 'undefined' && iosInBrowser());
  // Loaded on demand, only there: the root layout loads no tracker module on every page (round sixty, a11y-perf 3).
  let ks = $state<typeof import('./keep-sheet.svelte') | null>(null);
  let Sheet = $state<typeof import('./KeepSheet.svelte').default | null>(null);
  $effect(() => {
    if (!iosSafari || n < 1 || ks) return;
    void import('./keep-sheet.svelte').then((m) => (ks = m));
    void import('./KeepSheet.svelte').then((m) => (Sheet = m.default));
  });
  $effect(() => {
    if (!ks || ks.keepSheet.open || lastBackup === undefined) return;
    if (ks.sheetDue({ iosSafari, plants: n, lastBackup, synced: sync.configured, lastShown: ks.lastShown(), now: Date.now(), demo: PAGE_IN_DEMO, changes: since?.changes, photos: since?.photos })) { ks.markShown(); ks.keepSheet.open = true; }
  });
</script>

<DemoBar />
{#if Sheet}<Sheet plants={n} {lastBackup} synced={sync.configured} />{/if}
