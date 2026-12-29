<script lang="ts">
  import { keepFieldsClearOf } from '$lib/ui/clear-of-bar';
  import MediumFields from '$lib/ui/grow/MediumFields.svelte';
  import { emptyMedium, toFlat, fromFlat, isSet as mediumSet, problem as mediumProblem, mediumLine, type Medium, type MediumFlat } from '$core/medium';
  import { readSetting, writeSetting } from '$lib/ui/stored';
  import { batchHref } from '$lib/db/links';
  import { units } from '$lib/ui/units.svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import { localDate } from '$core/dates';
  import { temp, tempUnit, cToF, bottomHeat as heatCheck, numberOrNull } from '$core/units';
  import { goto, beforeNavigate, replaceState } from '$app/navigation';
  import { accNo, sowNo } from '$lib/db/types';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import { collection } from '$lib/db/open';
  import { today as day } from '$lib/ui/day.svelte';
  import SpeciesPicker from '$lib/ui/SpeciesPicker.svelte';
  import { settlePlaces } from '$lib/ui/places-pending';
  import LocationPicker from '$lib/ui/LocationPicker.svelte';
  import { parseName, slugify, type NameKind, speciesSlug, speciesOf, speciesName } from '$core/names';
  import { sheetForName } from '$lib/ui/index.svelte';
  import { isSporePlant } from '$core/spore-plant';
  import { PROP_METHODS, inPots, kindOf, type Accession, type PropMethod, type Provenance } from '$lib/db/types';
  import ExampleAddLine from '$lib/ui/grow/ExampleAddLine.svelte';
  import { CLOSED_WORDS } from '$lib/db/demo';
  // Round eighty-seven, F4: a seed batch sown from a cross of the grower's own, and a graft batch's stock.
  import PlantChoice from '$lib/ui/grow/PlantChoice.svelte';
  import PlantRef from '$lib/ui/grow/PlantRef.svelte';
  import { crossOf, linkId } from '$lib/db/lineage';
  import { takeDraft, withoutKept, ownPlaceNamed, carriedPlace, startPlace as startFrom, str, num, bool, oneOf, type Draft, type StartPlace } from '$lib/ui/grow/keep-draft';

  let name = $state('');
  let taxonKey = $state<number | null>(null);
  let cultivar = $state<string | null>(null);
  let kind = $state<NameKind>('species');
  let parentage = $state<string | null>(null);
  let method = $state<PropMethod>('seed');
  let parentAcc = $state<string | null>(null);
  /** The cross the seed came from (a pollinate line's id), for a seed batch; the stock's plant, for a graft batch (round eighty-seven, F4). */
  let cross = $state<string | null>(null);
  let stockAcc = $state<string | null>(null);
  const crosses = $derived(collection.ready ? collection.allCrosses() : []);
  const crossNow = $derived(cross ? crossOf(collection.event(cross)) : null);
  const crossLabel = (c: { seed: string; pollen: string; d: string | null }) => { const s = collection.anyAccession(c.seed), p = collection.anyAccession(c.pollen); return `${s ? accNo(s) : 'a plant not here'} × ${p ? accNo(p) : 'a plant not here'}${c.d ? `, ${c.d}` : ''}`; };
  /**
   * Choosing a cross takes the seed parent's name, as choosing a parent plant takes its name: the batch is filed under the
   * reference's species name, and the cross is said beside it, never written in its place (the plant's parentage is the
   * grower's to state). The seed's source says the cross, and the seed is from cultivated plants.
   */
  function takeCross() {
    const c = cross ? crossOf(collection.event(cross)) : null;
    if (!c) return;
    const sp = collection.anyAccession(c.seed);
    if (sp) { name = sp.taxonName; taxonKey = sp.taxonKey ?? null; cultivar = null; kind = kindOf(sp) === 'hybrid' ? 'hybrid' : 'species'; parentage = kindOf(sp) === 'hybrid' ? (sp.parentage ?? null) : null; nameArmed = true; }
    if (!sourceFrom.trim()) sourceFrom = `own cross ${crossLabel(c)}`;
    if (provenance === 'unknown') provenance = 'fn';
  }
  let sown = $state(day.current); // follows the calendar while the form is open (round twenty-five, 4)
  let sownDefault = day.current;
  $effect(() => { const t = day.current; if (t !== sownDefault) { if (sown === sownDefault) sown = t; sownDefault = t; } });
  // Never guessed: a count the grower did not give would become the denominator of every germination figure.
  let count = $state<number | null>(null);
  let countMissing = $state(false);
  let dateMsg = $state('');
  let heatMsg = $state('');
  let sourceFrom = $state('');
  let sourceRef = $state('');
  let fieldNumber = $state('');
  let provenance = $state<Provenance>('unknown');
  let medium = $state('');
  /** Round 138 (GROWERS 32 a): the medium as a group beside the words; its pot is the container. */
  let medGroup = $state<Medium>(emptyMedium());
  let medGroupOpen = $state(false);
  let container = $state('');
  let treatment = $state('');
  let bottomHeat = $state<string | number | null>(''); // Svelte binds a cleared number input to null
  let covered = $state(false);
  let locationId = $state<string | null>(null);
  /** The place the form filled from the last one used, said under the field (round fifty-eight; the grower review). */
  let lastUsedLoc = $state<string | null>(null);
  let notes = $state('');
  let busy = $state(false);
  let saved = $state(false);
  /** The new place named in the picker and not yet added counts as typed (round sixty-nine; triage-68 X2). */
  let placeTyped = $state<{ name: string; kind: string; inside: { name: string; kind: string | null } | null } | null>(null);
  /** A place carried from the example that the grower does not have: the picker opens "New…" with it (triage-68 X3). */
  let startPlace = $state<StartPlace | null>(null);
  /**
   * What the address filled in, and what the form chose by itself: no more than that is nothing typed, and leaving asks
   * nothing (round 436; from a species page, Back asked "What you typed here will be lost"). Anything else asks.
   */
  let came = $state({ name: '', parentAcc: null as string | null, cross: null as string | null, locationId: null as string | null, sourceFrom: '', provenance: 'unknown' });
  const cameWith = (n: string) => { came = { name: n.trim(), parentAcc, cross, locationId, sourceFrom: sourceFrom.trim(), provenance }; };
  const formDirty = () => !saved && !busy && !!((name.trim() && name.trim() !== came.name) || numberOrNull(count) != null || (sourceFrom.trim() && sourceFrom.trim() !== came.sourceFrom) || [sourceRef, fieldNumber, medium, container, treatment, notes].some((x) => x.trim()) || numberOrNull(bottomHeat) != null || covered || mediumSet(medGroup) || provenance !== came.provenance || sown !== sownDefault || methodPicked || parentAcc !== came.parentAcc || cross !== came.cross || !!stockAcc || locationId !== came.locationId || placeTyped);
  // A half-done form is not lost to a tab-bar tap or a reload without asking (round fifty-two, 4; the Add form has had this since round forty-nine).
  beforeNavigate((nav) => {
    if (!formDirty() || nav.type === 'leave' || nav.willUnload) return;
    if (!confirm('Leave this page? What you typed here will be lost.')) nav.cancel();
  });
  function guardUnload(e: BeforeUnloadEvent) {
    if (formDirty()) e.preventDefault();
  }
  // The action bar is pinned on a phone, as on the Add form; the toast sits above it, not on it (round fifty-eight; the grower review).
  let actsEl = $state<HTMLElement | null>(null);
  $effect(() => {
    document.body.classList.add('stickyacts');
    const clear = actsEl ? keepFieldsClearOf(actsEl) : () => {}; // no field under the pinned bar (round eighty-two; the independent review's 25)
    return () => { clear(); document.body.classList.remove('stickyacts'); };
  });


  const m = $derived(PROP_METHODS.find((x) => x.k === method) ?? PROP_METHODS[0]);
  /** Round 432: spores, counted by the pot, and the word of what was sown. */
  const pots = $derived(inPots(method)), Sown = $derived(pots ? 'Spores' : 'Seed'), sownWord = $derived(pots ? 'spores' : 'seed');
  const parent = $derived(parentAcc ? collection.accession(parentAcc) : undefined);
  /**
   * The parent list, by number from the first, narrowed by what is typed above it (number, name or cultivar, every word):
   * at thirty-odd plants a flat list of numbers could not be found in. The plant already chosen stays in the list
   * whatever is typed, so a filter never quietly changes the choice (round fifty-eight; the grower review).
   */
  let parentQ = $state('');
  const growing = $derived(collection.accessions.filter((a) => a.status === 'growing' || a.id === parentAcc).slice().sort((a, b) => accNo(a).localeCompare(accNo(b), undefined, { numeric: true })));
  const parentWords = $derived(parentQ.toLowerCase().split(/\s+/).filter(Boolean));
  const parentMatch = (a: Accession) => parentWords.every((w) => `${accNo(a)} ${a.taxonName} ${a.cultivar ?? ''}`.toLowerCase().includes(w));
  const parentMatches = $derived(growing.filter(parentMatch));
  const parentOptions = $derived(parentWords.length ? growing.filter((a) => a.id === parentAcc || parentMatch(a)) : growing);
  /** Picking a parent takes its name, as the hint under the list says: the batch was filed under whatever was in the species box (round fifty-eight; the grower review). */
  function takeParent() {
    const a = parentAcc ? collection.accession(parentAcc) : undefined;
    if (!a) return;
    name = a.taxonName;
    taxonKey = a.taxonKey ?? null;
    cultivar = a.cultivar ?? null;
    kind = kindOf(a);
    parentage = a.parentage ?? null;
  }
  /**
   * The name checked under the press, as the add form's is (round eighty-six, the final review's U4; plants/new's C2): a
   * press before the name check had concluded filed the batch with the picker's key as it stood, none. `nameArmed`: the
   * picker's line has said what the next press keeps, so it keeps it.
   */
  let checking = $state(false);
  let nameArmed = $state(false);
  let picker = $state<{ check: () => Promise<boolean>; olderFirst: () => Promise<boolean> } | null>(null);
  /** Why Start batch cannot be pressed, in words, next to it: a greyed button said nothing (round fifty-eight; the grower review). A missing count is not one of these: it is refused with a sentence on the press. */
  const startBlocked = $derived(checking ? 'Checking the name against the reference…' : busy ? 'Saving the batch…' : !name.trim() ? 'Name the species first.' : '');
  const nextNo = $derived(collection.ready ? collection.nextSowingNumber(Number(sown.slice(0, 4)) || undefined) : '…');

  /** The reference's key for a species-rank name when the reference answers; otherwise the key as given (the plant page repairs it later). */
  async function checkedKey(sp: string | null, k: number): Promise<number | null> {
    if (!sp || speciesOf(sp) !== sp) return k;
    const s = await sheetForName(sp, k);
    // The reference's GBIF key, never its page id (round seventy-eight); none for a page without one (round seventy-nine).
    return s && s !== 'none' ? (s.gbif ?? null) : k;
  }
  /**
   * Round 432: spores for a plant of a family that bears them, seed for any other, once the name is known by its key; never
   * over a method the grower chose, a parent plant's or a cross's.
   */
  let methodChosen = false;
  /** The reader chose the method by hand: something to lose (`formDirty`). */
  let methodPicked = false;
  $effect(() => {
    const k = taxonKey, sp = speciesName(name);
    if (k == null || !sp) return;
    void sheetForName(sp, k).then((s) => {
      if (methodChosen || k !== taxonKey || !s || s === 'none' || (method !== 'seed' && method !== 'spore')) return;
      method = isSporePlant(s.name.family) ? 'spore' : 'seed';
    });
  });
  const METHODS = PROP_METHODS.map((x) => x.k);
  const SEED_PROV = ['unknown', 'wild', 'f1', 'fn'] as const;
  /** The form as it stands, for "Keep it as my own" (round sixty-nine; triage-68 X3): every field but the parent plant, which is the example's, and the place by name. */
  function draftOf(): Omit<Draft, 'form'> {
    // With the place it sits inside, by name and kind (round seventy; triage-69 X2; S-D7a, IND-7).
    const place = carriedPlace(placeTyped ?? (locationId ? collection.location(locationId) : undefined), (id) => collection.location(id));
    return { place, fields: { name, taxonKey, cultivar, kind, parentage, method, sown, count, sourceFrom, sourceRef, fieldNumber, provenance, medium, container, treatment, bottomHeat, covered, notes, medGroup: toFlat(medGroup), medGroupOpen } };
  }
  /** A draft carried from the example, field by field, each only as the type it holds. */
  function applyDraft(d: Draft) {
    const f = d.fields;
    name = str(f.name, ''); cultivar = typeof f.cultivar === 'string' ? f.cultivar : null; kind = oneOf(f.kind, ['species', 'cultivar', 'hybrid'] as const, 'species');
    parentage = typeof f.parentage === 'string' ? f.parentage : null; methodChosen = true; method = oneOf(f.method, METHODS, 'seed'); sown = str(f.sown, sown);
    count = num(f.count, null); sourceFrom = str(f.sourceFrom, ''); sourceRef = str(f.sourceRef, ''); fieldNumber = str(f.fieldNumber, '');
    provenance = oneOf(f.provenance, SEED_PROV, 'unknown'); medium = str(f.medium, ''); container = str(f.container, ''); treatment = str(f.treatment, ''); medGroup = fromFlat(f.medGroup && typeof f.medGroup === 'object' ? (f.medGroup as MediumFlat) : null); medGroupOpen = f.medGroupOpen === true;
    bottomHeat = typeof f.bottomHeat === 'number' || typeof f.bottomHeat === 'string' ? f.bottomHeat : ''; covered = bool(f.covered, false); notes = str(f.notes, '');
    const own = ownPlaceNamed(d.place, collection.locations);
    if (own) locationId = own; else startPlace = startFrom(d.place, collection.locations);
    setTimeout(() => { try { replaceState(withoutKept(location.href), page.state); } catch { /* the router not up yet: the address keeps it, and the draft is gone */ } }, 0);
    const k = num(f.taxonKey, null);
    if (k && name) void checkedKey(name, k).then((checked) => { if (name === str(f.name, '')) taxonKey = checked; });
  }
  onMount(async () => {
    await collection.load();
    // Carried from the example by "Keep it as my own": the whole form, read once (round sixty-nine; triage-68 X3).
    const kept = takeDraft('batch', page.url);
    if (kept) { applyDraft(kept); return; }
    // /propagation/new?species=…&key=… from a species page
    const sp = page.url.searchParams.get('species');
    const k = Number(page.url.searchParams.get('key'));
    if (sp) { name = sp; cameWith(sp); } // before the key is checked: a reader who leaves meanwhile typed nothing
    // The key in the link is not trusted on its own: a copied, edited or stale link can pair a name with another species'
    // key. For a name at species rank the reference's own key for that name is the one kept (round eleven, 2).
    if (k) taxonKey = await checkedKey(sp, k);
    const loc = page.url.searchParams.get('loc');
    let want: string | null = loc;
    try {
      want = loc ?? readSetting('cultifolio.lastSowLocation', 'collection');
    } catch {
      /* fine */
    }
    if (want && collection.location(want)) { locationId = want; came.locationId = want; if (!loc) lastUsedLoc = want; }
    // /propagation/new?parent=2026-0004 → a vegetative batch from that plant, species prefilled. By identity first, then
    // by number, and never one of two plants that share a number: one picked by load order recorded the wrong parent
    // (round sixty-one; the records review's 4). For two, the method is set and the parent list is filtered to them,
    // so the grower picks one, as the labels page asks.
    // /propagation/new?cross=<line id> from a plant's page: seed sown from that cross (round eighty-seven, F4).
    const cx = page.url.searchParams.get('cross');
    if (page.url.searchParams.get('method') === 'spore') method = 'spore'; // round 432: from a fern's page
    if (cx && crossOf(collection.event(cx))) { methodChosen = true; method = 'seed'; cross = cx; takeCross(); cameWith(name); }
    const p = page.url.searchParams.get('parent');
    const hits = p ? collection.withNumber('accession', p) : [];
    if (p && hits.length > 1) { method = 'offset'; parentQ = p; }
    if (p && hits.length === 1) {
      const a = hits[0] as Accession;
      parentAcc = a.id;
      name = a.taxonName;
      taxonKey = a.taxonKey ?? null;
      cultivar = a.cultivar ?? null;
      kind = kindOf(a);
      parentage = a.parentage ?? null;
      method = 'offset';
      locationId = a.locationId ?? null;
      cameWith(name);
    }
  });

  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (!name.trim() || busy || checking || saved) return; // saved: a press before the page has changed filed a second batch (round 436)
    const n = numberOrNull(count) == null ? null : Math.floor(numberOrNull(count)!); // whole seeds or cuttings: 2.5 is 2, a cleared box is missing (round fifteen, 10)
    if (n == null || !Number.isFinite(n) || n < 1) {
      countMissing = true;
      document.getElementById('s-count')?.focus();
      return;
    }
    // A batch is numbered by its year and counts its days from its date, so a date in the future would number it into
    // next year and count backwards; a cutting cannot be taken before its parent arrived.
    dateMsg = !sown ? 'Give the batch a date.' : sown > localDate() ? `${sown} is in the future.` : sown < '1900-01-01' ? `${sown} is before 1900; the batch number would be minted for that year.` : m.veg && parent?.acquired && sown < parent.acquired ? `${sown} is before ${accNo(parent)} arrived on ${parent.acquired}.` : '';
    if (dateMsg) {
      document.getElementById('s-date')?.focus();
      return;
    }
    // The medium's question is asked, never fixed (round 138).
    if (mediumProblem(medGroup)) { medGroupOpen = true; return; }
    // Bottom heat outside anything a propagator does is a figure in the wrong units, not a setting: seed is not sown at 77 °C.
    const heat = heatCheck(bottomHeat, units.current);
    heatMsg = heat.msg;
    if (heatMsg) {
      document.getElementById('s-heat')?.focus();
      return;
    }
    // As the add form does (plants/new's `save`): a name nothing resolved is kept on the press after the picker's line has
    // said so, and an older name of a page is asked about once; a key a pick or the reference gave stands. The parent's
    // own name, as its record files it with its key or none, is not asked again.
    const parentsName = m.veg && !!parent && name === parent.taxonName;
    if (!parentsName) {
      checking = true;
      try {
        if (kind !== 'hybrid' && !nameArmed && !parseName(name).qualifier && (picker ? !(await picker.check()) : !taxonKey)) { nameArmed = true; return; }
        if (!nameArmed && !parseName(name).qualifier && (await picker?.olderFirst())) { nameArmed = true; return; }
      } finally {
        checking = false;
      }
    }
    busy = true;
    try {
      await settlePlaces('s-loc'); // this form's own picker (round sixty-seven; triage-66 R12): a new place named in the picker and not yet added is made, and the batch goes there
      const p = parseName(name);
      const taxonName = p.scientific;
      const slug = speciesSlug(taxonName);
      if (!collection.taxon(slug)) await collection.put('taxon', slug, { name: speciesName(taxonName), gbifKey: taxonKey });
      const rec = await collection.addSowing({
        taxonName,
        taxonKey,
        cultivar: cultivar ?? p.cultivar ?? null,
        // The picker parses the name on a debounce; the form parses it again here so a quick Add cannot file a hybrid as a species.
          nameKind: p.kind !== 'species' ? p.kind : kind,
        parentage: p.kind === 'hybrid' || kind === 'hybrid' ? (parentage?.trim() || p.parentage || null) : null,
        method,
        parentAcc: m.veg ? parentAcc : null,
        // Each only for its method, as the parent plant is: a batch switched to cuttings does not keep a cross it was not sown from.
        ...(method === 'seed' && crossNow ? { cross } : {}),
        ...(method === 'graft' && linkId(stockAcc) ? { stockAcc } : {}),
        sown,
        count: n,
        sourceFrom: m.veg ? null : sourceFrom.trim() || null,
        sourceRef: m.veg ? null : sourceRef.trim() || null,
        fieldNumber: m.veg ? null : fieldNumber.trim() || null,
        provenance: m.veg ? 'veg' : provenance,
        medium: medium.trim() || null,
        container: container.trim() || null,
        ...(mediumSet(medGroup) ? (({ medPot: _p, ...rest }) => rest)(toFlat(medGroup)) : {}),
        treatment: treatment.trim() || null,
        bottomHeatC: heat.c,
        covered: covered || null, // round 442: a box left unticked writes nothing
        locationId,
        notes: notes.trim() || null
      });
      if (locationId) writeSetting('cultifolio.lastSowLocation', 'collection', locationId); // the sample keeps its own (round sixty-one; decision 10)
      saved = true;
      await goto(batchHref(rec)); // by identity while another batch shares the number (round sixty)
    } catch {
      /* lastWriteError is shown above the form; the form stays open (round fifteen, 9) */
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head><title>New batch · Cultifolio</title></svelte:head>
<svelte:window onbeforeunload={guardUnload} />

{#if collection.lastWriteError}
  <!-- The example closed in another tab is not a full phone, and is not told to free space (round sixty-seven; triage-66 V3). -->
  <div class="notice err" role="alert" id="write-error">This change was not saved: {collection.lastWriteError.replace(/\.$/, '')}.{#if collection.lastWriteError !== CLOSED_WORDS}{' '}Free space or <a href="/backup">back up now</a>.{/if}</div>
{/if}
<form class="form" novalidate onsubmit={save}>
  <PageHead title={`New batch: ${m.label.toLowerCase()}`} places={false}>
    {#snippet subline()}Batch <span class="accno">{nextNo}</span>. Plants potted up from it are numbered then, not now.{/snippet}
  </PageHead>
  <!-- In the example: the batch joins it and goes with it; "Keep it as my own" leaves with everything typed, the place included, and no "Leave site?" (round sixty-seven; triage-66 V1; round sixty-nine, triage-68 X3). -->
  <ExampleAddLine what="batch" draft={draftOf} hold={(on) => (saved = on)} />
  <div class="cult sheet">

  <label class="field"><span>Method</span>
    <select id="s-method" bind:value={method} onchange={() => { methodChosen = true; methodPicked = true; }}>{#each PROP_METHODS as pm}<option value={pm.k}>{pm.label}</option>{/each}</select>
  </label>

  {#if m.veg}
    <div class="field"><label for="s-parent">From which plant</label>
      {#if growing.length > 1}
        <input id="s-parent-q" class="pfilter" type="search" bind:value={parentQ} placeholder="Filter by number or name" aria-label="Filter the plants by number or name" aria-controls="s-parent" autocomplete="off" />
        {#if parentWords.length}<span class="faint small" role="status">{parentMatches.length === 0 ? 'No plant matches; clear the filter to see them all.' : `${parentMatches.length} of ${growing.length} shown.`}</span>{/if}
      {/if}
      <select id="s-parent" bind:value={parentAcc} onchange={takeParent}>
        <option value={null}>Not one of my plants</option>
        {#each parentOptions as a (a.id)}<option value={a.id}>{accNo(a)} · {a.taxonName}{a.cultivar ? ` ‘${a.cultivar}’` : ''}</option>{/each}
      </select>
      {#if parent}<span class="faint small">The species is taken from the parent; its field number and cultivar carry to every plant raised.</span>{/if}
    </div>
  {/if}

  {#if method === 'seed' && crosses.length}
    <!-- Seed from a cross the grower recorded on a plant's page (Record…, Pollinated, with its pollen parent): seed parent first (round eighty-seven, F4). -->
    <label class="field"><span>From a cross of mine</span>
      <select id="s-cross" bind:value={cross} onchange={takeCross}>
        <option value={null}>Not from a cross recorded here</option>
        {#each crosses as c (c.id)}<option value={c.id}>{crossLabel(c)}</option>{/each}
      </select>
      {#if crossNow}<span class="faint small" id="s-cross-help">Seed parent <PlantRef id={crossNow.seed} /> × pollen parent <PlantRef id={crossNow.pollen} />. The batch is filed under the species name; the cross is shown beside it, and its plants list both parents.</span>{/if}
    </label>
  {/if}
  {#if method === 'graft'}
    <div class="field"><PlantChoice bind:value={stockAcc} id="s-stock" label="Onto which stock" none="Not one of my plants (a bought stock)" exclude={parentAcc} /><span class="faint small">The scion's plant is the one above; the stock's, here, when it is one of yours.</span></div>
  {/if}

  <!-- `reserve`: the name check's words arrive in room kept for them, so "Start batch" below does not move under a press (round seventy; P's need 2, as the add form since round sixty-seven, triage-66 P10). -->
  <label class="field"><span id="s-species-lab">Species</span><SpeciesPicker reserve addLabel="Start batch" labelledby="s-species-lab" describedby="s-species-help" bind:value={name} bind:taxonKey bind:cultivar bind:kind bind:parentage bind:armed={nameArmed} pressing={checking} bind:this={picker} />
    <span class="faint small" id="s-species-help">A species, a cultivar (<i>Monstera deliciosa</i> 'Thai Constellation'), or a hybrid: write the cross (<i>Paphiopedilum rothschildianum</i> × <i>philippinense</i>), or the genus and the name (<i>Echeveria</i> 'Blue Curls') when the parents are not known.</span></label>
  {#if kind === 'hybrid'}
    <label class="field"><span>Parentage <span class="faint">(if known)</span></span><input id="s-parentage" type="text" bind:value={parentage} placeholder="Seed parent × pollen parent" /><span class="faint small">The plant is filed under the genus; its parents' species pages carry the biology. A hybrid has no habitat of its own, so the climate-derived cultivation rows do not apply to it.</span></label>
  {/if}

  <div class="two">
    <label class="field"><span>Date</span><input id="s-date" type="date" max={localDate()} bind:value={sown} oninput={() => (dateMsg = '')} aria-invalid={!!dateMsg} aria-describedby={dateMsg ? 's-date-bad' : undefined} />{#if dateMsg}<span class="bad small" id="s-date-bad">{dateMsg}</span>{/if}</label>
    <label class="field"><span>How many {m.unit}</span><input id="s-count" type="number" inputmode="numeric" min="1" max="5000" required bind:value={count} oninput={() => (countMissing = false)} aria-invalid={countMissing} aria-describedby={countMissing ? 's-count-missing' : undefined} />{#if countMissing}<span class="bad small" id="s-count-missing">{#if pots}Say how many pots were sown; spores are not counted.{:else}Say how many {m.unit} went in; the germination figures divide by it.{/if}</span>{/if}</label>
  </div>

  {#if !m.veg}
    <div class="two">
      <label class="field"><span>{Sown} from</span><input id="s-from" type="text" bind:value={sourceFrom} placeholder={pots ? 'Seller, society exchange, own plant' : 'Seller, society exchange, own pollination'} /></label>
      <label class="field"><span>Field number</span><input id="s-fn" type="text" bind:value={fieldNumber} placeholder="e.g. KK 1462: carried to every plant potted up" /></label>
      <label class="field"><span>Lot</span><input id="s-ref" type="text" bind:value={sourceRef} placeholder="the seller's or the exchange's lot number" /></label>
    </div>
    <label class="field"><span>{Sown} provenance</span>
      <select id="s-prov" bind:value={provenance}>
        <option value="unknown">Not stated</option>
        <option value="wild">Wild-collected {sownWord} (plants raised will be F1)</option>
        <option value="f1">{Sown} from F1 plants in cultivation (plants raised will be Fn)</option>
        <option value="fn">{Sown} from cultivated plants (Fn)</option>
      </select>
    </label>
  {/if}

  <div class="two">
    <label class="field"><span>Medium</span><input id="s-medium" type="text" bind:value={medium} placeholder="e.g. 50/50 pumice and sieved loam" /></label>
    <label class="field"><span>Container</span><input id="s-container" type="text" bind:value={container} placeholder="e.g. 7&nbsp;cm square, bagged" /></label>
  </div>
  <details class="medgroup" bind:open={medGroupOpen}>
    <summary class="faint">How much of it is mineral, and its parts{#if mediumSet(medGroup)}: {mediumLine(medGroup)}{/if}</summary>
    <MediumFields bind:value={medGroup} id="s-med" pot={false} />
    <p class="faint small">The plants potted up from this batch take it, with the container as their pot.</p>
  </details>
  <div class="two">
    <label class="field"><span>Pre-treatment</span><input id="s-treat" type="text" bind:value={treatment} placeholder={pots ? undefined : 'soak, GA3, smoke, scarified, callused 5 days…'} /></label>
    <label class="field"><span>Bottom heat {tempUnit(units.current)}</span><input id="s-heat" type="number" inputmode="decimal" step="0.5" bind:value={bottomHeat} placeholder="blank if none" oninput={() => (heatMsg = '')} aria-invalid={!!heatMsg} aria-describedby={heatMsg ? 's-heat-bad' : undefined} />{#if heatMsg}<span class="bad small" id="s-heat-bad">{heatMsg}</span>{/if}</label>
  </div>
  <label class="check"><input id="s-covered" type="checkbox" bind:checked={covered} /> Covered (bag, lid, propagator)</label>

  <div class="field"><span>Where</span><LocationPicker bind:value={locationId} id="s-loc" label="Where" lastUsed={lastUsedLoc} bind:typed={placeTyped} start={startPlace} /></div>
  <label class="field"><span>Notes</span><textarea id="s-notes" rows="3" bind:value={notes}></textarea></label>
  </div>

  <!-- Pinned on a phone above the tab bar, as on the Add form, so Start batch is under the thumb however long the form; a greyed button says why next to it (round fifty-eight; the grower review). -->
  <div class="actions sticky" bind:this={actsEl}>
    {#if startBlocked}<span class="why small" id="s-start-why" role="status">{startBlocked}</span>{/if}
    <a class="btn" href="/propagation">Cancel</a>
    <button class="btn pri" type="submit" disabled={!name.trim() || busy || checking || saved} aria-describedby={startBlocked ? 's-start-why' : undefined}>{checking ? 'Checking the name…' : 'Start batch'}</button>
  </div>
</form>

<style>
  .form { max-width: 720px; }
  .sheet { padding: 6px 17px 14px; margin-top: 12px; }
  .field { margin: 12px 0; display: block; }
  .field > span:first-child, .field > label:first-child { display: block; font-size: var(--fs-xs); color: var(--ink3); font-weight: 700; margin-bottom: 5px; }
  .field input[type='text'], .field input[type='date'], .field input[type='number'], .field select, .field textarea { width: 100%; font: inherit; font-size: 0.875rem; padding: 9px 12px; border: 1px solid var(--field-edge); border-radius: var(--r); background: var(--card); color: var(--ink); }
  .field input:focus, .field select:focus, .field textarea:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); } /* the theme's outline stays: "outline: 0" left only the caret in forced colours (round sixty; the accessibility review, 4) */
  .field .small { display: block; margin-top: 4px; font-size: var(--fs-sm); }
  .bad { color: var(--bad); }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; align-items: start; }
  .check { display: flex; align-items: center; gap: 8px; font-size: var(--fs-md); margin: 12px 0; }
  .actions { display: flex; justify-content: flex-end; align-items: center; gap: 8px; margin-top: 14px; flex-wrap: wrap; }
  .actions .why { color: var(--ink2); margin-right: auto; }
  /* The filter sits on the list it narrows; the list follows it (round fifty-eight; the grower review). */
  .pfilter { width: 100%; font: inherit; font-size: var(--fs-md); padding: 9px 12px; border: 1px solid var(--field-edge); border-radius: var(--r); background: var(--card); color: var(--ink); margin-bottom: 6px; }
  .pfilter + .small { margin: -2px 0 6px; }
  /* The Add form's pinned bar, copied: the toast lifts above it through body.stickyacts (round fifty-eight; the grower review). */
  @media (max-width: 700px) { .actions.sticky { position: sticky; bottom: calc(56px + env(safe-area-inset-bottom)); background: color-mix(in srgb, var(--bg) 92%, transparent); backdrop-filter: blur(8px); padding: 10px 0; margin: 8px 0 0; z-index: 5; } }
  @media (max-width: 640px) { .actions .btn, .pfilter, .field select { min-height: 44px; } }
  @media (max-width: 520px) { .two { grid-template-columns: 1fr; } }
  /* Round eighty-seven, stage-3 integration (DESIGN-87: data looks like data, no chips): a number as plain figures. */
  .accno { background: none; padding: 0; border-radius: 0; font-variant-numeric: tabular-nums lining-nums; }
  .medgroup { margin: 4px 0 12px; }
  .medgroup summary { cursor: pointer; min-height: var(--tap); display: flex; align-items: center; }
</style>
