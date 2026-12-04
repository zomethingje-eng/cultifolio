<script lang="ts">
  import CollectionSwitch from '$lib/ui/grow/CollectionSwitch.svelte';
  import { plural } from '$core/words';
  import { onMount } from 'svelte';
  import { replaceState, beforeNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import { focusNext } from '$lib/ui/focus';
  import PageHead from '$lib/ui/PageHead.svelte';
  import { collection } from '$lib/db/collection.svelte';
  import Opening from '$lib/db/Opening.svelte';
  import { LOCATION_KINDS, accNo, type LocationKind, type Location, type Accession } from '$lib/db/types';
  import { plantHref } from '$lib/db/links';
  import { plantLabel } from '$lib/ui/plant-label';
  import { toast } from '$lib/ui/toast.svelte';
  // An empty My spaces offers the example collection under its own empty state; nothing opens it by itself (round seventy-four).
  import ExampleOffer from '$lib/ui/grow/ExampleOffer.svelte';
  // In the example a new space is the grower's own: "New space" leads out of it first, and a form opened there says
  // where the space would go (round sixty-seven; triage-66 V1).
  import ExampleAddLine from '$lib/ui/grow/ExampleAddLine.svelte';
  import { addLeavesExample } from '$lib/ui/grow/example.svelte';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import { takeDraft, withoutKept, ownPlaceNamed, str, oneOf, type Draft } from '$lib/ui/grow/keep-draft';
  import PhotoImg from '$lib/ui/PhotoImg.svelte';
  import { reorder, sortWrites } from '$core/walk-order';
  onMount(() => collection.load());
  let adding = $state(false);
  // The top bar's "+" on this section lands on /places#add: the form opens with its first field focused, and the hash is
  // taken off the address at once, so a second tap is a change again and opens it again; the tap itself is heard too,
  // for a browser that does not report a hash it already has (round fifty-eight; round fifty-nine: it worked once).
  onMount(() => {
    const open = () => {
      adding = true;
      void focusNext('#loc-name');
      if (location.hash === '#add') setTimeout(() => { try { replaceState(location.pathname + location.search, page.state); } catch { /* the router not up yet: the hash stays, harmlessly (round sixty-three) */ } }, 0);
    };
    const onHash = () => { if (location.hash === '#add') open(); };
    // The form carried from the example by "Keep it as my own": the name, the kind and the place it goes inside, read once
    // from the tab's storage, never the address (round sixty-nine; triage-68 X3; R46-5).
    const kept = takeDraft('place', page.url);
    if (kept) void collection.load().then(() => applyDraft(kept));
    const onTap = (e: MouseEvent) => {
      if (PAGE_IN_DEMO) return; // in the example the "+" leads out of it first (`addLeavesExample`), and opens nothing here
      const a = (e.target as Element | null)?.closest?.('a[href="/places#add"]');
      if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      open();
    };
    onHash();
    window.addEventListener('hashchange', onHash);
    // In the capture phase, ahead of the router's own link handling, which took the second tap as a hash it already had.
    window.addEventListener('click', onTap, true);
    return () => { window.removeEventListener('hashchange', onHash); window.removeEventListener('click', onTap, true); };
  });
  let name = $state('');
  let kind = $state<LocationKind | ''>(''); // chosen, never defaulted: a bench filed as a room says "whole room" on every watering line (round twenty-six, 16)
  let kindMsg = $state('');
  let parent = $state<string | null>(null);
  /**
   * A place half typed is not lost without a word (round sixty-nine; triage-68 X2; R46-19): the form had no guard, and a
   * tab move, a reload or another tab's Leave took the name. Set aside while "Keep it as my own" leaves (`leavingWith`).
   */
  let leavingWith = $state(false);
  const dirty = () => adding && !leavingWith && !!(name.trim() || kind);
  beforeNavigate((nav) => {
    if (!dirty() || nav.type === 'leave' || nav.willUnload) return;
    if (!confirm('Leave this page? The space you were adding will be lost.')) nav.cancel();
  });
  function guardUnload(e: BeforeUnloadEvent) {
    if (dirty()) e.preventDefault();
  }
  /** The form as it stands, for "Keep it as my own": the place it goes inside is carried by its name. */
  function draftOf(): Omit<Draft, 'form'> {
    const inside = parent ? collection.location(parent) : undefined;
    return { place: inside ? { name: inside.name, kind: inside.type ?? null } : null, fields: { name, kind } };
  }
  function applyDraft(d: Draft) {
    name = str(d.fields.name, name);
    kind = oneOf<string>(d.fields.kind, LOCATION_KINDS.map((k) => k.k), '') as LocationKind | '';
    parent = ownPlaceNamed(d.place, collection.locations);
    adding = true;
    setTimeout(() => { try { const u = withoutKept(location.href); replaceState(u.pathname + u.search + u.hash, page.state); } catch { /* the router not up yet */ } }, 0);
  }

  type Row = { loc: Location; depth: number; n: number; deepN: number };
  const rows = $derived.by(() => {
    const out: Row[] = [];
    const walk = (p: string | null, depth: number) => {
      for (const l of collection.children(p)) {
        out.push({ loc: l, depth, n: collection.plantsAt(l.id, false).length, deepN: collection.plantsAt(l.id, true).length });
        walk(l.id, depth + 1);
      }
    };
    walk(null, 0);
    return out;
  });
  const unplacedList = $derived(collection.accessions.filter((a) => a.status === 'growing' && !collection.placeOf(a.locationId)));
  const unplaced = $derived(unplacedList.length);
  /**
   * The plants with no place, each with a place to pick: "1 growing plant has no place" said so and offered nothing
   * (round sixty; the grower review, 17). A pick is one move with its line and an Undo, as the plant page's Move is.
   */
  let placing = $state(false);
  async function placeIt(a: Accession, to: string) {
    if (!to) return;
    const { undo } = await collection.movePlantsUndoable([a.id], to);
    toast.show(`${accNo(a)} moved to ${collection.locationName(to)}.`, 8000, { label: 'Undo', run: () => { void undo(); } });
  }
  const kindLabel = (k?: LocationKind | null) => LOCATION_KINDS.find((x) => x.k === k)?.label ?? '';
  /** Round 122 (MYPLANTS 29): three of a space's own plants' photographs, and what is to look at there, in words. */
  const covers = (id: string) => collection.plantsAt(id, false).map((a) => collection.cover(a.id)).filter((c): c is NonNullable<typeof c> => !!c).slice(0, 3);
  const lookN = (id: string) => collection.plantsAt(id, false).filter((a) => a.status === 'growing' && collection.isDue(a)).length;
  /**
   * The walking order (round 122): a handle on each space moves it among its siblings, by dragging or by the arrow keys,
   * and writes each sibling's `sort` (1, 2, 3 …) where it changed. Today, the chips and the pickers follow it.
   */
  const sibsOf = (l: Location) => collection.children(l.parentId && collection.location(l.parentId) ? l.parentId : null);
  let moving = $state(false);
  async function moveTo(l: Location, to: number) {
    const sibs = sibsOf(l);
    const from = sibs.findIndex((x) => x.id === l.id);
    if (from < 0 || to === from || to < 0 || to >= sibs.length || moving) return;
    moving = true;
    try {
      for (const w of sortWrites(reorder(sibs, from, to))) await collection.put('location', w.id, { sort: w.sort });
      say = `${l.name}: ${to + 1} of ${sibs.length} in walking order.`;
    } catch { say = `Not saved: ${(collection.lastWriteError ?? 'the browser refused the write').replace(/\.$/, '')}.`; }
    finally { moving = false; }
    setTimeout(() => document.getElementById(`h-${l.id}`)?.focus(), 0);
  }
  let say = $state('');
  function onKey(e: KeyboardEvent, l: Location) {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const i = sibsOf(l).findIndex((x) => x.id === l.id);
    void moveTo(l, i + (e.key === 'ArrowUp' ? -1 : 1));
  }
  /** Dragging by the handle: the sibling row the pointer is over when it lets go is where the space goes. */
  let dragging = $state<string | null>(null);
  let dropAt = $state<number | null>(null);
  function onDown(e: PointerEvent, l: Location) {
    if (e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragging = l.id;
    dropAt = sibsOf(l).findIndex((x) => x.id === l.id);
  }
  function onMove(e: PointerEvent, l: Location) {
    if (dragging !== l.id) return;
    const sibs = sibsOf(l);
    let at = 0;
    for (const [i, x] of sibs.entries()) { const r = document.getElementById(`row-${x.id}`)?.getBoundingClientRect(); if (r && e.clientY > r.top + r.height / 2) at = i; }
    dropAt = at;
  }
  function onUp(l: Location) {
    if (dragging !== l.id) return;
    const to = dropAt;
    dragging = null; dropAt = null;
    if (to != null) void moveTo(l, to);
  }

  /** The place just added, said under the form while it stays open for the next. */
  let addedMsg = $state('');
  /**
   * Add closes the form, and the parent and the kind are chosen afresh for the next place, so the last one's never files
   * the next inside it (round twenty-two, 3). "Add another" keeps the form open with the parent and the kind kept, for
   * eight benches in one greenhouse: six places took 36 taps (round sixty; the grower review, 14).
   */
  async function add(another = false) {
    if (!name.trim()) return;
    kindMsg = kind ? '' : 'Say what kind of space it is.';
    if (!kind) { document.getElementById('loc-kind')?.focus(); return; }
    const added = name.trim();
    try {
      await collection.addLocation({ name: added, type: kind, parentId: parent });
    } catch (e) {
      // Refused (a full device; the example closed in another tab): said under the form, and what was typed stays (round sixty-seven; triage-66 V3).
      addedMsg = `${added} was not added: ${(collection.lastWriteError ?? (e instanceof Error ? e.message : String(e))).replace(/\.$/, '')}.`;
      return;
    }
    name = '';
    if (another) {
      addedMsg = `${added} added${parent ? ` inside ${collection.locationName(parent)}` : ''}. Name the next.`;
      void focusNext('#loc-name');
      return;
    }
    addedMsg = ''; parent = null; kind = ''; adding = false;
  }
</script>

<svelte:head><title>Spaces · Cultifolio</title></svelte:head>
<svelte:window onbeforeunload={guardUnload} />

<PageHead compact title="Spaces" sub="Where your plants live: a greenhouse, a bench, a shelf or a windowsill; conditions set on a space apply to everything inside it." count="{rows.length} space{rows.length === 1 ? '' : 's'}{unplaced ? ` · ${unplaced} with no space` : ''}">
  <button class="btn pri" onclick={(e) => { if (!addLeavesExample(e, '/places#add')) adding = !adding; }}>New space</button>
</PageHead>
<CollectionSwitch /><!-- round 121 (MYPLANTS 29): one home, Plants, Spaces, Batches -->


{#if adding}
  <ExampleAddLine what="place" draft={draftOf} hold={(on) => (leavingWith = on)} />
  <form class="cult form" onsubmit={(e) => { e.preventDefault(); add((e.submitter as HTMLElement | null)?.id === 'loc-another'); }}>
    <!-- Each field with a visible name over it: a placeholder was the name's only one, and the place above had none (round fifty-eight; the accessibility review). -->
    <label class="fl"><span class="eyebrow">Name of the new space</span><input id="loc-name" type="text" placeholder="e.g. Greenhouse, Bench 1" bind:value={name} /></label>
    <label class="fl"><span class="eyebrow">Kind of space</span><select id="loc-kind" bind:value={kind} aria-invalid={!!kindMsg} aria-describedby={kindMsg ? 'loc-kind-bad' : undefined} onchange={() => (kindMsg = '')}><option value="" disabled>Choose…</option>{#each LOCATION_KINDS as k}<option value={k.k}>{k.label}</option>{/each}</select></label>
    <label class="fl"><span class="eyebrow">Inside which space</span><select id="loc-parent" bind:value={parent}>
      <option value={null}>Top level</option>
      {#each rows as r}<option value={r.loc.id}>{collection.locationName(r.loc.id) || r.loc.name}</option>{/each}<!-- the full path, as the place picker says it (round fifty-eight; the grower review) -->
    </select></label>
    <span class="addbtns"><button class="btn pri" type="submit" id="loc-add" disabled={!name.trim()}>Add</button><button class="btn" type="submit" id="loc-another" disabled={!name.trim()} title="Add this space and keep the form open for the next, inside the same space and of the same kind">Add another</button></span>
    {#if kindMsg}<span class="bad small full" id="loc-kind-bad">{kindMsg}</span>{/if}
    <p class="small full muted" id="loc-inherits">It takes the temperature, watering and dry months of the space it is inside until you give it its own.</p>
    <p class="small full addedmsg" role="status" id="loc-added">{addedMsg}</p>
  </form>
{/if}

{#if !collection.ready}
  <Opening />
{:else}
  {#if !rows.length}
    <ExampleOffer><div class="emptybox"><h2 class="q" style="font-size: var(--fs-2xl)">No spaces yet</h2><p class="muted">Start with the room or greenhouse, then the shelves or benches inside it.</p></div></ExampleOffer>
  {:else}
    <p class="small muted" id="walk-say" role="status">{say || 'In your walking order. Move a space by its handle: Today and the plant list follow.'}</p>
    <div class="tree">
      {#each rows as r (r.loc.id)}
        <!-- Two lines, the name and then its kind and count: three columns on one line squeezed the name on a phone (round fifty-eight; the grower review). -->
        <div class="rowwrap" id="row-{r.loc.id}" style="--d:{r.depth}" class:dragging={dragging === r.loc.id}>
        <button type="button" class="handle" id="h-{r.loc.id}" aria-label="Walking order of {r.loc.name}: up and down arrows move it" aria-describedby="walk-say" onkeydown={(e) => onKey(e, r.loc)} onpointerdown={(e) => onDown(e, r.loc)} onpointermove={(e) => onMove(e, r.loc)} onpointerup={() => onUp(r.loc)} onpointercancel={() => { dragging = null; dropAt = null; }}><svg viewBox="0 0 12 18" width="10" height="16" aria-hidden="true"><g fill="currentColor"><circle cx="3" cy="3" r="1.4" /><circle cx="9" cy="3" r="1.4" /><circle cx="3" cy="9" r="1.4" /><circle cx="9" cy="9" r="1.4" /><circle cx="3" cy="15" r="1.4" /><circle cx="9" cy="15" r="1.4" /></g></svg></button>
        <a class="row card" href="/places/{r.loc.id}">
          {#if covers(r.loc.id).length}<span class="thumbs" aria-hidden="true">{#each covers(r.loc.id) as c (c.id)}<span class="th"><PhotoImg id={c.id} alt="" loading="lazy" /></span>{/each}</span>{/if}
          <span class="name">{r.loc.name}{#if collection.needsHome(r.loc.id)}{' '}<span class="faint">· needs a home: two devices moved spaces into each other; move this one where it belongs</span>{/if}</span>
          <!-- The separator is a box with its own margins, not spaces at a span's edge, which the row's layout dropped ("Greenhouse·0 plants"); the comma is for a screen reader (round fifty-nine). -->
          <span class="line2"><span class="sr">{', '}</span>{#if kindLabel(r.loc.type)}<span class="faint kind">{kindLabel(r.loc.type)}</span><span class="faint dot" aria-hidden="true">·</span><span class="sr">{', '}</span>{/if}<span class="n">{plural(r.deepN, 'plant')}{r.deepN !== r.n ? ` (${r.n} here)` : ''}</span></span>
          {#if lookN(r.loc.id)}<span class="spacestate">{lookN(r.loc.id)} to look at</span>{/if}
        </a>
        </div>
      {/each}
    </div>
  {/if}
  {#if unplaced}
    <p class="faint small" id="unplaced">{plural(unplaced, 'growing plant')} {unplaced === 1 ? 'has' : 'have'} no space.{#if rows.length}{' '}<button class="linkish" type="button" aria-expanded={placing} aria-controls="unplaced-list" onclick={() => (placing = !placing)}>{placing ? 'Close' : unplaced === 1 ? 'Give it one' : 'Give them one'}</button>{/if}</p>
    {#if placing && rows.length}
      <ul class="cult unplacedlist" id="unplaced-list">
        {#each unplacedList as a (a.id)}
          <li><a href={plantHref(a)}><span class="mono">{accNo(a)}</span> <i>{plantLabel(a)}</i></a><label><span class="sr">Space for {accNo(a)}</span><select onchange={(e) => placeIt(a, e.currentTarget.value)}><option value="" selected>Choose a space…</option>{#each rows as r (r.loc.id)}<option value={r.loc.id}>{collection.locationName(r.loc.id) || r.loc.name}</option>{/each}</select></label></li>
        {/each}
      </ul>
    {/if}
  {/if}
{/if}

<style>
  .form { display: grid; grid-template-columns: 2fr 1fr 1fr auto; gap: 8px; padding: 12px 15px; margin: 12px 0 16px; align-items: end; }
  .addbtns { display: flex; gap: 8px; flex-wrap: wrap; }
  .addedmsg { margin: 0; color: var(--accent); }
  .addedmsg:empty { display: none; }
  .fl { display: grid; gap: 3px; min-width: 0; } /* a field with its small name over it (round fifty-eight; the accessibility review) */
  .full { grid-column: 1 / -1; }
  .form input, .form select { font: inherit; font-size: var(--fs-md); padding: 8px 11px; min-height: var(--tap); border: 1px solid var(--field-edge); border-radius: var(--r); background: var(--card); color: var(--ink); }
  .tree { display: grid; gap: 0.35rem; margin-top: 0.8rem; }
  /* Two lines of about 56px; a long name wraps between words, never inside one (round fifty-eight; the grower review). */
  .rowwrap { display: grid; grid-template-columns: var(--tap) minmax(0, 1fr); align-items: stretch; padding-left: calc(min(var(--d), 4) * 1.4rem); }
  .rowwrap.dragging .row { outline: 2px solid var(--accent); }
  .handle { display: grid; place-items: center; border: 0; background: none; color: var(--ink3); cursor: grab; touch-action: none; }
  .handle:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
  .row { display: grid; grid-template-columns: minmax(0, 1fr); grid-auto-flow: row; gap: 2px; align-content: center; padding: 0.45rem 0.9rem; color: inherit; min-height: 56px; position: relative; }
  .row:has(.thumbs) { grid-template-columns: auto minmax(0, 1fr); column-gap: 10px; }
  .row:has(.thumbs) .thumbs { grid-row: 1 / span 2; }
  .thumbs { display: flex; align-self: center; }
  .thumbs .th { width: 30px; height: 30px; border-radius: var(--r-sm); overflow: hidden; border: 2px solid var(--bg); margin-left: -8px; background: var(--sunk); }
  .thumbs .th:first-child { margin-left: 0; }
  .thumbs .th :global(img) { width: 100%; height: 100%; object-fit: cover; }
  .spacestate { font-size: var(--fs-sm); color: #9a5b12; font-weight: 600; }
  .line2 { display: flex; flex-wrap: wrap; align-items: baseline; line-height: 1.3; }
  .line2 .dot { margin: 0 0.45em; }
  .line2 .n { font-family: var(--ui); font-size: 13px; font-variant-numeric: tabular-nums; } /* words, not an identifier: no mono (round 183; 76.20) */
  .row:hover { text-decoration: none; box-shadow: var(--sh2); color: inherit; }
  .name { font-weight: 600; overflow-wrap: break-word; word-break: normal; line-height: 1.3; }
  .kind { font-size: var(--fs-md); }
  .n { font-size: var(--fs-md); color: var(--ink2); }
  .small { font-size: var(--fs-md); }
  .linkish { background: none; border: 0; padding: 0 2px; min-height: var(--tap); font: inherit; color: var(--accent); text-decoration: underline; cursor: pointer; }
  .unplacedlist { list-style: none; margin: 6px 0 0; padding: 8px 14px; display: grid; gap: 6px; }
  .unplacedlist li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; min-height: var(--tap); }
  .unplacedlist a { min-width: 0; overflow-wrap: break-word; }
  .unplacedlist select { font: inherit; font-size: var(--fs-md); min-height: var(--tap); padding: 6px 10px; border: 1px solid var(--field-edge); border-radius: var(--r); background: var(--card); color: var(--ink); max-width: 100%; }
  @media (max-width: 560px) { .form { grid-template-columns: 1fr 1fr; } .form .fl:first-child, .addbtns { grid-column: 1 / -1; } }
  @media (max-width: 520px) { .form { grid-template-columns: minmax(0, 1fr); } } /* one column on a phone, as the add-plant form (round sixty; the grower review, 13) */
</style>
