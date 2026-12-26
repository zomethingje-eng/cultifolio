<script lang="ts">
  import { onMount, tick } from 'svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import { collection } from '$lib/db/open';
  import { getMeta, setMeta, photoBlobIds, storageErrorText } from '$lib/db/vault';
  import { prepareBackup, downloadBackup, openBackup, sizeUp, restoreBackup, BACKUP_FROM, type Opened, type PreparedBackup } from '$lib/backup/io';
  import { ReplaceBegunError } from '$lib/backup/replace';
  import { KEPT_NUMBERS } from '$lib/db/types';
  import { PIN_PREFIX } from '$lib/browse/pins';
  import { PAPERS_MAX_BYTES, PAPERS_WARN, sizeWords } from '$lib/attach/attach'; // the papers' room in all (round eighty-seven, the stage 3 fixes; S2)
  import { sync } from '$lib/db/open';
  import { heldWords, restoredWords } from '$lib/ui/held-words';
  import { listWords, plural, some } from '$lib/ui/words';
  import { example, keepWorking } from '$lib/ui/grow/example.svelte';
  import { KEEP_LOCAL, KEEP_SYNC } from '$lib/ui/keep-words';
  import { daysSince, localDateOf } from '$core/dates';
  import { today as day } from '$lib/ui/day.svelte';
  import { iosInBrowser } from '$lib/ui/grow/ios';
  import { standalone } from '$lib/ui/install.svelte';
  import InstallButton from '$lib/ui/InstallButton.svelte';
  import StorageFacts from '$lib/ui/StorageFacts.svelte';
  import { keepSheet } from '$lib/ui/grow/keep-sheet.svelte';
  import { backupReminder } from '$lib/ui/backup-reminder.svelte';
  import { backupLine, readSince } from '$lib/ui/backup-since';
  import { BIG_RESTORE_BYTES, phoneLike, canShareFile } from '$lib/backup/keep-file';

  let lastBackup = $state<string | null>(null);
  /** How the last backup came to be: a file taken here, or a file restored from, which counts as one (round eighty-two; the independent review's 15). */
  let lastFrom = $state<string | null>(null);
  let photoCount = $state<number | null>(null);
  let paperCount = $state(0);
  /** What the device holds of each: a paper kept with a plant is stored as a photograph is, and was counted as one (round 403). */
  async function countFiles(): Promise<void> {
    const papers = new Set(collection.allAttachments.map((x) => x.id));
    const ids = await photoBlobIds();
    paperCount = ids.filter((id) => papers.has(id)).length;
    photoCount = ids.length - paperCount;
  }
  /** The last backup as the device holds it: read on load, and again after a restore, which may count as one (round eighty-four; W8: the header said "never" right after a restore that counted). */
  async function readLast(): Promise<void> {
    lastBackup = (await getMeta<string>('lastBackup')) ?? null;
    lastFrom = (await getMeta<string>(BACKUP_FROM)) ?? null;
  }
  onMount(async () => {
    await collection.load();
    await readLast();
    await countFiles();
    backupReminder.since = await readSince((ms) => collection.photosSince(ms)).catch(() => backupReminder.since);
    ios = iosInBrowser(); inApp = standalone();
  });
  /** Where the page is read (round 177; 70.2): an iPhone or iPad in the browser, inside an installed app, or elsewhere. */
  let ios = $state(false);
  let inApp = $state(false);

  /* ---- export ---- */
  let exporting = $state<string | null>(null);
  let exported = $state<{ name: string; bytes: number } | null>(null);
  let exportErr = $state('');
  /** A built file that is short of photographs, held back until the person has read what is not in it. */
  let shortfall = $state.raw<PreparedBackup | null>(null);
  async function doExport() {
    exporting = 'Packing…';
    exportErr = '';
    exported = null;
    shortfall = null;
    asking = false; built = null; shareMsg = '';
    try {
      const p = await prepareBackup((d, n) => (exporting = `Packing photos ${d} of ${n}…`));
      if (p.photosMissing.length) shortfall = p;
      else await save(p);
    } catch (e) {
      exportErr = e instanceof Error ? e.message : String(e);
    } finally {
      exporting = null;
    }
  }
  /**
   * The file as built: a download started is not a file saved (round 177; the review hand-off's 70.9). The page cannot know
   * what the browser did with a download (Safari on an iPhone asks first, and the grower can refuse), so it says "Download
   * started" and asks once whether the file saved; the backup is stamped on Yes. A share that resolves is a real answer
   * and stamps it at once (70.12).
   */
  let built = $state.raw<PreparedBackup | null>(null);
  let asking = $state(false);
  let shareMsg = $state('');
  const sharing = $derived(!!built && canShareFile(built.name));
  async function save(p: PreparedBackup) {
    downloadBackup(p);
    exported = { name: p.name, bytes: p.bytes };
    built = p;
    shortfall = null;
    asking = true;
    // Seen and heard (round 393): the question arrived below a phone's screen (at 875 px of 844), and unanswered the
    // backup is not counted.
    await tick();
    const q = document.getElementById('bk-saved-q');
    q?.scrollIntoView({ block: 'center' });
    q?.focus({ preventScroll: true });
  }
  async function stamp() {
    const now = new Date().toISOString();
    await Promise.all([setMeta('lastBackup', now), setMeta(BACKUP_FROM, 'export')]);
    lastBackup = now;
    lastFrom = 'export';
    asking = false;
    backupReminder.since = await readSince((ms) => collection.photosSince(ms));
  }
  /** "No, try again": the file is offered once more, and nothing is stamped. */
  function again() {
    if (built) downloadBackup(built);
  }
  /** "Save or send backup…": the share sheet, on its own press (a share needs a fresh tap). Stamped when it resolves. */
  async function share() {
    if (!built) return;
    shareMsg = '';
    try {
      await navigator.share({ files: [new File([built.blob], built.name, { type: 'application/zip' })], title: built.name });
      await stamp();
      shareMsg = 'Sent. The backup is counted from now.';
    } catch (e) {
      // Cancelled, or the browser refused: nothing is stamped, and the download is still there.
      shareMsg = e instanceof Error && e.name === 'AbortError' ? 'Not sent: the share was cancelled.' : 'The share sheet could not send it; use Download.';
    }
  }

  /* ---- restore ---- */
  let opened = $state.raw<Opened | null>(null);
  let openErr = $state('');
  let busy = $state<string | null>(null);
  let done = $state<string | null>(null);
  let confirmReplace = $state(false);
  let fileName = $state('');

  /** A file over the size a phone is known to manage, held until the grower says to read it here (round 177; 70.10). */
  let big = $state.raw<File | null>(null);
  let bigOk = '';
  function readBig() {
    if (!big) return;
    bigOk = big.name;
    const f = big;
    big = null;
    void readFile(f);
  }
  async function onFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    await readFile(f);
  }
  async function readFile(f: File | undefined) {
    if (!f) return;
    opened = null;
    openErr = '';
    backMsg = '';
    done = null;
    confirmReplace = false;
    fileName = f.name;
    // A file larger than a phone is known to manage is said first, before it is read whole (round 177; 70.10).
    if (f.size > BIG_RESTORE_BYTES && phoneLike() && bigOk !== f.name) { big = f; return; }
    big = null;
    busy = 'Reading…';
    try {
      // The collection open first (round one hundred): what sits above the preview (the keep-your-plants card, a failed or
      // malformed notice) waits for it, and a preview shown before it was pushed down by them under a press (r69p P5 in
      // WebKit on round 99's gate, the summary 113 px lower at the release than at the press).
      await collection.load();
      opened = await openBackup(f);
    } catch (err) {
      openErr = err instanceof Error ? err.message : String(err);
    } finally {
      busy = null;
    }
  }
  async function doRestore(mode: 'merge' | 'replace') {
    if (!opened) return;
    busy = mode === 'replace' ? 'Replacing…' : 'Merging…';
    try {
      const heldBefore = collection.heldWaiting;
      // Work a page load must not cut off: no page goes into the example collection while it runs, and the browser asks
      // before a reload or a closed tab (round sixty-three, the fix pass; R1, 2). On a fresh device the collection reads
      // empty until the photographs' pixels are stored and the changes taken in, and an empty Today opened the example
      // over a restore cut in half, its pixels left named by no record. A move to another page in the app does not stop it.
      const o = opened;
      restoring = true;
      const r = await keepWorking(() => restoreBackup(o, mode, (d, n) => (busy = `Storing photos ${d} of ${n}…`))).finally(() => (restoring = false));
      if (mode === 'replace') {
        location.href = '/plants';
        return;
      }
      // The outcome in the grower's words first; the log's own count of changes after it (round sixty; the grower review, §3).
      done = `Merged: ${opened && opened.merge.fresh.length ? `${addedWords(opened.merge)} added${opened.merge.changed ? `, ${plural(opened.merge.changed, 'record')} here updated from the file` : ''}` : 'nothing new to add'}. ${plural(r.changes, 'change')} taken in; nothing here was removed.`;
      // Changes dated ahead of this device's clock are in the log and wait for its date: said, so a list that stays short is not read as a restore that failed (round sixty; decision 2, the data review's 6).
      const heldNow = collection.heldWaiting - heldBefore;
      if (heldNow > 0) done += ` ${heldWords(heldNow)}`;
      if (r.photosMissing) done += ` ${r.photosMissing} ${r.photosMissing === 1 ? 'photo record has' : 'photo records have'} no photograph: the file did not hold the pixels and neither does this device. The ${r.photosMissing === 1 ? 'record is' : 'records are'} kept.`;
      if (r.settingsRestored.length) done += ` This device had no ${r.settingsRestored.length > 1 ? r.settingsRestored.slice(0, -1).join(', ') + ' or ' + r.settingsRestored.at(-1) : r.settingsRestored[0]} of its own, so the file's ${r.settingsRestored.length === 1 ? 'was' : 'were'} applied.`;
      opened = null;
      await countFiles();
      if (r.countedAsBackup) await readLast();
    } catch (err) {
      // A replacement whose switch began: the device now holds part of the file and finishes it at the next open, so the
      // old collection on screen is only this tab's memory. Said, and the page reloads (round sixty-seven; triage-66 R1).
      if (err instanceof ReplaceBegunError) {
        const why = await storageErrorText(err.reason);
        openErr = `${why ? 'This device ran out of space during the switch. ' : ''}${err.message}.`;
        opened = null;
        setTimeout(() => location.reload(), 2500);
        return;
      }
      openErr = (await storageErrorText(err)) ?? (err instanceof Error && err.message ? err.message : String(err)); // a full device is named as such (round twenty-nine, 4)
    } finally {
      busy = null;
    }
  }
  /** Plants the file holds that were removed here, brought back before the merge (round 393): a merge keeps the removal, and said nothing. */
  let backMsg = $state('');
  async function bringBack() {
    if (!opened || busy) return;
    const o = opened;
    busy = 'Bringing back…';
    try {
      const moved: string[] = [];
      for (const p of o.removedHere) { const m = await collection.restore('accession', p.id); if (m) moved.push(restoredWords(m, 'plant')); }
      backMsg = [`Brought back: ${o.removedHere.length > 6 ? `${o.removedHere.length} plants` : o.removedHere.map((p) => p.no).join(', ')}.`, ...moved].join(' ');
      opened = await sizeUp(o.file);
    } catch (e) {
      openErr = (await storageErrorText(e)) ?? (e instanceof Error ? e.message : String(e));
    } finally {
      busy = null;
    }
    await tick();
    document.getElementById('bk-brought')?.focus();
  }
  /** A restore or merge is storing: a reload or a closed tab would cut it off, so the browser asks first. */
  let restoring = false;
  function guardUnload(e: BeforeUnloadEvent) {
    if (restoring) e.preventDefault();
  }
  /**
   * "40 plants, 6 places and 1 photo": what a grower recognises, said first. The app's own records (species records, the
   * numbering scheme), records the file holds as removed, and records waiting for a field go under "What's in the file":
   * "6 deleted records" read as a restore that deletes (round sixty; the grower review, 16 and §3).
   */
  const addedWords = (m: Opened['merge']): string => {
    const k = m.addedByKind;
    return listWords([some(k.accession, 'plant'), some(k.location, 'space'), some(k.sowing, 'batch', 'batches'), some(k.event, 'log entry', 'log entries'), some(k.photo, 'photo'), some(k.attachment, 'paper'), some(k[PIN_PREFIX], 'pinned view')]) || (k.taxon || k.setting || k[KEPT_NUMBERS] ? 'only the app\'s own records' : m.added ? 'no record a page shows' : 'no records'); // not "the app's own" when the file adds only removed records or the lines of a removed plant (round sixty-three; the backlog audit, 20)
  };
  /** The rest of what a merge adds, for the disclosure. */
  const addedDetail = (m: Opened['merge']): string[] => {
    const k = m.addedByKind;
    return [
      k.taxon ? `${plural(k.taxon, 'species record')}: the app's own, one per species grown or followed` : '',
      k.setting ? 'the numbering scheme' : '',
      k[KEPT_NUMBERS] ? 'the numbers another device had given before it was replaced from a backup, which are not given again here' : '',
      m.addedDeleted ? `${plural(m.addedDeleted, 'record')} removed on the other device, which ${m.addedDeleted === 1 ? 'stays' : 'stay'} removed here; nothing on this device is removed` : '',
      // The lines and photographs of a plant or batch removed (in the file or here) or not yet shown: counted apart, not as added (round sixty-three; the backlog audit, 20).
      m.addedOnRemoved ? `${listWords([some(m.addedOnRemovedByKind.event ?? 0, 'timeline entry', 'timeline entries'), some(m.addedOnRemovedByKind.photo ?? 0, 'photo'), some(m.addedOnRemovedByKind.attachment ?? 0, 'paper')])} ${m.addedOnRemoved === 1 ? 'on a removed plant or batch (or one not shown yet): kept, and shown on its page only if it comes back' : 'on removed plants or batches (or ones not shown yet): kept, and shown on their pages only if they come back'}` : '',
      m.addedWaiting ? `${plural(m.addedWaiting, 'record')} the file leaves without a field ${m.addedWaiting === 1 ? 'it' : 'they'} cannot be shown without (${m.waitingNames.slice(0, 5).join(', ')}${m.waitingNames.length > 5 ? ` and ${m.waitingNames.length - 5} more` : ''}); not shown until a later file or sync completes ${m.addedWaiting === 1 ? 'it' : 'them'}` : ''
    ].filter(Boolean);
  };
  /** The numbers a merge would leave on two plants, one line each: "2026-0004: Copiapoa cinerea here and Echeveria from the file". */
  const sharedLines = (rows: Opened['merge']['sharedNumbers']): string[] => {
    const by = new Map<string, Array<{ here: boolean; name: string }>>();
    for (const r of rows) { const xs = by.get(r.no) ?? []; xs.push(r); by.set(r.no, xs); }
    return [...by].map(([no, xs]) => `${no}: ${listWords(xs.map((x) => `${x.name.trim() || 'a plant'} ${x.here ? 'here' : 'from the file'}`))}`);
  };
  const mb = (n: number) => (n < 1024 * 1024 ? `${Math.round(n / 1024)} kB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
  /** "today", "yesterday", "3 days ago": the instant read on this device's calendar (`daysSince`; round eighty-four, A14), not by 24-hour spans, which called a backup taken at 11 pm "today" at 1 am the next day. */
  const ago = (iso: string) => {
    const d = daysSince(iso, day.current);
    // A mark that is no instant is not "today" (round eighty-five; outside review A19, Today's same line).
    return d == null ? 'on a date this device cannot read' : d === 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
  };
</script>

<svelte:head><title>Backup · Cultifolio</title></svelte:head>
<svelte:window onbeforeunload={guardUnload} />

<!-- The count's line is there from the first paint, said as not yet read until the collection opens: arriving with it, it moved the page's buttons down 26 px under a press (round 220; merge8's gate). -->
<PageHead title="Backup" kick="My plants" places={false} sub="One file holds every record, every change and every photograph, and this device's settings (location, hemisphere, units, appearance, label choices, preferences), which a restore applies on a device that has none." count={collection.ready ? `${plural(collection.accessions.length, 'plant')} · ${photoCount == null ? '… photos' : plural(photoCount, 'photo')}${paperCount ? ` · ${plural(paperCount, 'paper')}` : ''}` : collection.failed ? undefined : '… plants · … photos'} />

{#if collection.failed}
  <div class="notice err" role="alert" id="bk-failed">{collection.failed}</div>
{/if}
{#if collection.malformed}
  <!-- Skipped and counted (round sixty-seven; triage-66 R10): the change stays in the log and in a backup, and is not folded. -->
  <p class="notice" id="bk-malformed">{collection.malformed === 1 ? 'One change' : `${collection.malformed} changes`} in this device's log could not be read and {collection.malformed === 1 ? 'is' : 'are'} not shown. {collection.malformed === 1 ? 'It stays' : 'They stay'} in the log, and in a backup.</p>
{/if}
{#if collection.ready && collection.accessions.length}<!-- nothing to keep, nothing to ask (round eighty-two; the independent review's 15) -->
  <!-- Its room held, unseen, until it is known whether sync is on (round eighty-seven, the owner's third predeploy, for the
       browser's answer it read until round 380): the collection opened first and the answer came after, and the notice
       arriving moved the whole page down under a press on "Merge into this device" in Safari's engine, which lost the
       press (smoke-1's backup). Both sentences share one cell, so sync's shorter one moves nothing either. The browser's
       own answer is under "What this browser says" below: it is no reason to leave this out. -->
  {#snippet extra()}{#if ios}{' '}In Safari that is after seven days of use in which you do not tap or type on this site; the Home Screen app is not cleared that way, and keeps a collection of its own, apart from Safari's. <button class="linkish" type="button" onclick={() => (keepSheet.open = true)}>Keep your plants</button>{:else if !inApp}{' '}Installing the app is one of the things a browser weighs in what it clears. <InstallButton how />{/if}{/snippet}
  <div class="cult warn" id="bk-where" class:hold={!example.settled} aria-hidden={!example.settled ? 'true' : undefined}><div class="body whereslot">{#if sync.configured}<span class="unseen" aria-hidden="true" inert>{KEEP_LOCAL}{@render extra()}</span><span>{KEEP_SYNC}</span>{:else}<span>{KEEP_LOCAL}{@render extra()}</span>{/if}</div></div>
{/if}

<div class="secrule"><h2>Take a backup</h2><div class="line"></div><span class="n">{lastBackup ? `last ${ago(lastBackup)}${lastFrom === 'restore' ? ', restored from a file' : ''}` : 'never'}</span></div>
<div class="cult">
  <div class="body">
    <p>One zip file: <code>changes.json</code> (the collection itself, every change ever made), a folder of photographs, the papers kept with your plants under their own names (unless that would take the file past 300 MB), and <code>plants.csv</code>, <code>batches.csv</code>, <code>events.csv</code> and <code>photos.csv</code> for a spreadsheet. Restoring it on another device merges by the same rule sync uses, so nothing is lost by restoring an old file over a newer collection, and restoring twice changes nothing.</p>
    <div class="row">
      <button id="bk-export" class="btn pri" onclick={doExport} disabled={!collection.ready || !!exporting}>{exporting ?? 'Download backup'}</button>
      {#if exported}<span class="ok" id="bk-started">Download started: <span class="mono">{exported.name}</span>, {mb(exported.bytes)}. Put it somewhere that is not this device.</span>{/if}
      {#if sharing}<button class="btn" type="button" id="bk-share" onclick={share}>Save or send backup…</button>{/if}
      {#if exportErr}<span class="bad">{exportErr}</span>{/if}
    </div>
    {#if asking}
      <p class="row" id="bk-saved-q" tabindex="-1">Did the file save? <button class="btn small" type="button" id="bk-saved-yes" onclick={stamp}>Yes</button> <button class="btn small" type="button" id="bk-saved-no" onclick={again}>No, try again</button></p>
    {/if}
    {#if shareMsg}<p class="small" role="status">{shareMsg}</p>{/if}
    <!-- Round 280 (the layout-shift audit, 2): the line read after the collection opens holds its room from the first
         paint, the room of its longest words, so its arrival moves nothing under it (the storage facts, "Choose a file"). -->
    <p class="small muted sinceslot"><span class="hold" aria-hidden="true">Last backup on a date this device cannot read. What you added or changed since, 9,999 photographs among it, is on this device only.</span>{#if !collection.ready || (collection.accessions.length && !backupReminder.since)}<span id="bk-since-reading">Reading what has changed since the last backup…</span>{:else if collection.accessions.length && backupReminder.since}<span id="bk-since">{backupLine(backupReminder.since, day.current, { plants: collection.accessions.length, batches: collection.sowings.length })}</span>{:else}<span id="bk-since-none">No plants on this device yet, so nothing to back up. Have a backup already? <a href="#bk-restore">Restore it</a>.</span>{/if}</p>
    {#if collection.ready && collection.allAttachments.length}
      <!-- The papers kept with plants, against the collection's room for them (S2): said with the amount used, warned near it. -->
      <p class:notice={collection.papersBytes >= PAPERS_MAX_BYTES * PAPERS_WARN} id="bk-papers">Papers kept with your plants: {sizeWords(collection.papersBytes)} of the {PAPERS_MAX_BYTES / 1048576} MB a collection keeps.{#if collection.papersBytes >= PAPERS_MAX_BYTES * PAPERS_WARN}{' '}That is near the most: a paper that would pass it is refused, so remove the papers you no longer need.{/if}</p>
    {/if}
    {#if shortfall}
      {@const n = shortfall.photosMissing.length}
      <div class="notice err" id="bk-shortfall">{n} {n === 1 ? 'photograph had' : 'photographs had'} no pixels on this device and {n === 1 ? 'is' : 'are'} not in the file. {n === 1 ? 'Its record is' : 'Their records are'}, and the file says which.{#if sync.configured}{' '}Sync may still bring the pixels down; take the backup again afterwards.{/if} <button class="btn" type="button" onclick={() => shortfall && save(shortfall)}>Download it anyway</button></div>
    {/if}
  </div>
</div>

<StorageFacts where={!collection.accessions.length} />

<div class="secrule"><h2 id="bk-restore">Restore</h2><div class="line"></div></div>
<div class="cult">
  <div class="body">
    <p>Choose a Cultifolio backup (<span class="mono">.cultifolio.zip</span>). Nothing changes until you confirm below.</p>
    <div class="row">
      <label class="btn"><input id="bk-file" type="file" accept=".zip,application/zip" onchange={onFile} disabled={!!busy} />{busy ?? 'Choose a file'}</label>
      {#if fileName && !busy}<span class="mono faint">{fileName}</span>{/if}
    </div>
    {#if big}<div class="notice" id="bk-big">This backup is {mb(big.size)}. A phone may not finish reading a file this large: restore it on a computer if you can. <button class="btn small" type="button" onclick={readBig}>Read it here anyway</button></div>{/if}
    {#if openErr}<p class="bad">{openErr}</p>{/if}
    {#if done}<p class="ok" id="bk-done">{done} <a href="/plants">See your plants</a>.</p>{/if}
  </div>

  {#if opened}
    {@const m = opened.file.manifest}
    {@const c = opened.counts}
    <div class="preview">
      <div class="factgrid">
        <div><b>In the file</b>{c.accessions} plant{c.accessions === 1 ? '' : 's'} · {c.events} log entr{c.events === 1 ? 'y' : 'ies'} · {c.locations} space{c.locations === 1 ? '' : 's'} · {c.sowings} batch{c.sowings === 1 ? '' : 'es'} · {plural(c.photos, 'photo')}{#if opened.papers}{' · '}{plural(opened.papers, 'paper')}{/if}{#if c.taxa}{' · '}{c.taxa} species record{c.taxa === 1 ? '' : 's'}{/if}{#if m}<span class="faint">{" · "}taken {localDateOf(m.exported) ?? m.exported}{m.device ? ` on device ${m.device.slice(0, 6)}` : ''}</span>{/if}</div>
        <!-- The outcome first, in a grower's words: "40 plants, 6 places and 1 photo will be added. Nothing here is removed."; the rest one tap away (round sixty; the grower review, §3). -->
        <div id="bk-preview"><b>Merging</b>{#if opened.merge.fresh.length === 0 && !opened.settings.length}Nothing changes: everything in the file is already here.{:else if opened.merge.fresh.length === 0}No records are added (everything in the file is already here); the file's {listWords(opened.settings)} {opened.settings.length === 1 ? 'is' : 'are'} applied, since this device has none.{:else}{@const what = addedWords(opened.merge)}{what[0].toUpperCase() + what.slice(1)} will be added{#if opened.merge.changed}, and {plural(opened.merge.changed, 'record')} here updated from the file{/if}{#if opened.newPhotos - (opened.merge.addedByKind.photo ?? 0) - (opened.merge.addedOnRemovedByKind.photo ?? 0) > 0}, with the pixels of {plural(opened.newPhotos - (opened.merge.addedByKind.photo ?? 0) - (opened.merge.addedOnRemovedByKind.photo ?? 0), 'photograph')} already listed here{/if}. Nothing here is removed.{#if opened.settings.length}{' '}The file's {listWords(opened.settings)} {opened.settings.length === 1 ? 'is' : 'are'} applied, since this device has none.{/if}{/if}{#if opened.missingPixels.length}{' '}{plural(opened.missingPixels.length, 'photo record')} in the file {opened.missingPixels.length === 1 ? 'has' : 'have'} no photograph in it or on this device.{/if}{#if opened.file.skipped.length}{' '}{plural(opened.file.skipped.length, 'change')} in the file cannot be read by this version and {opened.file.skipped.length === 1 ? 'is' : 'are'} kept as {opened.file.skipped.length === 1 ? 'it is' : 'they are'}, for a version that reads {opened.file.skipped.length === 1 ? 'it' : 'them'}.{/if}{#if opened.file.leftOut.length}{' '}{plural(opened.file.leftOut.length, 'change')} in the file cannot be read and {opened.file.leftOut.length === 1 ? 'is' : 'are'} left out ({opened.file.leftOut[0]}).{/if}</div>
      </div>
      {#if opened.removedHere.length}
        {@const gone = opened.removedHere}
        <!-- A merge keeps a removal made after the file, and said nothing of it (round 393; the outside reviews of 24 December 2026). -->
        <p class="notice" id="bk-removed-here">{gone.length === 1 ? '1 plant in this file was' : `${gone.length} plants in this file were`} removed here ({gone.slice(0, 6).map((p) => `${p.no} ${p.name}`).join(', ')}{gone.length > 6 ? ` and ${gone.length - 6} more` : ''}), and a merge leaves {gone.length === 1 ? 'it' : 'them'} removed. Bring {gone.length === 1 ? 'it' : 'them'} back? <button class="btn small" type="button" id="bk-bring-back" onclick={bringBack} disabled={!!busy}>Bring {gone.length === 1 ? 'it' : 'them'} back</button></p>
      {/if}
      {#if backMsg}<p class="ok" id="bk-brought" tabindex="-1">{backMsg}</p>{/if}
      {#if opened.merge.sharedNumbers.length}
        {@const lines = sharedLines(opened.merge.sharedNumbers)}
        <!-- A merge never renumbers on its own: the number stays on both plants until the grower presses Renumber on one (round sixty; the lead's preview). -->
        <div class="notice" id="bk-shared">
          <p>{lines.length === 1 ? 'One number would then be on two plants' : `${lines.length} numbers would then each be on two plants`}:</p>
          <ul>{#each lines as l (l)}<li>{l}</li>{/each}</ul>
          <p>Both keep the number until you choose. Each plant's page says so and offers Renumber, which gives one of them the next free number, with a note saying so.</p>
        </div>
      {/if}
      {#if opened.merge.fresh.length && addedDetail(opened.merge).length}
        <details class="infile"><summary>What's in the file</summary><ul>{#each addedDetail(opened.merge) as d (d)}<li>{d}</li>{/each}</ul></details>
      {/if}
      <div class="row acts">
        <button id="bk-merge" class="btn pri" onclick={() => doRestore('merge')} disabled={!!busy || (opened.merge.fresh.length === 0 && opened.newPhotos + opened.newPapers === 0 && opened.settings.length === 0 && opened.file.skipped.length === 0)}>Merge into this device</button>
        {#if confirmReplace}
          <!-- What replacing loses, counted: the plants here that the file does not hold (round fifty-one, 4). -->
          <span class="bad">The file is stored in full first; then everything on this device is replaced by it{#if opened.onlyHere.length}: {opened.onlyHere.length} {opened.onlyHere.length === 1 ? 'plant exists' : 'plants exist'} only on this device and {opened.onlyHere.length === 1 ? 'is' : 'are'} lost ({opened.onlyHere.slice(0, 6).join(', ')}{opened.onlyHere.length > 6 ? ` and ${opened.onlyHere.length - 6} more` : ''}); <button class="linkish" type="button" onclick={doExport} disabled={!!exporting}>back up first</button>{:else}; every plant here is in the file too{/if}{#if opened.changedHere}; {opened.changedHere} {opened.changedHere === 1 ? 'record has' : 'records have'} changes made here that the file lacks, and those are lost too{#if !opened.onlyHere.length}; <button class="linkish" type="button" onclick={doExport} disabled={!!exporting}>back up first</button>{/if}{/if}{#if sync.configured}, and sync is turned off (a synced vault would merge straight back in; you can create a new vault or re-join afterwards){/if}. Sure?</span>
          <button id="bk-replace-yes" class="btn danger" onclick={() => doRestore('replace')} disabled={!!busy}>Yes, replace</button>
          <button class="btn" onclick={() => (confirmReplace = false)}>Keep</button>
        {:else if opened.file.leftOut.length}
          <!-- A replacement is the file and nothing else: a change this build cannot read would be gone for good (round forty-nine, 1). -->
          <button id="bk-replace" class="btn" disabled title="Not offered for a file with changes this version cannot read">Replace this device with the file</button>
          <span class="muted" id="bk-replace-why">Replacing is not offered for this file: {opened.file.leftOut.length === 1 ? 'a change' : `${opened.file.leftOut.length} changes`} in it cannot be read by this version and would be lost for good. Merge keeps {opened.file.leftOut.length === 1 ? 'it' : 'them'} in the file.</span>
        {:else if opened.unreadableHere.length}
          <!-- The device's own unreadable changes would go with its log (round seventy; triage-69 R4, the self-review's D5). -->
          <button id="bk-replace" class="btn" disabled title="Not offered while this device holds changes this version cannot read">Replace this device with the file</button>
          <span class="muted" id="bk-replace-why">Replacing is not offered while this device holds {opened.unreadableHere.length === 1 ? 'a change' : `${opened.unreadableHere.length} changes`} this version cannot read: a replacement would lose {opened.unreadableHere.length === 1 ? 'it' : 'them'} for good. Merge keeps {opened.unreadableHere.length === 1 ? 'it' : 'them'} here.</span>
        {:else}
          <button id="bk-replace" class="btn" onclick={() => (confirmReplace = true)} disabled={!!busy}>Replace this device with the file</button>
        {/if}
        <button class="btn" onclick={() => (opened = null)} disabled={!!busy}>Cancel</button>
      </div>
    </div>
  {/if}

</div>

<style>
  /* Round 280: the since line holds the room of its longest words in one grid cell. */
  .sinceslot { display: grid; }
  .sinceslot > span { grid-area: 1 / 1; }
  .sinceslot > .hold { visibility: hidden; }
  .cult { margin-top: 12px; }
  /* The round's look (the review of stage 2's pages, 8): the sections are their rules, the words flush with their heads,
     no card's inset; the caution between two thin rules with no warm bar; a file's name in the monospace, not a filled chip. */
  .cult .body { padding: 12px 0; font-family: var(--ui); }
  .cult .body p { margin: 0 0 12px; color: var(--ink2); font-size: var(--fs-md); line-height: 1.5; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .row input[type='file'] { position: absolute; width: 1px; height: 1px; opacity: 0; overflow: hidden; }
  label.btn { position: relative; cursor: pointer; }
  label.btn:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ok { color: var(--accent); font-size: var(--fs-md); }
  .bad { color: var(--bad); font-size: var(--fs-md); }
  .faint { color: var(--ink3); }
  .warn { margin-top: 14px; border-bottom: 1px solid var(--rule); }
  .warn.hold { visibility: hidden; }
  /* Both answers in one cell: sync's shorter sentence keeps the room of the other (round 380). */
  .whereslot { display: grid; }
  .whereslot > span { grid-area: 1 / 1; }
  .whereslot > .unseen { visibility: hidden; }
  .warn .body { padding: 10px 0; font-size: var(--fs-md); color: var(--ink2); font-family: var(--ui); }
  .preview { border-top: 1px solid var(--rule); padding: 0 0 14px; }
  .preview .factgrid { margin: 14px 0 12px; box-shadow: none; grid-template-columns: 1fr 1fr; }
  .preview .factgrid > div { font-size: var(--fs-md); font-family: var(--ui); }
  .acts { gap: 8px; }
  .infile { margin: 0 0 12px; font-size: var(--fs-md); color: var(--ink2); }
  .infile summary { cursor: pointer; min-height: var(--tap); display: flex; align-items: center; }
  .infile ul, #bk-shared ul { margin: 4px 0 0; padding-left: 20px; }
  #bk-shared { margin: 0 0 12px; font-size: var(--fs-md); }
  #bk-shared p { margin: 0 0 4px; }
  code { font-family: var(--mono); font-size: 0.9em; background: none; padding: 0; border-radius: 0; }
  @media (max-width: 640px) { .preview .factgrid { grid-template-columns: 1fr; } }
</style>
