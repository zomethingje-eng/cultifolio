<script lang="ts">
  import { readCoord, readAlt, collectedAtOf, collectedAtWords, LOCALITY_MAX, ALT_RANGE } from '$core/collected-at';
  import { OWN_KEYS, OWN_VALUE_MAX, ownValue } from '$core/own-fields';
  import { phoneImgUrl } from '$core/img';
  import { lampAtOf } from '$climate/lens-spaces';
  import LossOffer from '$lib/growers/LossOffer.svelte';
  import PlantReportLine from '$lib/growers/PlantReportLine.svelte';
  import MomentOffer from '$lib/growers/MomentOffer.svelte';
  import { plantMoments, restoredWithin, type Moment } from '$lib/growers/moments';
  import { CAUSES } from '$lib/growers/report-terms';
  import { backLayer } from '$lib/ui/back-layer.svelte';
  import { sourceLineOf, sourceLineText, readWords } from '$lib/ui/ref/source-line';
  import { climateReason } from '$dossier/range-via';
  import { noGbif, recordsUnchecked, keylessPlantNotice, NO_GBIF_SENTENCE } from '$core/no-gbif';
  import { units } from '$lib/ui/units.svelte';
  import { toast } from '$lib/ui/toast.svelte';
  import { site } from '$lib/ui/site.svelte';
  import { detailSentence } from '$lib/ui/ref/head';
  import { localDate, daysBetween } from '$core/dates';
  import { temp, tempN, rain, deltaT, keepStored, numberOrNull, fixed, mmToIn, inToMm, fToC, cToF, tempUnit } from '$core/units';
  import MediumFields from '$lib/ui/grow/MediumFields.svelte';
  import { emptyMedium, fromFlat, toFlat, isSet as mediumSet, hasMix, sameMedium, problem as mediumProblem, mediumLine, stepWords, shareOf, partLabel, type Medium } from '$core/medium';
  import { MON } from '$core/runs';
  import { potNow, potWords } from '$core/pot-now';
  import { removalOf, wasOf, type LogLine } from '$core/line-undo';
  import { ROOTS, OUTCOMES, LOW_RANGE, cameThrough, coldWords } from '$core/cold';
  import { rememberMedium } from '$lib/ui/grow/last-medium';
  import { plural } from '$core/words';
  import { page } from '$app/state';
  import { accNo, sowNo } from '$lib/db/types';
  import { goto, afterNavigate, beforeNavigate } from '$app/navigation';
  import { onMount, tick, untrack } from 'svelte';
  import { prefs } from '$lib/ui/prefs.svelte';
  import { collection } from '$lib/db/open';
  import Opening from '$lib/db/Opening.svelte';
  import { CLOSED_WORDS } from '$lib/db/demo';
  import WaitingRecord from '$lib/ui/WaitingRecord.svelte';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import { nameChange, nameKept, nameKeptId, pairOf, type NameChange } from '$core/name-change';
  import { KEW_DAY } from '$lib/browse/sources';
  import { settlePlaces } from '$lib/ui/places-pending';
  import LocationPicker from '$lib/ui/LocationPicker.svelte';
  import type { Provenance, PlantEvent } from '$lib/db/types';
  import { slugify, speciesOf, speciesSlug, parseName, isNamedHybrid, speciesNotStated, withoutSign } from '$core/names';
  import { sameName } from '$lib/ui/picked-name';
  import { readSearch } from '$lib/import/check';
  import SpeciesPicker from '$lib/ui/SpeciesPicker.svelte';
  import { setCrumb } from '$lib/ui/crumb.svelte';
  import { entriesFor, sheetForNameOr, sheetInMemory, gbifNamedOr, isUnreached, searchCatalogue, type Unreached } from '$lib/ui/index.svelte';
  import { kindToSay, olderLead, recordedKind } from '$lib/ui/ref/older-kind';
  import { unreachedClause } from '$lib/ui/reach-words';
  import ReplacedNotes from '$lib/ui/ReplacedNotes.svelte';
  import type { Sheet } from '$lib/ui/index.svelte';
  import { cultivationSheet, runs, forReader, tiedMonths, monthNames, extremesWhyShort } from '$core/sheet';
  import { lapseCause } from '$core/lapse';
  import { EVENT_LABEL, MEASURES, PROP_METHODS, kindOf, type EventType, type Photo } from '$lib/db/types';
  import { parents } from '$core/names';
  import PhotoImg from '$lib/ui/PhotoImg.svelte';
  import PhotoAdd from '$lib/ui/PhotoAdd.svelte';
  import Lightbox from '$lib/ui/Lightbox.svelte';
  import { photoLabel } from '$lib/ui/photo-label';
  import { focusNext, motion } from '$lib/ui/focus';
  import RefPhotoOffer from '$lib/ui/RefPhotoOffer.svelte';
  import Parked from '$lib/ui/Parked.svelte';
  import { restoredWords } from '$lib/ui/held-words';
  import { notesTaxon, comparedSpecies } from '$lib/db/species-list';
  import NotChecked from '$lib/ui/NotChecked.svelte';
  import { plantHref, batchHref } from '$lib/db/links';
  import PlantName from '$lib/ui/PlantName.svelte';
  import { plantLabel, knownName, botanicalUnder, KNOWN_MAX } from '$lib/ui/plant-label';
  import { readerLat, readerFrom } from '$lib/ui/site.svelte';
  import { habitatMonth } from '$climate/habitat-month';
  import type { Accession } from '$lib/db/types';
  import PhotoTimeline from '$lib/ui/grow/PhotoTimeline.svelte'; // round sixty, agent F: the photo strip; by its own path, not the barrel (round sixty-one; a11y 3)
  import ForeignLabel from '$lib/ui/grow/ForeignLabel.svelte'; // a label this device does not hold
  import NotHere from '$lib/ui/grow/NotHere.svelte';
  // Round eighty-seven (t1): items, deaccession, ITF2 provenance, field numbers and identification ($core/identity).
  import { identityOf, idStateOf, idStateFields, type IdState, bcssHref, idqlOf, exChainText, readExChain, readPartialDate, withEarlierName, itf2Problem, DEACC_REASONS, DEACC_LABEL, PROV_TYPES, PROV_TYPE_LABEL, PROP_HISTORIES, PROP_HISTORY_LABEL, ID_LEVELS, ID_LEVEL_LABEL, QUALIFIER_MEANS, NOTE_MAX, type DeaccReason, type ProvType, type PropHistory } from '$core/identity';
  // Round eighty-seven, F4: the plant's parents and offspring, the plant chosen as a cross's pollen parent or a graft's parts.
  import Lineage from '$lib/ui/grow/Lineage.svelte';
  import PlantRef from '$lib/ui/grow/PlantRef.svelte';
  import { besideHabitat, coldBeside } from '$core/beside';
  import { spotIn } from '$core/spot-words';
  import AddedPayoff from '$lib/ui/grow/AddedPayoff.svelte';
  import CompareCard from '$lib/ui/grow/CompareCard.svelte';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import PlantChoice from '$lib/ui/grow/PlantChoice.svelte';
  import { MOTHER_HOW, MOTHER_HOW_LABEL } from '$lib/db/types';
  import { linkId } from '$lib/db/lineage';
  // Round eighty-seven (t3): the label's code, a plant's growing season and its papers.
  import { labelFromHash, plantQrUrl, tagIs } from '$lib/ui/grow/qr';
  import GrowingSeason from '$lib/ui/grow/GrowingSeason.svelte';
  import { dropMeasure, keepMeasure, takeMeasure } from '$lib/ui/grow/measure-draft';
  import Attachments from '$lib/ui/grow/Attachments.svelte';
  onMount(() => { site.load(); collection.load(); });
  /** The URL carries the number people know (or an identity, from a printed code); everything below works on the record's identity. */
  const u = $derived(units.current);
  const param = $derived(page.params.acc!);
  /**
   * Every live plant the address names: one by its identity or its number, or several when two devices gave out the
   * same number offline. Several are listed to choose from, by identity, rather than one picked by load order, where a
   * Water would have gone to whichever loaded first (round sixty; the self-review's 2, the outside reviews' A13 and B1).
   */
  const choices = $derived(collection.ready ? (collection.withNumber('accession', param) as Accession[]) : []);
  /**
   * A scanned label's identity tag (`#i=…`, qr.ts): every code printed since round eighty-seven's stage 3 fixes carries it,
   * a tape's too. The number names the plant holding it now, and a number can change hands (a renumbering, a restore, a
   * plant traded in with another collection's label), so the page opens a plant from a code only when the tag is that
   * plant's (review B1).
   */
  const scanTag = $derived(labelFromHash(page.url.hash).tag);
  const tagged = $derived(scanTag && collection.ready ? collection.byTag(scanTag) : { live: [] as Accession[], removed: [] as Accession[] });
  /** Plants a renumbering moved off this number, for an address with no tag (a code of round eighty-seven before the tag, a typed number). */
  const movedAway = $derived(collection.ready && !scanTag && !choices.some((c) => c.id === param) ? collection.renumberedAway(param) : []);
  const a = $derived.by((): Accession | undefined => {
    if (scanTag) return choices.find((c) => tagIs(scanTag, c.id));
    if (choices.length !== 1 || movedAway.length) return undefined;
    return choices[0];
  });
  /**
   * The address names a plant other than the one holding its number, or none this device holds: said, every candidate
   * offered by its identity, none opened by itself (round eighty-seven, the stage 3 fixes; review B1). `moved`: the
   * label's plant holds another number now (or, with no tag, a renumbering moved a plant off this number); `foreign`: no
   * plant here has the label's tag, so it names a plant this collection does not hold under that identity.
   */
  const labelCase = $derived.by((): { kind: 'moved' | 'foreign'; printedFor: Accession[]; holders: Accession[] } | null => {
    if (!collection.ready || a) return null;
    if (scanTag) {
      const printedFor = tagged.live.filter((x) => !choices.some((c) => c.id === x.id));
      if (printedFor.length) return { kind: 'moved', printedFor, holders: choices };
      if (tagged.removed.length) return null; // the removed plant's own sentence, with Restore
      return { kind: 'foreign', printedFor: [], holders: choices };
    }
    return movedAway.length && choices.length <= 1 ? { kind: 'moved', printedFor: movedAway, holders: choices } : null;
  });
  const id = $derived(a?.id ?? param);
  const events = $derived(collection.events(id));
  /**
   * Round 162 (the look hand-off's 56): the moments to ask for a report, from what the record already holds, first first.
   * Round 189 (65.24, 65.26): only the latest year that applies, none for a record made in the last 30 days, and none
   * for 30 days after an import or a restore ($lib/growers/moments).
   */
  const moments = $derived.by((): Moment[] => {
    if (!a) return [];
    const acq = a.acquired && /^\d{4}-\d{2}-\d{2}$/.test(a.acquired) ? a.acquired : a.acquired && /^\d{4}-\d{2}$/.test(a.acquired) ? `${a.acquired}-01` : a.acquired && /^\d{4}$/.test(a.acquired) ? `${a.acquired}-01-01` : null;
    const made = collection.madeOn('accession', a.id);
    return plantMoments({ growing: a.status === 'growing', heldDays: acq ? daysBetween(acq) : null, flowered: events.some((e) => e.t === 'flower'), madeDays: made ? daysBetween(made) : null, imported: !!a.importKey, restored: restoredWithin() });
  });
  /** Round 189 (65.5, 65.7): set when a death is recorded here, so the loss offer at the top is brought into view. */
  let lossFocus = $state(false);
  /* ---- photos ---- */
  const photos = $derived(collection.photos(id));
  const cover = $derived(collection.cover(id));
  /** Round 316b (reviewer reply 34): the cover's id once the device's vault has answered that it holds none of it. */
  let coverGone = $state<{ id: string; why: 'none' | 'unreadable' } | null>(null);
  /** The reference room's words (heroKeptWords) with the owner's: true of each way a record has no pixels here. */
  const OWN_GONE = { none: 'Your photograph is not on this device', unreadable: 'Your photograph could not be read on this device' } as const;
  let lightbox = $state<number | null>(null);
  let adding = $state(false);
  // Round 274b (UX-5 6.2): the Log and the Photographs are rows that open in place. A line written from this page opens the
  // Log, so the grower sees what was recorded; Photo, the timeline's + and the species photograph's "add your own" open
  // the Photographs at the add.
  let logFold = $state(false);
  let photosOpen = $state(false);
  // The plant's line count once its page is drawn; a count that grows after that is a line written while the page is
  // open (Water, Record…, a move, a status), and the Log opens on it. Kept per plant: another plant's page starts again.
  // A photograph added while the page is open opens the Photographs the same way.
  let linesSeen: { id: string; n: number; ph: number } | null = null;
  $effect(() => {
    if (!collection.ready || !a) return;
    const n = events.length, ph = photos.length, at = id;
    if (linesSeen && linesSeen.id === at && n > linesSeen.n) logFold = true;
    if (linesSeen && linesSeen.id === at && ph > linesSeen.ph) photosOpen = true;
    if (!linesSeen || linesSeen.id !== at) { logFold = false; photosOpen = false; }
    linesSeen = { id: at, n, ph };
  });
  function addOwnPhoto() {
    adding = true;
    photosOpen = true;
    setTimeout(() => document.getElementById('photos')?.scrollIntoView({ behavior: motion(), block: 'center' }), 0);
  }
  let thumbFailed = $state(false);
  let confirmRemove = $state(false);
  /** The log entry whose × was pressed once; a second press removes it. */
  let confirmEvent = $state<string | null>(null);
  const openPhoto = (ph: Photo) => (lightbox = Math.max(0, photos.findIndex((x) => x.id === ph.id)));
  // The number repair's note on a plant whose latest stamp is marked is dated by the day the repair was written, when the
  // note carries that time (round sixty-three; outside review B9): read from the log when the lines change, by line.
  let lineDates = $state<Map<string, string>>(new Map());
  let linesAsked = 0;
  $effect(() => {
    void events;
    const seq = ++linesAsked;
    collection.recordedLineDates(id).then((m) => { if (seq === linesAsked) lineDates = m; }, () => {});
  });
  /** Events and photos on one timeline, newest first. */
  const timeline = $derived(
    [...events.map((e) => ({ k: 'e' as const, d: lineDates.get(e.id) ?? e.d, id: e.id, e })), ...photos.map((ph) => ({ k: 'p' as const, d: ph.d, id: ph.id, ph }))].sort((a, b) => b.d.localeCompare(a.d) || b.id.localeCompare(a.id))
  );
  // The log shows its latest five lines, the rest one tap away: on a phone the photographs and the habitat follow it (round fifty-eight; the grower review).
  const LOG_FIRST = 3; // round 125 (MYPLANTS 31): the latest three, then All N
  let allLog = $state(false);
  const shownTimeline = $derived(allLog || timeline.length <= LOG_FIRST ? timeline : timeline.slice(0, LOG_FIRST));
  /* ---- lengths ---- */
  // Lengths follow the grower's length units, not the temperature setting; stored in millimetres always, inches shown to one decimal (round fifty-eight; the grower review).
  const lu = $derived(prefs.lengthUnits);
  // Inches to two decimals, the last one only where it says something (round 410): a 4 mm seedling read 0.2 in.
  const lenIn = (mm: number, unit: 'mm' | 'in') => (unit === 'in' ? fixed(mmToIn(mm), 2).replace(/0$/, '') : fixed(mm, mm === Math.round(mm) ? 0 : 1));
  const lenN = (mm: number) => lenIn(mm, lu);
  const len = (mm: number) => `${lenN(mm)} ${lu}`;
  /**
   * The unit the lengths in the Record form are typed in: the reader's, held from the first figure until the boxes are
   * empty again (round 436). A figure typed in one unit is never read as another when Settings changes under it.
   */
  let typedIn = $state<'mm' | 'in' | null>(null);
  const flu = $derived(typedIn ?? lu);
  /** The same for a cold night's lowest, which follows the temperature units. */
  let coldIn = $state<typeof units.current | null>(null);
  const fu = $derived(coldIn ?? u);
  const toMm = (typed: number) => (flu === 'in' ? Math.round(inToMm(typed) * 10) / 10 : typed);
  /** A repot's pot size rides in `measures` as `pot`, in millimetres; it is not a size of the plant, so it is not in the measure form (round fifty-eight). */
  const POT = { k: 'pot', label: 'Pot', unit: 'mm' };
  const measureOf = (k: string) => MEASURES.find((x) => x.k === k) ?? (k === POT.k ? POT : undefined);
  /** The record "My notes on …" are kept on: the species', or an "sp." plant's own full name (round sixty-two; A21). */
  const notesOn = $derived(a ? notesTaxon(a.taxonName) : null);
  const taxonSlug = $derived(notesOn?.slug ?? '');
  const taxon = $derived(a ? collection.taxon(taxonSlug) : undefined);
  /** An "sp." plant's notes written before they were kept by its full name, on the bare genus every such plant shared: still shown, and offered to the editor (round sixty-two; A21). */
  const sharedNotes = $derived(notesOn?.shared && !taxon?.myNotes ? (collection.taxon(notesOn.shared)?.myNotes ?? null) : null);
  /** The species a "cf." or "aff." plant is compared with: its link and its habitat comparison say so (round sixty-two; A21). */
  const compared = $derived(a ? comparedSpecies(a.taxonName) : null);
  const sowing = $derived(a?.sowingId ? collection.sowing(a.sowingId) : undefined);
  /** The plant's identity and provenance fields, each read and checked ($core/identity; round eighty-seven, t1). */
  const ident = $derived(a ? identityOf(a as unknown as Record<string, unknown>) : null);
  /**
   * The name's state (round 124; MYPLANTS 31): as received, checked by me (with its day and what against), or verified by
   * someone (their name and the day), read from and written to the ITF2 fields (`idStateOf`, `idStateFields`), for every
   * plant of the accession. A record the grower makes; the site infers nothing from it.
   */
  const idNow = $derived(ident ? idStateOf(ident) : null);
  let idOpen = $state(false);
  let idForm = $state<{ state: IdState; on: string; who: string }>({ state: 'received', on: '', who: '' });
  let idMsg = $state('');
  function openId() {
    if (!ident || !idNow) return;
    idForm = { state: idNow.state, on: ident.idOn ?? localDate(), who: (idNow.state === 'checked' ? ident.idAgainst : idNow.state === 'verified' ? ident.idBy : '') ?? '' };
    idMsg = ''; idOpen = true;
    void focusNext('#id-form input[type=radio]:checked');
  }
  async function saveId() {
    if (!a) return;
    const on = idForm.on.trim() ? readPartialDate(idForm.on.trim()) : null;
    if (idForm.state !== 'received' && idForm.on.trim() && !on) { idMsg = 'Give the day as 2026-11-26, a month as 2026-11, or a year.'; return; }
    if (idForm.state === 'verified' && !idForm.who.trim()) { idMsg = 'Say who verified it.'; return; }
    const fields = idStateFields(idForm.state, idForm.state === 'received' ? null : (on ?? localDate()), idForm.who.trim().slice(0, 200) || null);
    try {
      await collection.putWith('accession', a.id, fields, [], collection.sharedWith(a.id, fields));
      idOpen = false;
      toast.show(`The name is now: ${idStateOf(identityOf({ ...(a as unknown as Record<string, unknown>), ...fields })).words.toLowerCase()}.`);
    } catch { idMsg = `Not saved: ${(collection.lastWriteError ?? 'the browser refused the write').replace(/\.$/, '')}.`; }
  }
  /** Its earlier names, with those its rename lines record and its history does not (a rename on round eighty-six; review M2). */
  const earlier = $derived(a ? collection.earlierNames(a.id).list : []);
  /** The plant that holds the accession's bare number, and the accession's live plants (F1). */
  const holder = $derived(a ? collection.accessionHolder(a.id) : undefined);
  const accPlants = $derived(a ? collection.accessionPlants(a.id) : []);
  /** The name's qualifier ("cf.", "aff.", "nr.", "sp."), said with what it means and ITF2's code for it (F6). */
  const qualifier = $derived(a ? parseName(a.taxonName).qualifier ?? null : null);
  /** The cross its batch was sown from, said beside the name and never in its place (round eighty-seven, F4): seed parent first. */
  const crossParents = $derived.by(() => { const ps = a ? collection.parentsOf(a) : []; const seed = ps.find((p) => p.role === 'seed'), pollen = ps.find((p) => p.role === 'pollen'); return seed && pollen ? { seed: seed.id, pollen: pollen.id } : null; });
  let dossier = $state<Sheet | null>(null);
  /** The species page's slug: the sheet's own (a homonym's is suffixed) when the sheet is here, else the name's (round eighteen, 6). */
  // A sheet filed under another name for a plant of its key carries its page's own address (`page`; round eighty-five).
  const speciesHref = $derived(dossier?.page ?? dossier?.slug ?? (a ? speciesSlug(a.taxonName) : ''));
  /** What the reference said about this plant's species: still being asked, could not be reached (a different fact from absent), not there, or read. */
  let ref = $state<'loading' | 'unreachable' | 'none' | 'ok'>('loading');
  // Round 316: the page under the verbs waits for the sheet up to this long; a sheet later than this draws what it decides at
  // the foot (`sheetLate`), so nothing arrives above a row a reader may be pressing. Measured on the live site on 17 December
  // 2026 (ten reads each, from a wired line): /api/corpus, asked on every page load, 54 to 79 ms; a sheet bucket the edge
  // had not kept 230 to 555 ms (p90 450), one it had 80 to 117 ms. Nine in ten first reads land inside 600 ms.
  const SHEET_CEILING_MS = 600;
  let sheetCeiling = $state(false);
  let sheetLate = $state(false);
  let sheetTimer: ReturnType<typeof setTimeout> | null = null;
  const sheetHeld = $derived(ref === 'loading' && !sheetCeiling);
  // Round 316 (D75): the rooms the page's top holds while the sheet is asked (the photograph offer's line, the "Species
  // page" button's place) are kept for the visit once held, empty and unseen when the sheet fills them with nothing, so
  // the verbs never move. Nothing is held where the sheet is already in memory or the device is offline.
  let roomsHeld = $state(false);
  /** Why the reference gave no answer, so a refusal or a limit is said as one, never as silence (round sixty-seven; triage-66 S8, R45-11). */
  let refWhy = $state<Unreached | null>(null);
  /** The reason as a sentence's start, or null for no answer at all, which keeps its own words. */
  const refused = $derived(refWhy && refWhy.kind !== 'unreachable' ? (() => { const c = unreachedClause(refWhy, 'the species reference'); return c.charAt(0).toUpperCase() + c.slice(1); })() : null);
  const kind = $derived(a ? kindOf(a) : 'species');
  /** A named nothospecies is asked of the reference as a species is: the reference holds some (Mentha × piperita), and its page is the plant's species page (round eighty-one, H). A cross written out, or a cultivar of a genus, is not. */
  /** A cultivar filed under its genus, its species not stated ("Echeveria 'Lola'"): it has no species page (round eighty-four; review-w W5). */
  const notStated = $derived(!!a && kind === 'cultivar' && speciesNotStated({ ...parseName(a.taxonName), kind: 'cultivar' }));
  const asSpecies = $derived((kind !== 'hybrid' && !notStated) || (!!a && isNamedHybrid(a.taxonName)));
  /**
   * A record an earlier version filed as a hybrid from a cultivar under a genus alone, with no parentage: the log is read as
   * written (the grower may have chosen "hybrid" on this form, which the record cannot tell apart), and the page offers to
   * file it as a cultivar, species not stated, in one tap that the log records (round eighty-four; review-w W5, outside
   * review A9).
   */
  const hybridOfCultivar = $derived(!!a && kind === 'hybrid' && !!a.cultivar && !a.parentage && !parseName(a.taxonName).epithet && !a.taxonName.trim().startsWith('×'));
  let refiling = $state(false);
  async function fileAsCultivar() {
    if (!a || refiling) return;
    refiling = true;
    try {
      const fields = { nameKind: 'cultivar', parentage: null };
      await collection.putWith('accession', a.id, fields, [{ acc: a.id, d: localDate(), t: 'note', note: 'Now recorded as a cultivar, species not stated', auto: true }], collection.sharedWith(a.id, fields)); // every plant of the accession (round eighty-seven, t1)
      toast.show('Now a cultivar, species not stated; the log says so.');
    } catch { /* refused: the notice above says why */ } finally { refiling = false; }
  }
  /**
   * A name with no species page may be an older name of one (round eighty-four; review-w W6: "Aloe aristata", whose address
   * goes to Aristaloe aristata, said only "No species page under this name"). Looked up when the grower asks: the plant's
   * own page asks the reference by hash group, never by name, so the name goes to the catalogue's search only on that
   * press, as the search box sends it. `older` is the page found, with a way to file the plant under it.
   */
  let olderLook = $state<{ for: string; state: 'asking' | 'none' | 'unreached' } | { for: string; state: 'older'; name: string; slug: string | null; key: number | null; via?: string; /** the name is GBIF's name for the page's key (round eighty-six; review-w W1) */ gbif?: boolean; /** which it is was not reached (the final review's U3) */ filed?: boolean } | null>(null);
  async function lookOlder() {
    if (!a) return;
    const name = speciesOf(a.taxonName);
    olderLook = { for: a.taxonName, state: 'asking' };
    const got = await searchCatalogue(name, 6);
    if (olderLook?.for !== a?.taxonName) return;
    if (got === null || !Array.isArray(got)) { olderLook = { for: a.taxonName, state: 'unreached' }; return; }
    const r = readSearch(name, true, got);
    // GBIF's name for the page's key, said as that (round eighty-six; review-w W1): by the row (`gname`), or by the copy
    // of the page's sheet the build files under the name.
    // A copy group not reached leaves it unknown whether the name is GBIF's or an older one: said as "The reference files
    // it under", never as an older name it may not be (round eighty-six, the final review's U3).
    const g0 = r.s === 'near' && r.why === 'older name' && !r.gbif ? await gbifNamedOr(name) : null;
    if (olderLook?.for !== a?.taxonName) return;
    const filed = isUnreached(g0);
    const g = isUnreached(g0) ? null : g0;
    const gbif = r.s === 'near' && r.why === 'older name' && (!!r.gbif || (!!g && g.slug === r.slug));
    // A name below the one typed held as an older name is said as that (round eighty-five; review-w W2): "Trichocereus
    // pachanoi" was told it is no older name, though Echinopsis macrogona holds its form f. peruvianus.
    olderLook = r.s === 'near' && (r.why === 'older name' || r.why === 'infra') ? { for: a.taxonName, state: 'older', name: r.suggestion, slug: r.slug ?? null, key: r.key, ...(r.why === 'infra' && r.via ? { via: r.via } : {}), ...(gbif ? { gbif: true } : filed && r.why === 'older name' ? { filed: true } : {}) } : { for: a.taxonName, state: 'none' };
  }
  $effect(() => { void a?.taxonName; untrack(() => { if (olderLook && olderLook.for !== a?.taxonName) olderLook = null; }); });
  /** Files the plant under the page its name is an older name of, as Edit would, the old name kept as received and in the log. */
  async function fileUnderOlder() {
    const target = foundBy ? { name: foundBy.name, key: foundBy.key } : olderLook?.state === 'older' ? { name: olderLook.name, key: olderLook.key } : null;
    if (!a || !target || refiling) return;
    const to = target.name, key = target.key;
    const sub = a.taxonName.slice(speciesOf(a.taxonName).length).trim(); // a rank and epithet after the species stay with it
    const taxonName = sub ? `${to} ${sub}` : to;
    const oldFull = `${a.taxonName}${a.cultivar ? ` '${a.cultivar}'` : ''}`;
    const newFull = `${taxonName}${a.cultivar ? ` '${a.cultivar}'` : ''}`;
    refiling = true;
    try {
      const why = foundBy?.how === 'gbif' || (!foundBy && olderLook?.state === 'older' && olderLook.gbif) ? "the reference's name; the old one is GBIF's name for its key" : foundBy?.how === 'merged' ? "the reference's name; the old one's page was merged into it" : foundBy?.how === 'filed' || (!foundBy && olderLook?.state === 'older' && olderLook.filed) ? "the reference's name; the reference files the old one under it" : "the reference's name; the old one is an older name of it";
      // The name it had goes into its identification history, and the rename to every plant of the accession (round eighty-seven, t1).
      const fields = { taxonName, taxonKey: sub ? null : key, nameAsReceived: a.nameAsReceived ?? oldFull, idHistory: withEarlierName(collection.earlierNames(a.id).list, a, localDate()), ...(a.olderOf ? { olderOf: null } : {}), ...(a.olderKind != null ? { olderKind: null } : {}), ...(a.olderKindOf != null ? { olderKindOf: null } : {}) };
      await collection.putWith('accession', a.id, fields, [{ acc: a.id, d: localDate(), t: 'note', note: `Renamed from ${oldFull} to ${newFull} (${why})`, auto: true }], collection.sharedWith(a.id, fields));
      olderLook = null;
      toast.show(`Now filed under ${taxonName}; the old name is kept as received.`);
    } catch { /* refused: the notice above says why */ } finally { refiling = false; }
  }
  /**
   * The species page found for a plant whose name has none of its own (round eighty-five; review-c C4, review-s S2,
   * review-w W9, outside review A16a): `gbif`, the name is GBIF's name for the plant's own key, which the reference heads
   * with Kew's name (the build files the page's figures under that name too, for a plant of that key only); `merged`, the
   * name's page was merged into this one; `older`, the add form or the import found the name to be an older name of this
   * page, and the plant's record carries it (`olderOf`). Read by hash group, as any plant's species is: the server never
   * learns which. Null for a plant whose name is its page's.
   */
  type FoundBy = { how: 'gbif' | 'merged' | 'older' | 'filed'; name: string; key: number | null };
  let foundBy = $state<FoundBy | null>(null);
  /** Round 145 (GROWERS 44 a): a name Kew changed under this plant, by rule (`$core/name-change`), and the grower's answer kept with it. */
  let change = $state<NameChange | null>(null);
  const changeKept = $derived(!!a && !!change && nameKept(collection.settingRecord(nameKeptId(a.id)), change));
  const keepName = () => { if (a && change) void collection.put('setting', nameKeptId(a.id), { pair: pairOf(change) }); };
  /** A hybrid's parents, each with a species page when the corpus has one. */
  let parentLinks = $state<Array<{ name: string; slug: string | null }>>([]);
  $effect(() => {
    if (a) setCrumb([{ label: 'My plants', href: '/plants' }, { label: `${accNo(a)} · ${a.taxonName}${a.cultivar ? ` ‘${a.cultivar}’` : ''}` }]);
    return () => setCrumb([]);
  });
  /** The species behind the plant: its sheet, found by hash bucket (the server never learns the species), fetched again only when the name, the key or the parentage changes, never because the record was re-set; a late answer for a name no longer on the record is dropped. */
  let asked = 0;
  let askedFor = '';
  $effect(() => {
    if (!a) return;
    const name = a.taxonName, key = a.taxonKey ?? null, parentage = a.parentage ?? null;
    const want = `${name}\0${key}\0${parentage}`;
    if (want === askedFor) return; // the record was re-set (a watering, the key repaired) but the species is the same: nothing to ask again
    askedFor = want;
    const seq = ++asked;
    dossier = null; ref = 'loading'; foundBy = null; change = null;
    // Round 316: a new species' sheet is waited for afresh; the ceiling's timer is this ask's.
    if (sheetTimer) clearTimeout(sheetTimer);
    // Nothing is waited for when there is nothing to wait for: the sheet already in this page's memory (it comes before the
    // next paint, in its place); a device offline (the ask fails at once); or a hybrid with no space to compare, which can
    // draw neither card (a notice its sheet may still bring then goes to the foot).
    const noCards = kindOf(a) === 'hybrid' && !(a.locationId && collection.placeOf(a.locationId) && collection.conditions(a.locationId));
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    roomsHeld = !sheetInMemory(name) && !offline;
    if (sheetInMemory(name)) { sheetCeiling = true; sheetLate = false; }
    else if (offline || noCards) { sheetCeiling = true; sheetLate = true; }
    else {
      sheetCeiling = false; sheetLate = false;
      sheetTimer = setTimeout(() => { if (seq !== asked) return; sheetCeiling = true; if (ref === 'loading') sheetLate = true; }, SHEET_CEILING_MS);
    }
    const olderOf = a.olderOf ?? null;
    const recorded = recordedKind(a); // only where recorded for this `olderOf` (round eighty-seven, M1)
    (async () => {
      // A wrong key would have put another species' habitat under this plant, so the sheet is found by the name. The key
      // the reference gives is kept here, not written: a page that opens does not write to the log (round fifty-eight;
      // rule 5), and a key that differs is said below with a button to take it.
      let got = await sheetForNameOr(name, key);
      if (seq !== asked) return;
      change = got && got !== 'none' && !isUnreached(got) ? nameChange({ taxonName: name, taxonKey: key }, got) : null;
      let by: FoundBy | null = null;
      // A sheet filed under another name than the page's: GBIF's name for the plant's key, or a merged page's old name.
      if (got && got !== 'none' && !isUnreached(got) && !sameName(speciesOf(withoutSign(name)), speciesOf(withoutSign(got.name.scientific)))) by = { how: got.via === 'gbif' ? 'gbif' : 'merged', name: got.name.scientific, key: typeof got.gbif === 'number' ? got.gbif : null };
      // The page the add form or the import named for this name, carried in the record: asked by its own hash group.
      if (got === 'none' && olderOf && !sameName(olderOf, name)) {
        const o = await sheetForNameOr(olderOf, null);
        if (seq !== asked) return;
        if (o && o !== 'none' && !isUnreached(o)) {
          got = o;
          // GBIF's name for that page's own key is said as that, by the copy the build files under the name (round
          // eighty-six; review-w W1: the same name typed said "GBIF's name", imported said "An older name of").
          // A copy group not reached leaves the kind unknown: said as "Filed under", never as an older name it may not be
          // (round eighty-six, the final review: U3 on the plant's own page).
          // Where the group is not reached, the kind the form or the import recorded when it filed the plant stands in
          // (round eighty-seven, the deeper fix of U3: `olderKind`, read by `kindToSay`); with neither, "Filed under".
          const g = await gbifNamedOr(name);
          if (seq !== asked) return;
          by = { how: kindToSay(recorded, isUnreached(g) ? null : !!(g && g.slug === o.slug)) ?? 'filed', name: o.name.scientific, key: typeof o.gbif === 'number' ? o.gbif : null };
        }
      }
      foundBy = by;
      refWhy = isUnreached(got) ? got : null;
      const d = isUnreached(got) ? null : got;
      // The reference's GBIF key, which a plant's key is (round seventy-eight: the sheet's `key` is the page's id).
      refKey = d && d !== 'none' && typeof d.gbif === 'number' ? d.gbif : null;
      dossier = d === 'none' ? null : d;
      ref = d === 'none' ? 'none' : d ? 'ok' : 'unreachable';
    })();
    const ps = parents(parentage);
    // The parents the record states are shown at once, unlinked, and linked when the index answers: an empty list while it
    // was asked said "parentage not stated" of a hybrid whose parentage is stated (round sixty-two, second pass; the
    // self-review's N5, the grower review's 11).
    parentLinks = ps.map((pn) => ({ name: pn, slug: null }));
    entriesFor(ps.map((n) => slugify(n))).then((m) => { if (seq === asked) parentLinks = ps.map((pn) => ({ name: pn, slug: m?.has(slugify(pn)) ? slugify(pn) : null })); });
  });
  /** Round 309 (the reviewer's reply 15; rule 1): the habitat figures' sources and the day they were read, from the
   *  species' sheet as the species page's six read them (`sourceLineOf`); null where the climate is not read, and from a
   *  sheet built before round 309, which holds no day, the record says the species page gives it. */
  const habSrc = $derived(dossier?.climate.status === 'ok' && dossier.src ? sourceLineText(sourceLineOf(dossier.src)!) : null);
  /** A photograph of the species for the plant without one of its own: the index's thumb when the index was read, else the dossier's own first wild photograph. */
  const speciesThumb = $derived(prefs.referencePhotos ? dossier?.thumb : undefined); // a third-party request only when the grower switched it on (round twelve, A1)
  // Habitat versus here: the species' habitat figures, median with the 10th–90th span across the envelope cells, beside the bench's.
  const habitat = $derived.by(() => {
    if (!dossier || dossier.climate.status !== 'ok') return null;
    const c = dossier.climate;
    const m = c.months;
    const dli = (y: { dli?: number }[]) => y.map((x) => x.dli).filter((x): x is number => x != null);
    const dlis = dli(m), dli10 = dli(c.p10), dli90 = dli(c.p90);
    const ex = c.extremes ?? null;
    const exStatus = c.extremesStatus ?? null;
    const coldI = m.reduce((b, x, j) => (x.tmin < m[b].tmin ? j : b), 0);
    const sheet = cultivationSheet({ outside: c.outside, scientific: dossier.name.scientific, family: dossier.name.family, months: m, p10: c.p10, p90: c.p90, extremes: ex, extremesStatus: exStatus, extremesLapse: c.extremesLapse ?? null, landFraction: c.landFraction ?? null, lat: dossier.habitatLat ?? c.at.lat, units: u });
    return {
      dli: dlis.length ? { lo: Math.min(...dlis), hi: Math.max(...dlis), lo10: dli10.length ? Math.min(...dli10) : null, hi90: dli90.length ? Math.max(...dli90) : null } : null,
      night: { v: m[coldI].tmin, mo: coldI + 1, at: monthNames(tiedMonths(m.map((x) => x.tmin), false, (v) => temp(v, u, 1))), lo: c.p10[coldI].tmin, hi: c.p90[coldI].tmin }, // a tie names every month (round sixty-one; visitor 5)
      ex,
      exStatus,
      setAside: c.extremesLapse ? lapseCause({ months: m, extremes: c.extremesLapse }) : null,
      year: sheet.year,
      cells: c.cells
    };
  });
  /** This month at the habitat (round 179; the review hand-off's 74.4): the reader's month at the same point in the habitat's year. */
  /** The habitat's side of the equator where its months are drawn unmoved for a reader on the other side, or on a side not said (round 394: the small chart said "January to December" of a year that was not the reader's). */
  const habitatOwnSide = $derived.by((): boolean | null => { const at = readerLat(collection.locations), s = thisMonth?.south; return !thisMonth || thisMonth.moved || s == null || (at != null && at < 0 === s) ? null : s; });
  const thisMonth = $derived(dossier && kind !== 'hybrid' ? habitatMonth(dossier, Number(localDate().slice(5, 7)), readerLat(collection.locations)) : null);
  const cond = $derived(a?.locationId ? collection.conditions(a.locationId) : null);
  /** Provenance holds nothing stated (round 136: its line says "none yet"). */
  /** Round 205 (85.3): where it was collected, as one phrase in the reader's units, or null. */
  const collAt = $derived(a ? collectedAtWords(collectedAtOf(a as unknown as Record<string, unknown>), u === 'us' ? 'us' : 'metric') : null);
  // Round 207: a plant whose only stated facts are its own fields is not "none yet" (the merge run of 4 December found them hidden).
  const provEmpty = $derived(!!a && !a.sourceFrom && !a.sourceForm && !a.fieldNumber && (a.provenance ?? 'unknown') === 'unknown' && !a.sowingId && !a.nameAsReceived && kind !== 'hybrid' && !a.price && !a.sourceRef && !ident?.provType && !ident?.propHistory && !collAt && !ident?.collector && !ident?.collected && !ident?.exChain.length && !ident?.clone && !ident?.idLevel && !ident?.idBy && !earlier.length && !qualifier && accPlants.length < 2 && !collection.ownFields.some((o) => ownValue(a as unknown as Record<string, unknown>, o.key)));
  /** Provenance in one line: where from, the day, the field number; what else it holds is under the fold. */
  const provLine = $derived.by(() => {
    if (!a || provEmpty) return 'none yet';
    const parts = [a.sourceFrom ? `from ${a.sourceFrom}` : a.sourceForm ? `as ${a.sourceForm}` : '', a.acquired ?? '', a.fieldNumber ? `field no. ${a.fieldNumber}` : ''].filter(Boolean);
    return parts.length ? parts.join(' · ') : 'stated, under the fold';
  });
  /** The kinds of the plant's space and each above it, the space first (round 130): the lens's view is read from them. */
  const spaceKinds = $derived(a?.locationId ? collection.locationPath(a.locationId).reverse().map((l) => l.type ?? null) : []);
  /** Where on the space's path its light was set: a bench lit by its greenhouse's figure is not under a lamp (round 175; 66.3). */
  const spaceLampAt = $derived(a?.locationId ? lampAtOf(collection.locationPath(a.locationId).reverse()) : 0);
  /** The payoff card after the add form's save of this one plant (round 107): put away by Close or by leaving. */
  let payoffClosed = $state(false);
  const showPayoff = $derived(page.state.added === true && !payoffClosed);
  /** The habitat's side of every comparison on this page, as the species page reads it (round 359). */
  const beside = $derived(dossier?.climate.status === 'ok' ? besideHabitat(dossier.climate) : null);
  const payoffState = $derived(ref === 'loading' ? 'loading' : ref === 'unreachable' ? 'unreachable' : ref === 'none' || !dossier ? 'none' : dossier.climate.status !== 'ok' ? 'noclimate' : 'ok');
  const hereDli = $derived(cond?.ppfd != null ? cond.lightHours != null ? (cond.ppfd * cond.lightHours * 3600) / 1e6 : null : null);
  const r0 = (x: number) => x.toFixed(0);
  // Side by side, no verdict: a regional radiation figure and a climate percentile are facts about the
  // places the species is recorded, not measured tolerances of this plant. The comparison is shown; the judgement is the grower's.
  // The glossary's plain words in what the grower reads: "across the range", "a typical spot in the range", and what
  // "set aside" meant (round fifty-eight; the accessibility review).
  const lightCompare = $derived.by(() => {
    if (!habitat?.dli) return null;
    const d = habitat.dli;
    const sky = `open sky over the habitat ${r0(d.lo)}–${r0(d.hi)}\u00a0mol/m²/day across the year (median year${d.lo10 != null && d.hi90 != null ? `; across the range, ${habitat.cells} grid cells, ${r0(d.lo10)} to ${r0(d.hi90)}` : ''}; CHELSA)`;
    // Round 359: a reading with no hours is shown as the reading. It was taken as 12 hours of it, and said so.
    if (hereDli == null) return { here: null, text: cond?.ppfd != null ? `${cond.ppfd}\u00a0µmol/m²/s here when it was read, and no hours of light set, so no figure for the day; ${sky}` : `${sky}; no light figure for this space` };
    return { here: hereDli, text: `${r0(hereDli)}\u00a0mol/m²/day here, from this space's light${` over ${cond!.lightHours} hours`}; ${sky}` };
  });
  /**
   * Round 359: the sentence is `$core/beside`'s, the species page's own, and the habitat's two figures it chooses from
   * follow with their sources. The space's coldest was set beside the coldest month's nights and the cold floor.
   */
  const coldCompare = $derived.by(() => {
    if (!habitat || !beside) return null;
    const n = habitat.night;
    const night = ` The average nightly low in its habitat's coldest month (${n.at}) is ${temp(n.v, u, 1)}: the median year; across the range, ${habitat.cells} grid cells, ${tempN(n.lo, u)} to ${tempN(n.hi, u)}; CHELSA.`;
    // With no yearly lows, say why, as the species page and compare do: a refusal or a skip is not an absence (round eighteen, 8).
    const why = habitat.exStatus === 'refused' ? 'the daily extremes were not checked (NASA POWER did not answer when the species page was built)' : habitat.exStatus === 'skipped' ? 'the daily extremes were not asked for when the species page was built' : habitat.exStatus === 'sea' ? 'the daily extremes were read at a weather cell that is mostly sea and are not used (the species page says what that cell gave)' : habitat.exStatus === 'lapse' ? extremesWhyShort('lapse', habitat.setAside, u) : habitat.exStatus === 'coarse' ? extremesWhyShort('coarse', null, u) : habitat.ex ? "the species page's record does not hold them yet" : ''; // the cause that applied (round eighty-four; D1)
    const year = beside.yearLowC != null ? ` The average coldest night of the year where it grows wild is ${temp(beside.yearLowC, u, 1)}, over ${beside.years} years ${spotIn(beside.outside)} (NASA POWER).` : why ? ` No yearly lows: ${why}.` : '';
    const line = cond ? coldBeside({ name: collection.location(collection.placeOf(a?.locationId ?? '') ?? '')?.name ?? 'space', yours: cond, habitat: beside, units: u, on: 'plant' }) : null;
    if (!line) return { here: null, text: `${year}${night} The coldest this space gets is not set.`.trim() };
    return { here: cond!.floorC, text: `${line.text}${year}${night}` };
  });
  // The habitat rain season as a figure: the rain rule's reading in habitat months and shifted to this place's hemisphere. No verdict.
  const season = $derived.by(() => {
    if (!habitat?.year) return null;
    const y = habitat.year;
    // This place's coordinates, else the site set in Settings, else a chosen hemisphere, else a space's: the same order as the
    // species page. With none of them the habitat's months stand alone and the note says so (round 380): they were moved to "the north".
    const hereLat = cond?.lat ?? readerLat(collection.locations); // the place, the site, else the first place with coordinates, as the species page, the labels and Today do (round fifteen, 4; round sixty)
    const here = runs(forReader(y, hereLat), 'short');
    const home = `${runs(y.growMonths, 'short')} (${y.south ? 'S' : 'N'})`;
    // Named by where the hemisphere came from (round 225; 84.13): a hemisphere the grower chose is said as theirs.
    const from = cond?.lat != null ? 'space' : readerFrom(collection.locations);
    const shift = `shifted to ${from === 'space' ? 'this space' : from === 'site' ? 'your location' : from === 'choice' ? 'your hemisphere, as you said' : "your spaces' hemisphere"}: ${here}`;
    // The median year's total, named as that: the species page's glance card shows the median of the cells' own yearly
    // totals, a different figure (round sixty-three; the fix pass, R2 1).
    if (y.none) return { label: 'No season to read', note: `${rain(y.annualMm, u)} of rain in the median year${y.high ? ' (reads high)' : ''} and a flat temperature curve (${deltaT(y.rangeT, u)} of range): no rainy season and no cooler half (CHELSA).` };
    const same = !y.shiftable ? 'not shifted: no thermal season to reverse' : hereLat == null ? "the habitat's own months until you say which hemisphere you grow in" : (hereLat < 0) === y.south ? 'the same here' : shift;
    if (y.fog) return { label: 'No rainy season to read', note: `${rain(y.annualMm, u)} of rain in the median year${y.high ? ' (reads high)' : ''}; the temperature rule's cooler six months ${home}, ${same} (CHELSA).` };
    if (y.spread) return { label: 'Rain spread, no season', note: `70% of the rain takes ${y.growMonths.length} months, ${home} (CHELSA).` };
    if (y.flat) return { label: `Rain ${home}, flat temperature`, note: `a sharp rainy season in a temperature curve that moves ${deltaT(y.rangeT, u)}; ${same} (CHELSA).` };
    if (y.grow === 'even') return { label: `Rain ${home}, neither winter nor summer`, note: `the wet season sits at the year's mean temperature; ${same} (rain rule, CHELSA).` };
    if (y.grow === 'rainy') return { label: `Rain ${home}`, note: `a rainy season, on average ${y.summerRain != null ? 'warmer' : 'cooler'} than the dry months; ${same} (rain rule, CHELSA).` };
    return { label: `${y.grow === 'winter' ? 'Winter' : 'Summer'} rain ${home}`, note: `${same} (rain rule, CHELSA).` };
  });
  /** Why no growing season is suggested, for the plant's growing-season line (round eighty-seven, t3): the reading's own reason, or why there is no reading. */
  const seasonWhy = $derived(habitat?.year ? (habitat.year.frozen ? 'its habitat\'s wet season has nights below freezing, so no months are offered from it' : habitat.year.none ? 'its species page reads no season for its habitat' : habitat.year.flat ? 'its habitat\'s temperature curve is flat, so no months are offered from it' : habitat.year.grow === 'even' ? 'its habitat\'s rainy season is neither the cooler nor the warmer half of the year, so no months are offered from it' : null) : kind === 'hybrid' ? 'a hybrid has no one habitat to read it from' : dossier && dossier.climate.status !== 'ok' ? 'its species page has no habitat climate to read it from' : ref === 'unreachable' ? 'the species reference was not reached, so no months were read' : ref === 'none' ? 'no species page to read it from' : null);
  /* ---- move ---- */
  let moving = $state(false);
  let moveTo = $state<string | null>(null);
  /** A Move under way: a second press waits for nothing and writes nothing (round sixty-seven; triage-66 R11: two presses wrote two moves and two lines). */
  let moveBusy = $state(false);
  async function doMove() {
    if (moveBusy) return;
    moveBusy = true;
    try {
      // This panel's own picker only: the Edit form's unsaved new place is not made by a Move (round sixty-seven; triage-66 R12).
      // A new place still being written, or named and not added: moved to it, not left where it was. One that could not be
      // made says why in the picker, and nothing is moved.
      try { await settlePlaces('mv-loc'); } catch { return; }
      if (!a || (moveTo ?? null) === (a.locationId ?? null)) { moving = false; return; }
      const to = moveTo ?? null;
      const { undo } = await collection.movePlantsUndoable([id], to); // the place and the line in one commit (round forty-nine, 1), with the way back (round fifty-one, 4)
      moving = false;
      toast.show(to ? `Moved to ${collection.locationName(to)}` : 'Space cleared', 8000, { label: 'Undo', run: () => { void undo().then(() => toast.show('Undone: back where it was.'), () => toast.show('The Undo was not saved; the plant is where it was moved.')); } });
    } catch {
      /* the write was refused: the page says so from lastWriteError, and the panel stays open to try again */
    } finally {
      moveBusy = false;
    }
  }
  // Round 394: Today's frost lines link a plant with no space here with ?space=1, and its Move box is open.
  let spaceAsked = '';
  $effect(() => {
    const at = page.url.pathname + page.url.search;
    if (!a || spaceAsked === at || page.url.searchParams.get('space') !== '1') return;
    spaceAsked = at;
    if (collection.placeOf(a.locationId)) return;
    moveTo = null; moving = true;
    void focusNext('#mv-loc');
  });
  // Come to from another page, the layout puts the focus on the page's content once the move is over: the box takes it after that.
  afterNavigate(() => { if (moving && page.url.searchParams.get('space') === '1') void focusNext('#mv-loc'); });
  const daysAgo = (d: string | null | undefined) => (d ? daysBetween(d) : null);
  const lastOf = (t: string) => events.find((e) => e.t === t)?.d ?? null;
  const sinceWater = $derived(daysAgo(collection.lastWatered(id))); // the collection's figure: a future-dated line is not a watering (round twenty-five, 1)
  const careDays = $derived(a ? collection.careDays(a) : 0); // and when nothing is logged, the days since the record was made: the same figure the list and Today count (round twenty-six, 6)
  const seen = $derived(daysAgo(collection.lastSeen(id)));
  const lastMeasure = $derived(events.find((e) => e.t === 'measure' && e.measures));
  const firstMeasure = $derived([...events].reverse().find((e) => e.t === 'measure' && e.measures));
  const sizeKey = $derived(lastMeasure ? (['diam', 'h', 'caudex', 'spread', 'heads', 'leaves'].find((k) => lastMeasure.measures?.[k] != null) ?? null) : null);
  const growth = $derived(sizeKey && lastMeasure && firstMeasure && firstMeasure !== lastMeasure && firstMeasure.measures?.[sizeKey] != null ? lastMeasure.measures![sizeKey] - firstMeasure.measures![sizeKey] : null);
  // The id card's one primary action is the species page; editing, the label and propagation are behind "More", which
  // closes on a choice, Escape, or a tap outside (improvements, 7).
  let cardMenu = $state(false);
  let cardMenuBtn = $state<HTMLButtonElement | null>(null);
  const autofocusFirst = (el: HTMLElement) => {
    el.querySelector<HTMLElement>('[role=menuitem]')?.focus();
  };
  /** A menu's keys: arrows move, Home and End jump, Tab leaves and closes (round twenty, 11). */
  function menuKeys(e: KeyboardEvent) {
    const items = Array.from((e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role=menuitem]'));
    const i = items.indexOf(document.activeElement as HTMLElement);
    const go = (n: number) => { e.preventDefault(); items[(n + items.length) % items.length]?.focus(); };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(items.length - 1);
    else if (e.key === 'Tab') closeCardMenu();
  }
  function closeCardMenu(refocus = false) {
    cardMenu = false;
    if (refocus) cardMenuBtn?.focus();
  }
  /** Whether the first screen has a picture: the grower's own, or the reference's where it is shown. Without one there is no hero; a tile beside the name stands in (improvements, 4). */
  const hasHero = $derived(!!cover || (!!speciesThumb && !thumbFailed));
  /**
   * The reference's photograph's room, held while the sheet is asked (round seventy-nine, after round seventy-eight's
   * offer line): with the reference's photographs switched on, the species' photograph arrived as a hero above the card
   * and moved the card and the verb bar down by its height. Held where a hero is the likely answer: the grower shows the
   * reference's photographs, the plant has no photograph of its own, and it is not a hybrid (which has no sheet of its
   * own); 6,318 of the reference's 8,947 species (71 %) have a photograph. Where none comes (a species without one, a
   * name the reference does not hold or could not be asked for, a picture that does not load), the room is kept for the
   * visit with a line saying why (round 316, below): nothing under it moves.
   */
  const heroHeld = $derived(!hasHero && !cover && prefs.referencePhotos && asSpecies && (ref === 'loading' || roomsHeld || !!speciesThumb));
  /**
   * Round 316 (D75): a hero room held, or a species photograph drawn, is kept for the visit when none comes or it fails to
   * load: one muted line in the room says why, beside the hero's own "add your own" (rule 2: not reached is never "none").
   * The card and the bar no longer move up by the hero's height.
   */
  const heroKeptWords = $derived(ref === 'loading' ? null : speciesThumb && thumbFailed ? 'The reference\u2019s photograph did not load' : ref === 'unreachable' ? 'The reference was not reached, so its photograph was not asked for' : ref === 'none' ? 'No species page under this name, so no reference photograph' : 'The reference has no photograph of this species');
  /** The first screen is laid out for a hero: one shown, or one's room held. */
  const heroRoom = $derived(hasHero || heroHeld);
  const offerWhat = $derived(compared ? 'the reference’s photograph of the species it is compared with' : 'the reference’s photograph of this species');
  // One date style on the page, the log's: the card said "4 Oct 2026" over a log of "2026-10-15" (round sixty; the grower review, 16).
  const fmtDate = (d: string | null | undefined) => d ?? '';
  // What a new plant's page is missing: a place, a photograph, a first measurement. Each line goes when it is done; the card goes when one line is left.
  // Round 119 (MYPLANTS 27 b): three small steps in a row, Placed, Photograph, First measurement, each marked once done,
  // shown on a growing plant until all three are. The site is not a step on a plant (round fifty-eight).
  const setup = $derived.by(() => {
    if (!a || a.status !== 'growing') return [];
    const rows: { k: string; t: string; done: boolean; go: () => void }[] = [
      { k: 'place', t: collection.placeOf(a.locationId) ? 'Placed' : 'Give it a space', done: !!collection.placeOf(a.locationId), go: () => { moveTo = null; moving = true; } },
      { k: 'photo', t: 'Photograph', done: photos.length > 0, go: addOwnPhoto },
      { k: 'measure', t: 'First measurement', done: !!lastMeasure, go: () => quick('measure') }
    ];
    return rows.every((r) => r.done) ? [] : rows;
  });
  const provLabel = (p: string | null | undefined) => (p === 'wild' ? 'wild-collected' : p === 'f1' ? 'F1, raised from wild-collected seed' : p === 'fn' ? 'cultivated seed (Fn)' : p === 'veg' ? 'vegetative' : 'provenance not stated');
  let logOpen = $state(false);
  /** The toast after a log line: "Watering recorded", not "Watered recorded" (round twenty-two, 21). */
  const recordedText = (label: string) => ({ Watered: 'Watering recorded', 'Looked at, left dry': 'Recorded: looked at, left dry', Fed: 'Feeding recorded', Treated: 'Treatment recorded', Repotted: 'Repotting recorded', Measured: 'Measurement recorded', Flowered: 'Flowering recorded', Note: 'Note recorded', Died: 'Death recorded', Pruned: 'Pruning recorded', Moved: 'Move recorded', 'Set fruit': 'Fruit set recorded', 'Set seed': 'Seed set recorded' } as Record<string, string>)[label] ?? `${label} recorded`;
  /** Water is one tap: a watering today, with an Undo for a few seconds; a watering with a date or a note goes through Log (round forty-nine, 3). */
  let wateringNow = $state(false);
  async function waterNow() {
    if (wateringNow) return;
    // A watering already recorded today is not recorded again: two taps are one watering, as the grower means them (round fifty-two, 3).
    const already = events.find((e) => e.t === 'water' && e.d === localDate());
    if (already) { toast.show('Already recorded as watered today.'); return; }
    wateringNow = true;
    try {
      const ev = await collection.addEvent({ acc: id, d: localDate(), t: 'water' });
      toast.show('Watering recorded', 8000, { label: 'Undo', run: () => { void collection.removeEvents([ev.id]).then(() => toast.show('Undone: the watering line removed.')); } });
    } finally {
      wateringNow = false;
    }
  }
  /** Archive asks once: it is one tap on the bar, and it takes the plant off every list (round forty-nine, 3). */
  let confirmArchive = $state(false);
  function quick(t: EventType) {
    // A draft kept by Back reopens as it was left, its kind and date too, from "Record…" (round eighty-four; review-p P6);
    // a verb's own button opens its own kind, with the words typed.
    const k = kept;
    kept = null;
    et = k && t === 'note' ? k.et : t;
    ed = k && t === 'note' ? k.ed : localDate(); // today as of opening the form, not as of loading the page (round twenty-four, 2)
    moreKinds = false;
    logOpen = true;
    // The first thing to fill: a measurement's first figure, a treatment's product, else the note. "Record…" opens on the row of kinds,
    // which is asked first (round 457; an outside review: the note had the focus, and a phone's keys covered the kinds); a draft on its words.
    setTimeout(() => (document.querySelector<HTMLElement>(t === 'note' && !k ? '#ev-kinds input:checked' : t === 'measure' ? '.measures input' : t === 'treat' || t === 'feed' ? '#ev-used' : t === 'repot' ? '#ev-pot' : t === 'cold' ? '#ev-low' : '#ev-note') ?? document.getElementById('ev-note'))?.focus(), 0);
  }
  /** After a record or a cancel, focus returns to the verb bar and the log line is announced, so a keyboard user is not dropped on the page body. */
  /** The Undo a recorded death offers (round sixty). */
  let deathUndo: { label: string; run: () => void } | null = null;
  /**
   * How the Record form closed (round eighty-four; review-p P6): `cancel`, its Cancel button, drops what was typed; `back`,
   * the browser's Back or Escape (on Android the gesture that puts a keyboard or a sheet away), keeps it for the next
   * "Record…" and says so, with a way back into it. A line recorded has cleared it already.
   */
  function closeLog(recorded?: string, how: 'cancel' | 'back' = 'cancel') {
    logOpen = false;
    if (correcting) { correcting = null; clearDraft(); deathUndo = null; setTimeout(() => document.querySelector<HTMLElement>('.quickbar button')?.focus(), 0); return; }
    if (correctUndo) { const cu = correctUndo; correctUndo = null; toast.show('Line corrected.', 8000, cu); setTimeout(() => document.querySelector<HTMLElement>('.quickbar button')?.focus(), 0); return; }
    if (recorded) toast.show(recorded, 2400, deathUndo);
    else if (how === 'cancel') clearDraft();
    else if (draftTyped()) {
      kept = { et, ed };
      toast.show('Record closed. What you typed is kept: “Record…” opens it again.', 8000, { label: 'Open it', run: () => quick('note') });
    }
    deathUndo = null;
    setTimeout(() => document.querySelector<HTMLElement>('.quickbar button')?.focus(), 0);
  }
  // Back closes the Record form and stays on the plant (round eighty-one; the phone review's 8), keeping what was typed (round eighty-four; P6).
  const recordLayer = backLayer('record', () => logOpen, () => closeLog(undefined, 'back'));
  /** The kind and date of a draft Back kept, for the next "Record…". */
  let kept: { et: EventType; ed: string } | null = null;
  const draftTyped = () => !!(enote.trim() || eused.trim() || ecause.trim() || (!esame && mediumSet(emed)) || numberOrNull(elow) != null || numberOrNull(epot) != null || Object.values(measures).some((v) => numberOrNull(v) != null) || epollen || escion || estock);
  function clearDraft() {
    enote = ''; eused = ''; ecause = ''; measures = {}; epot = ''; emed = emptyMedium(); esame = true; elow = ''; eroots = ''; eoutcome = ''; evmsg = '';
    epollen = null; escion = null; estock = null;
    kept = null;
    typedIn = null;
    coldIn = null;
  }
  // A draft is this plant's: the page is kept when another plant's page opens, and must not carry it there.
  $effect(() => { void id; untrack(clearDraft); });
  $effect(() => {
    const any = numberOrNull(epot) != null || Object.values(measures).some((v) => numberOrNull(v) != null);
    const low = numberOrNull(elow) != null;
    untrack(() => { typedIn = any ? (typedIn ?? lu) : null; coldIn = low ? (coldIn ?? u) : null; });
  });
  // The measuring form left for Settings by its own link, and come back to (round 436): opened again as it was.
  beforeNavigate((nav) => {
    if (!a || !logOpen || et !== 'measure' || nav.willUnload || nav.to?.url.pathname !== '/settings' || !(draftTyped() || correcting || ed !== localDate())) return;
    keepMeasure({ acc: a.id, d: ed, note: enote, measures: $state.snapshot(measures), unit: flu, line: correcting });
    nav.complete.catch(dropMeasure);
  });
  const accId = $derived(a?.id);
  $effect(() => {
    if (!accId) return;
    untrack(() => {
      const m = takeMeasure(accId);
      if (!m) return;
      const was = m.line ? events.find((x) => x.id === m.line) : undefined;
      if (m.line && !was) return; // the line has been removed since
      if (was) openEdit(was); else { clearDraft(); et = 'measure'; logOpen = true; }
      ed = m.d; enote = m.note; measures = m.measures; typedIn = m.unit;
      void tick().then(() => document.getElementById('ev-units')?.scrollIntoView({ block: 'center' }));
    });
  });
  const propagations = $derived(collection.propagationsOf(id));

  let et = $state<EventType>('water');
  /** The kinds a grower records most stand first and the rest behind "More" (round 457; an outside review: sixteen chips at once); a kind behind it that is on, or a line being corrected, shows them. */
  const FIRST_KINDS: readonly string[] = ['water', 'repot', 'flower', 'feed', 'cold', 'note'];
  const REST_KINDS = Object.keys(EVENT_LABEL).filter((k) => ![...FIRST_KINDS, 'audit', 'germinate', 'potup', 'loss', 'propagate', 'acquire'].includes(k));
  let moreKinds = $state(false);
  const kindsShown = $derived([...FIRST_KINDS, ...(moreKinds || !FIRST_KINDS.includes(et) ? REST_KINDS : [])] as EventType[]);
  $effect(() => { if (!FIRST_KINDS.includes(et)) moreKinds = true; }); // they stay for the visit to the form, so the arrows do not take them away
  function showKinds() { moreKinds = true; void focusNext(`#ev-kinds input[value="${REST_KINDS[0]}"]`); }
  let ed = $state(localDate());
  let enote = $state('');
  let eused = $state('');
  let ecause = $state('');
  let measures = $state<Record<string, string | number | null>>({});
  // A repot's pot size and medium, both optional, beside its free-text note (round fifty-eight; the grower review).
  let epot = $state<string | number | null>('');
  /** Round 138 (GROWERS 32 a): a repot's medium as the group, "Same medium" by default where the plant holds one; a change is written on the line, its day the medium's date, and becomes the plant's own. */
  let emed = $state<Medium>(emptyMedium());
  let esame = $state(true);
  let emedKey = $state(0);
  /** Round 138 (GROWERS 32 b): a cold night's lowest, in the reader's unit; the roots then; the outcome. */
  let elow = $state<string | number | null>('');
  let eroots = $state('');
  let eoutcome = $state('');
  /** The medium the plant is in now, and the coldest night it came through (round 138). */
  const medHere = $derived(fromFlat(a));
  /** Round 394: the pot it is in now, the newest of what the Repotted lines and the plant's own Pot say, with its day; the one before it is said beside it. */
  const pots = $derived(potNow({ pot: a?.medPot, on: a ? collection.setOn('accession', id, 'medPot') : null, at: collection.stampOf('accession', id, 'medPot') }, events, (mm) => `${lenN(mm)} ${lu}`, (e) => collection.stampOf('event', e, 'd')));
  /** The medium as shown: its mix, and the pot now. */
  const medShown = $derived({ ...medHere, pot: pots.now?.text ?? '' });
  const medHistory = $derived(events.filter((e) => e.t === 'repot' && mediumSet(fromFlat(e))).sort((x, y) => (x.d < y.d ? 1 : -1)));
  const coldLines = $derived(events.filter((e) => e.t === 'cold'));
  const coldest = $derived(cameThrough(coldLines));
  let medEditing = $state(false);
  let medDraft = $state<Medium>(emptyMedium());
  let medMsg = $state('');
  function startMedium() { medDraft = { ...medShown }; medMsg = ''; medEditing = true; void focusNext('#pm input'); }
  async function saveMedium(e: SubmitEvent) {
    e.preventDefault();
    const q = mediumProblem(medDraft);
    if (q) { medMsg = q.text; return; }
    // The Pot box opens on the pot now, which may be a Repotted line's; left as it was, it is not written as the plant's own (round 394).
    const { medPot, ...mix } = toFlat(medDraft);
    await collection.put('accession', id, medDraft.pot === medShown.pot ? mix : { ...mix, medPot });
    if (a && mediumSet(medDraft)) rememberMedium(accNo(a), medDraft);
    medEditing = false;
    // A Repotted line's pot is the line's: clearing the boxes here leaves it, and the message says where it is put right (round 399).
    toast.show(mediumSet(medDraft) ? 'Medium saved.' : pots.now?.repot ? `Medium cleared. The pot is the Repotted line's of ${pots.now.d}: correct it in the log.` : 'Medium cleared: not recorded.');
  }
  // The repot's medium starts as the plant's own each time the kind is chosen.
  $effect(() => { if (et === 'repot') untrack(() => { emed = { ...fromFlat(a), pot: '' }; esame = true; emedKey++; }); });
  /** A pollinate line's pollen parent, which makes it a cross; a graft line's scion and stock plants (round eighty-seven, F4). Each one of the grower's plants, or none. */
  let epollen = $state<string | null>(null);
  let escion = $state<string | null>(null);
  let estock = $state<string | null>(null);
  let editingNotes = $state(false);
  let notesDraft = $state('');
  let notesBase = ''; // the text the editor opened on: a text that changed underneath it (another tab, a pull) is logged before it is written over (round twenty-four, 1)
  let notesBaseStamp: string | null = null; // and its stamp, which the saved edit carries as `notesBase` so other devices know what it was made from (round twenty-five, 2)
  let myNotesDraft = $state('');
  let editingMy = $state(false);

  /* ---- edit the record ---- */
  let editing = $state(false);
  /** The species' key while editing: kept when the name is untouched, cleared by typing, set again by picking a suggestion. */
  let edKey = $state<number | null>(null);
  /**
   * A name typed in the edit is checked under the Save press, as the add form's is (round eighty-six, the final review's
   * U4; plants/new's C2): a Save before the name check had concluded filed the picker's key as it stood, none.
   * `edArmed`: the picker's line has said what the next Save keeps, so it keeps it.
   */
  let edChecking = $state(false);
  let edArmed = $state(false);
  let edPicker = $state<{ check: () => Promise<boolean>; olderFirst: () => Promise<boolean>; olderAnswer: () => string | null } | null>(null);
  let f = $state({ taxonName: '', knownAs: '', cultivar: '', nameKind: 'species' as string, parentage: '', nameAsReceived: '', fieldNumber: '', provenance: 'unknown' as string, acquired: '', sourceFrom: '', sourceForm: '', price: '', waterDays: '', locationId: null as string | null, clone: '', exChain: '', collector: '', collected: '', provType: '', propHistory: '', idLevel: '', idBy: '', idOn: '', motherAcc: null as string | null, motherHow: 'offset' as string, locality: '', collLat: '', collLon: '', collAlt: '' });
  /** Whether the Collector's record fold opens with the form: only when one of its fields holds something (round 181). */
  let recOpen = $state(false);
  function startEdit() {
    if (!a) return;
    edDateMsg = ''; // a refusal belongs to the edit that was refused, not to the next one opened (round twenty-seven, R2-2)
    edKey = a.taxonKey ?? null;
    edArmed = false;
    f = { taxonName: a.taxonName, knownAs: a.knownAs ?? '', cultivar: a.cultivar ?? '', nameKind: a.nameKind && !['species', 'cultivar', 'hybrid'].includes(a.nameKind) ? a.nameKind : kindOf(a), parentage: a.parentage ?? '', nameAsReceived: a.nameAsReceived ?? '', fieldNumber: a.fieldNumber ?? '', provenance: a.provenance ?? 'unknown', acquired: a.acquired ?? '', sourceFrom: a.sourceFrom ?? '', sourceForm: a.sourceForm ?? '', price: a.price ?? '', waterDays: a.waterDays != null ? String(a.waterDays) : '', locationId: a.locationId ?? null, clone: a.clone ?? '', exChain: exChainText(ident?.exChain ?? []), collector: a.collector ?? '', collected: a.collected ?? '', provType: typeof a.provType === 'string' ? a.provType : '', propHistory: typeof a.propHistory === 'string' ? a.propHistory : '', idLevel: typeof a.idLevel === 'string' ? a.idLevel : '', idBy: a.idBy ?? '', idOn: a.idOn ?? '', motherAcc: linkId(a.motherAcc, a.id), motherHow: a.motherHow ?? 'offset', locality: a.locality ?? '', collLat: a.collLat != null ? String(a.collLat) : '', collLon: a.collLon != null ? String(a.collLon) : '', collAlt: a.collAltM != null ? String(a.collAltM) : '' };
    fOpen = { ...f };
    ownF = Object.fromEntries(OWN_KEYS.map((k) => [k, (a as unknown as Record<string, unknown>)[k] as string ?? ''])); ownOpen = { ...ownF };
    recOpen = !!(f.provType || f.propHistory || f.collector || f.collected || f.locality || f.collLat || f.collAlt || f.exChain || f.clone || f.idLevel || f.idBy || f.idOn);
    edIdentMsg = '';
    edWaterMsg = '';
    editing = true;
    void focusNext('#ed-name'); // the first field, so a keyboard user who chose Edit from the menu lands in the form (round twenty, 11)
  }
  /** Round 207: the grower's own fields in the form, and as it opened. */
  let ownF = $state<Record<string, string>>({});
  let ownOpen: Record<string, string> = {};
  /** The form as it opened: only the fields the grower changed in it are written, so a form open while another tab or a sync changed the record does not write the old values back over the new (round fifty-two, 4). */
  let fOpen = {} as typeof f;
  /** The stored acquisition date when it is not a whole day (a year, a year and month): the form keeps it unless a day is picked. */
  const partialAcquired = $derived(a?.acquired && !/^\d{4}-\d{2}-\d{2}$/.test(a.acquired) && f.acquired === (a.acquired ?? '') ? a.acquired : null);
  let edDateMsg = $state('');
  let edWaterMsg = $state('');
  /** Why the identity and provenance fields cannot be saved as typed (round eighty-seven, t1), said under them. */
  let edIdentMsg = $state('');
  /** The rhythm this plant follows when it sets none: its place's, inherited down the tree, else none (round 175: no default). */
  const inheritedRhythm = $derived(a ? collection.rhythm({ ...a, waterDays: null }) : null);
  // The record's form asks only when a field differs from how it opened, as the notes and the species page's editor do: an
  // Edit opened and left untouched asked "What you typed here will be lost" with nothing typed, and a reload or an address
  // typed asked the browser's "Leave site?" (round sixty-four; the Firefox run, whose goto from an untouched form was refused).
  const edChanged = () => (Object.keys(f) as Array<keyof typeof f>).some((k) => f[k] !== fOpen[k]);
  const formDirty = () => (editing && edChanged()) || (editingNotes && notesDraft.trim() !== (notesBase ?? '').trim()) || (editingMy && myNotesDraft.trim() !== myNotesOpen.trim());
  // A half-done form is not lost to a tab-bar tap or a reload without asking (round fifty-two, 4; the Add form has had this since round forty-nine).
  beforeNavigate((nav) => {
    if (!formDirty() || nav.type === 'leave' || nav.willUnload) return;
    if (!confirm('Leave this page? What you typed here will be lost.')) nav.cancel();
  });
  function guardUnload(e: BeforeUnloadEvent) {
    if (formDirty()) e.preventDefault();
  }
  /** A Save under way: a second press writes nothing (round sixty-seven; triage-66 R11). */
  let saveBusy = $state(false);
  async function saveEdit() {
    if (saveBusy) return;
    saveBusy = true;
    try { await saveEditNow(); } catch { /* refused: the page says so from lastWriteError, and the form stays open */ } finally { saveBusy = false; }
  }
  async function saveEditNow() {
    if (!a) return;
    // A date after today is a typo, and the number a plant carries is minted for its acquisition year (round twenty-six, 3).
    // Only a date this edit typed is judged: a plant whose stored date is already in the future (an older file) can still have its price or place edited, and the date corrected when the grower gets to it (round twenty-eight, 0).
    edDateMsg = f.acquired && f.acquired !== (a.acquired ?? '') && f.acquired > localDate() ? `${f.acquired} is in the future.` : f.acquired && f.acquired !== (a.acquired ?? '') && f.acquired < '1900-01-01' ? `${f.acquired} is before 1900.` : '';
    if (edDateMsg) { document.getElementById('ed-date')?.focus(); return; }
    // The plant's own watering rhythm: blank follows its place; a figure is whole days, 1 to 365, as the place form takes it (round fifty-eight; the grower review).
    const wd = f.waterDays.trim() === '' ? null : Number(f.waterDays);
    edWaterMsg = wd != null && (Number.isNaN(wd) || wd < 1 || wd > 365) ? `${f.waterDays.trim()} is not a number of days from 1 to 365; leave it blank to follow its space.` : '';
    if (edWaterMsg) { document.getElementById('ed-waterdays')?.focus(); return; }
    // The collection and identification days, each a day, a month or a year, not after today; ITF2's codes as ITF2 allows
    // them together and with the provenance word (round eighty-seven, t1; $core/identity's itf2Problem).
    const collectedT = f.collected.trim(), idOnT = f.idOn.trim();
    const collectedOut = collectedT ? readPartialDate(collectedT) : null, idOnOut = idOnT ? readPartialDate(idOnT) : null;
    const dayWord = (t: string, d: string | null, what: string) => (!t ? '' : !d ? `${what} "${t}" is not a day, a month or a year (2019-03-07, 2019-03 or 2019).` : d > localDate().slice(0, d.length) ? `${what} ${d} is in the future.` : '');
    const ptOut = (PROV_TYPES as readonly string[]).includes(f.provType) ? (f.provType as ProvType) : null, phOut = (PROP_HISTORIES as readonly string[]).includes(f.propHistory) ? (f.propHistory as PropHistory) : null;
    const itfTouched = f.provType !== fOpen.provType || f.propHistory !== fOpen.propHistory || f.provenance !== fOpen.provenance;
    edIdentMsg = (collectedT !== fOpen.collected ? dayWord(collectedT, collectedOut, 'Collected') : '') || (idOnT !== fOpen.idOn ? dayWord(idOnT, idOnOut, 'Identified on') : '') || (itfTouched ? (itf2Problem(f.provenance, ptOut, phOut) ?? '').replace(/^./, (c) => c.toUpperCase()) : '');
    if (edIdentMsg && !/\.$/.test(edIdentMsg)) edIdentMsg += '.';
    if (edIdentMsg) { document.getElementById('ed-prov')?.focus(); return; }
    // Round 205: the collection point both halves or neither, each read as degrees; the altitude in metres or feet.
    const cLatT = f.collLat.trim(), cLonT = f.collLon.trim(), cAltT = f.collAlt.trim();
    const cLat = cLatT ? readCoord(cLatT, 'lat') : null, cLon = cLonT ? readCoord(cLonT, 'lon') : null, cAlt = cAltT ? readAlt(cAltT) : null;
    edIdentMsg = cLatT && cLat == null ? `Latitude "${cLatT}" is not read as degrees (-25.41, 25.41 S or 25°24'S).` : cLonT && cLon == null ? `Longitude "${cLonT}" is not read as degrees (-70.48, 70.48 W or 70°29'W).` : !!cLatT !== !!cLonT ? 'A point needs both its latitude and its longitude.' : cAltT && cAlt == null ? `Altitude "${cAltT}" is not read as metres or feet between ${ALT_RANGE.min} and ${ALT_RANGE.max}\u00a0m.` : '';
    if (edIdentMsg) { recOpen = true; setTimeout(() => document.getElementById(edIdentMsg.startsWith('Altitude') ? 'ed-coll-alt' : edIdentMsg.startsWith('Longitude') ? 'ed-coll-lon' : 'ed-coll-lat')?.focus(), 0); return; }
    // A name this edit typed, as the add form checks it (plants/new's `save`), before anything is made or written: a name
    // nothing resolved is kept on the Save after the picker's line has said so, and an older name of a page is asked
    // about once. A name left as it opened is not asked again, nor a cross, nor a name with "cf." or "aff.".
    const nameTyped = !!f.taxonName.trim() && f.taxonName !== fOpen.taxonName;
    const pTyped = parseName(f.taxonName.trim());
    if (nameTyped && f.nameKind !== 'hybrid' && pTyped.kind !== 'hybrid' && !pTyped.qualifier) {
      edChecking = true;
      try {
        if (!edArmed && (edPicker ? !(await edPicker.check()) : !edKey)) { edArmed = true; return; }
        if (!edArmed && (await edPicker?.olderFirst())) { edArmed = true; return; }
      } finally {
        edChecking = false;
      }
    }
    // The page the picker's line named, when the name is filed as typed after it (`olderOf`, as the add form carries it).
    const olderNamed = nameTyped ? (edPicker?.olderAnswer() ?? null) : null;
    // This form's own picker only (round sixty-seven; triage-66 R12); a place that could not be made says why there, and nothing is saved.
    try { await settlePlaces('ed-loc'); } catch { return; }
    if (!a) return;
    const moved = (f.locationId ?? null) !== (a.locationId ?? null);
    // The name as the add form files it: a hybrid is filed under its genus (or nothogenus) with the cross as parentage and
    // no species key, since it has no habitat of its own; an edit into a hybrid must not keep the species' name, key and
    // climate (round twenty-three, 1).
    const typed = f.taxonName.trim() || a.taxonName;
    const p = parseName(typed);
    const hybrid = f.nameKind === 'hybrid' || p.kind === 'hybrid';
    // A nothospecies ("× Graptoveria titubans", filed as "Graptoveria titubans" with the hybrid kind) keeps its epithet: only a cross written out, or a bare genus, files as the genus (round twenty-five, 3).
    const taxonName = hybrid ? (p.kind === 'hybrid' ? p.scientific : p.epithet ? p.scientific : p.genus || typed) : typed;
    // A hybrid's key goes only when its name changes: an edit to a nothospecies' price keeps the key the list gave it (round twenty-four, 5).
    const taxonKey = hybrid && taxonName !== a.taxonName ? null : f.taxonName.trim() ? edKey : (a.taxonKey ?? null);
    const nameKind = hybrid ? 'hybrid' : f.nameKind;
    const parentage = hybrid ? f.parentage.trim() || p.parentage || null : null; // a nothospecies' parentage is what the grower states, never its own name (round twenty-six, 1)
    const wasKind = kindOf(a); // read before the write: `a` is the live record and says the new kind once it is saved
    const renamed = taxonName !== a.taxonName || (f.cultivar.trim() || null) !== (a.cultivar ?? null) || nameKind !== wasKind;
    // A change of identity is provenance: the old name goes in the log, and into "name as received" if that was empty (round twenty-three, 3).
    const oldFull = `${a.taxonName}${a.cultivar ? ` '${a.cultivar}'` : ''}`;
    const newFull = `${taxonName}${f.cultivar.trim() ? ` '${f.cultivar.trim()}'` : ''}`;
    // A field the record never had, left on the form's default, is not written: a price edit wrote `nameKind: species`
    // and `provenance: unknown` on a plant that had neither, two claims the grower never made (round thirty-five, R1-5).
    const nameKindOut = a.nameKind == null && !hybrid && f.nameKind === kindOf(a) ? null : nameKind;
    const provenanceOut = a.provenance == null && f.provenance === 'unknown' ? null : f.provenance;
    const kindWord = nameKind === 'hybrid' ? 'a hybrid' : nameKind === 'cultivar' ? 'a cultivar' : 'a species';
    // The edit, its rename note, its move line and the acquired line it restates are one commit (round fifty-one, 3).
    const lines: Array<Omit<PlantEvent, 'id'>> = [];
    if (renamed) lines.push({ acc: id, d: localDate(), t: 'note', note: oldFull !== newFull ? `Renamed from ${oldFull} to ${newFull}${nameKind !== wasKind ? ` (now ${kindWord})` : ''}` : `Now recorded as ${kindWord}`, auto: true });
    if (moved && f.locationId) lines.push({ acc: id, d: localDate(), t: 'move', note: `to ${collection.locationName(f.locationId)}` });
    // The log's "Acquired" line is the same fact as the card's date and source: it follows an edit rather than keeping the old one.
    const acq = events.find((e) => e.t === 'acquire');
    const newDate = f.acquired || null, newNote = f.sourceFrom.trim() ? `from ${f.sourceFrom.trim()}` : null;
    const also = acq && newDate && (acq.d !== newDate || (acq.note ?? null) !== newNote) ? [{ kind: 'event' as const, id: acq.id, fields: { d: newDate, note: newNote } }] : [];
    // A plant filed with no day acquired has no such line: it is written when the day is given (round 380, since a new plant's day starts empty).
    if (!acq && !a.acquired && newDate) lines.push({ acc: id, d: newDate, t: 'acquire', note: newNote });
    // A page the add form found for the old name is not the new name's (round eighty-five; `olderOf`).
    const all: Record<string, unknown> = { taxonName, taxonKey, ...(taxonName !== a.taxonName && olderNamed ? { olderOf: olderNamed } : taxonName !== a.taxonName && a.olderOf ? { olderOf: null } : {}), ...(taxonName !== a.taxonName && a.olderKind != null ? { olderKind: null } : {}), ...(taxonName !== a.taxonName && a.olderKindOf != null ? { olderKindOf: null } : {}), cultivar: f.cultivar.trim() || null, nameKind: nameKindOut, parentage, nameAsReceived: f.nameAsReceived.trim() || (oldFull !== newFull && !a.nameAsReceived ? oldFull : null), fieldNumber: f.fieldNumber.trim() || null, provenance: provenanceOut, acquired: f.acquired || null, sourceFrom: f.sourceFrom.trim() || null, sourceForm: f.sourceForm.trim() || null, price: f.price.trim() || null, waterDays: wd == null ? null : Math.round(wd), locationId: f.locationId ?? null,
      // Round eighty-seven (t1): identity and provenance. A code this version does not know, left as it opened, is not written.
      knownAs: f.knownAs.trim().slice(0, KNOWN_MAX) || null, clone: f.clone.trim().slice(0, 80) || null, exChain: readExChain(f.exChain).length ? readExChain(f.exChain) : null, collector: f.collector.trim() || null, collected: collectedOut, locality: f.locality.trim().slice(0, LOCALITY_MAX) || null, collLat: cLat != null && cLon != null ? cLat : null, collLon: cLat != null && cLon != null ? cLon : null, collAltM: cAlt, provType: f.provType || null, propHistory: f.propHistory || null, idLevel: f.idLevel || null, idBy: f.idBy.trim() || null, idOn: idOnOut,
      // A change of name keeps the name it had, the day it stopped and how it had been identified (F6).
      ...(oldFull !== newFull ? { idHistory: withEarlierName(collection.earlierNames(a.id).list, a, localDate()) } : {}),
      // Round eighty-seven (t2): the plant it was taken from and how.
      motherAcc: f.motherAcc ?? null, motherHow: f.motherAcc ? f.motherHow : null };
    // Only what this form changed (round fifty-two, 4): the name and what the name decides, the place, and each other field on its own.
    const touched = new Set((Object.keys(f) as Array<keyof typeof f>).filter((k) => f[k] !== fOpen[k]));
    const write = new Set<string>();
    if (touched.has('taxonName') || touched.has('nameKind') || touched.has('parentage') || touched.has('cultivar') || touched.has('nameAsReceived')) for (const k of ['taxonName', 'taxonKey', 'nameKind', 'parentage', 'nameAsReceived', 'cultivar', 'olderOf', 'olderKind', 'olderKindOf']) write.add(k);
    if (touched.has('locationId')) write.add('locationId');
    for (const k of ['fieldNumber', 'provenance', 'acquired', 'sourceFrom', 'sourceForm', 'price', 'waterDays', 'knownAs', 'clone', 'exChain', 'collector', 'collected', 'provType', 'propHistory', 'idLevel', 'idBy', 'idOn']) if (touched.has(k as keyof typeof f)) write.add(k);
    if ('idHistory' in all && write.has('taxonName')) write.add('idHistory');
    // Round 205: where it was collected; the point is written as a pair, so half of it is never left behind.
    if (touched.has('locality')) write.add('locality');
    if (touched.has('collLat') || touched.has('collLon')) { write.add('collLat'); write.add('collLon'); }
    if (touched.has('collAlt')) write.add('collAltM');
    // Round 207 (85.2): the grower's own fields, each written only when changed here.
    for (const o of collection.ownFields) if ((ownF[o.key] ?? '') !== (ownOpen[o.key] ?? '')) { all[o.key] = (ownF[o.key] ?? '').trim().slice(0, OWN_VALUE_MAX) || null; write.add(o.key); }
    // The plant it was taken from and how, written together: cleared together too (round eighty-seven, F4).
    if (touched.has('motherAcc') || touched.has('motherHow')) { write.add('motherAcc'); write.add('motherHow'); }
    const fields = Object.fromEntries(Object.entries(all).filter(([k]) => write.has(k)));
    // The name and provenance are the accession's: written to each of its plants in the same commit (round eighty-seven, t1).
    await collection.putWith('accession', id, fields, lines, [...also, ...collection.sharedWith(id, fields)]);
    editing = false;
  }

  let evmsg = $state('');
  /**
   * Round 203 (the review hand-off's 85.4): a line of the log corrected in place. "Edit" opens the Record form with the
   * line's values, and Save writes over the same event, field by field, so it keeps its id, its place in the change log and
   * in sync; the toast's Undo puts the fields back. The kinds the form records can be corrected; a line the app wrote, or a
   * sowing's, cannot. The kind stays: another kind is another line.
   */
  let correcting = $state<string | null>(null);
  const FORM_KINDS_OUT = ['audit', 'germinate', 'potup', 'loss', 'propagate', 'acquire'];
  const correctable = (e: PlantEvent) => !e.auto && !FORM_KINDS_OUT.includes(e.t);
  const lowShown = (c: number) => Math.round((fu === 'us' ? cToF(c) : c) * 10) / 10;
  /** The line being corrected, as it is stored: a figure of it left as the form showed it is not rounded into another (round 410). */
  const storedLine = (): { measures?: Record<string, number> | null; lowC?: number | null } | undefined => (correcting ? events.find((x) => x.id === correcting) : undefined);
  function openEdit(ev: PlantEvent) {
    clearDraft();
    kept = null;
    correcting = ev.id;
    et = ev.t;
    ed = ev.d;
    enote = ev.note ?? '';
    eused = ev.used ?? '';
    ecause = ev.cause ?? '';
    const ms = ev.measures ?? {};
    const out: Record<string, string | number | null> = {};
    for (const [k, v] of Object.entries(ms)) if (k !== POT.k && typeof v === 'number') out[k] = MEASURES.find((x) => x.k === k)?.unit === 'mm' ? Number(lenN(v)) : v;
    measures = out;
    epot = typeof ms[POT.k] === 'number' ? Number(lenN(ms[POT.k])) : '';
    const lc = (ev as { lowC?: number | null }).lowC;
    elow = typeof lc === 'number' ? lowShown(lc) : '';
    eroots = ((ev as { roots?: string | null }).roots) ?? '';
    eoutcome = ((ev as { outcome?: string | null }).outcome) ?? '';
    epollen = ev.pollen ?? null; escion = ev.scion ?? null; estock = ev.stock ?? null;
    logOpen = true;
    setTimeout(() => document.getElementById('ev-date')?.focus(), 0);
  }
  /** The fields a correction writes: the line's own values the form shows, never its kind, its plant, its medium or its follow-up. */
  function correctionOf(ev: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = { d: ev.d, note: ev.note ?? null };
    if (et === 'treat' || et === 'feed') out.used = ev.used ?? null;
    if (et === 'death') out.cause = ev.cause ?? null;
    if (et === 'measure' || et === 'repot') out.measures = ev.measures ?? null;
    if (et === 'pollinate') out.pollen = epollen ?? null;
    if (et === 'graft') { out.scion = escion ?? null; out.stock = estock ?? null; }
    if (et === 'cold') { out.lowC = ev.lowC ?? null; out.roots = ev.roots ?? null; out.outcome = ev.outcome ?? null; }
    return out;
  }
  let correctUndo: { label: string; run: () => void } | null = null;
  async function addEvent(e: SubmitEvent) {
    e.preventDefault();
    // A date after today is a typo (2027 for 2026), and it would stand as the last watering for a year (round twenty-five, 1); refused with a sentence, as the batch page does.
    evmsg = !ed ? 'Give the entry a date.' : ed > localDate() ? `${ed} is in the future.` : '';
    if (evmsg) { document.getElementById('ev-date')?.focus(); throw new Error(evmsg); }
    const potN = et === 'repot' ? numberOrNull(epot) : null;
    // A cold night's lowest: typed in the reader's unit, stored in °C, checked as a space's floor is (round 138).
    const lowN = et === 'cold' ? numberOrNull(elow) : null;
    const lowC = lowN == null ? null : keepStored(storedLine()?.lowC, lowN, lowShown, (n) => Math.round((fu === 'us' ? fToC(n) : n) * 100) / 100); // two decimals, as a space's floor: a figure typed in °F reads back as typed
    if (et === 'cold' && lowC == null) { evmsg = 'Give the lowest it got down to.'; document.getElementById('ev-low')?.focus(); throw new Error(evmsg); }
    if (lowC != null && (lowC < LOW_RANGE.min || lowC > LOW_RANGE.max)) { evmsg = `${lowN}\u00a0${tempUnit(fu)} is outside ${temp(LOW_RANGE.min, fu)} to ${temp(LOW_RANGE.max, fu)}; check the figure.`; document.getElementById('ev-low')?.focus(); throw new Error(evmsg); }
    // A repot into a new medium: what the group asks is answered first, never fixed (round 138).
    const medNow = fromFlat(a);
    const medNew = et === 'repot' && (!esame || !hasMix(medNow)) && mediumSet(emed) && !(sameMedium({ ...emed, pot: medNow.pot }, medNow) && (!emed.pot.trim() || emed.pot.trim() === (pots.now?.text ?? ''))) ? emed : null; // the pot typed is set beside the pot now, not the plant's own of before a later line (round 399)
    if (medNew && mediumProblem(medNew)) { evmsg = mediumProblem(medNew)!.text; document.getElementById('ev-med-ask')?.scrollIntoView({ block: 'center' }); throw new Error(evmsg); }
    if (potN != null && potN <= 0) { evmsg = `A pot of ${potN} ${flu} is no pot; leave the size blank if it was not measured.`; document.getElementById('ev-pot')?.focus(); throw new Error(evmsg); }
    // Round 457 (an outside review: Record pressed on an empty form wrote an empty Note, and a Measured with no figure): the words, or
    // one figure, are asked for. A line that was already bare can still have its day put right.
    const asWas = correcting ? events.find((x) => x.id === correcting) : undefined;
    if (et === 'note' && !enote.trim() && !(asWas && !asWas.note?.trim())) { evmsg = 'Type the note first: it has no words yet.'; document.getElementById('ev-note')?.focus(); throw new Error(evmsg); }
    if (et === 'measure' && !Object.values(measures).some((v) => numberOrNull(v) != null) && !(asWas && !Object.keys(asWas.measures ?? {}).length)) { evmsg = 'Give one figure at least; words alone are a Note.'; document.querySelector<HTMLElement>('.measures input')?.focus(); throw new Error(evmsg); }
    const m: Record<string, number> = {};
    const mmOf = (k: string, n: number) => keepStored(storedLine()?.measures?.[k], n, (v) => Number(lenIn(v, flu)), toMm);
    // A length is typed in the grower's length units and stored in millimetres (round forty, R2-2; round fifty-eight); heads and leaves are counts.
    for (const [k, v] of Object.entries(measures)) { const n = numberOrNull(v); if (n != null) m[k] = MEASURES.find((x) => x.k === k)?.unit === 'mm' ? mmOf(k, n) : n; } // a cleared box is no measurement, not 0
    if (potN != null) m[POT.k] = mmOf(POT.k, potN); // the pot, in millimetres, beside the plant's own measures (round fifty-eight; the grower review)
    // Round 138: the medium is the line's own fields now, not words in its note (round fifty-eight put it there).
    const note = enote.trim();
    // A pollinate line with a pollen parent is a cross, this plant the seed parent; a graft line names the plants its scion
    // and stock came from. Only on their own kinds of line, and only when chosen: no other line carries the fields (round eighty-seven, F4).
    const links = et === 'pollinate' && epollen ? { pollen: epollen } : et === 'graft' && (escion || estock) ? { ...(escion ? { scion: escion } : {}), ...(estock ? { stock: estock } : {}) } : {};
    const ev = { acc: id, d: ed, t: et, note: note || null, used: et === 'treat' || et === 'feed' ? eused.trim() || null : null, cause: et === 'death' ? ecause.trim() || null : null, measures: Object.keys(m).length ? m : null, followUp: et === 'treat' ? 10 : null, ...links, ...(medNew ? toFlat(medNew) : {}), ...(et === 'cold' ? { lowC, roots: eroots || null, outcome: eoutcome || null } : {}) };
    if (correcting) {
      const eid = correcting;
      const was = events.find((x) => x.id === eid);
      if (!was) { evmsg = 'This line has been removed since the form opened.'; throw new Error(evmsg); }
      const fields = correctionOf(ev as unknown as Record<string, unknown>);
      const back: Record<string, unknown> = {};
      for (const k of Object.keys(fields)) back[k] = (was as unknown as Record<string, unknown>)[k] ?? null;
      // A death's day is the plant's deaccession day too (round eighty-seven, t1): corrected together, in one commit.
      const deaccToo = et === 'death' && a?.deacc === 'died' && a?.deaccOn === was.d && fields.d !== was.d;
      await collection.putWith('event', eid, fields, [], deaccToo ? [{ kind: 'accession', id, fields: { deaccOn: fields.d } }] : []);
      correctUndo = { label: 'Undo', run: () => {
        if (!collection.events(id).some((x) => x.id === eid)) { toast.show('Not undone: the line has been removed since.'); return; }
        void collection.putWith('event', eid, back, [], deaccToo ? [{ kind: 'accession', id, fields: { deaccOn: was.d } }] : []).then(() => toast.show('Undone: the line is as it was.'), () => toast.show('The Undo was not saved.'));
      } };
      correcting = null;
      clearDraft();
      return;
    }
    // A death is its line and the plant's status in one commit: closed between the two, the page left a dead plant marked growing (round forty-nine, 1).
    if (et === 'death') {
      // The death and the status in one commit, and one tap back: the toast's Undo removes the line and gives the plant
      // the status it had (round sixty; the grower review, 12: three steps to discover before).
      // The line keeps what it set over (`was`), so removing it later puts the plant back (round 394).
      const set = { status: 'dead', deacc: 'died', deaccOn: ed }, before = wasOf(a, set), was = before.status ?? 'growing';
      // A death is the plant's deaccession too, with the death's day (round eighty-seven, t1).
      const line = await collection.addEventWith({ ...ev, was: before }, 'accession', id, set);
      lossFocus = true;
      // One commit, as Archive's Undo is: the status back and the line removed together, and only while the plant is still
      // dead (round sixty-seven; triage-66 R7, the self-review's C6). A failure is said.
      deathUndo = { label: 'Undo', run: () => {
        if (collection.accession(id)?.status !== 'dead') { toast.show('Not undone: the plant has been changed since.'); return; }
        void collection.putWith('accession', id, { status: was, deacc: null, deaccOn: null }, [], [{ kind: 'event', id: line.id, fields: { _deleted: true } }])
          .then(() => toast.show(`Undone: ${was === 'archived' ? 'archived' : 'growing'} again, the death line removed.`), () => toast.show('The Undo was not saved: the plant is still marked dead.'));
      } };
    } else if (medNew) {
      // The line and the plant's medium in one commit: the plant's own is the latest (round 138, GROWERS 32 a).
      // The line keeps the medium before it; a pot left blank is not written over the plant's own words (round 394).
      const { medPot, ...mix } = toFlat(medNew), set = medPot ? { ...mix, medPot } : mix;
      await collection.addEventWith({ ...ev, was: wasOf(a, set) }, 'accession', id, set);
      if (a) rememberMedium(accNo(a), medNew);
    } else await collection.addEvent(ev);
    enote = '';
    eused = '';
    ecause = '';
    measures = {};
    epot = '';
    esame = true; elow = ''; eroots = ''; eoutcome = '';
    epollen = null; escion = null; estock = null;
  }
  /** A log line removed is one tap from coming back: the record never left the log (round fifty-eight; the grower review). */
  // A Pollinated line a batch names as its cross is the batch's seedlings' parents and batches.csv's cross: its × asks
  // first, naming the batches (`crossNamedBy`), and the toast says what went with it (round eighty-seven, the stage 3
  // fixes; review M4). The batch's page says the line was removed, with its way back.
  const crossNamedBy = (eid: string) => collection.batchesOfCross(eid).map((s) => sowNo(s));
  async function removeEntry(eid: string) {
    confirmEvent = null;
    // Round 394: a Repotted or a Died line set the plant too. What it set goes back with it, in one commit, while the plant
    // still holds it; a line of before round 394 kept nothing to put back, and the toast says what stays.
    const line = events.find((e) => e.id === eid) as LogLine | undefined;
    const r = line ? removalOf(line, a, events as unknown as LogLine[]) : null;
    if (r && (r.back || r.relink)) {
      const { set, back, relink } = r, died = line!.t === 'death';
      const held = { ...(back ?? {}) } as Record<string, unknown>;
      await collection.putWith('accession', id, held, [], [{ kind: 'event', id: eid, fields: { _deleted: true } }, ...(relink ? [{ kind: 'event' as const, id: relink.id, fields: { was: relink.was } }] : [])]);
      const said = !back ? 'Entry removed.' : died ? `Entry removed: ${held.status === 'archived' ? 'archived' : held.status === 'growing' ? 'growing' : 'held'} again.` : 'Entry removed: the medium is as it was before it.';
      toast.show(said, 8000, { label: 'Undo', run: () => {
        // The line comes back either way; what it set comes back with it only while the plant is as the removal left it.
        const now = collection.accession(id) as unknown as Record<string, unknown> | undefined;
        const same = !!back && Object.entries(back).every(([k, v]) => JSON.stringify(now?.[k] ?? null) === JSON.stringify(v ?? null));
        void collection.putWith('accession', id, same ? set! : {}, [], [{ kind: 'event', id: eid, fields: { _deleted: false } }, ...(relink ? [{ kind: 'event' as const, id: relink.id, fields: { was: relink.had } }] : [])]).then(() => toast.show('Entry restored.'), () => toast.show('The Undo was not saved.'));
      } });
      return;
    }
    const named = crossNamedBy(eid);
    await collection.remove('event', eid);
    toast.show(named.length ? `Cross removed: ${named.join(', ')} no longer ${named.length === 1 ? 'names' : 'name'} its parents.` : r?.stays === 'mix' ? 'Entry removed. The mix it set stays: correct it under Medium and pot.' : r?.stays === 'dead' ? 'Entry removed. The plant is still marked dead: Mark growing again brings it back.' : 'Entry removed.', 8000, { label: 'Undo', run: () => { void collection.restore('event', eid).then(() => toast.show('Entry restored.')); } });
  }
  async function setStatus(s: 'growing' | 'archived' | 'dead') {
    // A status change is a line in the log too, so the timeline says when the plant was archived or grown again; a death is recorded through "Died…", with its date and cause (round twenty-two, 16). Status and line are one commit (round forty-nine, 1).
    // Marked growing again, a plant is held again: a deaccession it had is cleared with it (round eighty-seven, t1).
    await collection.addEventWith({ acc: id, d: localDate(), t: 'note', note: s === 'archived' ? 'Archived' : s === 'growing' ? 'Marked growing again' : 'Marked dead' }, 'accession', id, { status: s, ...(s === 'growing' && a?.deacc != null ? { deacc: null, deaccOn: null, deaccNote: null } : {}) });
    toast.show(s === 'archived' ? 'Archived, and logged' : s === 'growing' ? 'Marked growing, and logged' : 'Marked dead, and logged');
    void focusNext('#status-toggle'); // the button that replaced the one just pressed
  }
  async function saveNotes() {
    const next = notesDraft.trim() || null;
    // The edit carries the stamp of the text it was opened on: a text that arrived under the open editor (another tab, a
    // pull) is then read from the log as replaced unseen, on every device, and nothing more is written (round fifty-eight).
    await collection.put('accession', id, { notes: next, notesBase: notesBaseStamp });
    editingNotes = false;
  }
  /** The species notes as the editor opened, for the unsaved-changes guard. */
  let myNotesOpen = '';
  let myNotesBaseStamp: string | null = null;
  async function saveMyNotes() {
    if (!a) return;
    const on = notesTaxon(a.taxonName);
    const next = myNotesDraft.trim() || null;
    // The edit carries the stamp of the text it was opened on, so a text that changed meanwhile (another device, another
    // tab) is read from the log as replaced unseen, on every device, and nothing more is written; the species' key is
    // left to the species page, which has the reference's (round fifty-nine; the round forty-one review, 7).
    await collection.put('taxon', on.slug, { name: on.name, myNotes: next, myNotesBase: myNotesBaseStamp });
    editingMy = false;
  }
  async function remove() {
    // The record's id read now: the page's `id` falls back to the address once the plant is removed, and an Undo pressed
    // later restored a record named by the number, which is no record (round sixty-three, found at the merge).
    const no = accNo(a!), id = a!.id;
    await collection.remove('accession', id);
    goto('/plants');
    // The removal is one tap; the way back is one too (round twenty-six, 5). The record never left the log.
    // Back by its identity, whatever number it holds after the restore: by number, a plant brought back beside another under the same number opened the other (round sixty).
    toast.show(`${no} removed.`, 8000, { label: 'Undo', run: () => { void collection.restore('accession', id).then((moved) => { const back = collection.accession(id); void goto(back ? plantHref(back) : `/plants/${encodeURIComponent(id)}`); if (moved) toast.show(restoredWords(moved, 'plant')); }); } });
  }
  /* ---- no longer held, and items (round eighty-seven, t1) ---- */
  let deaccOpen = $state(false);
  let dReason = $state<DeaccReason | ''>('');
  let dOn = $state(localDate());
  let dNote = $state('');
  let dMsg = $state('');
  let dBusy = $state(false);
  let dCause = $state('');
  // A death recorded here is the Died line with its cause, as the Record form's Died writes it (round 181, 75.13). It opened
  // on Died, and a plant given away was one press from dead: it opens on "Choose…", and records nothing until one is (round 394).
  function openDeacc() { dReason = ''; dCause = ''; dOn = localDate(); dNote = ''; dMsg = ''; deaccOpen = true; confirmRemove = false; void focusNext('#deacc-reason'); }
  /** From the Record form: its history entry is taken back first, then the box has the focus. */
  async function goneFromRecord() { logOpen = false; openDeacc(); await recordLayer.settle(); await focusNext('#deacc-reason'); }
  /** The record stays, listed under "No longer held", with one tap back (the toast's Undo, and Restore on its page). */
  async function saveDeacc() {
    if (!a || dBusy) return;
    if (!dReason) { dMsg = 'Choose why it is no longer held.'; document.getElementById('deacc-reason')?.focus(); return; }
    dMsg = !dOn ? 'Give the day it stopped being held.' : dOn > localDate() ? `${dOn} is in the future.` : '';
    if (dMsg) { document.getElementById('deacc-on')?.focus(); return; }
    dBusy = true;
    const was = a.status, no = accNo(a);
    try {
      if (dReason === 'died') {
        // The Died line, its cause and the deaccession in one commit, as the Record form's Died (round 181, 75.13): before, this
        // sheet wrote a note "No longer held: died" with no Died line and no cause.
        const note = dNote.trim() || null, cause = dCause.trim() || null;
        const set = { status: 'dead', deacc: 'died', deaccOn: dOn, deaccNote: note };
        const line = await collection.addEventWith({ acc: id, d: dOn, t: 'death', note, cause, was: wasOf(a, set) }, 'accession', id, set);
        deaccOpen = false;
        lossFocus = true;
        toast.show(`Death recorded: ${no}, ${dOn}; its record is kept.`, 8000, { label: 'Undo', run: () => { void collection.putWith('accession', id, { deacc: null, deaccOn: null, deaccNote: null, status: was }, [], [{ kind: 'event', id: line.id, fields: { _deleted: true } }]).then(() => toast.show(`Undone: ${was === 'archived' ? 'archived' : 'growing'} again, the Died line removed.`), () => toast.show('The Undo was not saved: the plant is still marked dead.')); } });
        return;
      }
      const line = await collection.deaccession(id, { reason: dReason, on: dOn, note: dNote });
      deaccOpen = false;
      toast.show(`${no} is no longer held (${DEACC_LABEL[dReason].toLowerCase()}); its record is kept.`, 8000, { label: 'Undo', run: () => { void collection.putWith('accession', id, { deacc: null, deaccOn: null, deaccNote: null, status: was }, [], [{ kind: 'event', id: line.id, fields: { _deleted: true } }]).then(() => toast.show('Undone: held again.'), () => toast.show('The Undo was not saved: it is still recorded as no longer held.')); } });
    } catch { /* refused: the page says so from lastWriteError */ } finally { dBusy = false; }
  }
  let restoring = $state(false);
  async function restoreHeld() {
    if (!a || restoring) return;
    restoring = true;
    try { await collection.reaccession(id); toast.show(`${accNo(a)} is held again, and the log says so.`); } catch { /* refused: said from lastWriteError */ } finally { restoring = false; }
  }
  let splitOpen = $state(false);
  let sHow = $state('offset');
  let sOn = $state(localDate());
  let sLoc = $state<string | null>(null);
  let sMsg = $state('');
  let sBusy = $state(false);
  function openSplit() { sHow = 'offset'; sOn = localDate(); sLoc = a?.locationId ?? null; sMsg = ''; splitOpen = true; void focusNext('#split-how'); }
  async function saveSplit() {
    if (!a || sBusy) return;
    sMsg = !sOn ? 'Give the day it was split off.' : sOn > localDate() ? `${sOn} is in the future.` : '';
    if (sMsg) { document.getElementById('split-on')?.focus(); return; }
    sBusy = true;
    try {
      try { await settlePlaces('split-loc'); } catch { return; }
      const item = await collection.splitItem(id, { how: sHow, d: sOn, locationId: sLoc });
      splitOpen = false;
      toast.show(`${accNo(item)} split off: a plant of its own, under this accession.`, 8000, { label: 'Open it', run: () => { const it = collection.accession(item.id); void goto(it ? plantHref(it) : `/plants/${encodeURIComponent(item.id)}`); } });
    } catch (e) { sMsg = collection.lastWriteError ? '' : e instanceof Error ? e.message : ''; } finally { sBusy = false; }
  }
  const waiting = $derived(a ? undefined : collection.waiting('accession', param));
  /** A removed plant the address names, by its identity first (a label's code carries it) and then by its number (round sixty-one; the records review's 2). */
  // A label's tag names the removed plant itself, whatever holds its number now (review B1).
  const removed = $derived(a || !collection.ready ? undefined : scanTag ? tagged.removed[0] : collection.removedAccession(param));
  /** A scanned label of a plant this device has never held: its code carries an identity the log does not have, and a fragment with the species and the printed name (round sixty-one; the grower review's 13). */
  /** The name a scanned label carries in its address, when it is not this plant's own (round eighty-seven, t3): the code carries the number, which another collection may give too. */
  // A code with the plant's tag is that plant's whatever its name says (it may have been renamed since it was printed): the
  // name is compared only for a code without one.
  const labelOther = $derived.by(() => {
    if (!a || scanTag || !/(^|[#&])n=/.test(page.url.hash.replace(/^#/, ''))) return null;
    const theirs = labelFromHash(page.url.hash).name;
    const ours = labelFromHash(new URL(plantQrUrl('https://x.invalid', a)).hash).name;
    return theirs && theirs !== ours ? theirs : null;
  });
  const strangerLabel = $derived(!a && !removed && collection.ready && !collection.exists('accession', param) && /(^|[#&])(s|n)=/.test(page.url.hash.replace(/^#/, '')));
  async function restoreRemoved() {
    const r = removed ?? collection.removedAccession(param);
    if (!r) return;
    const moved = await collection.restore('accession', r.id);
    if (moved) {
      const back = collection.accession(r.id);
      await goto(back ? plantHref(back) : `/plants/${encodeURIComponent(r.id)}`);
      toast.show(restoredWords(moved, 'plant'));
    } else toast.show(`${accNo(r)} restored.`);
  }
  /** The key the reference files this plant's species under, when it answered. */
  let refKey = $state<number | null>(null);
  /** The plant records another key for a name at species rank: the grower may take the reference's. */
  // Not for a page found by another name than the plant's (`foundBy`): the plant's key is that name's, as filed.
  const keyDiffers = $derived(!!a && !foundBy && refKey != null && a.taxonKey != null && a.taxonKey !== refKey && speciesOf(a.taxonName) === a.taxonName);
  async function useReferenceKey() {
    if (!a || refKey == null) return;
    await collection.putWith('accession', a.id, { taxonKey: refKey }, [], collection.sharedWith(a.id, { taxonKey: refKey })); // every plant of the accession (round eighty-seven, t1)
    toast.show(`This plant now records GBIF key ${refKey}.`);
  }
  // Round 119 (MYPLANTS 27 c): the example's plants were set out with keys the reference has since moved from (the sample's
  // Welwitschia opened on this notice). In the example only, the reference's key is taken as the button would take it,
  // without the notice; a grower's own plant still asks.
  let exampleKeyed = false;
  $effect(() => {
    if (!PAGE_IN_DEMO || !keyDiffers || exampleKeyed) return;
    exampleKeyed = true;
    void collection.putWith('accession', a!.id, { taxonKey: refKey }, [], collection.sharedWith(a!.id, { taxonKey: refKey })).catch(() => (exampleKeyed = false));
  });
  /** Two records under one number, not yet repaired: a reading of the log does not write to it, so the grower asks (round fifty-six, 3). */
  const sharedWith = $derived(a && collection.ready ? collection.sharesNumber('accession', a.id) : []);
  let renumbering = $state(false);
  /** Which of the records under the number the repair renumbers: said before the button, and the button does that and nothing else (round fifty-eight). */
  const plan = $derived(a && sharedWith.length ? collection.numberPlan('accession', a.id) : null);
  const othersIds = $derived((plan ? [plan.keeper, ...plan.renumbered].filter((x) => x !== a?.id) : []).map((x) => { const o = collection.accession(x); return { id: x, name: o ? plantLabel(o) : 'another plant' }; }));
  async function renumberShared() {
    if (!a || renumbering) return;
    const id = a.id, before = accNo(a);
    renumbering = true;
    try {
      const ok = await collection.repairNumbers({ kind: 'accession', no: before });
      if (!ok || collection.sharesNumber('accession', id).length) {
        toast.show(`The number is still shared: ${collection.lastWriteError ?? 'the repair was not saved'}. Nothing else changed.`);
        return;
      }
      const now = collection.accession(id);
      if (now && accNo(now) !== before) toast.show(`This plant is now ${accNo(now)}; a note on it says why.`);
      else toast.show(`${before} stays with this plant, recorded first; the other was given the next free number.`);
      // By its identity either way: the number now has a plant renumbered off it, and an address by the number lists both (B1).
      if (param !== id) await goto(`/plants/${encodeURIComponent(id)}`, { replaceState: true });
    } finally {
      renumbering = false;
    }
  }

</script>

<svelte:head><title>{a ? `${accNo(a)} ${knownName(a) ?? a.taxonName}` : strangerLabel || labelCase?.kind === 'foreign' ? 'A plant label' : removed ? accNo(removed) : param} · Cultifolio</title></svelte:head>
<svelte:window onbeforeunload={guardUnload} onkeydown={(e) => { if (e.key === 'Escape' && cardMenu) closeCardMenu(true); }} onclick={(e) => { if (cardMenu && !(e.target as Element).closest('.cardmenu')) closeCardMenu(); }} />

{#if collection.lastWriteError}
  <div class="notice err" role="alert" id="write-error">This change was not saved: {collection.lastWriteError}.{#if collection.lastWriteError !== CLOSED_WORDS}{' '}Free space or <a href="/backup">back up now</a>.{/if}</div><!-- the example closed in another tab is not a full phone (round sixty-nine; triage-68 X9; S-C5) -->
{/if}
{#if a && sharedWith.length}
  <!-- The other plant is a link by its identity: by number it opened whichever loaded first (round sixty). -->
  {#snippet others()}{#each othersIds as o, i (o.id)}{i ? (i === othersIds.length - 1 ? ' and ' : ', ') : ''}<a href="/plants/{encodeURIComponent(o.id)}">{o.name}</a>{/each}{/snippet}
  <div class="notice" id="shared-number">{#if plan?.keeper === a.id}{#if othersIds.length === 1}Another plant, {@render others()}, has{:else}{othersIds.length} other plants ({@render others()}) have{/if} the number {accNo(a)} too: two devices gave it out while offline, or a file was merged in. This plant was recorded first and keeps it; renumbering gives {othersIds.length === 1 ? 'the other' : 'the others'} the next free number, with a note saying so.{:else}This plant shares the number {accNo(a)} with {@render others()}, recorded before it: two devices gave it out while offline, or a file was merged in. Renumbering gives this plant the next free number, with a note saying so.{/if} <button class="btn" onclick={renumberShared} disabled={renumbering}>Renumber now</button></div>
{/if}
{#if !collection.ready}
  <!-- The page's shape before the vault opens: the card without a picture, which is what most plants' pages are; one with a photograph grows a hero above it when the record arrives. -->
  <!-- In the loaded page's own order: the id card (the tile, the number as its title and the actions row), then the verb bar. -->
  <div class="skel" aria-busy="true">
    <div class="idcard flat"><div class="skeltile skelbox"></div><div class="who"><h1 class="sci"><span class="accno big lead">{param}</span><span class="skelname" aria-hidden="true">Species name</span></h1><Opening cls="vern muted" /></div><div class="acts"><span class="btn skelbtn">&nbsp;</span><span class="btn skelbtn">&nbsp;</span></div></div>
    <div class="skelverbs"></div>
  </div>
{:else if labelCase}
  <!-- A label whose plant does not hold its number now, or one from another collection: said, each plant offered by its
       identity, none opened by itself (round eighty-seven, the stage 3 fixes; review B1). -->
  {#snippet row(c: Accession, why: string)}<li><a class="azrow accrow" href="/plants/{encodeURIComponent(c.id)}"><span class="txt"><span class="nm"><span class="accno lead">{accNo(c)}</span>{' '}<PlantName plant={c} /></span><span class="fam">{why}</span></span></a></li>{/snippet}
  <h1 class="q" style="margin-top: 24px">{param}</h1>
  {#if labelCase.kind === 'moved'}
    <p id="renumbered-to">{#if scanTag}This label was printed for {labelCase.printedFor.length === 1 ? 'a plant' : 'plants'} numbered {param} then, and {labelCase.printedFor.length === 1 ? 'it is' : 'they are'} numbered otherwise now{labelCase.holders.length ? `; ${param} is another plant's now` : ''}. Open the one you mean, and print the plant a new label from its page.{:else}{param} was renumbered: a plant numbered {param} before is numbered otherwise now{labelCase.holders.length ? `, and ${param} is another plant's` : ''}. Open the one you mean.{/if}</p>
    <ul class="chooser" id="label-choices">
      {#each labelCase.printedFor as c (c.id)}{@render row(c, scanTag ? `the plant this label was printed for, numbered ${param} then` : `numbered ${param} before`)}{/each}
      {#each labelCase.holders as c (c.id)}{@render row(c, `numbered ${param} now`)}{/each}
    </ul>
  {:else}
    <p id="label-foreign">This device's collection does not hold the plant this label's code names{labelCase.holders.length ? `; your ${param} is another plant` : ''}.</p>
    {#if labelCase.holders.length}<ul class="chooser" id="label-choices">{#each labelCase.holders as c (c.id)}{@render row(c, `your ${param}, not the plant on this label`)}{/each}</ul>{/if}
    <ForeignLabel />
  {/if}
{:else if choices.length > 1}
  <!-- Two or more plants under the number the address names: each, by its identity, to choose from (round sixty). -->
  <h1 class="q" style="margin-top: 24px">{param}</h1>
  <p class="muted" id="number-chooser-why">{choices.length} plants have the number {param}: two devices gave it out while offline, or a file was merged in. Open the one you mean; its page offers to renumber it.</p>
  <ul class="chooser" id="number-chooser">
    {#each choices as c (c.id)}
      <li><a class="azrow accrow" href="/plants/{encodeURIComponent(c.id)}"><span class="txt"><span class="nm"><span class="accno lead">{accNo(c)}</span>{' '}<PlantName plant={c} /></span><span class="fam">{c.locationId && collection.placeOf(c.locationId) ? collection.locationName(c.locationId) : 'no space'} · {c.acquired ? `acquired ${c.acquired}` : `added ${collection.madeOn('accession', c.id) ?? 'on a day not recorded'}`}{c.status !== 'growing' ? ` · ${c.status}` : ''}</span></span></a></li>
    {/each}
  </ul>
{:else if !a}
  <!-- A stranger's label is headed as what it is, not by the internal id its code carries (round sixty-one; the grower review's 13). -->
  <h1 class="q" style="margin-top: 24px">{strangerLabel ? 'A plant label' : removed ? accNo(removed) : param}</h1>
  {#if removed}
    <p class="muted" id="removed-plant">{removed.id === param || scanTag ? `${accNo(removed)} ${removed.taxonName}${removed.cultivar ? ` '${removed.cultivar}'` : ''} was removed.` : `${param} was given to a plant since removed.`} The number stays reserved and its record is still in the change log, so it can be brought back as it was, log and photographs included.</p>
    <p><button class="btn pri" onclick={restoreRemoved}>Restore this plant</button></p>
    {#if scanTag && choices.length}<p id="label-removed-holder">This label was printed for the plant removed; {param} is another plant's now: {#each choices as c, i (c.id)}{i ? ', ' : ''}<a href="/plants/{encodeURIComponent(c.id)}">{accNo(c)} {plantLabel(c)}</a>{/each}.</p>{/if}
  {:else if waiting}
    <WaitingRecord kind="accession" label={param} {waiting} />
  {:else if strangerLabel}
    <ForeignLabel />
  {:else}
    <p class="muted">{collection.isNumberTaken(param) ? `${param} was given to a plant since removed; the number stays reserved.` : 'No plant with this number on this device.'}</p>
    {#if !collection.isNumberTaken(param)}<NotHere />{/if}
  {/if}
{:else}
  {#if ident?.deacc}
    <!-- A plant no longer held keeps its page, its log and its photographs, and says so first (round eighty-seven, t1; F1). -->
    <div class="notice" id="no-longer-held">No longer held{ident.deaccOn ? ` since ${ident.deaccOn}` : ''}: {DEACC_LABEL[ident.deacc].toLowerCase()}.{#if ident.deaccNote}{' '}{ident.deaccNote}{/if} Its record, log and photographs are kept. <button class="btn" type="button" id="restore-held" onclick={restoreHeld} aria-disabled={restoring}>Restore to the collection</button> <a href="/plants/gone">Every plant no longer held</a></div>
    <!-- Round 189 (65.5, 65.7): the loss offer where the grower is looking, under the notice, brought into view as the death is recorded. -->
    {#if a && (ident.deacc === 'died' || ident.deacc === 'failed')}{@const death = events.filter((e) => e.t === 'death').sort((x, y) => (x.d < y.d ? 1 : -1))[0]}<LossOffer id={a.id} href="/plants/{encodeURIComponent(a.id)}/report?kind=loss" recorded={`${ident.deacc === 'failed' ? 'failed' : 'died'} ${death?.d ?? ident.deaccOn ?? ''}`.trim()} focus={lossFocus} />{/if}
  {/if}
  {#if labelOther}
    <!-- A code carries the number since round eighty-seven, and two growers may both have a 2026-0012: a label whose printed
         name is not this plant's says so, and offers its species, as a stranger's label does (round eighty-seven, t3). -->
    <div class="notice" id="label-other" role="status"><p>This label names <i>{labelOther}</i>, and your {accNo(a)} is <i>{plantLabel(a)}</i>: it may be a label from someone else's collection.</p><ForeignLabel /></div>
  {/if}
  <!-- Round 183 (the review hand-off's 76.3): with the species' photograph and none of the plant's own, a desktop sets it at
       its own size in a 320 px square beside the name and actions; it was a 500 px photograph stretched over 1,080 by 260.
       A phone keeps it above the card. The wrapper takes no box of its own otherwise. -->
  <div class="top" class:sp={!cover && (hasHero || heroHeld)}>
  {#if cover}
    <div class="hero own">
      <!-- The button is named by what the photograph shows, and its image is then not read twice (round fifty-eight; the accessibility review). -->
      <button class="heroimg" type="button" onclick={() => openPhoto(cover)} aria-label={coverGone?.id === cover.id ? `${OWN_GONE[coverGone.why]} · open its record` : `Open photograph: ${photoLabel(cover)}`}>{#key cover.id}<!-- Round 316b (reviewer reply 34): a photograph the device no longer holds says so in its room, in the words of the reference's (heroKeptWords), never the waiting tone for good. --><PhotoImg id={cover.id} size="full" alt="" missing={OWN_GONE.none} unreadable={OWN_GONE.unreadable} onmissing={(why) => (coverGone = why ? { id: cover.id, why } : null)} />{/key}</button>
      <span class="cred">{cover.caption ? cover.caption + ' · ' : ''}{cover.d}{photos.length > 1 ? ` · ${plural(photos.length, 'photo')}` : ''}</span>
    </div>
  {:else if speciesThumb && !thumbFailed}
    <div class="hero sp">
      <img src={phoneImgUrl(speciesThumb)} alt={a.taxonName} class="spthumb" onerror={() => (thumbFailed = true)} /><button class="cred" type="button" onclick={addOwnPhoto}>Species photograph · add your own</button>
      <!-- Round 274b (UX-5 6.2, board 29): the credit on its own line under the photograph, in a line of fixed height that
           the hold keeps too, so a credit arriving with the sheet moves nothing. -->
      <p class="spcred" id="sp-credit">{dossier?.credit ?? ''}</p>
    </div>
  {:else if heroHeld}
    <!-- The hero's room while the sheet is asked, unseen and out of the accessibility tree (round seventy-nine; `heroHeld`). -->
    {#if heroKeptWords}<!-- Round 316 (reviewer reply 27): the empty room is drawn as the "Add a photo" tile is, and the whole room adds one. --><button class="hero sp kept" id="hero-kept" type="button" aria-label="{heroKeptWords} · add your own" onclick={addOwnPhoto}><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg><span class="keptline">{heroKeptWords}</span><span class="keptadd">add your own</span></button>{:else}<div class="hero sp hold" aria-hidden="true"></div>{/if}
  {/if}
  <PhotoTimeline acc={id} onadd={addOwnPhoto} />
  <div class="idcard" class:flat={!heroRoom}>
    {#if !heroRoom}
      <!-- No photograph: a small tile where one would go, beside the name, not a screen-high empty box. The reference's is one line beneath, with what showing it discloses on tap. -->
      <PhotoAdd acc={id} id="hero-photo" tile />
    {/if}
    <div class="who">
      <h1 class="sci"><span class="accno big lead">{accNo(a)}</span>{' '}{#if knownName(a)}<span class="known" id="known-as" style="font-style: normal">{knownName(a)}</span>{:else}<SpeciesName name={a.taxonName} />{#if a.cultivar}{' '}<span style="font-style: normal">‘{a.cultivar}’</span>{/if}{/if}</h1>
      {#if botanicalUnder(a)}<p class="botan" id="known-botanical"><SpeciesName name={a.taxonName} />{#if a.cultivar}{' '}‘{a.cultivar}’{/if}</p>{/if}
      <p class="vern">
        {#if kind === 'hybrid'}<span class="kind">hybrid</span> ·{' '}{:else if kind === 'cultivar'}<span class="kind">cultivar</span>{#if notStated}<span id="species-not-stated">, species not stated</span>{/if} ·{' '}{/if}
        {#if a.nameAsReceived}received as <i>{a.nameAsReceived}</i> ·{' '}{/if}
        <!-- An item says whose number it carries, and a clone its name (round eighty-seven, t1). -->
        {#if ident?.item && holder && holder.id !== a.id}<span id="item-of">item {ident.item} of <a class="mono" href={collection.accession(holder.id) ? plantHref(holder) : `/plants/${encodeURIComponent(holder.id)}`}>{accNo(holder)}</a></span> ·{' '}{/if}
        {#if ident?.clone}<span id="clone-name">clone {ident.clone}</span> ·{' '}{/if}
        {#if a.fieldNumber}<span class="fnchip">{a.fieldNumber}</span> ·{' '}{/if}
        <!-- The provenance class only where one is stated (round 181, 75.15): "not stated" stays in Where it came from, not on the first line. -->{#if (a.provenance ?? 'unknown') === 'unknown' && !a.sourceFrom && !a.fieldNumber}{#if a.acquired}Acquired {fmtDate(a.acquired)}{:else}<span id="acquired-no-day">Acquired, day not recorded</span>{/if}{:else}{@const stated = (a.provenance ?? 'unknown') !== 'unknown'}{#if stated || (!a.acquired && !a.sourceFrom)}{provLabel(a.provenance)}{/if}{#if a.acquired}{stated ? ' · ' : ''}{a.sourceForm ?? 'acquired'}{a.sourceFrom ? ` from ${a.sourceFrom}` : ''}{' '}{fmtDate(a.acquired)}{:else if a.sourceFrom}{stated ? ' · ' : ''}from {a.sourceFrom}{/if}{/if}
        {#if a.sowingId}{' · '}raised from <a class="mono" href={sowing ? batchHref(sowing) : `/propagation/${a.sowingId}`}>{sowing ? sowNo(sowing) : a.sowingId}</a>{#if sowing && sowing.parentAcc}{@const pa = collection.accession(sowing.parentAcc)} (from <a class="mono" href={pa ? plantHref(pa) : `/plants/${sowing.parentAcc}`}>{pa ? accNo(pa) : sowing.parentAcc}</a>){/if}{/if}
        {#if crossParents}{' · '}<span id="cross-of">cross <PlantRef id={crossParents.seed} short /> × <PlantRef id={crossParents.pollen} short /></span>{/if}
        {#if a.locationId && collection.placeOf(a.locationId)}{' · '}at <a class="place" href="/places/{collection.placeOf(a.locationId)}">{collection.locationName(a.locationId)}</a>{:else if a.locationId}{' · '}<span class="place">its space was removed; no space now</span>{/if}
        <!-- An answer is said as an answer, a silence as a silence (rule 2; round sixty-two, the grower review's 9): "none" is the reference holding no such name; "not checked" is the reference not reached. -->
        <!-- A page found for the plant by its key or by the form's answer, said as how (round eighty-five; review-c C4, review-s S2, outside review A16a). -->
      </p>
      {#if kind === 'hybrid'}
        <p class="vern parentage">{#if parentLinks.length}{#each parentLinks as pl, i}{#if i}{' × '}{/if}{#if pl.slug}<a href="/species/{pl.slug}"><SpeciesName name={pl.name} /></a>{:else}<SpeciesName name={pl.name} />{/if}{/each}{:else}A hybrid; parentage not stated. <button class="linkish" type="button" onclick={startEdit}>Add it</button> if you know it.{#if hybridOfCultivar}{' '}Not a cross? <button class="linkish" type="button" id="file-as-cultivar" onclick={fileAsCultivar} aria-disabled={refiling}>File it as a cultivar, species not stated</button>.{/if}{/if}</p>
      {/if}
      {#if !hasHero && speciesThumb && thumbFailed && !heroHeld}<p class="vern muted">The reference's photograph did not load.</p>{/if}
      <!-- While the sheet is asked the offer's line is held, so its arrival does not move the verb bar below (round seventy-eight). A species without a photograph keeps the room, empty, for the visit (round 316, D75): giving it back moved the verbs. -->
      {#if !hasHero && dossier?.thumb && !prefs.referencePhotos}<RefPhotoOffer link what={offerWhat} />{:else if !hasHero && (ref === 'loading' || roomsHeld) && asSpecies && !prefs.referencePhotos}<RefPhotoOffer hold what={offerWhat} />{/if}
      {#if a.status !== 'growing' || collection.isDue(a)}
        <div class="pills">
          {#if a.status !== 'growing'}<span class="pill {a.status === 'dead' ? 'b' : ''}">{a.status}</span>{/if}
          {#if collection.isDue(a)}<span class="pill w">{sinceWater == null ? `no watering recorded in ${careDays} d` : `not watered for ${sinceWater} d`}</span>{/if}
        </div>
      {/if}
    </div>
    <div class="acts">
      <div class="cardmenu">
        <button class="btn dots" type="button" bind:this={cardMenuBtn} aria-haspopup="menu" aria-expanded={cardMenu} aria-controls="card-menu" aria-label="More for this plant: edit, label, propagate" title="Edit, label, propagate" onclick={() => (cardMenu = !cardMenu)}>···</button>
        {#if cardMenu}
          <div class="menu" id="card-menu" role="menu" tabindex="-1" aria-label="More for this plant" use:autofocusFirst onkeydown={menuKeys} onfocusout={(e) => { if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null) && e.relatedTarget !== cardMenuBtn) closeCardMenu(); }}>
            <!-- Round 183 (the review hand-off's 76.10 and 76.19): three groups with hairlines, the record, propagation and
                 leaving, Delete in the warning colour; on a phone the menu opens as a sheet above the tab bar. -->
            <button role="menuitem" type="button" onclick={() => { closeCardMenu(); startEdit(); }}>Edit</button>
            {#if a.status !== 'dead'}<button role="menuitem" type="button" id="menu-move" onclick={() => { closeCardMenu(); moveTo = a.locationId ?? null; moving = true; }}>Move…</button>{/if}
            <a role="menuitem" href="/labels?acc={a.id}" onclick={() => closeCardMenu()}>Label</a>
            <!-- Round 142 (GROWERS 38): a grower's report from this plant's record; after a death, a loss report. -->
            <a role="menuitem" id="menu-report" href="/plants/{encodeURIComponent(a.id)}/report{a.status === 'dead' ? '?kind=loss' : ''}" onclick={() => closeCardMenu()}>{a.status === 'dead' ? 'Write up what happened' : "Write a guide"}</a>
            {#if a.status === 'growing'}<hr role="separator" />
            <a role="menuitem" href="/propagation/new?parent={a.id}" onclick={() => closeCardMenu()}>Propagate</a>
            <button role="menuitem" type="button" onclick={() => { closeCardMenu(); openSplit(); }}>Split off an item…</button>
            <a role="menuitem" href="/plants/new?mother={a.id}" onclick={() => closeCardMenu()}>Add an offset or cutting</a>{/if}
            <hr role="separator" />
            {#if a.status === 'growing'}<button role="menuitem" type="button" id="menu-archive" title="Takes the plant off the growing list; it can be marked growing again" onclick={() => { closeCardMenu(); confirmArchive = true; void focusNext('#status-toggle'); }}>Archive…</button>{/if}
            <!-- Round 131 (MYPLANTS 31, item 8): No longer held and Remove are in the menu; the foot keeps a quiet link. Round 181 (the review hand-off's 75.13): one way to end a record, "No longer held…", whose first choice is Died and writes the Died line with its cause; the menu's own "Died…" is gone, and Remove says it is for a mistake. -->
            {#if !ident?.deacc}<button role="menuitem" type="button" id="menu-deacc" onclick={() => { closeCardMenu(); openDeacc(); }}>No longer held…</button>{/if}
            <button role="menuitem" type="button" class="bad" id="menu-remove" onclick={() => { closeCardMenu(); confirmRemove = true; void focusNext('.dangerrow .btn.danger'); }}>Remove: added by mistake…</button>
          </div>
        {/if}
      </div>
    </div>
  </div>
  </div>

  {#if editing}
    <form class="cult editform" onsubmit={(e) => { e.preventDefault(); saveEdit(); }}>
      <label class="wide"><span>Species</span><SpeciesPicker reserve addLabel="Save" bind:value={f.taxonName} bind:taxonKey={edKey} bind:armed={edArmed} pressing={edChecking} bind:this={edPicker} id="ed-name" /></label>
      <label class="wide"><span>Name you use <span class="hint">leads here, in My plants and on Today; labels, exports, guides and the printed report keep the botanical name, where it has one</span></span><input id="ed-known" type="text" maxlength={KNOWN_MAX} bind:value={f.knownAs} placeholder="e.g. Golden pothos" /></label>
      <label><span>Cultivar</span><input id="ed-cv" type="text" bind:value={f.cultivar} /></label>
      <!-- "this version of the app", not "this build", here and under Provenance (round fifty-eight; the accessibility review). -->
      <label><span>What it is</span><select id="ed-kind" bind:value={f.nameKind}>{#if !['species', 'cultivar', 'hybrid'].includes(f.nameKind)}<option value={f.nameKind}>{f.nameKind} (a kind this version of the app does not know)</option>{/if}<option value="species">A species</option><option value="cultivar">A cultivar (of the species, or of the genus when no species is named)</option><option value="hybrid">A hybrid (filed under the genus)</option></select></label>
      {#if f.nameKind === 'hybrid'}<label><span>Parentage</span><input id="ed-parentage" type="text" bind:value={f.parentage} placeholder="Seed parent × pollen parent" /></label>{/if}
      <label><span>Name as received</span><input id="ed-recv" type="text" bind:value={f.nameAsReceived} /></label>
      <label><span>Field number</span><input id="ed-fn" type="text" autocapitalize="characters" autocorrect="off" spellcheck="false" bind:value={f.fieldNumber} /></label>
      <label><span>Provenance <span class="hint">wild-collected, raised from wild seed (F1), or from cultivated plants</span></span><select id="ed-prov" aria-describedby={edIdentMsg ? 'ed-ident-bad' : undefined} bind:value={f.provenance}>{#if !['unknown', 'wild', 'f1', 'fn', 'veg'].includes(f.provenance)}<option value={f.provenance}>{f.provenance} (a word this version of the app does not know)</option>{/if}<option value="unknown">Not stated</option><option value="wild">Wild-collected</option><option value="f1">F1: raised from wild-collected seed</option><option value="fn">Cultivated seed (Fn)</option><option value="veg">Vegetative</option></select></label>
      <!-- ITF2's codes, the collection and the identification (round eighty-seven, t1; $core/identity). A code this version does not know is kept as it is. -->
      <!-- The collection standard's fields under "Collector's record", closed unless one is filled (round 181; the review hand-off's 75.12): database words leave the everyday form, nothing is removed. -->
      <details class="wide recfold" id="ed-collector-rec" bind:open={recOpen}><!-- bound: opened by the grower, it stays open through a refused save, which re-drew it closed --><summary class="small">Collector's record (ITF2): provenance type, collector, earlier holders, identification</summary><div class="recgrid">
      <label><span>Provenance type (ITF2)</span><select id="ed-prot" bind:value={f.provType}>{#if f.provType && !(PROV_TYPES as readonly string[]).includes(f.provType)}<option value={f.provType}>{f.provType} (a code this version of the app does not know)</option>{/if}<option value="">{ident?.provTypeRead && ident.provType && !a.provType ? `Not stated (read as ${ident.provType} from the provenance)` : 'Not stated'}</option>{#each PROV_TYPES as c}<option value={c}>{PROV_TYPE_LABEL[c]}</option>{/each}</select></label>
      <label><span>Propagation history (ITF2)</span><select id="ed-prohis" bind:value={f.propHistory}>{#if f.propHistory && !(PROP_HISTORIES as readonly string[]).includes(f.propHistory)}<option value={f.propHistory}>{f.propHistory} (a code this version of the app does not know)</option>{/if}<option value="">{ident?.propHistoryRead && ident.propHistory && !a.propHistory ? `Not stated (read as ${ident.propHistory} from the provenance)` : 'Not stated'}</option>{#each PROP_HISTORIES as c}<option value={c}>{PROP_HISTORY_LABEL[c]}</option>{/each}</select></label>
      <label><span>Collector</span><input id="ed-collector" type="text" autocapitalize="words" autocorrect="off" maxlength="200" bind:value={f.collector} placeholder="e.g. Brack, S." /></label>
      <label><span>Collected</span><input id="ed-collected" type="text" maxlength="10" bind:value={f.collected} placeholder="2019-03-07, 2019-03 or 2019" /></label>
      <!-- Round 205 (the review hand-off's 85.3): where it, or its seed, was collected. -->
      <label class="wide"><span>Locality <span class="hint">where it or its seed was collected</span></span><input id="ed-locality" type="text" maxlength={LOCALITY_MAX} bind:value={f.locality} placeholder="e.g. N of Taltal, Chile" /></label>
      <label><span>Latitude</span><input id="ed-coll-lat" type="text" inputmode="decimal" maxlength="24" bind:value={f.collLat} placeholder="-25.41 or 25.41 S" /></label>
      <label><span>Longitude</span><input id="ed-coll-lon" type="text" inputmode="decimal" maxlength="24" bind:value={f.collLon} placeholder="-70.48 or 70.48 W" /></label>
      <label><span>Altitude</span><input id="ed-coll-alt" type="text" inputmode="decimal" maxlength="16" bind:value={f.collAlt} placeholder="300&nbsp;m or 980&nbsp;ft" /></label>
      <label><span>Ex (earlier holders)</span><input id="ed-ex" type="text" maxlength="400" bind:value={f.exChain} placeholder="ex Devon, ex Mesa Garden" /></label>
      <label><span>Clone</span><input id="ed-clone" type="text" maxlength="80" bind:value={f.clone} placeholder="e.g. clone A" /></label>
      <label><span>Identification (ITF2 level)</span><select id="ed-vlev" bind:value={f.idLevel}>{#if f.idLevel && !(ID_LEVELS as readonly string[]).includes(f.idLevel)}<option value={f.idLevel}>{f.idLevel} (a code this version of the app does not know)</option>{/if}<option value="">Not stated</option>{#each ID_LEVELS as c}<option value={c}>{ID_LEVEL_LABEL[c]}</option>{/each}</select></label>
      <label><span>Identified by</span><input id="ed-idby" type="text" maxlength="200" bind:value={f.idBy} /></label>
      <label><span>Identified on</span><input id="ed-idon" type="text" maxlength="10" bind:value={f.idOn} placeholder="2019-03-07, 2019-03 or 2019" /></label>
      </div></details>
      {#each collection.ownFields as o (o.key)}<label><span>{o.name} <span class="hint">your own field</span></span><input id="ed-{o.key}" type="text" maxlength={OWN_VALUE_MAX} bind:value={ownF[o.key]} /></label>{/each}
      {#if accPlants.length > 1}<p class="small muted wide" id="ed-shared">The name and provenance are the accession's: saved here, they are saved on its {accPlants.length} plants.</p>{/if}
      {#if edIdentMsg}<p class="bad small wide" role="alert" id="ed-ident-bad">{edIdentMsg}</p>{/if}
      <!-- A partial date ("2017-08", "2019") is kept as it is, and a date field cannot show it: said under the field, so a grower who thinks it is missing does not guess a day (round sixty-two; the records review's 11). -->
      <label><span>Acquired</span><input id="ed-date" type="date" bind:value={f.acquired} oninput={() => (edDateMsg = '')} aria-invalid={!!edDateMsg} aria-describedby={[edDateMsg ? 'ed-date-bad' : '', partialAcquired ? 'ed-date-partial' : ''].filter(Boolean).join(' ') || undefined} />{#if partialAcquired}<span class="small muted" id="ed-date-partial">As imported: {partialAcquired}. Pick a day only if you know it.</span>{/if}{#if edDateMsg}<span class="bad small" id="ed-date-bad">{edDateMsg}</span>{/if}</label>
      <label><span>From</span><input id="ed-from" type="text" bind:value={f.sourceFrom} /></label>
      <label><span>Form</span><input id="ed-form" type="text" bind:value={f.sourceForm} placeholder="plant, seedling, seed, cutting" /></label>
      <label><span>Price</span><input id="ed-price" type="text" bind:value={f.price} /></label>
      <!-- The plant's own watering rhythm, over its place's: blank follows the place, and the placeholder says what that is (round fifty-eight; the grower review). -->
      <label><span>Water about every</span><span class="unitfield"><input id="ed-waterdays" type="text" inputmode="numeric" bind:value={f.waterDays} placeholder={inheritedRhythm != null ? `${inheritedRhythm} (its space)` : 'none set'} oninput={() => (edWaterMsg = '')} aria-invalid={!!edWaterMsg} aria-describedby={edWaterMsg ? 'ed-water-bad' : undefined} /> days</span>{#if edWaterMsg}<span class="bad small" id="ed-water-bad">{edWaterMsg}</span>{/if}</label>
      <!-- An offset, a cutting, a division, a leaf or a bulbil of one of the grower's plants: the link its page and the other's show (round eighty-seven, F4). -->
      <div class="wide motherrow"><PlantChoice bind:value={f.motherAcc} id="ed-mother" label="Taken from" none="Not from one of my plants" exclude={a.id} /><label><span>As</span><select id="ed-mother-how" bind:value={f.motherHow} disabled={!f.motherAcc}>{#if !(MOTHER_HOW as readonly string[]).includes(f.motherHow)}<option value={f.motherHow}>{f.motherHow} (a word this version of the app does not know)</option>{/if}{#each MOTHER_HOW as k}<option value={k}>{MOTHER_HOW_LABEL[k]}</option>{/each}</select></label></div>
      <div class="wide"><span class="lbl">Space</span><LocationPicker bind:value={f.locationId} id="ed-loc" label="Space" /></div>
      <div class="actions wide"><button class="btn" type="button" onclick={() => { editing = false; edDateMsg = ''; edWaterMsg = ''; edIdentMsg = ''; }}>Cancel</button><button class="btn pri" type="submit" aria-disabled={saveBusy}>{edChecking ? 'Checking the name…' : 'Save'}</button></div>
    </form>
  {/if}

  <!-- Round 316 (D78): the payoff is drawn with the held part, first under the verbs (below). -->
  <!-- The four verbs a grower uses most, then the rest on request: a new plant's page is not the tracker's whole vocabulary. A plant that is dead or archived is not watered first: Log leads and Water waits behind More (round twenty-three, 19). -->
  <div class="quickbar">
    <!-- aria-disabled, not disabled, while it saves: a disabled button drops keyboard focus to the page (round sixty; the accessibility review, 1). -->
    {#if a.status === 'growing'}<button class="btn pri water" id="water-now" onclick={waterNow} aria-disabled={wateringNow}>Water</button>{/if}
    {#if heroRoom}<button class="btn" onclick={() => { if (adding) adding = false; else addOwnPhoto(); }}>Photo</button>{/if}
    <!-- "Record…", not "Log": it records any event, and "Log" read as "show the log" (round sixty; the grower review, 16). -->
    <button class="btn" class:pri={a.status !== 'growing'} onclick={() => quick('note')}>Record…</button>
    <!-- Round 274b (UX-5 6.2, board 29): the species page is the row's last action, after the three verbs (it stood in the
         card's corner beside "···"); while the sheet is asked its room is held at the row's end, where it moves nothing.
         Round 316b (reviewer reply 30, 3): a room held is kept for the visit, inside the ceiling too: let go when the sheet
         answered "none", it took a line from the row at 390, 360 and 320 px with Photo in it, and the steps row rose 48 px. -->
    {#if asSpecies && ref === 'ok'}<a class="btn" href="/species/{speciesHref}" id="species-link">{#if compared}Compare: <SpeciesName name={compared} />{:else}Species page{/if}</a>{:else if asSpecies && (ref === 'loading' || roomsHeld)}<span class="btn skelbtn" aria-hidden="true">{#if compared}Compare: <SpeciesName name={compared} />{:else}Species page{/if}</span>{/if}
    <!-- Round 125 (MYPLANTS 31): Water and Record… lead; Move, Edit, Label and the rest are in the "···" menu, the kinds in Record…'s grid. -->
    {#if a.status === 'growing'}{#if confirmArchive}<span class="confirmrow"><span class="small muted" id="archive-why">Still yours, not growing (resting, or lent out): it comes off the growing list and can be marked growing again.</span><button class="btn" id="status-toggle" onclick={() => { confirmArchive = false; setStatus('archived'); }}>Yes, archive</button><button class="btn" type="button" onclick={() => (confirmArchive = false)}>Keep</button></span>{/if}{:else if a.status === 'archived'}<button class="btn" id="status-toggle" onclick={() => setStatus('growing')}>Mark growing</button>{/if}
  </div>

  {#if moving && a.status !== 'dead'}
    <div class="cult evform">
      <div class="sum">Move to <span class="hint">records a move in the Log</span></div>
      <div class="fields"><LocationPicker bind:value={moveTo} id="mv-loc" label="Move to" /><div class="actions"><button class="btn" type="button" onclick={() => (moving = false)}>Cancel</button><button class="btn pri" type="button" onclick={doMove} aria-disabled={moveBusy}>Move</button></div></div>
    </div>
  {/if}

  {#if splitOpen}
    <!-- An item of this accession: an offset, a division or a bulb split, a plant of its own (round eighty-seven, t1; F1). -->
    <div class="cult evform" id="split-form">
      <div class="sum">Split off an item <span class="hint">a plant of its own under {holder ? accNo(holder) : accNo(a)}, with its name and provenance</span></div>
      <div class="fields">
        <div class="row">
          <label class="fl"><span class="eyebrow">What it is</span><select id="split-how" bind:value={sHow}><option value="offset">An offset</option><option value="division">A division</option><option value="bulb split">A bulb split</option><option value="another piece">Another piece of this plant</option></select></label>
          <label class="fl"><span class="eyebrow">Date</span><input id="split-on" type="date" bind:value={sOn} oninput={() => (sMsg = '')} aria-invalid={!!sMsg} aria-describedby={sMsg ? 'split-bad' : undefined} /></label>
        </div>
        <div><span class="eyebrow">Its space</span><LocationPicker bind:value={sLoc} id="split-loc" label="Its space" /></div>
        {#if sMsg}<p class="refuse" role="alert" id="split-bad">{sMsg}</p>{/if}
        <p class="small muted">It takes the next free letter: {holder ? accNo(holder) : accNo(a)}/A, then /B. Its space, log and photographs are its own.</p>
        <div class="actions"><button class="btn" type="button" onclick={() => (splitOpen = false)}>Cancel</button><button class="btn pri" type="button" id="split-save" onclick={saveSplit} aria-disabled={sBusy}>Split off</button></div>
      </div>
    </div>
  {/if}

  {#if logOpen}
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <form class="cult evform" onsubmit={async (e) => { e.preventDefault(); const label = EVENT_LABEL[et]; try { await addEvent(e); } catch { return; } closeLog(recordedText(label)); }} onkeydown={(e) => { if (e.key === 'Escape') { e.preventDefault(); closeLog(undefined, 'back'); } }}>
      <div class="sum">{#if correcting}Correct: {EVENT_LABEL[et]} <span class="hint">saved over the same line, in its place</span>{:else}Record: {EVENT_LABEL[et]} <span class="hint">goes in the Log below</span>{/if}</div>
      <div class="fields">
        <!-- Each field with a visible name: the placeholders were the only ones, and went as soon as a word was typed (round fifty-eight; the accessibility review). -->
        <div class="row evrow">
          <!-- Round 125 (MYPLANTS 31): the kinds as a grid, one tap each, then the date and a note; the "More ▾" row is gone.
               Round 170 (the review hand-off's round 62, the owner's decision 6): the kinds as round chips in a wrapping
               row, ink when chosen, each a radio kept for the keyboard and screen readers and hidden from sight; the date
               under them at a field's own height. The page's field rule had caught the radios (each stretched to the width
               of its box, its word pushed out) and the row's two columns stretched the date to 429 px on a phone. -->
          <fieldset class="evkinds" id="ev-kinds" disabled={!!correcting}><legend class="eyebrow">{correcting ? 'What it records (the kind stays)' : 'What to record'}</legend>
            {#each kindsShown as k (k)}<label class="evk" class:on={et === k}><input type="radio" name="evkind" value={k} bind:group={et} onchange={() => (evmsg = '')} />{EVENT_LABEL[k]}</label>{/each}{#if kindsShown.length === FIRST_KINDS.length}<button class="evk evmore" type="button" id="ev-more" onclick={showKinds}>More…</button>{/if}
          </fieldset>
          {#if !correcting && a.status === 'growing'}<p class="small muted evgone">Given away, sold or lost? <button class="linkish" type="button" id="ev-gone" onclick={goneFromRecord}>No longer held…</button></p>{/if}<!-- round 394: not a kind of entry, and looked for here -->
          <label class="fl"><span class="eyebrow">Date</span><input id="ev-date" type="date" bind:value={ed} oninput={() => (evmsg = '')} aria-invalid={!!evmsg} aria-describedby={evmsg ? 'ev-bad' : undefined} /></label>
        </div>
        {#if evmsg}<p class="refuse" role="alert" id="ev-bad">{evmsg}</p>{/if}
        {#if et === 'treat' || et === 'feed'}<label class="fl"><span class="eyebrow">{et === 'treat' ? 'Product and rate' : 'Feed and rate'}</span><input id="ev-used" type="text" bind:value={eused} placeholder={et === 'treat' ? 'e.g. Safari 20SG drench' : 'e.g. Grow More 17-8-22 ¼ tsp/gal'} /></label>{/if}
        {#if et === 'death'}<label class="fl"><span class="eyebrow">Cause, if known</span><input id="ev-cause" type="text" list="death-causes" bind:value={ecause} /></label>{/if}
        <!-- A cross: this plant is the seed parent, the pollen parent one of the grower's plants; a graft: the plants its parts came from (round eighty-seven, F4). -->
        {#if et === 'pollinate'}<PlantChoice bind:value={epollen} id="ev-pollen" label="Pollen from (makes it a cross, this plant the seed parent)" none="Not one of my plants, or not said" exclude={id} />{/if}
        {#if et === 'graft'}<div class="row"><PlantChoice bind:value={escion} id="ev-scion" label="Scion from" none="This plant, or not one of mine" exclude={id} /><PlantChoice bind:value={estock} id="ev-stock" label="Stock" none="Not one of my plants" exclude={id} /></div>{/if}
        {#if et === 'measure'}
          <div class="measures">
            {#each MEASURES.filter((x) => x.k !== POT.k) as m}
              <label><span class="lab">{m.label}{m.unit ? ` (${flu})` : ''}</span><input type="number" step="any" inputmode="decimal" bind:value={measures[m.k]} oninput={() => (evmsg = '')} /></label>
            {/each}
          </div>
          <p class="small muted" id="ev-units">{#if flu === lu}Lengths in {lu === 'in' ? 'inches' : 'millimetres'}, as <a href="/settings#units">Settings, Lengths</a> sets them.{:else}What you typed is in {flu === 'in' ? 'inches' : 'millimetres'} and will be recorded as {flu === 'in' ? 'inches' : 'millimetres'}. <a href="/settings#units">Settings</a> says {lu === 'in' ? 'inches' : 'millimetres'} now. To type in {lu === 'in' ? 'inches' : 'millimetres'}, clear the boxes first.{/if}</p>
        {/if}
        {#if et === 'repot'}
          <!-- Both optional: the pot in the grower's length units, stored in millimetres; the medium into the note (round fifty-eight; the grower review). -->
          <div class="row repot">
            <label><span class="lab">Pot size ({flu})</span><input id="ev-pot" type="number" step="any" min="0" inputmode="decimal" bind:value={epot} placeholder={flu === 'in' ? 'e.g. 3.5' : 'e.g. 90'} oninput={() => (evmsg = '')} /></label>
          </div>
          <!-- Round 138 (GROWERS 32 a): "Same medium" by default; a change goes on this line with its day and becomes the plant's. -->
          {#if correcting}<p class="small muted" id="ev-med-kept">The medium this line moved to is kept as recorded; the plant's own medium is set on its Edit page.</p>{:else}
          {#if hasMix(medHere)}<label class="samemed"><input id="ev-same-medium" type="checkbox" bind:checked={esame} /> Same medium <span class="faint">({mediumLine({ ...medHere, pot: '' })})</span></label>{/if}
          {#if !hasMix(medHere) || !esame}{#key emedKey}<MediumFields bind:value={emed} id="ev-med" potLabel="Pot, in words" />{/key}{/if}
          {/if}
        {/if}
        {#if et === 'cold'}
          <!-- Round 138 (GROWERS 32 b): the lowest at the plant in the reader's unit, stored in °C; the roots then; the outcome, unset "not said". -->
          <div class="row coldrow">
            <label><span class="lab">Lowest at the plant ({tempUnit(fu)})</span><input id="ev-low" type="number" step="0.1" inputmode="decimal" bind:value={elow} placeholder={fu === 'us' ? 'e.g. 28' : 'e.g. -2'} oninput={() => (evmsg = '')} /></label>
            <label><span class="lab">Roots then <span class="faint">(optional)</span></span><select id="ev-roots" bind:value={eroots}><option value="">Not said</option>{#each ROOTS as r (r.k)}<option value={r.k}>{r.label}</option>{/each}</select></label>
            <label><span class="lab">How it came through <span class="faint">(optional)</span></span><select id="ev-outcome" bind:value={eoutcome}><option value="">Not said</option>{#each OUTCOMES as o (o.k)}<option value={o.k}>{o.label}</option>{/each}</select></label>
          </div>
        {/if}
        <label class="fl"><span class="eyebrow">{et === 'note' ? 'Note' : 'Note (optional)'}</span><input id="ev-note" type="text" bind:value={enote} oninput={() => (evmsg = '')} aria-describedby={evmsg && et === 'note' ? 'ev-bad' : undefined} /></label>
        <div class="actions"><button class="btn" type="button" onclick={() => closeLog()}>Cancel</button><button class="btn pri" type="submit" id="ev-save">{correcting ? 'Save' : 'Record'}</button></div>
      </div>
    </form>
  {/if}

  <Parked kind="accession" id={id} />
  {#if setup.length}
    <div class="setup" role="group" aria-label="Set it up" id="setup-steps">
      {#each setup as st (st.k)}<button class="setuprow" class:done={st.done} type="button" aria-disabled={st.done} aria-label={st.done ? `${st.t}, done` : undefined} onclick={() => { if (!st.done) st.go(); }}>{#if st.done}<span class="tick" aria-hidden="true">✓</span>{/if}<span class="t">{st.t}</span></button>{/each}
    </div>
  {/if}

  <!-- Round 316 (a gate retry, run 50143874565): what the species sheet decides (the name notices, the compare card, the
       month card, and the habitat fold's lines) came above the Log and the rows under it, and moved a row while it was
       pressed. The part from here down is drawn once the sheet has answered, or at a ceiling of SHEET_CEILING_MS; a sheet
       answering after the ceiling draws its blocks at the foot of the page, under every row, for this visit. -->
  {#if sheetHeld}
  <!-- Round 316b (reviewer reply 30, 1 and 2): one slot under the steps row, the same gap and line whatever it holds (this
       line, the name's note, the late payoff's link); and while it waits the slot stands a first screen tall, so the
       site's footer is not on the first screen to be pushed off it when the sheet answers. -->
  <p class="sheetslot muted" id="sheet-wait" role="status">Reading the species sheet…</p>
  {:else}
  {#snippet sheetNotices()}
  <!-- Round 316 (D77): the sheet's words about the name (no page under it and the older-name lookup, the page found by
       another name, not reached) stood in the line under the name, where at 390 px they wrapped it and moved the verbs;
       here, first of the notices, held with them. The line under the name holds only what the device knows. -->
  {#if asSpecies && ((ref === 'ok' && foundBy) || ref === 'none' || (!a.taxonKey && ref === 'unreachable'))}
  <p class="sheetslot nameref" id="name-ref">
        {#if asSpecies && ref === 'ok' && foundBy}<span id="found-by">{foundBy.how === 'merged' ? 'Its page was merged into' : olderLead(foundBy.how === 'filed' ? null : foundBy.how)} <a href="/species/{speciesHref}"><SpeciesName name={foundBy.name} /></a></span> <button class="linkish tap" type="button" id="file-under-older" onclick={fileUnderOlder} aria-disabled={refiling}>File it under <SpeciesName name={foundBy.name} /></button>
        {:else if asSpecies && ref === 'none' && olderLook?.state === 'older'}<span id="older-name-of">{#if olderLook.via}A name below it, <SpeciesName name={olderLook.via} />, is an older name of{:else if olderLook.gbif}GBIF's name for{:else if olderLook.filed}The reference files it under{:else}An older name of{/if} {#if olderLook.slug}<a href="/species/{olderLook.slug}"><SpeciesName name={olderLook.name} /></a>{:else}<SpeciesName name={olderLook.name} />{/if}</span> <button class="linkish tap" type="button" id="file-under-older" onclick={fileUnderOlder} aria-disabled={refiling}>File it under <SpeciesName name={olderLook.name} /></button>
        {:else if asSpecies && ref === 'none'}<span id="name-not-in-reference">No species page under this name</span>{#if parseName(a.taxonName).epithet && !parseName(a.taxonName).qualifier}{#if olderLook?.state === 'asking'}.{' '}<span class="muted" role="status">Looking among older names…</span>{:else if olderLook?.state === 'none'}<span id="older-name-none" role="status">, nor is it an older name of one</span>{:else if olderLook?.state === 'unreached'}<span id="older-name-unreached" role="status">; the reference's search did not answer, so older names were not checked. <button class="linkish tap" type="button" onclick={lookOlder}>Try again</button></span>{:else}.{' '}<button class="linkish tap" type="button" id="look-older" onclick={lookOlder} title="Sends this name to the reference's search, as the search box does">Is it an older name?</button>{/if}{/if}{:else if !a.taxonKey && asSpecies && ref === 'unreachable'}<NotChecked inline what="Name" why={`${refused ?? 'The species reference could not be reached from here just now'}, so whether it holds this name is not known. It is asked again when this page opens.`} />{/if}
  </p>
  {/if}
  <!-- Round 280 (the layout-shift audit, 8): what the species sheet says of this plant's name and key arrives with the
       sheet; drawn here, under the card and the verb bar, its arrival moves neither. -->
  {#if a && keyDiffers && !PAGE_IN_DEMO}
    <div class="notice" id="key-differs">The reference files {a.taxonName} under GBIF key {refKey}; this plant records key {a.taxonKey}, which the reference does not hold under that name. The species shown here is the reference's. <button class="btn" onclick={useReferenceKey}>Use the reference's key</button></div>
  {/if}
  {#if a && change && !changeKept && !PAGE_IN_DEMO}
    <!-- Round 145 (GROWERS 44 a): Kew's name for this plant changed, said once with the two answers; nothing happens until one
         is pressed, and the name as received stays on the plant either way. Kept, the name's line among these notices still says it (round 316). -->
    <div class="notice namechange" id="name-change" role="status">
      <p>Kew now accepts <SpeciesName name={change.from} /> as <SpeciesName name={change.to} /> (Kew's file of {KEW_DAY}).</p>
      <div class="ncbtns"><button class="btn pri" type="button" id="name-use" onclick={fileUnderOlder} aria-disabled={refiling}>Use the accepted name</button><button class="btn" type="button" id="name-keep" onclick={keepName}>Keep the name on my label</button></div>
      <p class="small muted">Either way, the name it came under stays on the plant as received.</p>
    </div>
  {/if}
  {#if a && dossier && noGbif(dossier) && a.taxonKey != null}
    <!-- The species page has no GBIF key (round seventy-nine), so this plant's key is compared with none: the species is the
         one of its name, and the line says so rather than leave the key unexplained. -->
    <!-- A page that reads GBIF's records under Kew's keys says so, and whether this plant's key is one (round eighty, A). -->
    <div class="notice" id="key-no-page">{keylessPlantNotice(dossier, a.taxonName, a.taxonKey)}</div>
  {/if}

  {/snippet}
  {#snippet sheetCards()}
  <!-- "On <space>, against its habitat" (round 130; MYPLANTS 31, item 5): the lens for this plant's space, open, under its
       figures; the fold of rounds fifty-eight to 129 is its "how", with every figure and source it held. -->
  {#if a.locationId && collection.placeOf(a.locationId) && cond && dossier?.climate.status === 'ok'}
    <CompareCard months={dossier.climate.months} shift={thisMonth?.moved ? 6 : 0} south={habitatOwnSide} habitat={beside!} lat={dossier.climate.at?.lat ?? null} space={{ id: collection.placeOf(a.locationId)!, name: collection.location(collection.placeOf(a.locationId)!)?.name ?? collection.locationName(a.locationId), kinds: spaceKinds, lampAt: spaceLampAt, floorC: cond.floorC, floorHeld: cond.floorHeld, floorRoom: cond.floorRoom, ppfd: cond.ppfd, lightHours: cond.lightHours }} units={u} speciesHref={speciesHref} />
  {/if}
  {#if thisMonth}
    <!-- Round 274b (UX-5 6.2, board 29): a card, the month and its turn, three tiles in their measures' colours, the source
         line and its link; the same words as the one-line sentence it was. -->
    <section class="monthcard" id="habitat-month" aria-labelledby="habitat-month-h">
      <h2 id="habitat-month-h">This month at the habitat</h2>
      <p class="small mline">{#if thisMonth.moved}<b>{MON[Number(localDate().slice(5, 7)) - 1]}</b> for you · {thisMonth.atName} at the habitat.{:else}{thisMonth.atName} there.{/if}{#if thisMonth.turn}{' '}{thisMonth.turn}{/if}</p>
      <div class="mtiles">
        <div class="mt heat"><span>Days</span><b>{temp(thisMonth.m.tmax, u, 1)}</b></div>
        <div class="mt cold"><span>Nights</span><b>{temp(thisMonth.m.tmin, u, 1)}</b></div>
        <div class="mt rain"><span>Rain</span><b>{rain(thisMonth.m.precipMm, u)}</b>{#if thisMonth.high}<span class="small faint">reads high</span>{/if}</div>
      </div>
      <p class="small muted">CHELSA V2.1, 1981–2010, the median month across the habitat's grid cells{#if dossier?.src?.climateDay}, {readWords(dossier.src.climateDay)}{/if}. <a class="tap" href="/species/{speciesHref}#year-readout">Its year at the habitat</a></p>
    </section>
  {/if}
  {/snippet}
  <!-- Round 316 (D78): the payoff of a plant just added, first under the verbs, drawn once the sheet has answered (its own
       "Reading…" line dropped). Where the sheet comes after the ceiling, a one-line room of fixed height stands here and the
       payoff goes to the foot with the other blocks: the room says the sheet is being read, then links the payoff. -->
  {#if showPayoff && a}
    {#if !sheetLate}{#if ref !== 'loading'}<AddedPayoff acc={id} locationId={a.locationId} habitat={beside} phase={payoffState} slug={ref === 'ok' ? speciesHref : null} onclose={() => (payoffClosed = true)} src={dossier?.src ?? null} />{/if}
    {:else}<p class="sheetslot payroom" id="payoff-room">{#if ref === 'loading'}<span role="status">Reading the species sheet…</span>{:else}<a href="#payoff">Against its habitat: at the foot of this page</a>{/if}</p>{/if}
  {/if}
  {#if !sheetLate}{@render sheetNotices()}{/if}
  <!-- The plant's own figures under the actions; then the log, the photographs, and the habitat comparison folded at the foot: on a phone the climate cards stood between the verbs and the log (round fifty-eight; the grower review). -->
  {#if (a.status === 'growing' || (a.status !== 'dead' && collection.lastWatered(id))) || events.some((e) => e.t === 'audit') || lastMeasure}
  <div class="cards">
    {#if a.status === 'growing' || (a.status !== 'dead' && collection.lastWatered(id))}<div class="card"><div class="lab">Since watered</div><div class="val">{sinceWater === 0 ? 'today' : (sinceWater ?? '–')}{#if sinceWater}<span class="u"> d</span>{/if}</div><div class="sub">{sinceWater == null && collection.wateringAhead(id) ? `watering dated ${collection.wateringAhead(id)}, ahead of today` : sinceWater == null ? `no watering recorded${careDays === 0 ? ' yet; added today' : ` in the ${careDays} ${careDays === 1 ? 'day' : 'days'} since it was added`}` : `last ${collection.lastWatered(id)}`}{#if collection.wateringGap(id)}<span class="avg" id="water-avg">{'\u00a0· '}you average {collection.wateringGap(id)}{'\u00a0'}d</span><!-- round 256 (93.9.3): the "·" kept with the date before it; a phone wrapped the line at that space and read "25· you" -->{/if}</div></div>{/if}
    {#if events.some((e) => e.t === 'audit')}<div class="card"><div class="lab">Last seen</div><div class="val">{seen == null ? '–' : seen}<span class="u">{seen == null ? '' : ' d'}</span></div><div class="sub">{#if collection.missedAt(id)}not seen at the audit of <span class="date">{collection.missedAt(id)}</span>;{' '}{/if}last logged <span class="date">{collection.lastSeen(id)}</span></div></div>{/if}
    {#if !lastMeasure && a.status === 'growing'}<div class="card measureit"><div class="lab">Size</div><button class="linkish" type="button" id="measure-it" onclick={() => quick('measure')}>Measure it</button></div>{/if}
    {#if lastMeasure}<div class="card"><div class="lab">{sizeKey ? (MEASURES.find((m) => m.k === sizeKey)?.label ?? 'Size') : 'Size'}</div><div class="val">{sizeKey && lastMeasure ? (MEASURES.find((m) => m.k === sizeKey)?.unit ? lenN(lastMeasure.measures![sizeKey]) : lastMeasure.measures![sizeKey]) : '–'}<span class="u">{sizeKey && MEASURES.find((m) => m.k === sizeKey)?.unit ? ' ' + lu : ''}</span></div>{#if growth != null}<div class="gauge"><i style="width: {Math.min(100, Math.max(8, (growth / Math.max(1, lastMeasure!.measures![sizeKey!])) * 100))}%"></i></div>{/if}<div class="sub">{growth != null ? `${growth >= 0 ? '+' : ''}${MEASURES.find((m) => m.k === sizeKey)?.unit ? len(growth) : growth} since ${firstMeasure!.d}` : `measured ${lastMeasure.d}`}</div></div>{/if}
  </div>
  {/if}

  {#if !sheetLate}{@render sheetCards()}{/if}
  <details class="hab" id="habitat">
    <summary class="secrule"><h2>{#if compared}How it compares: <SpeciesName name={compared} />'s habitat and this space{:else}How it compares: the habitat and this space{/if}</h2><div class="line"></div><span class="n">{a.locationId && collection.placeOf(a.locationId) ? collection.locationName(a.locationId) : ''}</span></summary>
    <div class="cards">
      <div class="card"><div class="lab">Habitat rain season</div><div class="val" style="font-family: var(--ui); font-size: var(--fs-lg); font-weight: 700">{#if !season && dossier && recordsUnchecked(dossier)}<NotChecked what="Climate" why={NO_GBIF_SENTENCE} />{:else if !season && dossier?.climate.status === 'refused'}<NotChecked what="Climate" why={detailSentence(dossier.climate.detail, 'A source did not answer when the species page was built').replace('when this page was built', 'when the species page was built')} />{:else}{season ? season.label : dossier?.climate.status === 'pending' ? 'Climate pending' : dossier ? 'No habitat climate' : ref === 'unreachable' ? (refused ? 'Reference refused' : 'Reference not reached') : ref === 'none' ? (kind === 'hybrid' ? 'A hybrid' : notStated ? 'No species named' : 'No species page') : '…'}{/if}</div><div class="sub">{#if season}{season.note} <a href="/species/{speciesHref}#s-cultivation">Cultivation on its species page</a>.{:else if dossier && recordsUnchecked(dossier)}No season is read: the species page has no habitat climate, for that reason.{:else if dossier?.climate.status === 'refused'}No season is read from an answer that was not given.{:else if dossier?.climate.status === 'pending'}The habitat climate for this species has not been derived yet.{:else if dossier}Nothing to read a season from{dossier.climate.status === 'none' && dossier.climate.detail ? `: ${climateReason(dossier.climate.detail)}` : ''}.{:else if ref === 'unreachable'}{refused ?? 'The species reference could not be reached from here'}; nothing is known either way.{:else if ref === 'none'}{kind === 'hybrid' ? (parentLinks.some((p) => p.slug) ? 'No habitat of its own; its parents have species pages.' : 'No habitat of its own.') : notStated ? 'A cultivar filed under its genus; name its species to compare its habitat.' : 'Not in the reference.'}{:else}reading the species page{/if}</div></div>
    </div>
    {#if !habitat && dossier && recordsUnchecked(dossier) && a.locationId}
      <!-- A species page without a GBIF key (round seventy-nine): nothing to compare this space with, and why. -->
      <p class="small muted" id="habitat-not-checked">Habitat against this space: not asked. {NO_GBIF_SENTENCE} The habitat figures are read only from them.</p>
    {/if}
    {#if habitat && a.locationId}
    <div class="factgrid hvh">
      {#if lightCompare}<div><b>Light</b>{lightCompare.text}.{#if lightCompare.here == null}{#if a.locationId}{' '}<a class="tap" href="/places/{a.locationId}?edit=1">{cond?.ppfd != null ? 'Set its hours of light' : 'Set its light'}</a>.{:else}{' '}<button type="button" class="linkish tap" onclick={() => (moving = true)}>Give it a space</button> first.{/if}{/if}</div>{/if}
      {#if coldCompare}<div><b>Cold</b>{coldCompare.text}{#if coldCompare.here == null}{#if a.locationId}{' '}<a class="tap" href="/places/{a.locationId}?edit=1">Set the coldest it gets</a>.{:else}{' '}<button type="button" class="linkish tap" onclick={() => (moving = true)}>Give it a space</button> first.{/if}{/if}</div>{/if}
    </div>
    <!-- "across the range" and "a typical spot in the range", the glossary's words (round fifty-eight; the accessibility review). -->
    <details class="why">
      <summary>What this compares</summary>
      <div class="whybody">A comparison, not a verdict: the habitat figures are what the sky and the weather do where the species is recorded (CHELSA across the range, NASA POWER {spotIn(beside?.outside)}), not measured tolerances of this plant. This space's figures are its own settings, inherited from the spaces above it where set. <a class="tap" href="/species/{speciesHref}#s-cultivation">Cultivation on its species page</a>.</div>
    </details>
    {/if}
    {#if dossier?.climate.status === 'ok'}<p class="small muted" id="habitat-src">{#if habSrc}The habitat's figures: {habSrc}.{:else}The habitat's figures: {dossier.climate.extremes ? 'CHELSA and NASA POWER' : 'CHELSA'}; <a class="tap" href="/species/{speciesHref}#s-climate">its species page</a> says the day each was read.{/if}</p>{/if}
    {#if !site.current && cond?.lat == null}<p class="small muted siteline">No location is set: set it once in <a href="/settings#site">Settings</a> and the seasons here are read from where you grow.</p>{/if}
  </details>

  <!-- Round 274b (UX-5 6.2): a row that opens in place, its line the count and the latest entry; it opens itself when a
       line is written from this page (`linesSeen`). -->
  <details class="hab fold1 logfold" id="log" bind:open={logFold}>
  <summary class="secrule"><h2>Log</h2><div class="line"></div><span class="n">{plural(timeline.length, 'entry', 'entries')}</span>{#if timeline[0]}{@const t0 = timeline[0]}<span class="nl" id="log-latest">{' · '}{t0.k === 'e' ? (t0.e.t === 'audit' && t0.e.note === 'not seen' ? 'not seen at a stock check' : (EVENT_LABEL[t0.e.t] ?? t0.e.t).toLowerCase()) : 'photographed'} {t0.d}</span>{/if}</summary>
  {#if !timeline.length}<!-- a photograph is a line too: with no day acquired it can be the only one (round 380) -->
    <p class="empty">Nothing recorded yet; each button above adds a line here.</p>
  {:else}
    <div class="tl">
      {#each shownTimeline as row (row.k + row.id)}
        {#if row.k === 'e'}
          {@const e = row.e}
          {@const which = `${e.t === 'audit' && e.note === 'not seen' ? 'Not seen at a stock check' : (EVENT_LABEL[e.t] ?? e.t)}, ${lineDates.get(e.id) ?? e.d}`}
          <div class="tlrow" class:auto={!!e.auto} title={e.auto ? 'Written by the app or by a space-wide action, not an observation of this plant' : undefined}>
            <span class="d">{lineDates.get(e.id) ?? e.d}</span>
            <span class="t">{e.t === 'audit' && e.note === 'not seen' ? 'Not seen at a stock check' : (EVENT_LABEL[e.t] ?? e.t)}{#if e.t === 'pollinate' && linkId(e.pollen, e.acc)}<span class="x2">{' · × '}<PlantRef id={linkId(e.pollen, e.acc)!} short /> (pollen parent)</span>{/if}{#if e.t === 'graft' && linkId(e.scion, e.acc)}<span class="x2">{' · scion from '}<PlantRef id={linkId(e.scion, e.acc)!} short /></span>{/if}{#if e.t === 'graft' && linkId(e.stock, e.acc)}<span class="x2">{' · on stock '}<PlantRef id={linkId(e.stock, e.acc)!} short /></span>{/if}{#if e.used}<span class="x2">{' · '}{e.used}</span>{/if}{#if e.cause}<span class="x2">{' · '}{e.cause}</span>{/if}{#if e.t === 'cold'}<span class="x2">{' · '}{coldWords(e, (c) => temp(c, u, 1))}</span>{/if}{#if e.t === 'repot' && mediumSet(fromFlat(e))}<span class="x2">{' · into '}{mediumLine(fromFlat(e))}</span>{/if}{#if e.measures}<span class="x2">{' · '}{Object.entries(e.measures).map(([k, v]) => { const m = measureOf(k); return `${m?.label ?? k} ${m?.unit ? len(v) : v}`; }).join(', ')}</span>{/if}{#if e.note && !(e.t === 'audit' && e.note === 'not seen')}<span class="x2">{' · '}{e.note}</span>{/if}</span>
            <!-- Round 256 (the UX hand-off's 93.6): Edit and Remove in one cell at the row's right, level with its first line (as two cells of a three-column row, the × fell under the date). --><span class="acts"><!-- Round 203: a line the form records can be corrected in place. -->{#if correctable(e) && confirmEvent !== e.id}<button class="ed" type="button" aria-label="Correct this entry: {which}" onclick={() => openEdit(e)}>Edit</button>{/if}<!-- each × named by its line, not five "Remove this entry" in a row (round eighty-one; the desktop review's 7) -->{#if confirmEvent === e.id}<button class="rm confirm" type="button" aria-label="Remove? {which}: press again to remove it" aria-describedby={e.t === 'pollinate' && crossNamedBy(e.id).length ? 'cross-named' : undefined} onclick={() => removeEntry(e.id)}>Remove?</button>{:else}<button class="rm" type="button" title="Remove this entry" aria-label="Remove this entry: {which}" onclick={() => { confirmEvent = e.id; void focusNext('.rm.confirm'); }}>Remove</button>{/if}</span>
          </div>
          {#if confirmEvent === e.id && e.t === 'pollinate' && crossNamedBy(e.id).length}{@const named = crossNamedBy(e.id)}<p class="crossnamed small" id="cross-named" role="status">{named.length === 1 ? 'Batch' : 'Batches'} {named.join(', ')} {named.length === 1 ? 'names' : 'name'} this cross as {named.length === 1 ? 'its' : 'their'} seed's parents. Removing the line takes both parents off {named.length === 1 ? 'its' : 'their'} seedlings and the cross out of batches.csv. Press Remove? again to remove it.</p>{/if}
        {:else}
          {@const ph = row.ph}
          <button class="tlrow tlphoto" type="button" onclick={() => openPhoto(ph)}>
            <span class="d">{ph.d}</span>
            <span class="t"><span class="thumb"><PhotoImg id={ph.id} alt="" loading="lazy" /></span>Photographed{#if ph.caption}<span class="x2">{' · '}{ph.caption}</span>{/if}</span>
            <span class="x">{ph.dFrom === 'exif' ? 'camera date' : ''}</span>
          </button>
        {/if}
      {/each}
      {#if shownTimeline.length < timeline.length}
        <div class="tlrow tlmore"><span class="d"></span><span class="t"><button type="button" class="linkish" onclick={() => (allLog = true)}>All {timeline.length} entries</button> <span class="x2">· the latest {shownTimeline.length} are above</span></span></div>
      {/if}
    </div>
  {/if}
  </details>

  {#snippet plantNotes()}
  <!-- One line with its state (round 136): the note's first words, or "none yet"; opened by the reader. -->
  <details class="hab fold1" id="plant-notes">
  <summary class="secrule"><h2>Notes on this plant</h2><div class="line"></div><span class="n" id="notes-state">{a.notes ? (a.notes.length > 48 ? `${a.notes.slice(0, 46).trimEnd()}…` : a.notes) : 'none yet'}</span></summary>
  <div class="cult">
    {#if editingNotes}
      <div class="fields"><textarea id="acc-notes" rows="4" bind:value={notesDraft}></textarea><div class="actions"><button class="btn" onclick={() => (editingNotes = false)}>Cancel</button><button class="btn pri" onclick={saveNotes}>Save</button></div></div>
    {:else if a.notes}
      <div class="body">{a.notes}</div><div class="foot"><button class="linkish" onclick={() => { notesDraft = a.notes ?? ''; notesBase = notesDraft; notesBaseStamp = collection.notesStamp('accession', id); editingNotes = true; }}>Edit</button></div>
    {:else}
      <div class="none">Nothing yet. <button class="linkish" onclick={() => { notesDraft = ''; notesBase = ''; notesBaseStamp = collection.notesStamp('accession', id); editingNotes = true; }}>Add a note</button></div>
    {/if}
    <ReplacedNotes kind="accession" id={a.id} />
  </div>
  </details>
  {/snippet}
  <details class="hab fold1" id="photos" bind:open={photosOpen}>
  <summary class="secrule"><h2>Photographs</h2><div class="line"></div><span class="n">{photos.length ? `${photos.length}` : 'none of your own yet'}</span></summary>
  {#if adding || !photos.length}
    <div class="cult addrow"><PhotoAdd acc={id} id="acc-photo" onstart={() => (adding = true)} onadded={() => (adding = true)} /></div>
  {/if}
  {#if photos.length}
    <!-- Each thumbnail is named by the plant, the day and the caption, the cover said too; the image inside is then decorative (round fifty-eight; the accessibility review). -->
    <div class="phgrid">
      {#each photos as ph, i (ph.id)}
        <button class="ph" type="button" class:cov={cover?.id === ph.id} onclick={() => (lightbox = i)} title={ph.caption ?? ph.d} aria-label="{ph.d}{cover?.id === ph.id ? ' cover' : ''}: {photoLabel(ph)}">
          <PhotoImg id={ph.id} alt="" loading="lazy" />
          <span class="pd">{ph.d}</span>
          {#if cover?.id === ph.id}<span class="tag">cover</span>{/if}
        </button>
      {/each}
    </div>
  {/if}
  </details>

  <!-- Its growing season and its papers, each its own component (round eighty-seven, t3; plans F7 and F9). -->
  {#if a.status === 'dead' && a.deacc !== 'died' && a.deacc !== 'failed'}{@const death = events.filter((e) => e.t === 'death').sort((x, y) => (x.d < y.d ? 1 : -1))[0]}<LossOffer id={a.id} href="/plants/{encodeURIComponent(a.id)}/report?kind=loss" recorded={`died ${death?.d ?? a.deaccOn ?? ''}`.trim()} focus={lossFocus} />{/if}
  <PlantReportLine id={a.id} href="/plants/{encodeURIComponent(a.id)}/report" loss={a.status === 'dead' || a.deacc === 'died' || a.deacc === 'failed'} />
  <MomentOffer id={a.id} href="/plants/{encodeURIComponent(a.id)}/report" {moments} />
  <!-- Round 138 (GROWERS 32 a): the medium it is in now as one line, or "not recorded"; its history is the repot lines. -->
  <details class="hab fold1" id="medium">
  <summary class="secrule"><h2>Medium and pot</h2><div class="line"></div><span class="n" id="medium-state">{mediumLine(medShown) ?? 'not recorded'}</span></summary>
  {#if medEditing}
    <form class="medform" onsubmit={saveMedium}>
      <MediumFields bind:value={medDraft} id="pm" />
      {#if medMsg}<p class="refuse" role="alert">{medMsg}</p>{/if}
      <p class="faint small">A correction of what it is in now. A repot into a new medium goes in the Log instead: Record, Repotted.</p>
      <div class="actions"><button class="btn" type="button" onclick={() => (medEditing = false)}>Cancel</button><button class="btn pri" type="submit" id="pm-save">Save the medium</button></div>
    </form>
  {:else if !mediumSet(medShown)}
    <p class="empty">Not recorded. <button class="linkish" type="button" id="medium-add" onclick={startMedium}>Record what it grows in</button></p>
  {:else}
    <div class="factgrid">
      <div><b>Mineral share</b>{#if shareOf(medHere) != null}<span class="medbar" aria-hidden="true"><i style="width: {shareOf(medHere)}%"></i></span> {stepWords(medHere)}{:else}not recorded{/if}</div>
      <div><b>What is in it</b>{[...medHere.parts.map(partLabel), ...(medHere.other ? [medHere.other] : [])].join(', ') || 'not recorded'}</div>
      <div id="pot-now"><b>Pot</b>{#if pots.now}{potWords(pots.now)}{#if pots.before}{' '}<span class="faint">(before: {potWords(pots.before)})</span>{/if}{:else}not recorded{/if}</div>
      {#if medHere.why}<div><b>Why</b>{medHere.why}</div>{/if}
      {#if medHistory.length}<div id="medium-history"><b>Repotted into</b>{#each medHistory as h, i (h.id)}{i ? '; ' : ''}{h.d}: {mediumLine(fromFlat(h))}{/each}</div>{/if}
    </div>
    <p class="small"><button class="linkish" type="button" id="medium-change" onclick={startMedium}>Correct it</button> <span class="faint">· a repot into a new one: Record, Repotted</span></p>
  {/if}
  </details>
  <!-- Round 274b (UX-5 6.2, board 29): the notes after the medium, a row like the others (they stood before the photographs when
       there were any, round sixty; with the Log and the Photographs closed, a row's place costs one line). -->
  {@render plantNotes()}
  <!-- Round 138 (GROWERS 32 b): two figures, never merged: the coldest night it came through, and the space's floor. -->
  <details class="hab fold1" id="cold-nights">
  <summary class="secrule"><h2>Cold nights</h2><div class="line"></div><span class="n" id="cold-state">{coldest ? `came through ${temp(coldest.lowC!, u, 1)}` : 'not recorded'}</span></summary>
  <div class="factgrid">
    <div id="cold-through"><b>The coldest night it has come through</b>{#if coldest}{temp(coldest.lowC!, u, 1)} on {coldest.d}{coldest.roots || coldest.outcome ? ` (${[coldest.roots ? `roots ${coldest.roots}` : '', coldest.outcome ? OUTCOMES.find((o) => o.k === coldest.outcome)?.label ?? coldest.outcome : 'outcome not said'].filter(Boolean).join(', ')})` : ''}{:else}not recorded{/if}</div>
    <div id="cold-floor"><b>{cond?.floorRoom ? 'Your room at night' : 'The space gets no colder than'}</b>{#if cond?.floorC != null}{temp(cond.floorC, u, 1)}{cond.floorHeld ? ', held by a heater' : ''}<span class="muted"> · the space's setting, not a night recorded</span>{:else}not set{/if}</div>
    {#if coldLines.length}<div><b>Cold nights recorded</b>{coldLines.length}{coldLines.some((e) => e.outcome === 'died') ? `, ${coldLines.filter((e) => e.outcome === 'died').length} it did not come through` : ''}</div>{/if}
  </div>
  <p class="small"><button class="linkish" type="button" id="cold-record" onclick={() => quick('cold')}>Record a cold night</button></p>
  </details>
  <GrowingSeason plant={a} year={habitat?.year ?? null} readerLat={cond?.lat ?? readerLat(collection.locations)} why={seasonWhy} />
  <Attachments acc={a.id} />


  <div class="cult">
    <!-- A cf. or aff. plant's notes are the compared species' (shown on every plant of it and on its page), and say so: they read as this plant's species' own (round sixty-two, second pass; the grower review). -->
    <div class="sum" id="species-notes-head">My notes on <SpeciesName name={notesOn?.name ?? a.taxonName} />{#if compared}, the species it is compared with{/if} <span class="hint">{notesOn?.shared ? 'kept under this name, shared by every plant you have under it' : compared ? 'shared by every plant of that species you own; shown on its species page' : 'shared by every plant of this species you own; shown on the species page'}</span></div>
    {#if editingMy}
      <div class="fields"><textarea id="taxon-notes" rows="4" bind:value={myNotesDraft}></textarea><div class="actions"><button class="btn" onclick={() => (editingMy = false)}>Cancel</button><button class="btn pri" onclick={saveMyNotes}>Save</button></div></div>
    {:else if taxon?.myNotes}
      <div class="body">{taxon.myNotes}</div><div class="foot"><button class="linkish" onclick={() => { myNotesDraft = taxon?.myNotes ?? ''; myNotesOpen = myNotesDraft; myNotesBaseStamp = collection.notesStamp('taxon', taxonSlug); editingMy = true; }}>Edit</button></div>
      <ReplacedNotes kind="taxon" id={taxonSlug} />
    {:else if sharedNotes}
      <!-- Written before an "sp." plant's notes were kept by its own name, when every plant of the genus without a species shared them (round sixty-two; A21): shown, and the editor opens on them so they can be kept here. -->
      <div class="body" id="shared-genus-notes">{sharedNotes}</div><div class="foot small muted">Written on the genus, before these notes were kept by this name, so every <i>{parseName(a.taxonName).genus}</i> plant without a species shows them. <button class="linkish" onclick={() => { myNotesDraft = sharedNotes ?? ''; myNotesOpen = ''; myNotesBaseStamp = collection.notesStamp('taxon', taxonSlug); editingMy = true; }}>Keep them for this name</button></div>
    {:else}
      <div class="none">Nothing yet. <button class="linkish" onclick={() => { myNotesDraft = ''; myNotesOpen = ''; myNotesBaseStamp = collection.notesStamp('taxon', taxonSlug); editingMy = true; }}>Write cultivation notes</button></div>
    {/if}
  </div>

  {#if propagations.length}
    <div class="secrule"><h2>Propagated from this plant</h2><div class="line"></div><span class="n">{propagations.length}</span></div>
    <div class="tl">
      {#each propagations as p}
        {@const st = collection.sowingStats(p.id)}
        <a class="tlrow" href={batchHref(p)}><span class="d">{p.sown}</span><span class="t"><span class="mono">{sowNo(p)}</span> · {p.count} {(PROP_METHODS.find((m) => m.k === p.method) ?? PROP_METHODS[0]).unit}</span><span class="x">{st.germinated} struck · {st.potted} potted · {p.status}</span></a>
      {/each}
    </div>
  {/if}

  <Lineage plant={a} />

  <!-- Round 124 (MYPLANTS 31): the name's state, a record the grower makes. -->
  {#if idNow}
  <div class="secrule" id="identity"><h2>Identity</h2><div class="line"></div></div>
  <p class="idline"><span id="id-state">{idNow.words}</span>{#if !idOpen}{' '}<button class="linkish" type="button" id="id-change" onclick={openId}>Change</button>{/if}</p>
  {#if idOpen}
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <form class="cult idform" id="id-form" onsubmit={(e) => { e.preventDefault(); void saveId(); }} onkeydown={(e) => { if (e.key === 'Escape') { e.preventDefault(); idOpen = false; void focusNext('#id-change'); } }}>
      <fieldset><legend>The name {a.taxonName} is</legend>
        <label><input type="radio" name="idstate" value="received" bind:group={idForm.state} /> As received</label>
        <label><input type="radio" name="idstate" value="checked" bind:group={idForm.state} /> Checked by me</label>
        <label><input type="radio" name="idstate" value="verified" bind:group={idForm.state} /> Verified by someone</label>
      </fieldset>
      {#if idForm.state !== 'received'}
        <label class="fl"><span class="eyebrow">On</span><input id="id-on" type="text" inputmode="numeric" bind:value={idForm.on} placeholder="2026-11-26" /></label>
        <label class="fl"><span class="eyebrow">{idForm.state === 'checked' ? 'Against what (a key, a book, a named plant)' : 'By whom'}</span><input id="id-who" type="text" bind:value={idForm.who} /></label>
      {/if}
      {#if idMsg}<p class="refuse" role="alert" id="id-msg">{idMsg}</p>{/if}
      <div class="actions"><button class="btn" type="button" onclick={() => { idOpen = false; void focusNext('#id-change'); }}>Cancel</button><button class="btn pri" type="submit">Save</button></div>
    </form>
  {/if}
  {/if}
  <!-- Provenance as one line with its state (round 136; MYPLANTS 31 item 7, the owner's decision of 28 November 2026): the
       source, the day and the field number, or "none yet"; the rest one tap away. -->
  <details class="hab fold1" id="provenance">
  <summary class="secrule"><h2>Where it came from</h2><div class="line"></div><span class="n" id="prov-state">{provLine}</span></summary>
  {#if provEmpty}
    <p class="empty">Nothing stated yet. <button class="linkish" type="button" onclick={startEdit}>Add where it came from</button></p>
  {:else}
  <div class="factgrid">
    <div><b>Source</b>{#if a.sourceFrom}<a href="/plants?q={encodeURIComponent(a.sourceFrom)}" title="Every plant from this source">{a.sourceFrom}</a>{/if}{#if a.sourceForm}{a.sourceFrom ? ' · ' : ''}as {a.sourceForm === 'plant' ? 'a plant' : a.sourceForm === 'seed' ? 'seed' : a.sourceForm === 'seedling' ? 'a seedling' : a.sourceForm === 'cutting' ? 'a cutting' : a.sourceForm === 'sporeling' ? 'a sporeling' : a.sourceForm}{/if}{#if a.acquired}{a.sourceFrom || a.sourceForm ? ', ' : ''}{a.acquired}{/if}{#if !a.sourceFrom && !a.sourceForm && !a.acquired}not stated{/if}{#if a.price}{' · '}paid {a.price}{/if}</div>
    {#if a.sourceRef}<div><b>Lot or reference</b>{a.sourceRef}</div>{/if}
    <!-- A field left blank is not stated, never "none", as the batch page says (round eighty-four; review-w W9). -->
    <!-- The field number as typed, read as the collector's code and number where it reads as one, with a lookup the grower
         presses: the page never asks BCSS anything (round eighty-seven, t1; F3). -->
    <div id="field-number"><b>Field number</b>{#if a.fieldNumber}{a.fieldNumber}{#if ident?.field}<span class="muted">{' · '}collector's code {ident.field.code}, number {ident.field.no}</span>{/if}{#if bcssHref(a.fieldNumber)}{' · '}<a id="bcss-lookup" href={bcssHref(a.fieldNumber)} target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" title="Opens the British Cactus and Succulent Society's database with this field number">Look up at BCSS Field Number Database</a>{/if}{:else}not stated{/if}</div>
    {#if ident?.collector || ident?.collected}<div id="collection"><b>Collected</b>{ident.collector ? `by ${ident.collector}` : 'collector not stated'}{ident.collected ? `, ${ident.collected}` : ''}</div>{/if}
    {#if collAt}<div id="collected-at"><b>Collected at</b>{collAt}</div>{/if}
    <!-- Round 207 (85.2): the grower's own fields, under the names the grower gave them; a blank one is not stated, so not shown. -->
    {#each collection.ownFields as o (o.key)}{@const v = ownValue(a as unknown as Record<string, unknown>, o.key)}{#if v}<div class="own-field" data-own={o.key}><b>{o.name}</b><a href="/plants?q={encodeURIComponent(v)}" title="Every plant with this">{v}</a></div>{/if}{/each}
    <div><b>Provenance</b>{provLabel(a.provenance)}</div>
    {#if ident?.provType || ident?.propHistory}<div id="itf2-provenance"><b>ITF2</b>{#if ident.provType}{PROV_TYPE_LABEL[ident.provType]}{ident.provTypeRead ? ' (read from the provenance)' : ''}{/if}{#if ident.provType && ident.propHistory}{'; '}{/if}{#if ident.propHistory}{PROP_HISTORY_LABEL[ident.propHistory]}{ident.propHistoryRead ? ' (read from the provenance)' : ''}{/if}</div>{/if}
    {#if ident?.exChain.length}<div id="ex-chain"><b>Earlier holders</b>{exChainText(ident.exChain)}</div>{/if}
    {#if ident?.clone}<div><b>Clone</b>{ident.clone}</div>{/if}
    {#if qualifier || ident?.idLevel || ident?.idBy || ident?.idOn}<div id="identification"><b>Identification</b>{#if qualifier}<span id="id-qualifier">{qualifier}: {QUALIFIER_MEANS[qualifier] ?? qualifier}{idqlOf(a.taxonName) ? ` (ITF2 ${idqlOf(a.taxonName)?.idql})` : ''}</span>{#if ident?.idLevel || ident?.idBy || ident?.idOn}{'; '}{/if}{/if}{#if ident?.idLevel}level {ID_LEVEL_LABEL[ident.idLevel]}{/if}{#if ident?.idBy}{ident.idLevel ? ', ' : ''}by {ident.idBy}{/if}{#if ident?.idOn}{ident.idLevel || ident.idBy ? ', ' : ''}{ident.idOn}{/if}</div>{/if}
    {#if earlier.length}<div id="earlier-names"><b>Earlier names</b>{#each [...earlier].reverse() as e, i}{i ? '; ' : ''}{e.name}, until {e.until}{e.idBy ? ` (identified by ${e.idBy}${e.idOn ? `, ${e.idOn}` : ''})` : ''}{/each}</div>{/if}
    {#if accPlants.length > 1 || (ident?.item && holder)}<div id="accession-plants"><b>Plants of {holder ? accNo(holder) : accNo(a)}</b>{#each accPlants as p, i (p.id)}{i ? ', ' : ''}{#if p.id === a.id}<span class="mono">{accNo(p)}</span> (this one){:else}<a class="mono" href={plantHref(p)}>{accNo(p)}</a>{p.status !== 'growing' ? ` (${p.deacc ? 'no longer held' : p.status})` : ''}{/if}{/each}{#if holder && !accPlants.some((p) => p.id === holder.id)}{accPlants.length ? '; ' : ''}<a class="mono" href="/plants/{encodeURIComponent(holder.id)}">{accNo(holder)}</a> was removed{/if}</div>{/if}
    {#if a.sowingId}<div><b>Raised from</b><a href={sowing ? batchHref(sowing) : `/propagation/${a.sowingId}`}>{sowing ? sowNo(sowing) : a.sowingId}</a>{#if sowing}{' '}· {sowing.count}{sowing.method === 'spore' ? ' pots sown' : ' started'}, {collection.sowingStats(sowing.id).germinated} up, {collection.sowingStats(sowing.id).potted} potted{/if}</div>{/if}
    {#if a.nameAsReceived}<div><b>Name as received</b>{a.nameAsReceived}</div>{/if}
    {#if kind === 'hybrid'}<div><b>Parentage</b>{a.parentage ?? 'not stated'}</div>{/if}
  </div>
  {/if}
  </details>

  {#if deaccOpen}
    <!-- No longer held, with a reason, a day and a note: the honest form of a removal, which keeps the plant's page (round eighty-seven, t1; F1). -->
    <form class="cult evform" id="deacc-form" onsubmit={(e) => { e.preventDefault(); void saveDeacc(); }}>
      <div class="sum">No longer held <span class="hint">the record, log and photographs are kept</span></div>
      <div class="fields">
        <div class="row">
          <label class="fl"><span class="eyebrow">Why</span><select id="deacc-reason" bind:value={dReason} onchange={() => (dMsg = '')}><option value="">Choose…</option>{#each DEACC_REASONS as r}<option value={r}>{DEACC_LABEL[r]}</option>{/each}</select></label>
          <label class="fl"><span class="eyebrow">Since</span><input id="deacc-on" type="date" bind:value={dOn} oninput={() => (dMsg = '')} aria-invalid={!!dMsg && !!dReason} aria-describedby={dMsg ? 'deacc-bad' : undefined} /></label>
        </div>
        {#if dReason === 'died'}<label class="fl"><span class="eyebrow">Cause, if known</span><input id="deacc-cause" type="text" list="death-causes" maxlength={NOTE_MAX} bind:value={dCause} /></label>{/if}
        <!-- Round 189 (65.23): the report's causes offered on the death line, so the loss report opens on the one chosen; other words are still taken. -->
        <datalist id="death-causes">{#each CAUSES as c (c.k)}<option value={c.label}></option>{/each}</datalist>
        <label class="fl"><span class="eyebrow">Note (optional)</span><input id="deacc-note" type="text" maxlength={NOTE_MAX} bind:value={dNote} placeholder={dReason === 'given' ? 'e.g. to the society plant sale' : dReason === 'reaccessioned' ? 'e.g. now 2026-0031' : ''} /></label>
        {#if dMsg}<p class="refuse" role="alert" id="deacc-bad">{dMsg}</p>{/if}
        <div class="actions"><button class="btn" type="button" onclick={() => (deaccOpen = false)}>Cancel</button><button class="btn pri" type="submit" id="deacc-save" aria-disabled={dBusy || !dReason}>Record it</button></div>
      </div>
    </form>
  {/if}
  <!-- The foot (round 131): "No longer held…" a quiet link; Remove asked here only once the menu's Remove… is pressed. -->
  {#if !ident?.deacc}<p class="small quietfoot"><button class="linkish" type="button" id="deacc-open" onclick={openDeacc}>No longer held…</button> <span class="muted">Died, given away, sold or lost? The page stays, listed under <a href="/plants/gone">No longer held</a>.</span></p>{/if}
  {#if confirmRemove}
    <div class="dangerrow" role="group" aria-label="Remove this plant">
      <span class="small muted">Remove is for a record made by mistake. You can bring it back later from its page; its number stays its own, and its record stays in the change log.</span>
      <span><button class="btn danger" onclick={remove}>Yes, remove {accNo(a)}</button> <button class="btn" onclick={() => (confirmRemove = false)}>Keep</button></span>
    </div>
  {/if}
  {#if sheetLate}{#if showPayoff && a && ref !== 'loading'}<AddedPayoff acc={id} locationId={a.locationId} habitat={beside} phase={payoffState} slug={ref === 'ok' ? speciesHref : null} onclose={() => (payoffClosed = true)} src={dossier?.src ?? null} />{/if}{@render sheetNotices()}{@render sheetCards()}{/if}
  {/if}
  {#if lightbox != null && photos.length}
    <Lightbox {photos} bind:index={lightbox} acc={id} onclose={() => (lightbox = null)} />
  {/if}
{/if}

<style>
  /* Round 145 (GROWERS 44 a): the name-change notice, its two answers the same size. */
  .namechange p { margin: 0 0 8px; }
  .namechange .small { margin: 8px 0 0; }
  .ncbtns { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr)); gap: 8px; max-width: 32rem; }
  .ncbtns .btn { min-height: 44px; justify-content: center; }
  /* A date in a narrow card's subline stays on one line: at 390 px it broke after "2026-09-" (round thirty-seven, R2 design). */
  .sub .date { white-space: nowrap; }
  .hero { margin-top: 14px; }
  /* Without a picture the card does not overlap a hero that is not there. */
  .idcard.flat { margin: 14px 0 0; } /* with no photograph to overlap, the card spans the column as the cards under it do (the merge, round eighty-five; review-w W11: 165 to 1101 against 143 to 1123 at 1280 px) */
  /* With the photographs' strip between the hero and the card (two photographs or more), the card overlaps nothing: its
     negative margin, for overlapping the hero, put it over the bottom 26 px of every thumbnail and its date on a phone, and
     a tap there landed on the card (round eighty; the phone review's 2). */
  :global(.ptl) + .idcard { margin-top: 14px; }
  .idcard.flat .who { flex-basis: 260px; }
  .vern .kind { font-family: var(--ui); font-size: var(--fs-xs); font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--cool); }
  .vern .place { font-weight: 600; color: var(--ink); }
  /* Round 316: the sheet's words about the name, first of the held notices, in the name line's voice. */
  /* Round 316b (reviewer reply 30, 1): one slot under the steps row: the gap above is the steps row's and the verbs row's
     own (.setup, .quickbar: 14px; theme.css has no spacing token), and one size and line height for all three. */
  .sheetslot { font-size: var(--fs-md); line-height: 1.5; color: var(--ink2); margin: 14px 0 10px; }
  #sheet-wait { min-height: calc(100svh - 14px); } /* reply 30, 2: the footer stays under the first screen while the sheet is waited for */
  /* Round 316 (D78): one line whatever it says, at every width. */
  .payroom { height: 1.5em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .idcard .pills:empty { display: none; }
  .cardmenu { position: relative; }
  .cardmenu .dots { font-weight: 700; letter-spacing: 0.1em; padding-left: 12px; padding-right: 12px; }
  .cardmenu .menu { position: absolute; right: 0; top: calc(100% + 6px); z-index: 20; min-width: 160px; background: var(--card); border-radius: var(--r); border: 1px solid var(--edge); box-shadow: none; padding: 6px; display: flex; flex-direction: column; }
  .cardmenu .menu > * { display: block; text-align: left; font: inherit; font-family: var(--ui); font-size: var(--fs-md); padding: 9px 12px; border: 0; background: none; color: var(--ink); border-radius: var(--r-sm); cursor: pointer; text-decoration: none; }
  .cardmenu .menu > *:hover, .cardmenu .menu > *:focus-visible { background: var(--sunk); }
  /* Round 219 (the review hand-off's 84.14): focus shown by a ring, not by the fill alone, which was 1.1 to 1 on the paper. */
  .cardmenu .menu > *:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
  .cardmenu .menu > hr { min-height: 0; height: 0; padding: 0; margin: 4px 6px; border: 0; border-top: 1px solid var(--rule); border-radius: 0; cursor: default; }
  .cardmenu .menu > .bad { color: var(--bad); }
  /* On a phone, a sheet above the tab bar with its own scroll: its last three items sat under the bar (round 183; 76.10). */
  @media (max-width: 640px) {
    .cardmenu .menu { position: fixed; left: 8px; right: 8px; top: auto; bottom: calc(var(--tab-h, 57px) + env(safe-area-inset-bottom, 0px) + 8px); max-height: calc(100dvh - var(--tab-h, 57px) - var(--bar-h, 56px) - 24px); overflow-y: auto; overscroll-behavior: contain; box-shadow: var(--sh-lift, 0 8px 28px rgb(0 0 0 / 0.18)); }
  }
  /* A fixed height for the species photograph and its stand-ins: the box is the same size before the image, with it, and without it, so the page below does not move. */
  .hero:not(.own) { min-height: 260px; }
  .hero.hold { visibility: hidden; } /* the room of `.hero:not(.own)`: 260 px, its margin as the hero's */
  .hero .spthumb { width: 100%; height: 260px; object-fit: cover; display: block; }
  /* The skeleton fills the first screen, so the footer starts below the fold and does not move when the record's sections arrive (round eleven, 4). */
  .skel { min-height: calc(100vh - 150px); }
  .skelbox { background: var(--sunk); border-radius: var(--r); min-height: 260px; }
  .skelname { visibility: hidden; } /* holds the name's line, which wraps under the number on a phone, so the card does not grow when the record arrives (round twenty-one, 14) */
  .skeltile { width: var(--tile, 96px); height: var(--tile, 96px); min-height: 0; flex: 0 0 var(--tile, 96px); border-radius: var(--r); }
  .skelbtn { min-width: 64px; visibility: hidden; }
  .skelverbs { min-height: 52px; margin-top: 14px; }
  .parentage { margin-top: 2px; }
  .parentage a { color: inherit; }
  .top { display: contents; }
  @media (min-width: 641px) {
    .top.sp { display: grid; grid-template-columns: 320px minmax(0, 1fr); column-gap: 20px; align-items: start; }
    .top.sp > :global(*) { grid-column: 1 / -1; }
    .top.sp > .hero.sp { grid-column: 1; min-height: 344px; margin-top: 14px; position: relative; } /* 320 px and the credit's line */
    .top.sp > .hero.sp .spthumb { width: 320px; height: 320px; object-fit: cover; }
    .top.sp > .idcard { grid-column: 2; margin: 14px 0 0; }
  }
  .hero.own { background: #0d1211; min-height: 430px; }
  .hero.own .cred { top: 10px; bottom: auto; }
  .heroimg { display: block; width: 100%; padding: 0; border: 0; background: transparent; cursor: zoom-in; }
  .heroimg :global(img), .heroimg :global(.ph-wait) { width: 100%; height: 430px; object-fit: cover; display: block; } /* a fixed height: the box is the same before the pixels arrive from the vault */
  .heroimg :global(.ph-gone) { display: flex; } /* round 316b: the words of a photograph not here stand in the room's middle, clear of its date (the rule above would set them at its top) */
  /* Round 256 (r219b 10's second sighting): the placeholder too. A new cover is drawn again ({#key}), and until its picture
     was read from the vault the button held a 40 px placeholder: the hero fell from 430 or 260 px to 40 and back on every
     photograph added, and a tap released in that moment landed outside the button, so no click (1 in 40 in WebKit).
     And the tap is the button's own: the picture is drawn again ({#key}) when the cover changes, and a tap pressed on the
     picture that left was released on another node, which no click joins. */
  .heroimg > :global(*) { pointer-events: none; }
  button.cred { border: 0; cursor: pointer; font: inherit; font-size: var(--fs-xs); }
  .addrow { padding: 14px 17px; margin-top: 12px; }
  .phgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; margin-top: 12px; }
  .phgrid .ph { position: relative; display: block; padding: 0; border: 0; background: var(--sunk); border-radius: var(--r); overflow: hidden; aspect-ratio: 1; cursor: zoom-in; box-shadow: none; }
  .phgrid .ph :global(img) { width: 100%; height: 100%; object-fit: cover; display: block; }
  .phgrid .ph.cov { outline: 2px solid var(--accent); outline-offset: 2px; }
  .phgrid .pd { position: absolute; left: 8px; bottom: 7px; font-family: var(--mono); font-size: var(--fs-xs); color: #fff; background: rgba(8, 20, 16, 0.6); padding: 2px 6px; border-radius: var(--r-sm); }
  .phgrid .tag { position: absolute; right: 8px; top: 7px; font-size: var(--fs-xs); letter-spacing: 0.06em; text-transform: uppercase; font-weight: 700; color: #fff; background: rgba(8, 20, 16, 0.6); padding: 2px 6px; border-radius: var(--r-sm); }
  .tlphoto { width: 100%; text-align: left; background: transparent; border: 0; border-top: 1px solid var(--rule); font: inherit; color: inherit; cursor: pointer; align-items: center; }
  .tlphoto:first-child { border-top: 0; }
  .tlphoto .thumb { display: inline-block; width: 44px; height: 44px; border-radius: var(--r-sm); overflow: hidden; vertical-align: middle; margin-right: 10px; background: var(--sunk); }
  .tlphoto .thumb :global(img) { width: 100%; height: 100%; object-fit: cover; display: block; }
  .tlphoto:hover .t { color: var(--accent); }
  .hvh { grid-template-columns: 1fr 1fr; }
  .refuse { margin: 6px 0 0; font-size: var(--fs-md); color: var(--bad); }
  @media (max-width: 520px) { .hvh { grid-template-columns: 1fr; } }
  .muted { color: var(--ink3); }
  .editform, .evform { margin-top: 16px; }
  .editform { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px 12px; padding: 14px 17px; }
  .recfold > summary { cursor: pointer; min-height: var(--tap); display: flex; align-items: center; }
  .recgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr)); gap: 10px 12px; padding-top: 6px; }
  .editform label { display: grid; gap: 4px; }
  .editform label > span, .editform .lbl { font-size: var(--fs-xs); color: var(--ink3); font-weight: 700; }
  .editform label .hint { letter-spacing: 0; text-transform: none; font-weight: 400; } /* round 405: a sentence beside a label is not set in capitals */
  .editform input:not([type='radio']):not([type='checkbox']), .editform select, .fields input:not([type='radio']):not([type='checkbox']), .fields select, .fields textarea { width: 100%; font: inherit; font-size: 0.875rem; padding: 8px 11px; border: 1px solid var(--rule); border-radius: var(--r); background: var(--card); color: var(--ink); }
  .wide { grid-column: 1 / -1; }
  .fields { display: grid; gap: 8px; padding: 13px 17px 15px; }
  .row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .measures { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 8px; }
  .measures label { display: grid; gap: 3px; }
  .measures .lab, .repot .lab { font-size: var(--fs-xs); color: var(--ink3); font-weight: 700; }
  .repot label { display: grid; gap: 3px; } /* a repot's pot and medium (round fifty-eight; the grower review) */
  .fl { display: grid; gap: 3px; min-width: 0; } /* a field with its small name over it (round fifty-eight; the accessibility review) */
  /* The rhythm box and its word, not set as a label (round fifty-eight; the grower review). */
  .editform label > span.unitfield { display: flex; align-items: center; gap: 6px; font-size: var(--fs-md); letter-spacing: 0; text-transform: none; color: var(--ink2); font-weight: 400; }
  .editform .unitfield input { width: 6em; }
  /* The plant it was taken from and how, side by side, the list wider (round eighty-seven, F4). */
  .editform .motherrow { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 10px 12px; align-items: end; }
  @media (max-width: 520px) { .editform .motherrow { grid-template-columns: minmax(0, 1fr); } }
  /* The habitat block is folded at the foot, one tap to open, its summary a 44px target (round fifty-eight; the grower review). */
  .hab { margin-top: var(--section-gap, 28px); }
  .hab > summary.secrule { display: flex; align-items: center; gap: 10px; min-height: 44px; margin: 0; cursor: pointer; list-style: none; }
  .hab > summary::-webkit-details-marker { display: none; }
  .hab > summary::before { content: '›'; display: inline-block; transition: transform 0.15s; color: var(--accent); font-size: var(--fs-lg); font-weight: 700; }
  .hab[open] > summary::before { transform: rotate(90deg); }
  /* Round 190 (76.1): one colour for a section's title whether or not it folds; the arrow keeps the accent. */
  .hab > summary .n { margin-left: auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
  .hab .cards { margin-top: 6px; }
  .siteline { margin: 10px 0 0; font-size: var(--fs-md); }
  .tlmore .linkish { display: inline-flex; align-items: center; min-height: 44px; }
  .actions { display: flex; justify-content: flex-end; gap: 8px; margin: 0; }
  .tlrow .x2 { font-weight: 400; color: var(--ink2); font-size: var(--fs-md); }
  .crossnamed { margin: 2px 0 8px; padding: 6px 10px; background: var(--warm-soft); color: var(--warm-ink); border-radius: var(--r); }
  /* The × is small; its hit area is not. Negative margins keep the row's height. */
  .rm { border: 0; background: transparent; color: var(--ink3); cursor: pointer; font-size: var(--fs-lg); line-height: 1; padding: 0 4px; min-width: 40px; min-height: 40px; margin: -12px -8px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--r); }
  .rm:hover { color: var(--bad); }
  .ed { border: 0; background: transparent; color: var(--ink2); cursor: pointer; font: inherit; font-size: var(--fs-sm); text-decoration: underline; text-underline-offset: 2px; padding: 0 6px; min-width: 40px; min-height: 40px; margin: -12px 0; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--r); }
  .ed:hover { color: var(--ink); }
  .rm.confirm { font-size: var(--fs-sm); color: var(--bad); font-weight: 600; }
  .tlrow .acts { display: inline-flex; align-items: center; justify-content: flex-end; gap: 4px; white-space: nowrap; margin: -10px 0; }
  .tlrow .acts .rm { margin: 0; padding: 0 6px; } /* level with Edit; the cell's negative margin keeps the row's height */
  .tlrow .acts .rm:not(.confirm) { font-size: var(--fs-sm); text-decoration: underline; text-underline-offset: 2px; } /* round 256: a word, set as Edit is */
  a.tlrow { color: inherit; }
  .tlrow.auto .t { color: var(--ink3); font-weight: 400; } /* a line the app wrote, or a place-wide action made, is set quieter than the grower's own (round twenty-five, 12) */
  a.tlrow:hover { text-decoration: none; }
  a.tlrow:hover .t { color: var(--accent); }
  .linkish { font-size: var(--fs-md); }
  /* The deaccession's line on its own row above the removal's (round eighty-seven, t1). */
  .dangerrow { margin: 46px 0 10px; padding: 0; display: flex; gap: 14px; align-items: center; justify-content: space-between; flex-wrap: wrap; font-size: var(--fs-md); color: var(--ink3); }
  .setup { margin-top: 14px; display: flex; flex-wrap: wrap; gap: 6px; } /* wraps at 320 px with 200% text (r62ba N10) */
  .setuprow { flex: 1 1 7.5em; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: max(48px, var(--tap)); padding: 6px 8px; border: 1px solid var(--rule); border-radius: var(--r-sm); background: var(--sunk); color: var(--ink2); font: inherit; font-size: var(--fs-sm); text-align: center; cursor: pointer; }
  .setuprow:hover { border-color: var(--ink3); }
  .setuprow.done { background: color-mix(in srgb, var(--accent) 10%, transparent); border-color: transparent; color: var(--accent); font-weight: 600; cursor: default; }
  .confirmrow { display: inline-flex; gap: 6px; }
  /* Round 119 (MYPLANTS 27 b): the three steps are one row at every width; the sideways-scrolled list of round fifty is gone. */
  /* Under a finger every control here is the tap token: the setup steps, the inline links, the entry's ×, the menu and its items (round sixty; the accessibility review, 6). */
  .setuprow { min-height: max(48px, var(--tap)); }
  .factgrid :global(a.tap), .factgrid :global(button.tap), .whybody :global(a.tap) { display: inline-flex; align-items: center; min-height: var(--tap); padding: 0 2px; margin: 0 -2px; vertical-align: middle; }
  .rm, .ed { min-width: max(40px, var(--tap)); min-height: max(40px, var(--tap)); }
  .cardmenu .menu > :not(hr) { min-height: var(--tap); display: flex; align-items: center; }
  .cardmenu .dots { min-width: max(44px, var(--tap)); }
  /* A name wraps between words, never inside one ("Copia / poa"), and a pill wraps rather than pushing the page sideways at 200% text (round sixty; the accessibility review, 5; the outside review's A40). */
  .botan { margin: 0 0 2px; font-size: var(--fs-md); color: var(--ink2); }
  .idcard h1.sci { overflow-wrap: break-word; word-break: normal; hyphens: manual; }
  .idcard .pills .pill { white-space: normal; overflow-wrap: break-word; max-width: 100%; }
  /* Round eighty-seven, stage-3 integration (DESIGN-87: data looks like data, no chips or bordered pills): the plant's
     number as plain figures, and its state ("not watered for 39 d") as words in their colour, not a box. */
  .accno { background: none; padding: 0; border-radius: 0; color: var(--ink2); font-variant-numeric: tabular-nums lining-nums; }
  .accno.big { padding: 0; }
  /* Round 274b (UX-5 6.2, board 29): the number on its own line above the name, in the mono face; still the h1's, so the
     heading reads "2026-0007 Astrophytum asterias" as before. The skeleton's h1 is drawn the same way. */
  .idcard h1.sci > .accno.lead { display: block; margin: 0 0 2px; font-family: var(--mono); font-size: var(--fs-sm); font-weight: 400; letter-spacing: 0.02em; }
  /* The species photograph's credit on one line under it, of a fixed height: the hold has it too. */
  .spcred { margin: 0; height: 22px; line-height: 22px; padding-top: 2px; font-size: var(--fs-xs); color: var(--ink3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hero.sp:not(.own), .hero.hold { min-height: 284px; }
  .hero.sp:not(.hold) { background: transparent; border-radius: 0; overflow: visible; }
  .hero.sp .spthumb { border-radius: var(--r-card, var(--r)); background: var(--sunk); }
  .hero.sp .cred { top: auto; bottom: 32px; } /* on the photograph's foot, above the credit's line */
  /* Round 316: the kept room, its line muted and centred, the button the photograph's credit is. */
  /* The room as the "Add a photo" tile (PhotoAdd's .tile): the dashed edge, the sunk ground, the camera mark, then the words. */
  .hero.sp.kept { display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 6px; width: 100%; padding: 12px; border: 1.5px dashed var(--line); border-radius: var(--r-lg); background: var(--sunk); color: var(--ink3); font: inherit; font-family: var(--ui); cursor: pointer; text-align: center; }
  .hero.sp.kept { min-height: 270px; height: 270px; margin-bottom: 14px; } /* reply 30, 4: the name block's gap under the tile, taken from inside the 284 px room */
  .hero.sp.kept:hover { color: var(--accent); border-color: var(--accent); }
  .hero.sp.kept:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .hero.kept .keptline { max-width: 90%; font-size: var(--fs-xs); }
  .hero.kept .keptadd { font-size: var(--fs-xs); font-weight: 600; color: var(--link, var(--accent)); text-decoration: underline; text-underline-offset: 2px; } /* on its own line under the words, at every width */
  .monthcard { margin: 14px 0; padding: 14px 16px; border: 1px solid var(--rule); border-radius: var(--r); background: var(--field); }
  .monthcard h2 { margin: 0; font-size: var(--fs-lg); }
  .monthcard .mline { margin: 2px 0 10px; color: var(--ink2); }
  .mtiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 6.5em), 1fr)); /* three across, fewer at 200% text (r67h, smoke-4) */ border: 1px solid var(--rule); border-radius: var(--r-sm); overflow: hidden; }
  .mtiles { gap: 1px; background: var(--rule); } /* hairlines between the tiles, however they wrap */
  .mtiles .mt { padding: 8px 10px; border-top: 3px solid var(--rule); background: var(--field); }
  .mtiles .mt.heat { border-top-color: var(--m-heat); }
  .mtiles .mt.cold { border-top-color: var(--m-cold); }
  .mtiles .mt.rain { border-top-color: var(--m-rain); }
  .mtiles span { display: block; font-size: var(--fs-xs); letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink3); }
  .mtiles b { display: block; overflow-wrap: anywhere; font-size: var(--fs-lg); font-weight: 600; font-variant-numeric: tabular-nums; }
  .monthcard > .muted { margin: 10px 0 0; }
  .logfold .nl { color: var(--ink3); font-size: var(--fs-sm); overflow-wrap: anywhere; }
  .fnchip { background: none; border: 0; padding: 0; border-radius: 0; }
  .idcard .pills .pill { border: 0; background: none; padding: 0; border-radius: 0; letter-spacing: 0; font-size: var(--fs-md); }
  .idcard .pills .pill.w { color: var(--warm-ink); }
  .idcard .pills .pill.b { color: var(--bad); }
  /* At a large text size (an em query follows the reader's own size: 22em is 352 px at 100%, 704 px at 200%) the tile goes above the name, so the name has the card's width (round sixty; the accessibility review, 5). */
  @media (max-width: 22em) { .idcard.flat { grid-template-columns: minmax(0, 1fr) !important; } .idcard.flat .who { grid-column: 1 / -1; } }
  .chooser { list-style: none; margin: 12px 0; padding: 0; display: grid; gap: 6px; }
  .chooser .azrow { grid-template-columns: minmax(0, 1fr); min-height: 56px; }
  .chooser .nm { overflow-wrap: break-word; word-break: normal; }
  /* The photograph fills the 260 px box on a phone: the theme's `.hero img { max-height: 150px }`, a species page's rule, made
     it a 150 px slice over a 110 px band of black (round eighty; the phone review's 4). */
  @media (max-width: 640px) { .editform { grid-template-columns: 1fr 1fr; } .hero { margin-top: 0; } .hero.own { min-height: 260px; } .heroimg :global(img), .heroimg :global(.ph-wait) { height: 260px; max-height: none; } .hero .spthumb { max-height: none; } :global(.ptl) + .idcard { margin-top: 10px; } .idcard.flat { margin-top: 10px; display: grid; grid-template-columns: 80px minmax(0, 1fr); --tile: 80px; } .idcard.flat .acts { grid-column: 1 / -1; } .idcard.flat .who { flex-basis: auto; } .idcard.flat h1.sci { font-size: var(--fs-2xl); } .idcard.flat .accno.lead { display: table; margin: 0 0 4px; vertical-align: baseline; } }
  .idline { margin: 0 0 12px; }
  .idform { display: grid; gap: 10px; padding: 12px 15px; margin: 0 0 14px; }
  .idform fieldset { border: 0; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px 16px; }
  .idform fieldset label { display: inline-flex; align-items: center; gap: 6px; min-height: var(--tap); }
  /* Round 170: one column, the date under the kinds at its own height (it stretched beside them to the row's). */
  .evrow { grid-template-columns: 1fr; align-items: start; gap: 12px; }
  .evrow > .fl { max-width: 16rem; }
  .evgone { margin: 0; }
  .evkinds { border: 0; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; min-width: 0; }
  .evkinds legend { margin-bottom: 6px; padding: 0; }
  /* The kinds as the site's round chips (.chipbtn's look), ink when chosen; the radio hidden from sight, kept for keys. */
  .evk { position: relative; display: inline-flex; align-items: center; min-height: var(--tap); padding: 0 15px; border: 1px solid var(--field-edge); border-radius: 999px; background: var(--card); color: var(--ink2); box-shadow: var(--sh); cursor: pointer; font-size: var(--fs-sm); font-weight: 600; white-space: nowrap; }
  .evk:hover { color: var(--ink); }
  .evmore { border-style: dashed; font-family: inherit; }
  .evk.on { background: var(--ink); border-color: var(--ink); color: var(--card); }
  /* The radio covers its whole chip and draws nothing but its focus ring: a tap or a click lands on the radio itself, and a
     reader of the page meets a radio (round 170's gate: hidden 1 px under its label, it could be chosen only through the
     label). The ring is drawn on focus, not only on `:focus-visible`: WebKit holds a radio focused by Tab and the arrow
     keys as focused but never as focus-visible, so it drew none; on a desktop a click shows it too, on the chip the click
     has just filled. */
  .evk input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; padding: 0; border: 0; border-radius: inherit; appearance: none; -webkit-appearance: none; background: transparent; cursor: pointer; }
  .evk input:focus { outline: 2px solid var(--accent); outline-offset: 2px; }
  .measureit { display: grid; align-content: start; gap: 4px; }
  .quietfoot { margin: 22px 0 6px; }
  /* Round 138: the medium and cold nights. */
  .medbar { display: inline-block; vertical-align: middle; width: 64px; height: 6px; border-radius: 3px; background: color-mix(in srgb, var(--warm) 38%, var(--sunk)); overflow: hidden; margin-right: 6px; }
  .medbar i { display: block; height: 100%; background: var(--accent); }
  .medform { display: grid; gap: 12px; margin: 6px 0 4px; }
  .samemed { display: flex; align-items: center; gap: 8px; min-height: var(--tap); font-size: var(--fs-sm); }
  .samemed input { margin: 0; accent-color: var(--accent); }
  .coldrow { flex-wrap: wrap; }
</style>
