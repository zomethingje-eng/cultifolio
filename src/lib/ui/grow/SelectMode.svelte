<script lang="ts">
  import PlantName from '$lib/ui/PlantName.svelte';
  /**
   * Selection on My plants (round sixty; the grower review's §4, the self-review's experience item 10): "Select", tick the
   * plants, then Water, Move to a place, Print labels or Archive the ones ticked. Each action is one commit through the
   * collection's own functions, as the single plant's is, with the Undo the single action has (Water, Move, and since
   * round sixty-one Archive); Archive asks once first, as the plant page does. While selecting, this list of tick rows
   * stands in for the plain rows.
   *
   * The buttons are never `disabled`: a disabled button drops keyboard focus to the page, and the toast then has no
   * origin for Tab to come back to; they say `aria-disabled` and do nothing (or say why) while it holds, and each panel
   * that replaces a button hands focus to what replaced it and back (round sixty-one; the accessibility review, 2).
   */
  import { goto } from '$app/navigation';
  import { tick } from 'svelte';
  import { collection } from '$lib/db/open';
  import { accNo, type Accession } from '$lib/db/types';
  import { localDate } from '$core/dates';
  import { toast } from '$lib/ui/toast.svelte';
  import { focusNext } from '$lib/ui/focus';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import { archivePlants, undoArchive, recordOnPlants, repotPlants, undoRepot, setOnPlants, undoSet, holding, clearedOf, BULK_KINDS, type Archived, type BulkField, type BulkKind, type SetStore } from '$lib/ui/grow/select-actions';
  import { EVENT_LABEL, PROVENANCES, PROV_LABEL } from '$lib/db/types';
  import { OWN_VALUE_MAX } from '$core/own-fields';
  import { emptyMedium, isSet as mediumSet, problem as mediumProblem, type Medium } from '$core/medium';
  import { inToMm, numberOrNull } from '$core/units';
  import { prefs } from '$lib/ui/prefs.svelte';
  import { rememberMedium } from '$lib/ui/grow/last-medium';
  /**
   * `start`: open in select mode, as `/plants?place=<id>&select=1` asks (round sixty-one; the grower review, 7). Read as it
   * changes, not once at mount: the page reads the address in its own onMount, after this one's, so a "Select these"
   * followed inside the app opened the list unselected (round sixty-two; the grower review, 4). `on` is bound by the page,
   * which keeps this mounted while selecting even when the list is empty.
   */
  let { plants, start = false, on = $bindable(false), back = 'select-toggle' }: { plants: Accession[]; start?: boolean; on?: boolean; back?: string } = $props();
  $effect(() => { if (start) on = true; });
  let picked = $state<Set<string>>(new Set());
  let busy = $state(false);
  let moving = $state(false);
  /**
   * Where Move takes the plants: '' until the grower chooses, 'none' for no place, else a place's id. It started on
   * "No place", and one more Enter moved the ticked plants out of their places (round sixty-one; the accessibility
   * review, 9).
   */
  let moveTo = $state('');
  let moveWhy = $state('');
  let confirmArchive = $state(false);
  /**
   * Round 209 (the review hand-off's 85.1): a line recorded on every ticked plant, and the source or the provenance set on
   * them, each one commit with its Undo.
   */
  let recording = $state(false);
  let recKind = $state<BulkKind>('feed');
  let recDate = $state(localDate());
  let recNote = $state('');
  let recUsed = $state('');
  /** Round 457: a repotting's pot and mix, once for every ticked plant. The mix stays each plant's own until the box is unticked, as on a plant's page. */
  let recPot = $state<string | number | null>('');
  let recSame = $state(true);
  let recMed = $state<Medium>(emptyMedium());
  let recWhy = $state('');
  const lu = $derived(prefs.lengthUnits);
  let setting = $state(false);
  let setField = $state<BulkField>('sourceFrom');
  let setValue = $state('');
  /** Round 394: Set with nothing in the box emptied the field on every ticked plant. It writes nothing now and says what to do; Clear is its own button, and asks. */
  let setWhy = $state('');
  let askClear = $state(false);
  const setFields = $derived<Array<{ key: BulkField; name: string }>>([{ key: 'sourceFrom', name: 'Source' }, { key: 'provenance', name: 'Provenance' }, ...collection.ownFields.map((f) => ({ key: f.key, name: f.name }))]);
  const setName = $derived(setFields.find((f) => f.key === setField)?.name ?? 'Source');
  const inSentence = $derived(setField === 'sourceFrom' || setField === 'provenance' ? `the ${setName.toLowerCase()}` : `“${setName}”`);
  const setStore: SetStore = { accession: (id) => collection.accession(id) as unknown as Record<string, unknown> | undefined, putWith: (k, id, f, e, a = []) => { const all = [{ kind: k, id, fields: f }, ...a]; const ids = new Set(all.map((x) => x.id)); const shared = all.flatMap((x) => collection.sharedWith(x.id, x.fields)).filter((x) => !ids.has(x.id) && (ids.add(x.id), true)); return collection.putWith(k, id, f, e, [...a, ...shared]); } }; // the provenance and the source are the accession's: its other plants take them too, as Edit writes them
  async function openRecord() { if (busy || !chosen.length) return; recording = true; recWhy = ''; recDate = localDate(); await focusNext('#sel-rec-kind'); }
  async function closeRecord() { recording = false; recNote = ''; recUsed = ''; recPot = ''; recSame = true; recMed = emptyMedium(); recWhy = ''; await focusNext('#sel-record'); }
  async function recordChosen() {
    if (busy) return;
    const list = chosen.filter((a) => a.status !== 'dead');
    // The same checks as one plant's own form (round 457): a day, a day gone by, a pot that is one, a mix that holds together, and words in a note.
    const pot = recKind === 'repot' ? numberOrNull(recPot) : null, med = recKind === 'repot' && !recSame && mediumSet(recMed) ? ($state.snapshot(recMed) as Medium) : null;
    const [why, at] = !list.length ? ['None of the ticked plants is held now.', '#sel-rec-kind'] : !/^\d{4}-\d{2}-\d{2}$/.test(recDate) ? ['Give the entry a date.', '#sel-rec-date'] : recDate > localDate() ? [`${recDate} is in the future.`, '#sel-rec-date']
      : recKind === 'note' && !recNote.trim() ? ['Type the note first: it has no words yet.', '#sel-rec-note'] : pot != null && pot <= 0 ? [`A pot of ${pot} ${lu} is no pot; leave the size blank if it was not measured.`, '#sel-rec-pot'] : med && mediumProblem(med) ? [mediumProblem(med)!.text, '#sel-rec-med input'] : ['', ''];
    recWhy = why;
    if (why) { await focusNext(at); return; }
    busy = true;
    try {
      if (recKind === 'repot') {
        const done = await repotPlants(collection, list.map((a) => a.id), { d: recDate, note: recNote, potMm: pot == null ? null : lu === 'in' ? Math.round(inToMm(pot) * 10) / 10 : pot, medium: med });
        if (med) rememberMedium(accNo(list[0]), med);
        await closeRecord();
        show(`Repotted recorded on ${done.length} ${done.length === 1 ? 'plant' : 'plants'}.`, 8000, { label: 'Undo', run: () => { void undoRepot(collection, done).then((n) => show(n ? `Undone: the lines are removed${med ? ', and each medium is as it was' : ''}.` : 'Nothing to undo: the lines have been removed since.'), (e) => show(`Not undone: ${e instanceof Error ? e.message : String(e)}.`)); } });
        return;
      }
      const ids = await recordOnPlants(collection, list.map((a) => a.id), { t: recKind, d: recDate, note: recNote, used: recUsed });
      await closeRecord();
      show(`${EVENT_LABEL[recKind]} recorded on ${ids.length} ${ids.length === 1 ? 'plant' : 'plants'}.`, 8000, { label: 'Undo', run: () => { void collection.removeEvents(ids).then(() => show('Undone: the lines are removed.')); } });
    } catch (e) {
      show(`Not recorded: ${collection.lastWriteError ?? (e instanceof Error ? e.message : String(e))}.`);
    } finally { busy = false; }
  }
  async function openSet() { if (busy || !chosen.length) return; setting = true; setValue = ''; setWhy = ''; askClear = false; if (!setFields.some((f) => f.key === setField)) setField = 'sourceFrom'; await focusNext('#sel-set-field'); }
  async function closeSet() { setting = false; askClear = false; setWhy = ''; await focusNext('#sel-set'); }
  async function setChosen() {
    if (busy || !chosen.length) return;
    const v = setValue.trim().slice(0, OWN_VALUE_MAX);
    if (!v) { setWhy = `Nothing is set. ${setField === 'provenance' ? 'Choose a provenance' : 'Type a value'} first, or press Clear to empty ${inSentence}.`; await focusNext('#sel-set-value'); return; }
    await write(chosen.map((a) => a.id), v);
  }
  async function askToClear() {
    if (busy) return;
    if (!held.length) { setWhy = `Nothing to clear: ${chosen.length === 1 ? 'the ticked plant has' : 'none of the ticked plants has'} ${setField === 'sourceFrom' ? 'a source' : setField === 'provenance' ? 'a provenance' : `anything in ${inSentence}`}.`; return; }
    setWhy = ''; askClear = true;
    await focusNext('#sel-clear-keep'); // the safe answer first, as Archive's
  }
  async function keepValues() { askClear = false; await focusNext('#sel-clear'); }
  /** The field set on the plants given, or cleared, in one commit, with its Undo. */
  async function write(ids: string[], v: string | null) {
    if (busy || !ids.length) return;
    busy = true;
    try {
      const what = setName, cleared = v === clearedOf(setField);
      const done = await setOnPlants(setStore, ids, setField, v);
      await closeSet();
      show(done.before.length ? `${what} ${cleared ? 'cleared' : 'set'} on ${done.before.length} ${done.before.length === 1 ? 'plant' : 'plants'}.` : `${what} was already that.`, 8000, done.before.length ? { label: 'Undo', run: () => { void undoSet(setStore, done).then((n) => show(n ? 'Undone: each is as it was.' : 'Nothing to undo: they were changed since.')); } } : null);
    } catch (e) {
      show(`Not set: ${collection.lastWriteError ?? (e instanceof Error ? e.message : String(e))}.`);
    } finally { busy = false; }
  }
  /** Remove, with a count and a confirm (round 181; the review hand-off's 75.6): a first import gone wrong is mended at once. */
  let confirmRemove = $state(false);
  $effect(() => {
    if (!on) return;
    document.body.classList.add('grow-selecting');
    return () => document.body.classList.remove('grow-selecting');
  });
  /** The bar's height, for the toast to stand clear of it on a phone, as it does of the add form's pinned bar (round sixty-two; the accessibility review, 3). */
  let barEl = $state<HTMLElement | null>(null);
  /** Round 280: the toast placed for the bar where it is now, measured as the toast is raised. The observers below place it a
   * frame after a change, and only when the body's size changes: when an archived row left a short list the bar moved up
   * with no resize, and the toast was raised for its old place, over the Archive button focus had moved to (r62a 61-3,
   * WebKit on GitHub's runner, round 268 and round 280, passing on its retry). */
  let placeNow: (() => void) | null = null;
  function show(...a: Parameters<typeof toast.show>) { placeNow?.(); toast.show(...a); }
  $effect(() => {
    const el = barEl;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const root = document.documentElement;
    // Where the bar really is, not where a pinned bar would be: on a short list the sticky bar rests in the page under the
    // last row, and a toast placed for a bar at the foot sat over the Archive button focus had moved to. The toast goes
    // just above the bar's top; with the bar too near the top of the screen for that, under it, where it goes without one
    // (round sixty-two; the verification review's grower 3).
    let frame = 0;
    const place = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      root.style.setProperty('--sel-h', `${Math.round(r.height)}px`);
      const tab = document.getElementById('tabbar')?.getBoundingClientRect().height || 0;
      const lift = r.top >= 160 && r.top < innerHeight ? innerHeight - r.top + 8 : tab + 10;
      root.style.setProperty('--sel-lift', `${Math.round(lift)}px`);
    };
    placeNow = place;
    const soon = () => { if (!frame) frame = requestAnimationFrame(place); };
    const ro = new ResizeObserver(soon); // in the next frame, outside the observer's loop (the layout's bars say why)
    ro.observe(el);
    ro.observe(document.body); // rows archived or moved away move the bar without resizing it
    addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', soon);
    return () => { placeNow = null; ro.disconnect(); removeEventListener('scroll', soon); removeEventListener('resize', soon); if (frame) cancelAnimationFrame(frame); root.style.removeProperty('--sel-h'); root.style.removeProperty('--sel-lift'); };
  });
  /** Escape answers the open panel or question as Cancel or Keep does, focus back on the button that opened it (round sixty-two; the outside review's A40). */
  function onBarKey(e: KeyboardEvent) {
    if (e.key !== 'Escape') return;
    if (moving) { e.preventDefault(); void closeMove(); }
    else if (confirmArchive) { e.preventDefault(); void keep(); }
    else if (askClear) { e.preventDefault(); void keepValues(); }
    else if (setting) { e.preventDefault(); void closeSet(); }
    else if (recording) { e.preventDefault(); void closeRecord(); }
    else if (confirmRemove) { e.preventDefault(); void keepRemove(); }
  }
  // What is ticked is what is listed: a plant filtered out of view is not acted on unseen.
  const chosen = $derived(plants.filter((a) => picked.has(a.id)));
  const growing = $derived(chosen.filter((a) => a.status === 'growing'));
  /** The ticked plants that hold something in the field Set… is on: the ones Clear would empty, counted in its question (round 394). */
  const held = $derived(setting ? holding(setStore, chosen.map((a) => a.id), setField) : []);
  /** The places as the picker lists them: the tree depth-first, each by its full path, as the plant form's picker does. */
  const places = $derived.by(() => {
    const out: Array<{ id: string; label: string }> = [];
    const seen = new Set<string>();
    const walk = (parent: string | null) => {
      for (const l of collection.children(parent)) {
        if (seen.has(l.id)) continue;
        seen.add(l.id);
        out.push({ id: l.id, label: collection.locationName(l.id) || l.name });
        walk(l.id);
      }
    };
    walk(null);
    return out;
  });
  function toggle(id: string) {
    const n = new Set(picked);
    if (n.has(id)) n.delete(id); else n.add(id);
    picked = n;
  }
  const allOn = $derived(plants.length > 0 && plants.every((a) => picked.has(a.id)));
  function all() {
    picked = allOn ? new Set() : new Set(plants.map((a) => a.id));
  }
  /** The page's button that opened this, for the focus to go back to: the one by the sort, or the one at the foot (round 394). */
  function stop() {
    on = false; picked = new Set(); moving = false; confirmArchive = false;
    // The page's Select takes the place of Done selecting: focus goes to it, not to the page (round 183).
    void tick().then(() => document.getElementById(back)?.focus());
  }
  async function water() {
    if (busy) return;
    const today = localDate();
    const list = growing.filter((a) => collection.lastWatered(a.id) !== today); // one watering a day, as the single Water
    if (!list.length) { show(growing.length ? 'Already recorded as watered today.' : 'Nothing growing is ticked.'); return; }
    busy = true;
    try {
      const ids = await collection.addEventsIds(list.map((a) => ({ acc: a.id, d: today, t: 'water' as const })));
      const skipped = growing.length - list.length;
      show(`${ids.length} watered${skipped ? `; ${skipped} already were today` : ''}.`, 8000, { label: 'Undo', run: () => { void collection.removeEvents(ids).then(() => show(`Undone: ${ids.length} watering line${ids.length === 1 ? '' : 's'} removed.`)); } });
    } finally {
      busy = false;
    }
  }
  /** Move opens on the picker, with nothing chosen yet. */
  async function openMove() {
    if (busy) return;
    if (!chosen.length) { show('Nothing is ticked.'); return; }
    moveTo = ''; moveWhy = ''; moving = true;
    await focusNext('#sel-sheet button:not([aria-disabled="true"]), .sheetfoot a');
  }
  /**
   * Round 122 (MYPLANTS 29, screen 9): the move is a sheet of spaces, one tap each, in walking order. The space every ticked
   * plant is in now is shown and cannot be chosen; "No space" and "+ New space" close it.
   */
  const here = $derived.by(() => { const ks = new Set(chosen.map((a) => (a.locationId && collection.location(a.locationId) ? collection.placeOf(a.locationId) : null) ?? 'none')); return ks.size === 1 ? [...ks][0] : null; });
  async function moveOne(to: string) {
    if (busy || to === here) return;
    moveTo = to;
    await move();
  }
  async function closeMove() {
    moving = false; moveWhy = '';
    await focusNext('#sel-move');
  }
  async function move() {
    if (busy || !chosen.length) return;
    if (!moveTo) { moveWhy = 'Choose a space first, or "No space".'; await focusNext('#sel-sheet button'); return; }
    busy = true;
    try {
      const to = moveTo === 'none' ? null : moveTo;
      const { n, undo } = await collection.movePlantsUndoable(chosen.filter((a) => a.status !== 'dead').map((a) => a.id), to);
      // Focus to the button the panel gives way to before the toast is raised, so the toast's origin is that button and
      // Tab reaches its Undo (round sixty-one; the accessibility review, 2).
      await closeMove();
      show(n ? `${n} moved to ${to ? collection.locationName(to) : 'no space'}.` : 'Already there.', 8000, n ? { label: 'Undo', run: () => { void undo().then(() => show('Undone: back where they were.')); } } : null);
    } finally {
      busy = false;
    }
  }
  async function askRemove() {
    if (busy || !chosen.length) return;
    confirmRemove = true;
    await focusNext('#sel-remove-keep');
  }
  async function keepRemove() {
    confirmRemove = false;
    await focusNext('#sel-remove');
  }
  async function removeChosen() {
    if (busy) return;
    confirmRemove = false;
    const ids = chosen.map((a) => a.id);
    if (!ids.length) return;
    busy = true;
    try {
      const n = await collection.removeMany(ids);
      picked = new Set([...picked].filter((id) => !ids.includes(id)));
      await focusNext('#sel-water');
      show(`${n} removed. Each is under No longer held, Removed.`, 8000, { label: 'Undo', run: () => { void Promise.all(ids.map((id) => collection.restore('accession', id))).then(() => show('Undone: the plants are back.'), (e) => show(`Not undone: ${e instanceof Error ? e.message : String(e)}.`)); } });
    } catch (e) {
      show(`Not removed: ${collection.lastWriteError ?? (e instanceof Error ? e.message : String(e))}.`);
    } finally {
      busy = false;
    }
  }
  async function askArchive() {
    if (busy) return;
    if (!growing.length) { show('Nothing growing is ticked.'); return; }
    confirmArchive = true;
    await focusNext('#sel-archive-keep'); // the question's safe answer first: Enter twice does not archive
  }
  async function keep() {
    confirmArchive = false;
    await focusNext('#sel-archive');
  }
  async function archive() {
    if (busy) return;
    confirmArchive = false;
    const list = growing;
    if (!list.length) return;
    busy = true;
    try {
      // The status and its line on each plant, all in one commit: all are archived or none is.
      const done = await archivePlants(collection, list.map((a) => a.id), localDate());
      picked = new Set([...picked].filter((id) => !list.some((a) => a.id === id)));
      await focusNext('#sel-archive');
      show(`${list.length} archived, and logged.`, 8000, { label: 'Undo', run: () => { void unarchive(done); } });
    } finally {
      busy = false;
    }
  }
  /**
   * Archive's Undo (round sixty-one; the grower review, 8; the accessibility review, 9; review B3): the plants still
   * archived go back to growing and their own "Archived" lines go, in one commit (`undoArchive`; round sixty-two, A25). A
   * plant marked otherwise since is left as it is. A failure is said, and nothing was changed.
   */
  async function unarchive(done: Archived[]) {
    try {
      const { back, lines } = await undoArchive(collection, done);
      show(back ? `Undone: ${back} growing again, the archive line${lines === 1 ? '' : 's'} removed.` : 'Nothing to undo: they were marked otherwise since.');
    } catch (err) {
      show(`Not undone: ${err instanceof Error ? err.message : String(err)}. They are still archived.`);
    }
  }
  function labels() {
    if (!chosen.length) { show('Nothing is ticked.'); return; }
    void goto('/labels?acc=' + chosen.map((a) => a.id).join(','));
  }
</script>

<!-- "Select" itself is on My plants' list bar (round 183; the review hand-off's 76.12); the head is drawn while selecting. -->
{#if on}
<div class="selhead">
  <!-- The words say the state; aria-pressed as well read "Done selecting, toggle button, pressed" (round sixty-one; the accessibility review, 11). -->
  <button class="btn small" type="button" id="select-toggle" onclick={() => (on ? stop() : (on = true))}>{on ? 'Done selecting' : 'Select'}</button>
  {#if on}<button class="btn small" type="button" onclick={all}>{allOn ? 'Untick all' : `Tick all ${plants.length}`}</button><span class="muted small" aria-live="polite">{chosen.length} ticked</span>{/if}
</div>
{/if}

{#if on}
  <ul class="selrows" aria-label="Plants to select">
    {#each plants as a (a.id)}
      <li><label class="selrow"><input type="checkbox" checked={picked.has(a.id)} onchange={() => toggle(a.id)} /><span class="accno">{accNo(a)}</span> <PlantName plant={a} />{#if a.locationId}<span class="muted where">{' · '}{collection.locationName(a.locationId)}</span>{/if}{#if a.status !== 'growing'}<span class="pill">{a.status}</span>{/if}</label></li>
    {/each}
  </ul>
  <!-- A group, not a toolbar: a toolbar promises the arrow keys, and each button here is its own Tab stop (round sixty-one; the accessibility review, 11). -->
  <!-- data-cover: the bar floats above the tab bar, off the screen's edge, so the focus helper counts it by this mark; a
       tick box under it was reached by Tab and never seen (round sixty-two; the accessibility review, 1). -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div class="selbar" role="group" aria-label="For the ticked plants" data-cover="bottom" bind:this={barEl} onkeydown={onBarKey}>
    {#if moving}
      <div class="moveto" role="group" aria-labelledby="sel-sheet-h">
        <p class="movelab" id="sel-sheet-h">Move {chosen.length} {chosen.length === 1 ? 'plant' : 'plants'} to</p>
        <ul class="sheet" id="sel-sheet">
          {#each places as p (p.id)}
            <li><button type="button" aria-disabled={busy || p.id === here} onclick={() => moveOne(p.id)}><span class="nm">{p.label}</span><span class="small muted">{p.id === here ? 'where they are now' : `${collection.plantsAt(p.id, false).length} ${collection.plantsAt(p.id, false).length === 1 ? 'plant' : 'plants'}`}</span></button></li>
          {/each}
          <li><button type="button" aria-disabled={busy || here === 'none'} onclick={() => moveOne('none')}><span class="nm">No space</span>{#if here === 'none'}<span class="small muted">where they are now</span>{/if}</button></li>
        </ul>
        <p class="sheetfoot"><a href="/places#add">+ New space</a><button class="btn" type="button" onclick={closeMove}>Cancel</button></p>
        {#if moveWhy}<span class="small why" id="sel-move-why">{moveWhy}</span>{/if}
      </div>
    {:else if recording}
      <div class="moveto" role="group" aria-labelledby="sel-rec-h">
        <p class="movelab" id="sel-rec-h">Record on {chosen.length} {chosen.length === 1 ? 'plant' : 'plants'}</p>
        <label class="small">What <select id="sel-rec-kind" bind:value={recKind} onchange={() => (recWhy = '')}>{#each BULK_KINDS as k (k)}<option value={k}>{EVENT_LABEL[k]}</option>{/each}</select></label>
        <label class="small">Day <input id="sel-rec-date" type="date" bind:value={recDate} max={localDate()} oninput={() => (recWhy = '')} /></label>
        {#if recKind === 'treat'}<label class="small">Product <input id="sel-rec-used" type="text" maxlength="200" bind:value={recUsed} /></label>{/if}
        {#if recKind === 'repot'}
          <label class="small">Pot size ({lu}) <input id="sel-rec-pot" class="potn" type="number" step="any" min="0" inputmode="decimal" bind:value={recPot} placeholder={lu === 'in' ? 'e.g. 3.5' : 'e.g. 90'} oninput={() => (recWhy = '')} /></label>
          <label class="small own"><input id="sel-rec-same" type="checkbox" bind:checked={recSame} onchange={() => (recWhy = '')} /> Each keeps the medium it is in</label>
          {#if !recSame}<div class="recmed" id="sel-rec-med">{#await import('$lib/ui/grow/MediumFields.svelte') then M}<M.default bind:value={recMed} id="sel-med" potLabel="Pot, in words" />{:catch}<p class="small muted">The medium’s boxes could not be loaded just now.</p>{/await}</div>{/if}
        {/if}
        <label class="small">Note <input id="sel-rec-note" type="text" maxlength="2000" bind:value={recNote} oninput={() => (recWhy = '')} aria-describedby={recWhy ? 'sel-rec-why' : undefined} /></label>
        <button class="btn pri" type="button" id="sel-rec-yes" onclick={recordChosen} aria-disabled={busy}>Record</button><button class="btn" type="button" onclick={closeRecord}>Cancel</button>
        {#if recWhy}<span class="small why" id="sel-rec-why" role="alert">{recWhy}</span>{/if}
      </div>
    {:else if setting && askClear}
      <span id="sel-clear-ask">Clear {inSentence} {setField === 'sourceFrom' || setField === 'provenance' ? 'of' : 'on'} {held.length} {held.length === 1 ? 'plant' : 'plants'}?</span><button class="btn danger" type="button" id="sel-clear-yes" onclick={() => write(held, clearedOf(setField))} aria-disabled={busy}>Yes, clear</button><button class="btn" type="button" id="sel-clear-keep" onclick={keepValues}>Keep</button>
    {:else if setting}
      <div class="moveto" role="group" aria-labelledby="sel-set-h">
        <p class="movelab" id="sel-set-h">Set on {chosen.length} {chosen.length === 1 ? 'plant' : 'plants'}</p>
        <label class="small">Field <select id="sel-set-field" bind:value={setField} onchange={() => { setValue = ''; setWhy = ''; }}>{#each setFields as f (f.key)}<option value={f.key}>{f.name}</option>{/each}</select></label>
        {#if setField === 'provenance'}<label class="small">To <select id="sel-set-value" bind:value={setValue} onchange={() => (setWhy = '')}><option value="">Choose…</option>{#each PROVENANCES.filter((p) => p !== 'unknown') as p (p)}<option value={p}>{PROV_LABEL[p]}</option>{/each}</select></label>
        {:else}<label class="small">To <input id="sel-set-value" type="text" maxlength={OWN_VALUE_MAX} bind:value={setValue} oninput={() => (setWhy = '')} /></label>{/if}
        <button class="btn pri" type="button" id="sel-set-yes" onclick={setChosen} aria-disabled={busy}>Set</button><button class="btn" type="button" id="sel-clear" onclick={askToClear} aria-disabled={busy}>Clear…</button><button class="btn" type="button" onclick={closeSet}>Cancel</button>
        {#if setWhy}<span class="small why" id="sel-set-why" role="alert">{setWhy}</span>{/if}
      </div>
    {:else if confirmRemove}
      <span>Remove {chosen.length} {chosen.length === 1 ? 'plant' : 'plants'}? {chosen.length === 1 ? 'It goes' : 'They go'} to No longer held, Removed, and can be brought back from there.</span><button class="btn danger" type="button" id="sel-remove-yes" onclick={removeChosen} aria-disabled={busy}>Yes, remove {chosen.length}</button><button class="btn" type="button" id="sel-remove-keep" onclick={keepRemove}>Keep</button>
    {:else if confirmArchive}
      <span>Archive {growing.length}? They leave the growing list and can be marked growing again.</span><button class="btn" type="button" id="sel-archive-yes" onclick={archive} aria-disabled={busy}>Yes, archive</button><button class="btn" type="button" id="sel-archive-keep" onclick={keep}>Keep</button>
    {:else}
      <button class="btn pri water" type="button" id="sel-water" onclick={water} aria-disabled={busy || !growing.length}>Water</button>
      <button class="btn" type="button" id="sel-move" onclick={openMove} aria-disabled={busy || !chosen.length}>Move to a space</button>
      <button class="btn" type="button" id="sel-record" onclick={openRecord} aria-disabled={busy || !chosen.length}>Record…</button>
      <button class="btn" type="button" id="sel-set" onclick={openSet} aria-disabled={busy || !chosen.length}>Set…</button>
      <button class="btn" type="button" id="sel-labels" onclick={labels} aria-disabled={!chosen.length}>Print labels</button>
      <button class="btn" type="button" id="sel-archive" onclick={askArchive} aria-disabled={busy || !growing.length}>Archive</button>
      <button class="btn" type="button" id="sel-remove" onclick={askRemove} aria-disabled={busy || !chosen.length}>Remove{chosen.length ? ` ${chosen.length}` : ''}</button>
    {/if}
  </div>
{/if}

<style>
  .selhead { display: flex; align-items: center; gap: 8px; margin: 0 0 8px; flex-wrap: wrap; }
  .selhead .btn { min-height: var(--tap); }
  .selrows { list-style: none; margin: 0 0 12px; padding: 0; background: var(--card); border-radius: var(--r); box-shadow: var(--sh); }
  .selrows li + li { border-top: 1px solid var(--rule); }
  .selrow { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px 12px; min-height: var(--tap); cursor: pointer; }
  .selrow input { width: 22px; height: 22px; margin: 0; accent-color: var(--accent); flex: none; }
  .where { font-size: var(--fs-md); }
  /* Above the tab bar by its measured height, which the layout sets (round sixty-one; the accessibility review, 8). */
  /* At the window's foot on a desktop, where there is no tab bar: it floated 72 px up with rows showing under it (round sixty-two; the accessibility review, 8). */
  .selbar { position: sticky; bottom: calc(env(safe-area-inset-bottom, 0px) + 8px); z-index: 5; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 10px 12px; background: var(--card); border: 1px solid var(--rule); border-radius: var(--r); box-shadow: var(--sh); }
  .selbar .btn { min-height: var(--tap); }
  .moveto { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; width: 100%; min-width: 0; }
  /* The picker shrinks to the bar and its options' words wrap no further than the screen: at 320 px with 200% text it was
     440 px wide and the page scrolled sideways (round sixty-one; the accessibility review, 7). */
  .movelab { font-weight: 600; margin: 0; width: 100%; }
  .why { flex-basis: 100%; color: var(--bad); }
  .potn { width: 7em; }
  .own { display: inline-flex; align-items: center; gap: 8px; min-height: var(--tap); }
  .own input { margin: 0; accent-color: var(--accent); }
  /* The mix's boxes scroll inside the bar, as Move's spaces do, so Record stays on the screen (round 457). */
  .recmed { width: 100%; max-height: min(45vh, 420px); overflow-y: auto; padding: 4px 2px; }
  .selbar [aria-disabled='true'] { opacity: 0.55; cursor: default; }
  @media (max-width: 700px) { .selbar { bottom: calc(env(safe-area-inset-bottom, 0px) + var(--tab-h, 57px) + 8px); } }
  /* A short screen (a phone on its side, 400% zoom): the bar takes its place in the page instead of 110 of 256 px over the
     list, as the tool row does (round sixty-one; the accessibility review, 8). In em, which a media query reads at the
     browser's own text size: 480 px at 100% text, 960 px at 200%, where the bars covered 682 of 700 px (round sixty-two;
     the accessibility review, 1). */
  @media (max-height: 30em) { .selbar { position: static; } }
  .muted { color: var(--ink3); }
  .small { font-size: var(--fs-md); }
  /* The plain rows give way to the tick rows while selecting. */
  :global(body.grow-selecting #main .rows), :global(body.grow-selecting #main .rowhead), :global(body.grow-selecting #main .more) { display: none; }
  /* And the photographs and the table, which stood under them as a second whole list (round 426). */
  :global(body.grow-selecting #main .pgrid), :global(body.grow-selecting #main .scroll-x:has(> .ptable)), :global(body.grow-selecting #main .tablecols), :global(body.grow-selecting #main .tablecsv) { display: none; }
  /* Round eighty-seven, stage-3 integration (DESIGN-87: data looks like data, no chips): a number as plain figures. */
  .accno { background: none; padding: 0; border-radius: 0; font-variant-numeric: tabular-nums lining-nums; }
  .sheet { list-style: none; margin: 6px 0; padding: 0; max-height: min(50vh, 420px); overflow-y: auto; width: 100%; }
  .sheet button { display: grid; width: 100%; min-height: 48px; padding: 6px 4px; border: 0; border-bottom: 1px solid var(--rule2); background: none; color: var(--ink); font: inherit; text-align: start; cursor: pointer; }
  .sheet button:hover { background: var(--sunk); }
  .sheet button[aria-disabled='true'] { color: var(--ink3); cursor: default; }
  .sheet .nm { font-weight: 600; }
  .sheetfoot { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin: 4px 0 0; width: 100%; }
</style>
