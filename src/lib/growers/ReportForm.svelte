<script lang="ts">
  /**
   * Writing and posting a guide: one grower's experience of growing a plant, with their tips (rounds 142, 189, 406, 411 as a
   * report; round 458 as the one public thing, the guide; docs/REVIEW-ROUND-458.md). From a plant, a batch, or memory.
   *
   * - The questions in one order: where, how long, how many; how it is now; the hemisphere (the zone beside it outdoors and
   *   under glass); how it has gone, the card's first words; light, water and winter as one block; mix and pot, a closed row;
   *   what went wrong; tips; a photograph; a closed row of everything else; and the tick for the rest of the genus (Design's
   *   reply 41). Once it died or is no longer theirs the questions are in the past. Needed: where, the hemisphere and
   *   words in any one box.
   * - From a plant or a batch, a question its log can answer says what the log holds, with "Use this". Nothing goes in
   *   unasked for (`use`); what is not used is absent from the guide. What the log cannot fill opens where to record it.
   * - "Show my notes here" opens the grower's own notes beside the form. They are never posted: they are in no field.
   * - A setting changed from the space's own drops that space's light, cold and dry months (`fromRecord`), so they are not
   *   offered either.
   * - What stops the Preview is said at the field it is about, and the focus goes there; a closed row opens for it.
   * - On a computer the card stands beside the form and fills as it is typed; on a phone it is the preview's, a step of its own.
   * - The preview: the card as the species page draws it, everything posted and what is never posted, "Post the guide", "Save
   *   a copy instead". Before a grower's first, the sheet that asks the name and says what the key is.
   * - The form is kept as it is typed, on this device (`reportdraft-<record>-<kind>`, or `reportdraft-mem-…` from memory), and
   *   comes back whole; a form kept before round 458 comes back with what it had left in.
   * - Photographs are made again on this device, so nothing of where they were taken goes with them. Round 458: a plant with
   *   no photograph of its own takes one from the device, as a guide from memory does.
   */
  import { untrack, onMount, tick } from 'svelte';
  import { beforeNavigate } from '$app/navigation';
  import { collection, sync } from '$lib/db/open';
  import type { Accession, Sowing } from '$lib/db/types';
  import { units } from '$lib/ui/units.svelte';
  import { temp, fToC, cToF, tempUnit } from '$core/units';
  import { site } from '$lib/ui/site.svelte';
  import { localDate, localDateOf } from '$core/dates';
  import { runs } from '$core/runs';
  import { genusOf } from '$core/names';
  import { CLIMATE_SETTINGS } from './report-terms';
  import { fromRecord, settingAlong, batchAlive, FORM_OPT_IN, type Chip } from './from-record';
  import { factsOf, sinceDraft } from './since-draft';
  import { WATERS, SUNS, SUN_SETTINGS, type Water, type Sun } from './report';
  import { ASK_LOSS, basisChip, dryWords, flowerFacts, germinationWords, sizeWords, wateringsSaid } from './card';
  import { SEEN, seenAs } from './news';
  import { BOXES, SAY_ONE, saysSomething } from './says';
  import { stoodQuestion } from './stood';
  import { checkReport, LIMITS, REPORT_FORMAT, CAUSES, SETTINGS, RAISED, NEVER, type Report, type Setting, type Raised, type Cause } from './report';
  import { fromFlat, isSet, mediumLine, toFlat, problem as mediumProblem, type Medium } from '$core/medium';
  import MediumFields from '$lib/ui/grow/MediumFields.svelte';
  import ReportCard from './ReportCard.svelte';
  import { plainDegrees, settingWords, raisedWords, sinceWords, utcDay } from './card';
  import { growerKeys, postingOpen, sendReport, myReports, EXAMPLE_NO_POST } from './client';
  import { sentBack } from './slip';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import { nameProblem, cleanName, draftFor } from './key';
  import { processImage } from '$lib/photo/process';
  import { stripJpegMeta } from '$lib/photo/strip';

  let { plant = null, batch = null, species, kind = 'growing', lostOn = null, lostCause = null, lostNote = null, memDraft = null, gone = false, noFlowers = false, back }: {
    plant?: Accession | null;
    batch?: Sowing | null;
    species: { key: string; name: string; slug?: string | null };
    kind?: 'growing' | 'loss';
    lostOn?: string | null;
    /** The death line's own cause; chosen only where it is exactly one of the causes (round 39). */
    lostCause?: string | null;
    /** Round 189 (65.5): the death line's note; round 458: offered at "What went wrong", with "Use this". */
    lostNote?: string | null;
    /** Round 191 (65.12): a guide from memory being changed, by its draft id, from My reports. */
    memDraft?: string | null;
    /** Round 458: the log says the grower no longer has it (given, sold, lost track of): "I no longer have it" is offered. */
    gone?: boolean;
    /** Round 432: a fern, horsetail or clubmoss is not asked for the months it flowered; round 436: nor a plant that bears cones. */
    noFlowers?: boolean;
    back: { href: string; label: string };
  } = $props();

  const subjectId = $derived(plant?.id ?? batch?.id ?? null);
  const memory = $derived(!subjectId);
  const u = $derived(units.current);
  const t = plainDegrees((c) => temp(c, u, 1));

  function numberOf(v: string | number | null) { return v === '' || v == null ? null : Number.isFinite(Number(v)) ? Number(v) : null; }
  /** Round 458: how it is now, asked on every guide: still growing, it died, or no longer theirs, which is neither. */
  // The reviewer's reply 155: nothing stands chosen, since a guide that was never asked would say "alive"; what the log holds
  // of it (`nowHeld`) is offered as the rest of the log is.
  let now = $state<'alive' | 'lost' | 'gone' | ''>('');
  const kindNow = $derived<'growing' | 'loss'>(now === 'lost' ? 'loss' : 'growing');
  /** From memory, where it grows: no choice stands made (round 189). */
  let mSetting = $state<Setting | ''>('');

  /* ---- the draft: one id for every later change to this guide (GROWERS 33 a) ---- */
  // Round 173 (the review hand-off's 64.3): a plant's or a batch's draft is a keyed hash of the record's id and the kind
  // under the grower's key (`draftFor`), made when the report is posted, since the key is made then; it was the record's
  // id, which holds the device's id and the millisecond the record was made. A report from memory has a random one. The
  // preview never shows it, and "Save a copy" leaves it out.
  const DRAFT_PREFIX = 'report-';
  // Round 191 (65.12): a report from memory keeps its draft id and address with the collection too (`report-mem-<draft>`).
  const kept = $derived(subjectId ? collection.settingRecord(`${DRAFT_PREFIX}${subjectId}`) : memDraft ? collection.settingRecord(`${DRAFT_PREFIX}mem-${memDraft}`) : null);
  const newDraft = () => 'd' + [...crypto.getRandomValues(new Uint8Array(10))].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('');
  let memoryDraft = $state(untrack(() => (memDraft && /^d[a-z2-9]{10,20}$/.test(memDraft) ? memDraft : newDraft())));
  /**
   * Whether the guide kept with this record is the one this form changes. A plant that died after a guide was written has a
   * second, the first left as it was written; round 458: "It died" can be chosen on the form of a plant the log says is
   * growing, and that form then opens the guide it posted.
   */
  const keptHere = $derived(!!kept && (memory || kept.reportKind === kind || kind === 'growing'));
  /** The draft in the guide as it stands; a placeholder of the right shape until the post makes the real one. */
  const draft = $derived(keptHere && typeof kept?.draft === 'string' && /^d[a-z2-9]{10,20}$/.test(kept.draft) ? kept.draft : memoryDraft);
  /** Every species key this device has posted a guide on, so a species page asks the server for the grower's own only where there is one (64.5). */
  const POSTED = 'reports-posted';

  /* ---- what the record says ---- */
  const space = $derived.by(() => {
    const id = plant?.locationId ?? batch?.locationId ?? null;
    if (!id) return null;
    const l = collection.location(id);
    return { ...collection.conditions(id), type: l?.type ?? null };
  });
  const events = $derived(plant ? collection.events(plant.id) : batch ? collection.events(batch.id) : []);
  const stats = $derived(batch ? collection.sowingStats(batch.id) : null);
  /** The space and each above it, the space first (round 173; 64.1): the setting is read along it (`settingAlong`). */
  const path = $derived.by(() => { const id = plant?.locationId ?? batch?.locationId ?? null; return id ? [...collection.locationPath(id)].reverse() : []; });
  const settingRead = $derived(memory ? null : settingAlong(path));
  /** The setting the grower chose on the form; else the record's. Where the record cannot say, the form asks. */
  let settingChosen = $state<Setting | ''>('');
  const settingNow = $derived<Setting | null>(settingChosen || settingRead);
  /** A batch's guide needs something recorded as up (64.2): forty seeds sown and none up is no plant alive. */
  const nothingUp = $derived(!!batch && now === 'alive' && batchAlive(stats?.germinated, stats?.lost) == null);
  const batchIn = $derived(batch ? { ...batch, germinated: stats?.germinated, lost: stats?.lost } : undefined);
  // Round 189 (65.23): the hemisphere chosen is kept with the grower's name, and stays a choice that can be changed.
  // Round 431 (an outside review): the kept one, and the zone and class below, are read as they stand, not once as the form is drawn.
  // On /guides/write loaded in full that is before the collection opens: Settings' hemisphere stood in the kept one's place, and
  // Preview wrote the empty zone over the kept one. What the writer chooses here comes before both.
  let hemiChosen = $state<'north' | 'south' | null>(null);
  const hemiKept = $derived(collection.growerHemisphere);
  const hemiSet = $derived<'north' | 'south' | null>(site.current ? (site.current.lat < 0 ? 'south' : 'north') : site.hemi ? (site.hemi === 's' ? 'south' : 'north') : null);
  const hemisphere = $derived<'north' | 'south' | null>(hemiChosen ?? hemiKept ?? hemiSet ?? (space?.lat != null ? (space.lat < 0 ? 'south' : 'north') : null));
  /** Where the two disagree neither is taken in silence: whose is shown is said beside it. */
  const hemiFrom = $derived(!hemiChosen && hemiKept && hemiSet && hemiKept !== hemiSet ? `As you last chose on a guide; your settings say ${hemiSet}ern.` : null);

  /** Round 458: what the grower has put in from the log; until then every chip went in unless it was tapped out. */
  let use = $state<Set<Chip>>(new Set());
  const toggle = (c: Chip) => { const n = new Set(use); if (n.has(c)) n.delete(c); else n.add(c); use = n; };
  const ALL: readonly Chip[] = ['raised', 'since', 'count', 'light', 'watered', 'dryMonths', 'floor', 'coldest', 'flowered', 'evidence', 'germination', 'fed', 'size', 'form'];
  const leaveOut = $derived(new Set<Chip>(['medium', ...ALL.filter((c) => !use.has(c))]));
  /** Round 187 (65.10): what the grower states on the form: the water, a mount or no medium, the sun outdoors and under glass. */
  let water = $state<Water | ''>('');
  let mounted = $state(false);
  let sunKind = $state<Sun | ''>('');
  let sunPct = $state<string | number | null>('');
  /** Round 411: the water and the light in the grower's own words, and what covered the plant on its coldest night. */
  let waterWords = $state('');
  let lightWords = $state('');
  let cover = $state('');
  /** Round 458: the winter in their words, their tips, how many plants, and whether they grow the rest of the genus the same way. */
  let winterWords = $state('');
  let tips = $state('');
  let plants = $state<string | number | null>('');
  /** The reviewer's reply 155: of more than one, how many are alive now. Only where all died is it a guide to a loss. */
  let plantsAlive = $state<string | number | null>('');
  let genusOthers = $state<string | number | null>('');
  /** Round 187 (65.2): the grower's zone or climate class, as they state it, kept with their name; no position leaves the device. */
  let usdaChosen = $state<string | null>(null);
  let koppenChosen = $state<string | null>(null);
  const zoneUsda = $derived(usdaChosen ?? collection.growerClimate.usda ?? '');
  const zoneKoppen = $derived(koppenChosen ?? collection.growerClimate.koppen ?? '');
  /** Round 458: the zone is asked, and goes in, only where the plant meets that winter: outdoors, in a cold frame, in a greenhouse. */
  const zoned = $derived(CLIMATE_SETTINGS.has((memory ? mSetting : settingNow) as Setting));
  const climate = $derived((zoned && zoneUsda) || zoneKoppen ? { ...(zoned && zoneUsda ? { usda: zoneUsda } : {}), ...(zoneKoppen ? { koppen: zoneKoppen } : {}) } : null);
  const USDA = Array.from({ length: 13 }, (_, i) => [`${i + 1}a`, `${i + 1}b`]).flat();
  const KOPPEN: ReadonlyArray<[string, string]> = [['Af', 'tropical rainforest'], ['Am', 'tropical monsoon'], ['Aw', 'tropical savanna'], ['BWh', 'hot desert'], ['BWk', 'cold desert'], ['BSh', 'hot steppe'], ['BSk', 'cold steppe'], ['Csa', 'hot-summer Mediterranean'], ['Csb', 'warm-summer Mediterranean'], ['Cwa', 'monsoon subtropical'], ['Cwb', 'subtropical highland'], ['Cfa', 'humid subtropical'], ['Cfb', 'oceanic'], ['Cfc', 'subpolar oceanic'], ['Dfa', 'hot-summer continental'], ['Dfb', 'warm-summer continental'], ['Dfc', 'subarctic'], ['Dwa', 'monsoon continental'], ['Dwb', 'monsoon warm-summer continental'], ['ET', 'tundra']];

  // From memory: what a log would say, picked by hand.
  let mRaised = $state<Raised | ''>('');
  let mSince = $state('');
  let mAge = $state<string | number | null>('');
  /**
   * Round 424: how long it was held in years, asked beside how long it has stood there and when it was got, was one question
   * three times. The month it was got is asked; the years only where a report or a draft already gives them, so that a
   * change keeps them.
   */
  let ageGiven = $state(false);
  // What a grower from memory may state (65.4), each said on the card as from memory and counted apart in the tiles.
  let mLost = $state('');
  /** What the log says of how it is now, offered with "Use this" and never filled in unasked (the reviewer's reply 155). */
  const nowHeld = $derived.by((): { k: 'lost' | 'gone'; text: string; month: string } | null => {
    if (kind === 'loss' && (lostOn || plant?.status === 'dead' || batch?.status === 'failed')) return { k: 'lost', text: batch ? 'Your log says this batch failed.' : `Your log says it died${lostOn ? ` on ${lostOn}` : ''}.`, month: /^\d{4}-\d{2}/.test(lostOn ?? '') ? lostOn!.slice(0, 7) : '' };
    return gone ? { k: 'gone', text: `Your log says you no longer have ${batch ? 'them' : 'it'}.`, month: '' } : null;
  });
  const nowUsed = $derived(!!nowHeld && now === nowHeld.k && (!nowHeld.month || mLost === nowHeld.month));
  function useNow() { if (!nowHeld) return; if (nowUsed) { now = mLost = ''; return; } now = nowHeld.k; if (nowHeld.month) mLost = nowHeld.month; }
  /** The day it died: the log's own while its month stands as chosen, else the month's first day. */
  const lostDay = $derived(now !== 'lost' || !/^\d{4}-\d{2}$/.test(mLost) ? undefined : lostOn?.startsWith(mLost) ? lostOn : `${mLost}-01`);
  let mFloor = $state<string | number | null>('');
  let mCold = $state<string | number | null>('');
  let mDry = $state<number[]>([]);
  let mFlower = $state<number[]>([]);
  const toggleMonth = (xs: number[], m: number) => (xs.includes(m) ? xs.filter((x) => x !== m) : [...xs, m].sort((a, b) => a - b));
  const toC = (v: string | number | null) => { const n = numberOf(v); return n == null ? null : u === 'us' ? Math.round(fToC(n) * 100) / 100 : Math.round(n * 10) / 10; }; // round 424: 20 °F kept to a tenth of a degree Celsius came back as 19.9 °F
  const memCold = $derived.by(() => { const f = toC(mFloor), l = toC(mCold); return f != null || l != null ? { cold: { ...(f != null ? { floorC: f } : {}), ...(l != null ? { cameThrough: { lowC: l } } : {}) } } : {}; });
  /** One photograph from the device, from memory (65.4): made again here, so nothing of the file's metadata goes with it. */
  let mPhotoMonth = $state('');
  let mPhotoUrl = $state<string | null>(null);

  // Round 458: the plant's own mix is offered, not put in; the pot a batch stands in goes with it.
  const mediumHeld = $derived.by((): Medium | null => { const m = fromFlat(plant ?? batch); if (batch?.container && !m.pot.trim()) m.pot = batch.container.slice(0, 60); return isSet(m) && (m.step || m.pct != null) ? m : null; });
  let medium = $state<Medium>(fromFlat(null));
  /** The fields read their own text once, as they are drawn: a mix put in whole draws them again. */
  let mixKey = $state(0);
  const setMedium = (m: Medium) => { medium = { ...m, parts: [...m.parts] }; mixKey += 1; };
  /** How it has gone, the card's first words; and what went wrong along the way. */
  let words = $state('');
  let wrong = $state('');
  /** How long it has grown there, as the grower types it, in years or in months; never worked out from the log (round 406). */
  let stood = $state<string | number | null>('');
  let stoodUnit = $state<'years' | 'months'>('years');
  let cause = $state<Cause | 'other' | ''>('');
  /** Round 458: the log's own death line, offered at "What went wrong": its cause, where it is one of the causes, and its note. */
  const causeHeld = $derived(kind === 'loss' && lostCause ? (CAUSES.find((c) => c.label.toLowerCase() === lostCause!.trim().toLowerCase())?.k ?? null) : null);
  const noteHeld = $derived(kind === 'loss' && lostNote?.trim() ? lostNote.trim().slice(0, LIMITS.words) : null);
  const diedUsed = $derived((!causeHeld || cause === causeHeld) && (!noteHeld || wrong.includes(noteHeld)));
  function useDied() {
    if (causeHeld) cause = causeHeld;
    if (noteHeld && !wrong.includes(noteHeld)) wrong = (wrong.trim() ? `${wrong.trim()}\n${noteHeld}` : noteHeld).slice(0, LIMITS.words);
  }
  let causeOther = $state('');
  let photoPick = $state<string | null>(null);
  let photoData = $state<string | null>(null);
  let caption = $state('');

  const photos = $derived(plant ? collection.photos(plant.id).filter((p) => p.w && p.h) : batch ? collection.photosOfSowing(batch.id).filter((p) => p.w && p.h) : []);
  const photoChoices = $derived(photos.length ? [...new Map([[photos[photos.length - 1].id, { id: photos[photos.length - 1].id, label: 'latest', d: photos[photos.length - 1].d }], [photos[0].id, { id: photos[0].id, label: 'first', d: photos[0].d }]]).values()] : []);
  const thumbs = $state<Record<string, string>>({});
  $effect(() => { for (const p of photoChoices) if (!thumbs[p.id]) void collection.photoUrls(p.id).then((x) => { if (x) thumbs[p.id] = x.thumb; }); });

  const today = localDate();
  const plantsNow = $derived(numberOf(plants));
  const othersNow = $derived(numberOf(genusOthers));
  const aliveNow = $derived(numberOf(plantsAlive));
  /** Asked of more than one plant still theirs; a batch whose count is in from the log has said it. */
  const aliveAsked = $derived((plantsNow ?? 0) > 1 && now !== 'gone' && !(batch && use.has('count')));
  /** Round 458: the day the plant was sown, where it was potted up from a batch of seed or spores: its age is known only then. */
  const sownOn = $derived.by(() => { const s = plant?.sowingId ? collection.sowing(plant.sowingId) : undefined; return s && (s.method === 'seed' || s.method === 'spore') ? s.sown : null; });
  const goneNow = $derived(now === 'gone' ? { on: plant?.deaccOn ?? null } : null);
  /** The document as it stands: what the grower typed and chose, and what they put in from the log, read by rule. */
  const report = $derived.by((): Report => {
    const base = memory
      ? ({ format: REPORT_FORMAT, draft, kind: kindNow, basis: 'memory', subject: 'plant', species: { key: species.key, name: species.name }, written: today, setting: (mSetting || 'windowsill') as Setting, hemisphere: hemisphere ?? 'north', ...(climate ? { climate } : {}), status: { state: now || 'alive', ...(numberOf(mAge) != null ? { ageMonths: Math.round(numberOf(mAge)! * 12) } : {}), ...(kindNow === 'loss' && /^\d{4}-\d{2}$/.test(mLost) ? { lostMonth: mLost } : {}) }, licence: 'CC-BY-4.0', ...(mRaised ? { raised: mRaised } : {}), ...(/^\d{4}-\d{2}$/.test(mSince) ? { since: mSince } : {}), ...memCold, ...(mDry.length ? { dryMonths: mDry } : {}), ...(mFlower.length ? { flowered: { months: mFlower } } : {}) } as Report)
      : fromRecord({ kind: kindNow, draft, written: today, species: { key: species.key, name: species.name }, plant: plant ?? undefined, batch: batchIn, events, space, path, setting: settingNow, hemisphere: hemisphere ?? 'north', climate, lostOn: lostDay, gone: goneNow, sownOn, photos: photos.length, leaveOut, optIn: use });
    const m = isSet(medium) && (medium.step || medium.pct != null) ? toFlat(medium) : null;
    const out: Report = { ...base };
    delete out.medium;
    if (m?.medStep) out.medium = { step: m.medStep, ...(m.medPct != null ? { pct: m.medPct } : {}), ...(m.medParts ? { parts: m.medParts } : {}), ...(m.medOther ? { other: m.medOther } : {}), ...(m.medPot ? { pot: m.medPot.slice(0, 60) } : {}), ...(m.medWhy ? { why: m.medWhy } : {}) };
    // Round 187: what the grower states: a mount or no medium in place of a medium, the water, the sun outdoors and under glass.
    if (mounted) { out.mounted = true; delete out.medium; } else delete out.mounted;
    if (water) out.water = water; else delete out.water;
    if (sunKind && SUN_SETTINGS.has(out.setting)) out.sun = { kind: sunKind, ...(sunKind === 'shade' && numberOf(sunPct) != null && numberOf(sunPct)! >= 1 && numberOf(sunPct)! <= 99 ? { pct: Math.round(numberOf(sunPct)!) } : {}) }; else delete out.sun;
    if (out.kind === 'loss' && cause) out.cause = cause === 'other' ? (causeOther.trim() ? { other: causeOther.trim().slice(0, 40) } : undefined) : cause; else delete out.cause;
    if (!out.cause) delete out.cause;
    if (words.trim()) out.words = words.trim().slice(0, LIMITS.gone); else delete out.words;
    if (waterWords.trim()) out.waterWords = waterWords.trim().slice(0, LIMITS.short);
    if (lightWords.trim()) out.lightWords = lightWords.trim().slice(0, LIMITS.short);
    if (winterWords.trim()) out.winterWords = winterWords.trim().slice(0, LIMITS.short);
    if (tips.trim()) out.tips = tips.trim().slice(0, LIMITS.tips);
    if (plantsNow != null && !out.count) {
      out.plants = plantsNow;
      if (aliveAsked && now === 'alive' && aliveNow != null && aliveNow >= 1 && aliveNow <= plantsNow) out.count = { alive: aliveNow, ...(aliveNow < plantsNow ? { lost: plantsNow - aliveNow } : {}), of: plantsNow };
    }
    if (now !== 'lost' && othersNow != null && othersNow >= 1) out.genusOthers = othersNow; // not asked where it died (the reviewer's reply 155)
    if (out.cold?.cameThrough && cover.trim()) out.cold = { ...out.cold, cameThrough: { ...out.cold.cameThrough, cover: cover.trim().slice(0, LIMITS.cover) } };
    if (wrong.trim()) out.wrong = wrong.trim().slice(0, 1500);
    const there = Math.round((numberOf(stood) ?? 0) * (stoodUnit === 'years' ? 12 : 1));
    if (there >= 1) out.stoodMonths = there;
    if (photoPick) out.photo = { month: (photos.find((p) => p.id === photoPick)?.d ?? today).slice(0, 7), ...(caption.trim() ? { caption: caption.trim().slice(0, 80) } : {}) };
    else if (mPhotoUrl && photoData && /^\d{4}-\d{2}$/.test(mPhotoMonth)) out.photo = { month: mPhotoMonth, ...(caption.trim() ? { caption: caption.trim().slice(0, 80) } : {}) };
    else if (photoKeep && was?.report?.photo) out.photo = { month: was.report.photo.month, ...(caption.trim() ? { caption: caption.trim().slice(0, 80) } : {}) };
    else delete out.photo;
    return out;
  });

  /** All the log can say, whether or not it is in the guide. */
  const full = $derived(memory ? null : fromRecord({ kind: kindNow, draft, written: today, species, plant: plant ?? undefined, batch: batchIn, events, space, path, setting: settingNow, hemisphere: hemisphere ?? 'north', lostOn: lostDay, gone: goneNow, sownOn, photos: photos.length, optIn: FORM_OPT_IN }));
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  type LogChip = { k: Chip; at: 'count' | 'light' | 'water' | 'winter' | 'more'; label: string; held: boolean; add?: string };
  /** What the log says to each question, as a sentence with "Use this"; what it does not hold opens where to record it. */
  const chips = $derived.by((): LogChip[] => {
    if (!full) return [];
    const at = plant ? `/plants/${encodeURIComponent(plant.id)}` : batch ? `/propagation/${encodeURIComponent(batch.id)}` : '';
    const sp = plant?.locationId ? `/places/${encodeURIComponent(plant.locationId)}` : '';
    const n = (x: number, one: string, many: string) => `${x.toLocaleString('en-GB')} ${x === 1 ? one : many}`;
    const by = full.waterings?.byMonth;
    const it = batch ? 'they' : 'it', them = batch ? 'them' : 'it';
    const ev = full.evidence;
    const c: LogChip[] = [
      ...(batch ? [{ k: 'count' as Chip, at: 'count' as const, label: full.count?.alive != null ? `${full.count.alive} alive` : full.count?.lost != null ? `${full.count.lost} of ${full.count.of} lost` : 'how many', held: !!full.count, add: at }] : []),
      { k: 'light', at: 'light', label: full.light ? [full.light.hours != null ? `${full.light.hours}\u00a0h of light a day` : '', full.light.ppfd != null ? `${full.light.ppfd}\u00a0µmol/m²/s` : ''].filter(Boolean).join(', ') : 'light', held: !!full.light, add: sp },
      { k: 'watered', at: 'water', label: by ? wateringsSaid(by) : 'waterings', held: !!by, add: at },
      { k: 'dryMonths', at: 'water', label: full.dryMonths ? `planned dry ${runs(full.dryMonths)}` : 'dry months', held: !!full.dryMonths, add: plant ? `${at}?edit=1` : sp },
      { k: 'floor', at: 'winter', label: full.cold?.floorC != null ? `the space is set as no colder than ${t(full.cold.floorC)}` : 'how cold the space gets', held: full.cold?.floorC != null, add: sp },
      { k: 'coldest', at: 'winter', label: full.cold?.cameThrough ? `${it} came through ${t(full.cold.cameThrough.lowC)}` : 'a cold night', held: !!full.cold?.cameThrough, add: at ? `${at}#cold-nights` : '' },
      { k: 'raised', at: 'more', label: full.raised ? raisedWords(full.raised) : 'how it was raised', held: !!full.raised, add: `${at}?edit=1` },
      { k: 'since', at: 'more', label: full.since ? sinceWords(full)! : `when you got ${them}`, held: !!full.since, add: `${at}?edit=1` },
      ...(batch ? [{ k: 'germination' as Chip, at: 'more' as const, label: full.germination ? germinationWords(full) ?? 'germination' : 'germination', held: !!full.germination, add: at }] : []),
      ...(noFlowers ? [] : [{ k: 'flowered' as Chip, at: 'more' as const, label: full.flowered ? flowerFacts(full).join(', ').replace('they got it', 'you got it').replace('they were started', 'you started them') : 'flowers', held: !!full.flowered, add: at }]),
      ...(full.fed ? [{ k: 'fed' as Chip, at: 'more' as const, label: `fed ${n(full.fed.lastYear, 'time', 'times')} in the last year`, held: true }] : []),
      ...(full.size ? [{ k: 'size' as Chip, at: 'more' as const, label: sizeWords(full) ?? 'size', held: true }] : []),
      // The cultivar or field number names one plant more nearly.
      ...(full.form ? [{ k: 'form' as Chip, at: 'more' as const, label: [full.form.cultivar ? `'${full.form.cultivar.replace(/^'|'$/g, '')}'` : '', full.form.field ? `field number ${full.form.field}` : ''].filter(Boolean).join(', '), held: true }] : []),
      // Round 161 (the look hand-off's 55 e): the counts that stand behind the guide.
      ...(ev ? [{ k: 'evidence' as Chip, at: 'more' as const, label: `counts to stand behind it: ${[!ev.waterings && !ev.repots && !ev.photos && ev.lines ? n(ev.lines, 'dated line', 'dated lines') : '', ev.waterings ? n(ev.waterings, 'watering', 'waterings') : '', ev.repots ? n(ev.repots, 'repot', 'repots') : '', ev.photos ? n(ev.photos, 'photograph', 'photographs') : ''].filter(Boolean).join(', ')}`, held: true }] : [])
    ];
    return c;
  });
  /**
   * What the log offers, a line and a button each (Design's reply 41: one to a question): light, water, winter and a batch's
   * count as one line each, and under "More" one for each thing asked there.
   */
  const offers = (at: LogChip['at']): Array<{ id: string; text: string; label: string; ks: Chip[] }> => {
    const cs = chips.filter((c) => c.at === at && c.held);
    if (!cs.length) return [];
    if (at === 'more') return cs.map((c) => ({ id: c.k, text: `Your log says: ${c.label}.`, label: c.label, ks: [c.k] }));
    const said = cs.map((c) => c.label).join('; ');
    return [{ id: at, text: at === 'light' ? `Your log has the space at ${said}.` : at === 'winter' ? `Your log says ${said}.` : cs[0].k === 'dryMonths' ? `Your log has it ${said}.` : `Your log has ${said}.`, label: said, ks: cs.map((c) => c.k) }];
  };
  const takeAll = (ks: Chip[], on: boolean) => { const n = new Set(use); for (const k of ks) if (on) n.add(k); else n.delete(k); use = n; };
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---- a change: what was posted, loaded (round 173; 64.7) ---- */
  // A plant or batch whose guide this device posted opens its form on that guide: the words, the cause, the caption,
  // the setting, what of the log is in it, and the photograph kept unless the grower removes or replaces it.
  let was = $state<{ rid: string; posted: string; report: Report | null; photo: boolean } | null>(null);
  let photoKeep = $state(false);

  /* ---- the two closed rows: mix and pot, and more (round 458; one fold since round 406) ---- */
  // Each opens when something in it is filled, by the grower or by a form brought back; the grower may close it again.
  const mixSaid = $derived(mounted ? 'mounted, or no medium' : isSet(medium) ? mediumLine(medium) : '');
  let mix = $state(false);
  $effect(() => { if (mixSaid) mix = true; });
  const moreIn = $derived(memory ? !!(mRaised || mSince || ageGiven || numberOf(mCold) != null || numberOf(mFloor) != null || mDry.length || mFlower.length || water || sunKind || cover.trim() || koppenChosen) : !!(water || sunKind || cover.trim() || koppenChosen || chips.some((c) => c.at === 'more' && c.held && use.has(c.k))));
  let figures = $state(false);
  $effect(() => { if (moreIn) figures = true; });
  /** The closed row a field stands in, opened. */
  function unfold(el: Element | null): boolean {
    if (el?.closest('#r-mix') && !mix) return (mix = true);
    if (el?.closest('#r-figures') && !figures) return (figures = true);
    return false;
  }
  /**
   * The browser refuses a field inside a closed row: the row is opened, then the field is asked again, so its message
   * and the focus come to a field that can be seen. Asked again a moment later, since Safari's engine gives neither to a
   * field drawn in the same instant. Only for the form's first refused field: the browser goes to that one.
   */
  function refused(e: Event) {
    const el = e.target as HTMLInputElement, row = el.closest('details');
    if (!row || row.open) return;
    e.preventDefault();
    if (el !== el.form?.querySelector('input:invalid, select:invalid, textarea:invalid')) return;
    unfold(el);
    requestAnimationFrame(() => setTimeout(() => el.reportValidity()));
  }
  /** Taken to a field, its closed row opened first. */
  async function goTo(id: string) {
    if (unfold(document.getElementById(id))) await tick();
    const e = document.getElementById(id);
    e?.scrollIntoView({ block: 'center' });
    (e?.matches('input, select, textarea') ? e : e?.querySelector<HTMLElement>('input, select, textarea, button'))?.focus({ preventScroll: true });
  }
  /** Where a field the check refuses is typed. */
  const AT: Record<string, string> = { words: 'r-words', wrong: 'r-wrong', tips: 'r-tips', plants: 'r-plants', count: 'r-alive', genusOthers: 'r-genus', stoodMonths: 'r-stood', since: 'm-since', status: 'm-lost', cold: 'm-cold', waterWords: 'r-water-words', lightWords: 'r-light-words', winterWords: 'r-winter-words', medium: 'r-med', cause: 'cause-other', sun: 'r-sun-pct', photo: 'r-caption' };
  const past = $derived(now === 'lost' || now === 'gone');
  /** Said of more than one: a batch, or several plants. */
  const many = $derived(!!batch || (plantsNow ?? 1) > 1);
  const it = $derived(batch ? 'they' : 'it');
  const do_ = $derived(past ? 'did' : batch ? 'do' : 'does');

  /* ---- the card beside the form, on a computer (Design's reply 41, 4) ---- */
  // Drawn where there is a column for it, and in the page once: on a phone the preview is a step of its own.
  let wide = $state(false);
  onMount(() => { const q = matchMedia('(min-width: 1100px)'), on = () => { wide = q.matches; }; on(); q.addEventListener('change', on); return () => q.removeEventListener('change', on); });
  /** The guide so far: a place, a hemisphere or how it is now, not chosen yet, is not said. */
  const soFar = $derived({ ...report, ...(now ? {} : { status: { ...report.status, state: '' } }), ...((memory ? mSetting : settingNow) ? {} : { setting: '' }), ...(hemisphere ? {} : { hemisphere: '' }) } as Report);
  const photoSrc = $derived(photoData ? `data:image/jpeg;base64,${photoData}` : photoPick ? (thumbs[photoPick] ?? null) : null);
  /** A box one line tall that grows as it is typed in. */
  function grow(el: HTMLTextAreaElement, _: string) {
    const fit = () => { el.style.height = 'auto'; if (el.scrollHeight) el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`; };
    fit();
    addEventListener('resize', fit);
    return { update: () => void tick().then(fit), destroy: () => removeEventListener('resize', fit) };
  }

  /* ---- the grower's own notes, beside the form (round 458) ---- */
  let notesOpen = $state(false);
  const notes = $derived([...(plant?.notes?.trim() ? [{ d: null, text: plant.notes.trim() }] : []), ...(batch?.notes?.trim() ? [{ d: null, text: batch.notes.trim() }] : []), ...events.filter((e) => !e.auto && e.note?.trim()).map((e) => ({ d: e.d as string | null, text: e.note!.trim() })).sort((a, b) => (a.d! < b.d! ? 1 : -1))]);

  $effect(() => {
    const rid = typeof kept?.rid === 'string' ? kept.rid : null;
    if (!rid || was || !keptHere) return;
    void myReports().then((r) => {
      const m = r?.body.reports?.find((x) => x.rid === rid && x.state !== 'withdrawn' && (x.state !== 'down' || sentBack(x.reason))); // round 193: a slip sent back opens to be corrected
      if (!m?.report) return;
      const p = m.report;
      was = { rid, posted: m.posted, report: p, photo: !!p.photo };
      if (restoredDraft) return; // the draft kept on this device is newer than what was posted (round 189)
      words = p.words ?? ''; wrong = p.wrong ?? '';
      winterWords = p.winterWords ?? ''; tips = p.tips ?? ''; plants = p.plants ?? ''; plantsAlive = p.plants ? p.count?.alive ?? '' : ''; genusOthers = p.genusOthers ?? '';
      stoodUnit = p.stoodMonths && p.stoodMonths % 12 ? 'months' : 'years';
      stood = p.stoodMonths ? (stoodUnit === 'months' ? p.stoodMonths : p.stoodMonths / 12) : '';
      now = p.status.state; mLost = p.status.lostMonth ?? '';
      if (p.cause) { if (typeof p.cause === 'object') { cause = 'other'; causeOther = p.cause.other; } else cause = p.cause; }
      caption = p.photo?.caption ?? '';
      photoKeep = !!p.photo;
      if (p.setting && p.setting !== settingRead) settingChosen = p.setting;
      if (!memory) {
        const has: Partial<Record<Chip, boolean>> = { raised: !!p.raised, since: !!p.since, count: !!p.count && !p.plants, light: !!p.light, watered: !!p.waterings, dryMonths: !!p.dryMonths, floor: p.cold?.floorC != null, coldest: !!p.cold?.cameThrough, flowered: !!p.flowered, evidence: !!p.evidence, germination: !!p.germination, fed: !!p.fed, size: !!p.size, form: !!p.form };
        use = new Set(ALL.filter((c) => has[c]));
      }
      waterWords = p.waterWords ?? ''; lightWords = p.lightWords ?? ''; cover = p.cold?.cameThrough?.cover ?? '';
      water = p.water ?? ''; mounted = !!p.mounted; sunKind = p.sun?.kind ?? ''; sunPct = p.sun?.pct ?? '';
      if (p.medium) setMedium(fromFlat({ medStep: p.medium.step, medPct: p.medium.pct ?? null, medParts: p.medium.parts ?? null, medOther: p.medium.other ?? null, medPot: p.medium.pot ?? null, medWhy: p.medium.why ?? null } as Parameters<typeof fromFlat>[0]));
      if (memory) {
        // Round 191 (65.12): a guide from memory opened from My reports: its fields as posted, each the grower's to change.
        const inU = (c: number | undefined) => (c == null ? '' : u === 'us' ? Math.round(cToF(c) * 10) / 10 : c);
        mSetting = p.setting; mRaised = p.raised ?? ''; mSince = p.since ?? ''; mAge = p.status.ageMonths != null ? Math.round((p.status.ageMonths / 12) * 10) / 10 : '';
        ageGiven = mAge !== '';
        mFloor = inU(p.cold?.floorC); mCold = inU(p.cold?.cameThrough?.lowC);
        mDry = [...(p.dryMonths ?? [])]; mFlower = [...(p.flowered?.months ?? [])];
      }
    }).catch(() => { /* offline: the form opens empty, as before, and says nothing it does not know */ });
  });

  /* ---- the form kept as it is typed (round 189; the review hand-off's 65.3) ---- */
  // A link to record something, a reload or Back lost everything typed. The form's state is kept with the record on this device, a
  // setting record (so it is in the backup and syncs, as the record does), written a moment after typing stops and when
  // the page is left; it is brought back whole when the form opens again, and cleared when the guide is posted.
  // Round 244 (the second review's private side, 3): a guide from memory keeps its form under its own draft, and a new one
  // under the species' "new"; until that round every one from memory on a species shared one kept form, so opening
  // "change B" brought back A's words and draft, and posting it, or a "new" one, replaced A.
  const FORM_KEY = untrack(() => (subjectId ? `reportdraft-${subjectId}-${kind}` : memDraft ? `reportdraft-mem-d-${memDraft}` : `reportdraft-mem-new-${species.key}`));
  /** The one kept form per species from before round 244, read once into the form it belongs to and then cleared. */
  const LEGACY_KEY = untrack(() => (subjectId ? null : `reportdraft-mem-${species.key}`));
  const snapshot = $derived({ settingChosen, hemiChosen, use: [...use], now, water, waterWords, lightWords, winterWords, tips, plants, plantsAlive, genusOthers, stoodUnit, cover, mounted, sunKind, sunPct, mSetting, mRaised, mSince, mAge, mLost, mFloor, mCold, mDry, mFlower, mPhotoMonth, medium, words, wrong, stood, cause, causeOther, caption, photoPick, memoryDraft });
  let restoredDraft = $state(false);
  let restoredAt = $state<string | null>(null);
  /** Round 442: what the grower had put in from the log and the log now says otherwise (`since-draft.ts`), each with its way out. */
  let since = $state<Chip[]>([]);
  /** The day the draft was kept, on this device's calendar (an instant's first ten characters are Greenwich's day). */
  const restoredDay = $derived(restoredAt ? localDateOf(restoredAt) : null);
  let draftReady = false;
  let lastSaved = '';
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  const str = (v: unknown) => (typeof v === 'string' ? v : null);
  const numOrText = (v: unknown) => (typeof v === 'number' || typeof v === 'string' ? v : '');
  const months = (v: unknown) => (Array.isArray(v) ? v.filter((m): m is number => Number.isInteger(m) && m >= 1 && m <= 12) : []);
  function apply(f: Record<string, unknown>) {
    settingChosen = (str(f.settingChosen) ?? '') as Setting | '';
    if ((f.hemiChosen === 'north' || f.hemiChosen === 'south') && f.hemiChosen !== hemiKept) hemiChosen = f.hemiChosen; // a form kept before round 431 holds the kept one as if chosen
    const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is Chip => (ALL as readonly unknown[]).includes(x)) : []);
    // A form kept before round 458 had everything of the log in but what was tapped out: it comes back with what it had in.
    if (Array.isArray(f.use)) use = new Set(list(f.use));
    else if (Array.isArray(f.leaveOut)) { const outs = list(f.leaveOut), ins = list(f.optIn); use = new Set(ALL.filter((c) => (FORM_OPT_IN.has(c) ? ins.includes(c) : !outs.includes(c)))); }
    if (f.now === 'alive' || f.now === 'lost' || f.now === 'gone') now = f.now; else if (f.mAlive === false) now = 'lost';
    water = (str(f.water) ?? '') as Water | '';
    waterWords = (str(f.waterWords) ?? '').slice(0, LIMITS.short);
    lightWords = (str(f.lightWords) ?? '').slice(0, LIMITS.short);
    winterWords = (str(f.winterWords) ?? '').slice(0, LIMITS.short);
    tips = (str(f.tips) ?? '').slice(0, LIMITS.tips);
    plants = numOrText(f.plants);
    plantsAlive = numOrText(f.plantsAlive);
    genusOthers = typeof f.genusOthers === 'string' || typeof f.genusOthers === 'number' ? f.genusOthers : '';
    stoodUnit = f.stoodUnit === 'months' ? 'months' : 'years';
    cover = (str(f.cover) ?? '').slice(0, LIMITS.cover);
    mounted = f.mounted === true;
    sunKind = (str(f.sunKind) ?? '') as Sun | '';
    sunPct = numOrText(f.sunPct);
    mSetting = (str(f.mSetting) ?? '') as Setting | '';
    mRaised = (str(f.mRaised) ?? '') as Raised | '';
    mSince = str(f.mSince) ?? '';
    mAge = numOrText(f.mAge);
    ageGiven = mAge !== '';
    mLost = str(f.mLost) || mLost;
    mFloor = numOrText(f.mFloor);
    mCold = numOrText(f.mCold);
    mDry = months(f.mDry);
    mFlower = months(f.mFlower);
    mPhotoMonth = str(f.mPhotoMonth) ?? '';
    if (f.medium && typeof f.medium === 'object') setMedium({ ...fromFlat(null), ...(f.medium as Medium) });
    // A longer account kept before round 458 goes whole to the box that holds it.
    words = str(f.words) ?? '';
    wrong = (str(f.wrong) ?? '').slice(0, LIMITS.words);
    if (words.length > LIMITS.gone) { wrong = [words, wrong].filter(Boolean).join('\n').slice(0, LIMITS.words); words = ''; }
    // A form kept before round 406 had one box; a loss's was "What happened", the second box's now.
    if (!('wrong' in f) && (kind === 'loss' || f.mAlive === false)) { wrong = words; words = ''; }
    stood = numOrText(f.stood);
    cause = (str(f.cause) ?? '') as Cause | 'other' | '';
    causeOther = str(f.causeOther) ?? '';
    caption = str(f.caption) ?? '';
    photoPick = str(f.photoPick);
    if (!memDraft && str(f.memoryDraft) && /^d[a-z2-9]{10,20}$/.test(f.memoryDraft as string)) memoryDraft = f.memoryDraft as string; // a change keeps the draft it was opened for (round 244)
  }
  $effect(() => {
    if (!collection.ready || draftReady) return;
    draftReady = true;
    untrack(() => {
      let rec = collection.settingRecord(FORM_KEY);
      let f = rec?.form;
      if (!(f && typeof f === 'object') && LEGACY_KEY) {
        // The old shared form goes to the guide it was for: the one changed (its draft), or a new one when its draft is
        // no guide posted from this device; any other form opens empty and the old one stays for the form it belongs to.
        const old = collection.settingRecord(LEGACY_KEY), of = old?.form as Record<string, unknown> | null | undefined;
        const md = of && typeof of === 'object' ? str(of.memoryDraft) : null;
        if (of && typeof of === 'object' && (memDraft ? md === memDraft : !md || !collection.settingRecord(`${DRAFT_PREFIX}mem-${md}`))) {
          rec = old; f = of;
          void collection.put('setting', FORM_KEY, { form: of, at: str(old?.at) }).then(() => collection.put('setting', LEGACY_KEY, { form: null, at: null })).catch(() => { /* not moved: the form holds it, and the old one is read again next time */ });
        }
      }
      if (f && typeof f === 'object') { apply(f as Record<string, unknown>); restoredDraft = true; restoredAt = str(rec?.at); if (full) since = sinceDraft((f as { had?: unknown }).had, full).chips.filter((c) => use.has(c)); }
      lastSaved = JSON.stringify(snapshot);
    });
  });
  function saveDraft(s = JSON.stringify(snapshot)) {
    clearTimeout(saveTimer);
    if (!draftReady || s === lastSaved || step === 'posted' || PAGE_IN_DEMO) return;
    lastSaved = s;
    void collection.put('setting', FORM_KEY, { form: { ...JSON.parse(s), ...(full ? { had: factsOf(full) } : {}) }, at: new Date().toISOString() }).catch(() => { /* not kept: the form still holds it */ });
  }
  $effect(() => {
    const s = JSON.stringify(snapshot);
    if (!draftReady || s === lastSaved) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveDraft(s), 1000);
  });
  beforeNavigate(() => saveDraft());
  onMount(() => { const h = () => saveDraft(); addEventListener('pagehide', h); return () => { removeEventListener('pagehide', h); saveDraft(); }; });
  async function startAgain() {
    clearTimeout(saveTimer);
    await collection.put('setting', FORM_KEY, { form: null, at: null });
    location.reload();
  }
  /** One photograph from the device (65.4): from memory, and (round 458) for a plant or batch with none of its own. */
  async function fromDevice(e: Event) {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!f) return;
    msg = '';
    busy = true;
    try {
      const p = await processImage(f, { fullEdge: 1600 });
      if (!p) throw new Error('no photograph');
      photoData = await toBase64(new Blob([stripJpegMeta(new Uint8Array(await p.blob.arrayBuffer()))], { type: p.blob.type }));
      if (mPhotoUrl) URL.revokeObjectURL(mPhotoUrl);
      mPhotoUrl = URL.createObjectURL(p.blob);
    } catch { msg = 'That photograph could not be made ready; choose another, or post without one.'; photoData = null; } finally { busy = false; }
  }
  function dropDevicePhoto() { photoData = null; if (mPhotoUrl) URL.revokeObjectURL(mPhotoUrl); mPhotoUrl = null; }

  /* ---- the steps ---- */
  let step = $state<'form' | 'name' | 'preview' | 'posted'>('form');
  let nameDraft = $state(collection.growerName ?? '');
  let nameMsg = $state('');
  let msg = $state('');
  /** Round 458: the field the message is about; it is said there, and at the foot only where it is about none. */
  let msgAt = $state('');
  const HERE = ['m-setting', 'r-setting', 'r-stood', 'r-plants', 'r-alive', 'r-now', 'm-lost', 'r-hemi', 'r-light-words', 'r-water-words', 'r-winter-words', 'r-med', 'r-words', 'r-wrong', 'cause-other', 'r-tips', 'r-genus', 'm-photo-month', 'r-caption'];
  /** Said beside the box for how long it has stood there, not at the form's foot. */
  let stoodAsk = $state('');
  $effect(() => { void stood; void mSince; void mAge; void mLost; stoodAsk = ''; }); // asked again at the next press
  let busy = $state(false);
  let posted = $state<{ state: string; first: boolean; photo: string | null; slug: string | null; held: string | null } | null>(null);
  // Round 411: the name as chosen, before a key is made too (`growerName`); the preview said "You" and "Signed null".
  const signed = $derived(collection.growerName);
  /** An accepted grower's new name waits for the editor (round 193): the card carries the name the server holds until then. */
  let heldName = $state<string | null>(null);
  const shownName = $derived(heldName && heldName !== signed ? heldName : signed);
  /** The day the card will be dated, in UTC as every published card is, and the grower's own day where the two differ. */
  const dayPosted = $derived.by(() => { void step; return utcDay(new Date().toISOString()); });
  const dayHere = $derived.by(() => { void step; return utcDay(`${localDate()}T12:00:00Z`); });
  /** Round 189 (65.20): "this is your first" from the server's answer (no report of this key live yet); offline, from the key alone. */
  let firstAns = $state<boolean | null>(null);
  const first = $derived(firstAns ?? (!collection.grower?.key || !signed));
  $effect(() => {
    if (step !== 'preview' || firstAns != null) return;
    if (!collection.grower?.key) { firstAns = true; return; }
    void myReports().then((r) => { if (r?.status === 200 && Array.isArray(r.body.reports)) { firstAns = !r.body.reports.some((x) => x.state === 'live'); heldName = !firstAns && r.body.grower?.name ? r.body.grower.name : null; } }, () => { /* said from the key alone */ });
  });

  /** What stops the guide, as the form stands, and where it is typed. Round 442: read again as the form changes, so its words go once it is put right. */
  function problem(): { text: string; at: string } | null {
    const q = mediumProblem(medium, true);
    if (q) return { text: q.text, at: 'r-med' };
    if (memory ? !mSetting : !settingNow) return { text: `Say where it ${past ? 'grew' : 'grows'}${memory ? '.' : ': your log does not.'}`, at: memory ? 'm-setting' : 'r-setting' };
    if (!now) return { text: `Say how ${many ? 'they are' : 'it is'} now.`, at: 'r-now' };
    if (!hemisphere) return { text: 'Say which hemisphere you grow in.', at: 'r-hemi' }; // round 256: taken to it, wherever it is
    if (plantsNow != null && !(Number.isInteger(plantsNow) && plantsNow >= 1 && plantsNow <= LIMITS.plants)) return { text: 'How many plants is a whole number from 1, or leave it empty.', at: 'r-plants' };
    if (aliveAsked && aliveNow != null) {
      // Two answers that cannot both stand: the writer says which, and neither is changed for them.
      const no = !Number.isInteger(aliveNow) || aliveNow < 0 ? 'How many are alive is a whole number from 0, or leave it empty.'
        : aliveNow > plantsNow! ? `That is more alive than the ${plantsNow!.toLocaleString('en-GB')} plants you give.`
        : now === 'lost' && aliveNow > 0 ? `You chose "They died", and give ${aliveNow.toLocaleString('en-GB')} alive. If some are alive, choose "Still growing"; if none are, make this 0.`
        : now === 'alive' && aliveNow === 0 ? 'You chose "Still growing", and give none alive. If all of them died, choose "They died".' : '';
      if (no) return { text: no, at: 'r-alive' };
    }
    if (mPhotoUrl && photoData && !/^\d{4}-\d{2}$/.test(mPhotoMonth)) return { text: 'Give the month the photograph was taken.', at: 'm-photo-month' };
    if (nothingUp) return { text: 'Nothing in this batch is logged as up yet. Log its germination first, or, if none came up, choose "They died" above.', at: '' };
    const c = checkReport(report);
    if (!c.ok) return { text: `This cannot be posted as it stands: ${c.why}.`, at: AT[c.field] ?? '' };
    // Words in any one box are enough; what the log fills is not (`saysSomething`, the server's rule too).
    return saysSomething(report) ? null : { text: SAY_ONE, at: 'r-words' };
  }
  let stopped = $state(false);
  $effect(() => { if (stopped && !problem()) { stopped = false; msg = msgAt = ''; } });
  async function toPreview() {
    msg = msgAt = stoodAsk = '';
    const no = problem();
    stopped = !!no;
    if (no) { msg = no.text; msgAt = no.at; return goTo(no.at); }
    // The years in the place against the years held (the reviewer's reply 106, 4): asked beside the box, neither changed.
    stoodAsk = stoodQuestion({ stoodMonths: report.stoodMonths, since: memory ? mSince : full?.since, heldMonths: memory && numberOf(mAge) != null ? Math.round(numberOf(mAge)! * 12) : null, until: lostDay ?? (now === 'gone' ? plant?.deaccOn : null) ?? today, batch: batch ? (full?.raised === 'seed' || full?.raised === 'spore' ? 'sown' : 'started') : null, seasons: report.setting === 'seasons' }) ?? '';
    if (stoodAsk) return goTo('r-stood');
    // Kept with the name for the next guide; the step does not wait for the write (the form holds it meanwhile).
    if (hemiChosen && hemiChosen !== collection.growerHemisphere) void collection.setGrower({ hemisphere: hemiChosen });
    // Round 187: the zone or class stated is kept with the name, for the next guide.
    const g = collection.growerClimate;
    if ((g.usda ?? '') !== zoneUsda || (g.koppen ?? '') !== zoneKoppen) await collection.setGrower({ usda: zoneUsda || null, koppen: zoneKoppen || null });
    if (photoPick && !photoData) {
      busy = true;
      try {
        // The stored pixels themselves (round 172: never a fetch of an object URL, which the content policy forbids).
        const blob = await collection.photoBlob(photoPick);
        // Drawn again on this device: nothing of the file's metadata, where it was taken included, goes with it; and any
        // block the browser's own encoder writes is taken out, as the server refuses one (round 172; Safari's, thought to).
        const p = blob ? await processImage(blob, { fullEdge: 1600 }) : null;
        if (!p) throw new Error('no photograph');
        photoData = await toBase64(new Blob([stripJpegMeta(new Uint8Array(await p.blob.arrayBuffer()))], { type: p.blob.type }));
      } catch { msg = 'The photograph could not be made ready; post without it, or try again.'; busy = false; return; }
      busy = false;
    }
    step = signed ? 'preview' : 'name';
  }
  async function chooseName(e: SubmitEvent) {
    e.preventDefault();
    nameMsg = nameProblem(nameDraft) ?? '';
    if (nameMsg) return;
    // Round 173 (64.5): the name is kept on the device; the key is made when the guide is posted, and nothing is sent before.
    await collection.setGrower({ name: cleanName(nameDraft) });
    step = 'preview';
  }
  const toBase64 = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] ?? ''); r.onerror = () => rej(r.error); r.readAsDataURL(b); });

  async function post() {
    msg = msgAt = '';
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { msg = 'Posting needs a connection. The guide is kept here as it is; nothing is posted later by itself.'; return; }
    busy = true;
    let d: string | null = null, sent = false;
    try {
      const open = await postingOpen();
      if (!open.open) { msg = open.words ?? 'Guides are not being taken yet.'; return; }
      // Round 244 (the second review's private side, 5): a device that syncs and holds no grower's key asks its vault
      // first, so a key another device made is used, not a second made beside it: two keys were two growers, their counts
      // split, and one key's reports could no longer be changed once sync kept the other. Not reached, the key is made
      // here as before. (Here, not in the growers' client: the desk's link on /about/how loads that.)
      if (!collection.grower?.key) {
        try { if (sync?.configured) await sync.run(); } catch { /* sync not reached: the key is made here */ }
      }
      const k = await growerKeys(true);
      d = subjectId ? (draft !== memoryDraft ? draft : await draftFor(k!.key, subjectId, kindNow)) : memoryDraft;
      sent = true;
      let r: Awaited<ReturnType<typeof sendReport>> | null = await sendReport({ ...report, draft: d }, signed, photoData, photoKeep && !photoData).catch(() => null);
      // Round 244 (the second review's private side, 7): no answer, or the server's own failure, does not say the guide
      // was not posted: it may have been written before the failure. The grower's guides are read: found under this
      // draft, it was posted; not found, or not read, it is said as not known, never as not posted.
      if (!r || r.status >= 500) {
        const m = (await myReports().catch(() => null))?.body.reports?.find((x) => x.draft === d && x.state !== 'withdrawn' && x.report);
        if (!m) { msg = r ? `The server answered ${r.status}; whether the guide was posted is not known. It is under My guides if it was; posting again replaces it, never adds a second.` : 'No answer from the server; whether the guide was posted is not known. It is under My guides if it was; posting again replaces it, never adds a second.'; return; }
        r = { status: 200, body: { ok: true, rid: m.rid, state: m.state, photo: m.photo, first: false, held: null } };
      }
      if (r.status !== 200 || !r.body.ok) { msg = r.body.error ?? `Not posted: the server answered ${r.status}.`; return; }
      // The draft and the guide's address kept with the plant, so a later change replaces this guide and its page says its state.
      if (subjectId) await collection.put('setting', `${DRAFT_PREFIX}${subjectId}`, { draft: d, rid: r.body.rid, reportKind: kindNow });
      // Round 191 (65.12): a guide from memory is kept with the collection by its draft, so My guides can change it on any device.
      else await collection.put('setting', `${DRAFT_PREFIX}mem-${d}`, { draft: d, rid: r.body.rid, reportKind: kindNow, species: { key: species.key, name: species.name, slug: species.slug ?? null } });
      // The form's kept draft is done with (round 189).
      clearTimeout(saveTimer);
      await collection.put('setting', FORM_KEY, { form: null, at: null });
      const had = collection.settingRecord(POSTED)?.keys;
      const keys = Array.isArray(had) ? (had as string[]) : [];
      if (!keys.includes(species.key)) await collection.put('setting', POSTED, { keys: [...keys, species.key] });
      // Round 424: the state the writer is told on the next screen, so the pages' line of news does not tell it again.
      if (r.body.rid) await collection.put('setting', SEEN, seenAs(collection.settingRecord(SEEN), r.body.rid, r.body.state ?? 'waiting', species.name));
      // What was set here is written to the plant (GROWERS 38).
      if (plant && isSet(medium)) await collection.put('accession', plant.id, toFlat(medium));
      posted = { state: r.body.state ?? 'waiting', first: !!r.body.first, photo: r.body.photo ?? null, slug: species.slug ?? null, held: r.body.held ?? null };
      step = 'posted';
    } catch {
      msg = sent ? 'The guide may have been posted: see My guides. Posting again replaces it, never adds a second.' : 'Posting needs a connection. The guide is kept here as it is; nothing is posted later by itself.';
    } finally {
      busy = false;
    }
  }
  function saveCopy() {
    const a = document.createElement('a');
    const { draft: _, ...copy } = report;
    a.href = URL.createObjectURL(new Blob([JSON.stringify(copy, null, 1)], { type: 'application/json' }));
    a.download = `growers-guide-${species.name.replace(/\s+/g, '-').toLowerCase()}-${today}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const asCard = $derived({ id: collection.grower?.key ? 'you' : 'you', name: shownName ?? 'You', reports: 1, recognised: null });
  /** The preview's setting (the preview opens only once both are chosen). */
  const settingLine = $derived(`${settingWords(report.setting)}, ${hemisphere}ern hemisphere`);
  /** Round 256 (the UX hand-off's 93.7): the form's foot as sentences; while something is still to choose it says so. */
  const footLine = $derived.by(() => {
    const todo = [(memory ? mSetting : settingNow) ? '' : 'where it grows', now ? '' : `how ${many ? 'they are' : 'it is'} now`, hemisphere ? '' : 'your hemisphere'].filter(Boolean);
    const said = todo.length ? `Still to choose: ${todo.join(', ')}.` : `${settingLine[0].toUpperCase()}${settingLine.slice(1)}, ${basisChip(report).toLowerCase().replace('their', 'your')}.`;
    return said;
  });
</script>

{#snippet licence()}<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="license noopener">CC BY 4.0</a>{/snippet}

<!-- Round 458: what stops the Preview, at the field it is about. -->
{#snippet said(at: string)}{#if msg && msgAt === at}<p class="bad here small" role="alert" id="r-msg">{msg}</p>{/if}{/snippet}

<!-- What the log says to a question, and "Use this": nothing of it goes in unasked for. -->
{#snippet logs(at: LogChip['at'])}
  {#each offers(at) as c (c.id)}
    {@const on = c.ks.every((k) => use.has(k))}
    <p class="fromlog small" class:in={on}><span>{c.text}</span><button type="button" class="btn sm" data-chip={c.id} aria-pressed={on} onclick={() => takeAll(c.ks, !on)}>{on ? 'Take it out' : 'Use this'}<span class="sr">: {c.label}</span></button></p>
  {/each}
{/snippet}

{#snippet left(n: number, id: string)}<p class="faint small left" id="{id}-left" aria-live="polite">{n <= 60 ? `${n} character${n === 1 ? '' : 's'} left` : ''}</p>{/snippet}

{#snippet myNotes()}
  <aside class="notes" id="r-notes" aria-labelledby="r-notes-h">
    <p class="ask" id="r-notes-h">Your notes</p>
    <p class="faint small">Only you see these. They are never posted; what you copy from them into a box is.</p>
    <ul class="small">{#each notes as x, i (i)}<li>{#if x.d}<b>{x.d}</b>{' '}{/if}{x.text}</li>{/each}</ul>
  </aside>
{/snippet}

{#if step === 'form'}
  <div class="beside">
  <!-- A field the browser itself refuses (a number past its limit) inside a closed row could not take the focus, and
       the press did nothing: the row opens first (round 406). -->
  <form class="rform" id="report-form" oninvalidcapture={refused} onsubmit={(e) => { e.preventDefault(); void toPreview(); }}>
    {#if restoredDraft}<p class="small kept" id="r-draft-back">Your draft{restoredDay ? ` from ${restoredDay}` : ''} is back, as you left it. <button class="linkish" type="button" id="r-start-again" onclick={startAgain}>Start again</button></p>{/if}
    {#if since.length}
      <div class="small kept" id="r-draft-since">
        <p>Your log has changed since. What you put in from it now says this; tap one to take it out:</p>
        <div class="chips">{#each chips.filter((c) => c.held && since.includes(c.k)) as c (c.k)}{@const off = !use.has(c.k)}<button type="button" class="rchip" class:out={off} aria-pressed={!off} data-since={c.k} onclick={() => toggle(c.k)}>{cap(c.label)} <span aria-hidden="true">{off ? '+' : '×'}</span><span class="sr">{off ? ', left out: tap to put it back' : ': tap to take it out'}</span></button>{/each}</div>
      </div>
    {/if}
    {#if was}<p class="small" id="r-changing">You are changing the guide posted on {utcDay(was.posted)}. Posting replaces it at the same address.</p>{/if}
    <p class="small muted" id="r-needed">Your own experience with {batch ? 'these plants' : 'this plant'}, in your own words. Needed: where it grows, how it is now, your hemisphere, and a few words in any one box. The rest is up to you.{#if !memory}{' '}Where your {batch ? "batch's" : "plant's"} log can answer, it says so; nothing goes in from it until you press "Use this".{/if}</p>
    {#if notes.length}<p><button class="btn" type="button" id="r-notes-open" aria-expanded={notesOpen} aria-controls={notesOpen ? 'r-notes' : undefined} onclick={() => (notesOpen = !notesOpen)}>{notesOpen ? 'Hide my notes' : 'Show my notes here'}</button></p>{/if}
    {#if notesOpen && !wide}{@render myNotes()}{/if}

    <div class="memgrid">
      {#if memory}
        <label class="field qf"><span>Where {do_} {it} grow?</span><select id="m-setting" bind:value={mSetting}><option value="" disabled>Choose…</option>{#each SETTINGS as s (s.k)}<option value={s.k}>{cap(settingWords(s.k))}</option>{/each}</select></label>
      {:else}
        <label class="field qf"><span>Where {do_} {it} grow? {#if settingRead}<span class="faint">(from {plant ? "the plant's" : "the batch's"} space; change it if it is wrong)</span>{/if}</span>
          <select id="r-setting" bind:value={settingChosen}>{#if settingRead}<option value="">{cap(settingWords(settingRead))}</option>{:else}<option value="" disabled>Choose…</option>{/if}{#each SETTINGS.filter((s) => s.k !== settingRead) as s (s.k)}<option value={s.k}>{cap(settingWords(s.k))}</option>{/each}</select></label>
      {/if}
      <div class="field qf"><label class="lbl" for="r-stood">For how long? <span class="faint">(optional)</span></label><span class="howlong"><input id="r-stood" type="number" inputmode="decimal" min="0" max={stoodUnit === 'years' ? 100 : 1200} step="any" bind:value={stood} aria-describedby={stoodAsk ? 'r-stood-ask' : undefined} /><select id="r-stood-unit" aria-label="Years or months" bind:value={stoodUnit}><option value="years">years</option><option value="months">months</option></select></span></div>
      <label class="field qf"><span>How many plants? <span class="faint">(optional)</span></span><input id="r-plants" type="number" inputmode="numeric" bind:value={plants} disabled={use.has('count') && !!report.count} /></label>
    </div>
    {@render said('m-setting')}{@render said('r-setting')}{@render said('r-stood')}{@render said('r-plants')}
    {#if stoodAsk}<p class="bad small stoodask" role="alert" id="r-stood-ask">{stoodAsk}</p>{/if}
    {@render logs('count')}

    <fieldset class="now" id="r-now"><legend class="ask">How {many ? 'are they' : 'is it'} now?</legend>
      <label><input type="radio" name="now" value="alive" id="r-now-alive" bind:group={now} /> Still growing</label>
      <label><input type="radio" name="now" value="lost" id="r-now-lost" bind:group={now} /> {many ? 'They' : 'It'} died</label>
      <label><input type="radio" name="now" value="gone" id="r-now-gone" bind:group={now} /> I no longer have {many ? 'them' : 'it'}</label>
    </fieldset>
    {@render said('r-now')}
    {#if nowHeld}<p class="fromlog small" class:in={nowUsed} id="r-now-log"><span>{nowHeld.text}</span><button type="button" class="btn sm" data-chip="now" aria-pressed={nowUsed} onclick={useNow}>{nowUsed ? 'Take it out' : 'Use this'}<span class="sr">: how it is now</span></button></p>{/if}
    {#if aliveAsked}<label class="field qf short"><span>How many are alive now? <span class="faint">(optional)</span></span><input id="r-alive" type="number" inputmode="numeric" bind:value={plantsAlive} /></label>{@render said('r-alive')}{/if}
    {#if now === 'lost'}<label class="field qf short"><span>The month {many ? 'they' : 'it'} died <span class="faint">(optional)</span></span><input id="m-lost" type="month" max={today.slice(0, 7)} bind:value={mLost} /></label>{@render said('m-lost')}{/if}
    {#if nothingUp}<p class="small" id="r-nothing-up">Nothing in this batch is logged as up yet, so there are no plants to speak of. <a href="/propagation/{encodeURIComponent(batch!.id)}">Log its germination</a>, or, if none came up, choose "They died".</p>{/if}

    <!-- Round 189 (65.23): the hemisphere stays a choice, kept with the name you sign with; a wrong tap can be undone. -->
    <div class="memgrid">
      <fieldset class="hemi" id="r-hemi"><legend class="ask">Which hemisphere?</legend><label><input type="radio" name="hemi" value="north" checked={hemisphere === 'north'} onchange={() => (hemiChosen = 'north')} /> Northern</label> <label><input type="radio" name="hemi" value="south" checked={hemisphere === 'south'} onchange={() => (hemiChosen = 'south')} /> Southern</label>{#if hemiFrom}<span class="faint small" id="r-hemi-from">{hemiFrom}</span>{/if}</fieldset>
      {#if zoned}<label class="field qf"><span>Your zone <span class="faint">(USDA, optional)</span></span><select id="r-usda" bind:value={() => zoneUsda, (v) => (usdaChosen = v)}><option value="">Not said</option>{#each USDA as z (z)}<option value={z}>{z}</option>{/each}</select></label>{/if}
    </div>
    {@render said('r-hemi')}

    <!-- Design's reply 41: the open question early, since the card opens with it; and what they do as one block. -->
    <div class="q">
      <label class="field words"><span>{past ? 'How did it go?' : 'How has it gone?'} <span class="faint">Two or three sentences</span></span><textarea id="r-words" rows="2" maxlength={LIMITS.gone} bind:value={words} use:grow={words} aria-describedby="r-words-left"></textarea></label>{@render left(LIMITS.gone - words.length, 'r-words')}{@render said('r-words')}
    </div>

    <div class="block" role="group" aria-labelledby="r-how-h">
      <p class="ask" id="r-how-h">How you {past ? 'grew' : 'grow'} {batch ? 'them' : 'it'} <span class="faint">Leave any of these empty.</span></p>
      <div class="q">
        <label class="field words"><span>What light {do_} {it} get?</span><textarea id="r-light-words" rows="1" maxlength={LIMITS.short} bind:value={lightWords} use:grow={lightWords} aria-describedby="r-light-words-eg r-light-words-left"></textarea></label>
        <p class="faint small eg" id="r-light-words-eg">For example: south window, sun until noon.</p>{@render left(LIMITS.short - lightWords.length, 'r-light-words')}{@render said('r-light-words')}
        {@render logs('light')}
      </div>
      <div class="q">
        <label class="field words"><span>When {past ? 'did' : 'do'} you water, in summer and in winter?</span><textarea id="r-water-words" rows="1" maxlength={LIMITS.short} bind:value={waterWords} use:grow={waterWords} aria-describedby="r-water-words-eg r-water-words-left"></textarea></label>
        <p class="faint small eg" id="r-water-words-eg">For example: when the pot feels light, about every 10 days; none from November.</p>{@render left(LIMITS.short - waterWords.length, 'r-water-words')}{@render said('r-water-words')}
        {@render logs('water')}
        {#if full && use.has('dryMonths') && use.has('watered') && /watered/.test(dryWords(full) ?? '')}<p class="faint small" id="r-dry-both">Your log says both, so the guide does: {dryWords(full)}.</p>{/if}
      </div>
      <div class="q">
        <label class="field words"><span>How {do_} {it} spend the winter?</span><textarea id="r-winter-words" rows="1" maxlength={LIMITS.short} bind:value={winterWords} use:grow={winterWords} aria-describedby="r-winter-words-eg r-winter-words-left"></textarea></label>
        <p class="faint small eg" id="r-winter-words-eg">How cold, and how dry.</p>{@render left(LIMITS.short - winterWords.length, 'r-winter-words')}{@render said('r-winter-words')}
        {@render logs('winter')}
      </div>
    </div>

    <details class="figures" id="r-mix" bind:open={mix}>
      <summary>Mix and pot{#if mixSaid}: <span class="more">{mixSaid}</span>{:else}{' '}<span class="more">(optional)</span>{/if}</summary>
      <div class="figin">
        {#if mediumHeld && !mounted}{@const on = mediumLine(medium) === mediumLine(mediumHeld)}<p class="fromlog small" class:in={on}><span>Your log says: {mediumLine(mediumHeld)}.</span><button type="button" class="btn sm" data-chip="medium" aria-pressed={on} onclick={() => setMedium(on ? fromFlat(null) : mediumHeld!)}>{on ? 'Take it out' : 'Use this'}<span class="sr">: the mix and pot</span></button></p>{/if}
        <label class="check" id="r-mounted-l"><input id="r-mounted" type="checkbox" bind:checked={mounted} /> Mounted, or grown with no medium</label>
        {#if !mounted}{#key mixKey}<MediumFields bind:value={medium} id="r-med" potLabel="Pot" />{/key}{/if}
        {@render said('r-med')}
        {#if plant}<p class="faint small">What you set here is kept on the plant too, once the guide is posted.</p>{/if}
      </div>
    </details>

    <div class="q">
      <label class="field words"><span>What went wrong along the way?</span><textarea id="r-wrong" rows="2" maxlength={LIMITS.words} bind:value={wrong} use:grow={wrong} aria-describedby="r-wrong-left"></textarea></label>{@render left(LIMITS.words - wrong.length, 'r-wrong')}{@render said('r-wrong')}
      {#if now === 'lost'}
        {#if causeHeld || noteHeld}<p class="fromlog small" class:in={diedUsed} id="r-words-note"><span>Your log says {it} died{causeHeld ? ` of ${CAUSES.find((c) => c.k === causeHeld)!.label.toLowerCase()}` : ''}.{noteHeld ? ` “${noteHeld}”` : ''}</span>{#if !diedUsed}<button type="button" class="btn sm" data-chip="died" onclick={useDied}>Use this<span class="sr">: what your log says of its death</span></button>{:else}<span class="faint">In the guide, above.</span>{/if}</p>{/if}
        <div class="sechead"><span class="eyebrow" id="r-cause-l">What you think killed {batch ? 'them' : 'it'}</span><span class="faint small">optional</span></div>
        <div class="chips" role="group" aria-labelledby="r-cause-l">
          {#each CAUSES as c (c.k)}<button type="button" class="rchip pick" class:on={cause === c.k} aria-pressed={cause === c.k} onclick={() => (cause = cause === c.k ? '' : c.k)}>{c.label}</button>{/each}
          <button type="button" class="rchip pick" class:on={cause === 'other'} aria-pressed={cause === 'other'} onclick={() => (cause = cause === 'other' ? '' : 'other')}>Other…</button>
        </div>
        {#if cause === 'other'}<label class="field"><span>In a word or two</span><input id="cause-other" type="text" maxlength="40" bind:value={causeOther} /></label>{@render said('cause-other')}{/if}
      {/if}
    </div>
    <div class="q">
      <label class="field words"><span>{now === 'lost' ? ASK_LOSS : 'Your tips for someone starting out'}</span><textarea id="r-tips" rows="2" maxlength={LIMITS.tips} bind:value={tips} use:grow={tips} aria-describedby="r-tips-left"></textarea></label>{@render left(LIMITS.tips - tips.length, 'r-tips')}{@render said('r-tips')}
    </div>
    <!-- Round 436 (an outside review): "Never posted: your town" is true of the record's fields, not of what is typed. -->
    <p class="small" id="r-open">Readers see everything you type here, including any place you name.</p>

    <div class="q" id="r-photo">
      <div class="sechead"><span class="ask">A photograph you took</span><span class="faint small">optional</span></div>
      {#if was?.photo}
        <div class="chips" role="group" aria-label="The photograph posted with it" id="r-photo-was">
          <button type="button" class="rchip pick" class:on={photoKeep && !photoPick} aria-pressed={photoKeep && !photoPick} onclick={() => { photoKeep = true; photoPick = null; dropDevicePhoto(); }}>Keep the one posted</button>
          <button type="button" class="rchip pick" class:on={!photoKeep && !photoPick} aria-pressed={!photoKeep && !photoPick} onclick={() => { photoKeep = false; photoPick = null; photoData = null; }}>Remove it</button>
          <span class="faint small">or choose another below</span>
        </div>
      {/if}
      {#if photoChoices.length}
        <div class="photos">
          {#each photoChoices as p (p.id)}
            <button type="button" class="pchoice" class:on={photoPick === p.id} aria-pressed={photoPick === p.id} onclick={() => { photoPick = photoPick === p.id ? null : p.id; photoData = null; if (photoPick) photoKeep = false; }}>{#if thumbs[p.id]}{@const objectUrl = thumbs[p.id]}<img src={objectUrl} alt="" />{/if}<span>{p.label}</span><span class="sr"> photograph, {p.d}</span></button>
          {/each}
          <p class="faint small">From this {batch ? "batch's" : "plant's"} photographs. Where it was taken is removed.</p>
        </div>
      {:else}
        <!-- Round 458: a plant with no photograph of its own had no way to give one. -->
        {#if mPhotoUrl}
          {@const objectUrl = mPhotoUrl}
          <div class="photos"><img class="mphoto" src={objectUrl} alt="The photograph chosen" /><button class="btn" type="button" id="m-photo-drop" onclick={dropDevicePhoto}>Remove it</button></div>
          <label class="field short"><span>The month it was taken</span><input id="m-photo-month" type="month" max={today.slice(0, 7)} bind:value={mPhotoMonth} /></label>{@render said('m-photo-month')}
        {:else}
          <label class="field"><span class="sr">Choose a photograph</span><input id="m-photo" type="file" accept="image/*" onchange={fromDevice} /></label>
        {/if}
        <p class="faint small">Made again on this device: where it was taken and the rest of the file's details are removed.</p>
      {/if}
      {#if photoPick || photoKeep || mPhotoUrl}<label class="field"><span>Caption <span class="faint">(optional)</span></span><input id="r-caption" type="text" maxlength="80" bind:value={caption} /></label>{@render said('r-caption')}{/if}
    </div>

    <details class="figures" id="r-figures" bind:open={figures}>
      <summary>More <span class="more">(optional): how {batch ? 'they were' : 'it was'} raised, when you got {batch ? 'them' : 'it'}, {noFlowers ? '' : 'flowering, '}the kind of water, sun, your climate</span></summary>
      <div class="figin">
        {#if !memory}
          {@render logs('more')}
          {#if chips.some((c) => !c.held && c.add)}
            <p class="faint small" id="r-not-logged">Not in your log yet: {#each chips.filter((c) => !c.held && c.add) as c, i (c.k)}{i ? ', ' : ''}<a href={c.add} data-chip={c.k} onclick={() => saveDraft()}>{c.label}</a>{/each}. Each opens where to log it; this guide is kept as you left it.</p>
          {/if}
        {:else}
          <div class="memgrid">
            <label class="field"><span>How it was raised</span><select id="m-raised" bind:value={mRaised}><option value="">Not said</option>{#each RAISED as r (r.k)}<option value={r.k}>{cap(r.label)}</option>{/each}</select></label>
            <label class="field"><span>When you got it</span><input id="m-since" type="month" bind:value={mSince} /></label>
            {#if ageGiven}<label class="field"><span>How long held, in years <span class="faint">(as you gave it before)</span></span><input id="m-age" type="number" inputmode="decimal" min="0" max="100" step="any" bind:value={mAge} /></label>{/if}
            {#if mFloor !== '' && mFloor != null}<label class="field"><span>Its winter minimum, in {tempUnit(u)} <span class="faint">(as you gave it before)</span></span><input id="m-floor" type="number" step="0.5" min={u === 'us' ? -58 : -50} max={u === 'us' ? 122 : 50} bind:value={mFloor} /></label>{/if}
            <label class="field"><span>The coldest night it came through, in {tempUnit(u)}</span><input id="m-cold" type="number" step="0.5" min={u === 'us' ? -76 : -60} max={u === 'us' ? 122 : 50} bind:value={mCold} /></label>
          </div>
          {#if !noFlowers}<fieldset class="months field" id="m-flower"><legend class="lbl">Months it flowered</legend><div class="mgrid">{#each MON as mo, i (mo)}<button type="button" class="mchip" aria-pressed={mFlower.includes(i + 1)} onclick={() => (mFlower = toggleMonth(mFlower, i + 1))}>{mo}</button>{/each}</div></fieldset>{/if}
          {#if mDry.length}<fieldset class="months field" id="m-dry"><legend class="lbl">Months kept dry <span class="faint">(as you gave them before)</span></legend><div class="mgrid">{#each MON as mo, i (mo)}<button type="button" class="mchip" aria-pressed={mDry.includes(i + 1)} onclick={() => (mDry = toggleMonth(mDry, i + 1))}>{mo}</button>{/each}</div></fieldset>{/if}
        {/if}
        {#if report.cold?.cameThrough}<label class="field"><span>What covered {batch ? 'them' : 'it'} on the coldest night?</span><input id="r-cover" type="text" maxlength={LIMITS.cover} bind:value={cover} /></label>{/if}
        <!-- Round 187 (65.10, 65.2): what the grower states, each optional and said on the card as theirs. -->
        <div class="memgrid">
          <label class="field"><span>The kind of water</span><select id="r-water" bind:value={water}><option value="">Not said</option>{#each WATERS as w (w.k)}<option value={w.k}>{cap(w.label)}</option>{/each}</select></label>
          {#if SUN_SETTINGS.has(report.setting)}
            <label class="field"><span>{report.setting === 'seasons' ? 'Sun, in summer' : 'Sun'}</span><select id="r-sun" bind:value={sunKind}><option value="">Not said</option>{#each SUNS as s (s.k)}<option value={s.k}>{cap(s.label)}</option>{/each}</select></label>
            {#if sunKind === 'shade'}<label class="field"><span>Shade cloth, %</span><input id="r-sun-pct" type="number" min="1" max="99" step="1" bind:value={sunPct} /></label>{/if}
          {/if}
          <label class="field"><span>Your climate <span class="faint">(Köppen)</span></span><select id="r-koppen" bind:value={() => zoneKoppen, (v) => (koppenChosen = v)}><option value="">Not said</option>{#each KOPPEN as [k, w] (k)}<option value={k}>{k}, {w}</option>{/each}</select></label>
        </div>
        <p class="faint small" id="r-zone-hint">Your hemisphere, and a zone or climate you choose, are shown on the guide and kept with the name you sign with. Your town and its coordinates are not shown: they stay on this device.</p>
      </div>
    </details>

    {#if now !== 'lost'}<div class="q">
      <label class="field qf short"><span>Do you grow other species of <i>{genusOf(species.name)}</i> the same way? How many?</span><input id="r-genus" type="number" inputmode="numeric" min="0" max="2000" step="1" bind:value={genusOthers} aria-describedby="r-genus-eg" /></label>
      <p class="faint small eg" id="r-genus-eg">Leave it empty if you grow none. With a number, the guide is on the genus's page too, marked as written about this species.</p>{@render said('r-genus')}
    </div>{/if}

    <p class="foot small">{#if signed}Signed <b>{signed}</b>.{' '}{/if}{footLine} Open to reuse with credit ({@render licence()}).{#if signed} <button class="linkish" type="button" onclick={() => { nameDraft = signed ?? ''; step = 'name'; }}>Change</button>{/if}</p>
    {#if msg && !HERE.includes(msgAt)}<p class="bad small" role="alert" id="r-msg">{msg}</p>{/if}
    <button class="btn pri wide" type="submit" id="r-preview" disabled={busy}>Preview</button>
    <p class="faint small" id="r-nothing-yet">{signed ? 'Nothing is posted until you press Post on the next screen.' : 'You choose a name next. Nothing is posted until you press Post on the screen after it.'}</p>
  </form>
  {#if wide}
    <!-- The guide as it fills, in a column of its own, so nothing in the form moves; an empty box is simply not in it. -->
    <div class="side" id="r-side">
      {#if notesOpen}{@render myNotes()}{/if}
      <section aria-labelledby="r-sofar-h"><p class="eyebrow" id="r-sofar-h">Your guide so far</p>
        <ReportCard report={soFar} grower={asCard} posted={new Date().toISOString()} rid="so-far" temp={t} link={false} writing photo={photoSrc} /></section>
    </div>
  {/if}
  </div>
{:else if step === 'name'}
  <form class="rform sheet" id="first-sheet" onsubmit={chooseName}>
    <h2 class="sheeth">Choose the name you sign with</h2>
    <label class="field"><span>Your name, as readers will see it</span><input id="g-name" type="text" minlength="2" maxlength="40" autocomplete="nickname" bind:value={nameDraft} /></label>
    <p class="small" id="g-nickname">A nickname will do.</p>
    {#if nameMsg}<p class="bad small" role="alert">{nameMsg}</p>{/if}
    <p class="small">A key made on this device signs what you post. It is kept with your collection: it is in your backup, and it syncs. If you lose your collection and have no backup, your guides stay and you can no longer change them.</p>
    <p class="faint small">No email, no password, nothing else is asked.</p>
    <div class="actions"><button class="btn" type="button" onclick={() => (step = 'form')}>Back</button><button class="btn pri" type="submit" id="g-name-go">Go on to the preview</button></div>
  </form>
{:else if step === 'preview'}
  <div class="rform" id="report-preview">
    <p class="small"><button class="linkish" type="button" onclick={() => (step = 'form')}>‹ Back to the guide</button></p>
    <h2 class="sheeth">This is the whole guide</h2>
    <p class="muted">It will read like this on the species page.</p>
    <ReportCard {report} grower={asCard} posted={new Date().toISOString()} rid="draft" temp={t} link={false} photo={photoData ? `data:image/jpeg;base64,${photoData}` : null} />
    <div class="sechead"><span class="eyebrow">Everything that is posted</span></div>
    <ul class="small" id="posted-list">
      <li>The lines above{BOXES.some((k) => report[k]) ? ', your words' : ''}{report.photo ? ' and one photograph' : ''}</li>
      <li><b>{settingLine}</b>{report.climate ? `, ${[report.climate.koppen, report.climate.usda ? `zone ${report.climate.usda}` : ''].filter(Boolean).join(', ')}` : ''}</li>
      <li id="r-signed">Signed <b>{shownName}</b> <button class="linkish" type="button" id="r-name-change" onclick={() => { nameDraft = signed ?? ''; step = 'name'; }}>Change the name</button>{#if heldName && heldName !== signed}<span class="faint" id="r-name-waits">{` Your new name, ${signed}, shows once the editor has read it.`}</span>{/if}</li>
      <li id="r-dated">Dated <b>{dayPosted}</b><span class="faint">{dayHere === dayPosted ? ', the day in UTC, as every guide is' : `, the day in UTC, as every guide is; where you are it is ${dayHere}`}</span></li>
      <li id="r-licence">Open to reuse with credit ({@render licence()})</li>
    </ul>
    <div class="sechead"><span class="eyebrow">These private fields are left out</span></div>
    <p class="small" id="never-list">{cap(NEVER.join(', '))}.</p>
    <p class="small">By posting you say this is your own experience with your own plant, and that anyone may reuse it with credit. <a href="/about/posting" target="_blank" rel="noopener" id="r-terms">The posting terms</a> <span class="faint">(open in a new tab; this preview stays)</span></p>
    {#if msg}<p class="bad small" role="alert" id="r-msg">{msg}</p>{/if}
    {#if PAGE_IN_DEMO}<p class="small" id="r-example">{EXAMPLE_NO_POST}</p>
    {:else}<button class="btn pri wide" type="button" id="r-post" disabled={busy} onclick={post}>Post the guide</button>{/if}
    <button class="btn wide" type="button" onclick={saveCopy}>Save a copy instead</button>
    {#if first}<p class="faint small">This is your first, so the editor reads it before it appears. One person reads first guides, by hand, and there is no set time. You can change or withdraw it from this device at any time.</p>{/if}
  </div>
{:else}
  <div class="rform" id="report-posted">
    <p class="postedbox" role="status"><b>Posted.</b> {posted?.state === 'live' ? 'It is on the species page.' : 'It is with the editor.'}</p>
    <h2 class="sheeth">What happens now</h2>
    <ol class="next small">
      {#if posted?.state === 'live'}
        <li><span class="eyebrow">Now</span>It is on the species page for everyone.{posted.photo === 'waiting' ? ' Its photograph shows once the editor has looked at it.' : ''}</li>
      {:else}
        <li><span class="eyebrow">Now</span>{posted?.held ? `It waits for the editor because its words hold ${posted.held}. ` : ''}You can see it on the species page. Nobody else can yet.</li>
        <li><span class="eyebrow">Once it is read</span>{#if memory}It appears for everyone, and <a href="/growers/mine">My guides</a> says so.{:else}It appears for everyone. This {batch ? "batch's" : "plant's"} page will say so.{/if}</li>
        <li><span class="eyebrow">After your first</span>Your later guides appear at once. A photograph waits for the editor, until the editor trusts your photographs.</li>
      {/if}
    </ol>
    {#if posted?.slug}<a class="btn pri wide" href="/species/{posted.slug}#s-growers">See it on the species page</a>{/if}
    <a class="btn wide" href={back.href}>{back.label}</a>
    {#if !memory}<p class="faint small">Change or withdraw it from this {batch ? "batch's" : "plant's"} page. Your grower's key is kept with your collection: it is in your backup and it syncs.</p>{/if}
  </div>
{/if}

<style>
  .rform { display: grid; gap: 16px; max-width: 34rem; }
  /* The form's own gaps set its fields apart: the field's margin on top of them left a line's height empty under each box. */
  .rform :global(.field) { margin: 0; }
  .figin :global(#r-med .field) { margin: 10px 0 0; } /* the medium's own fields have no gap of the form's */
  .stoodask { grid-column: 1 / -1; margin: 0; }
  /* Round 172 (63.3): a message that stops the form reads as one, in the site's error colour (it was the body's ink). */
  #r-msg { color: var(--bad); font-weight: 600; }
  .sechead { display: flex; justify-content: space-between; align-items: baseline; margin-top: 10px; }
  /* A hint smaller than the heading it explains, in sentence case (round 183; the review hand-off's 76.17): 15 px capitals
     under a 12 px heading outweighed it. */
  .sechead .faint { font-size: 13px; font-weight: 400; letter-spacing: 0; text-transform: none; color: var(--mut); }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .rchip { display: inline-flex; align-items: center; gap: 6px; min-height: 38px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--accent); background: var(--accent-soft); color: var(--ink); font: inherit; font-size: var(--fs-sm); cursor: pointer; text-decoration: none; }
  .rchip.out { background: none; border-color: var(--rule); color: var(--ink3); text-decoration: line-through; }
  .rchip.pick { border-color: var(--rule); background: var(--card); }
  .rchip.pick.on { background: var(--ink); color: var(--bg); border-color: var(--ink); }
  .memgrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr)); gap: 16px 14px; }
  /* Round 458: how long, its number and its unit together; the log's line at its question, its button beside it. */
  .howlong { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px; }
  .q { display: grid; gap: 6px; }
  .now { border: 0; padding: 0; margin: 0; display: flex; gap: 6px 16px; flex-wrap: wrap; align-items: center; }
  .now label, .hemi label { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; }
  .now legend, .hemi legend { padding: 0; }
  .ask { color: var(--ink); font-weight: 600; font-size: var(--fs-base); letter-spacing: 0; text-transform: none; }
  .fromlog { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; margin: 0; padding: 4px 4px 4px 12px; background: var(--sunk); border-radius: var(--r-sm); }
  .fromlog > span { flex: 1 1 14rem; overflow-wrap: anywhere; }
  .fromlog button { min-height: 44px; }
  .fromlog.in { background: var(--accent-soft); }
  .bad.here { margin: 0; color: var(--bad); font-weight: 600; }
  .notes { border: 1px solid var(--rule); border-radius: var(--r-sm); background: var(--card); padding: 10px 14px; align-self: start; }
  .notes ul { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 8px; max-height: 24rem; overflow: auto; }
  .notes li { white-space: pre-wrap; overflow-wrap: anywhere; }
  .block { display: grid; gap: 10px; border: 1px solid var(--rule); border-radius: var(--r-sm); padding: 10px 12px 12px; }
  .block > .ask, .eg { margin: 0; }
  .ask .faint, .words .faint, .qf .faint { font-weight: 400; font-size: var(--fs-sm); }
  .short { max-width: 16rem; }
  .short.qf { max-width: none; }
  .short.qf input { max-width: 16rem; }
  @media (min-width: 1100px) {
    .beside { display: grid; grid-template-columns: minmax(0, 34rem) minmax(0, 1fr); gap: 14px 32px; align-items: start; }
    .side { position: sticky; top: 84px; max-height: calc(100vh - 100px); overflow: auto; display: grid; gap: 14px; }
  }
  .words textarea { width: 100%; min-height: 48px; resize: none; overflow: hidden; }
  /* Every question of the open form in one size; the fields inside the closed rows keep the site's small label. */
  .field.words > span:first-child, .field.qf > span:first-child, .field.qf > .lbl { color: var(--ink); font-weight: 600; font-size: var(--fs-base); letter-spacing: 0; text-transform: none; }
  .left { margin: 0; }
  .left:empty { display: none; }
  .figures { border: 1px solid var(--rule); border-radius: var(--r-sm); background: var(--card); }
  .figures > summary { min-height: 44px; padding: 10px 12px; cursor: pointer; font-weight: 600; }
  .figin { display: grid; gap: 10px; padding: 0 12px 12px; }
  .photos { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
  .pchoice { width: 84px; height: 84px; border: 2px solid var(--rule); border-radius: var(--r-sm); background: var(--sunk); position: relative; padding: 0; overflow: hidden; cursor: pointer; }
  .pchoice.on { border-color: var(--accent); }
  .pchoice img { width: 100%; height: 100%; object-fit: cover; }
  .pchoice span:not(.sr) { position: absolute; left: 4px; bottom: 2px; font-size: var(--fs-xs); color: var(--bg); text-shadow: 0 0 3px #000; }
  /* Round 189 (65.23): a finger's height on a touch screen. */
  @media (pointer: coarse) { .rchip, .mchip { min-height: 44px; } }
  /* Round 260 (the UX hand-off's 94.6): a month picker is twelve across from 700 px up and six by two under it, each
     chip a finger's height on a phone (it was a wrapped row: eleven and "Dec" alone in the 544 px form, seven and five on
     a phone). The legend takes the form's field-label class (.field > .lbl), as every other field's label does. */
  .months { border: 0; padding: 0; margin: 0; min-width: 0; }
  .months legend { padding: 0; margin-bottom: 4px; }
  .mgrid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 6px; }
  .mchip { min-height: 34px; min-width: 0; padding: 0 2px; border: 1px solid var(--rule); border-radius: 999px; background: var(--card); color: var(--ink); font: inherit; font-size: var(--fs-sm); cursor: pointer; }
  @media (max-width: 699.98px) { .mgrid { grid-template-columns: repeat(6, minmax(0, 1fr)); } .mchip { min-height: 44px; } }
  .mchip[aria-pressed='true'] { background: var(--ink); color: var(--bg); border-color: var(--ink); }
  .mphoto { width: 120px; height: 120px; object-fit: cover; border-radius: var(--r-sm); }
  .kept { background: var(--sunk); border-radius: var(--r-sm); padding: 8px 12px; margin: 0; }
  .hemi { border: 0; padding: 0; margin: 0; display: flex; gap: 14px; flex-wrap: wrap; align-items: center; }
  .foot { border-top: 1px solid var(--rule); padding-top: 10px; margin: 6px 0 0; }
  .wide { width: 100%; justify-content: center; min-height: 46px; }
  .sheeth { margin: 4px 0; }
  .postedbox { background: var(--accent-soft); border: 1px solid var(--accent); border-radius: var(--r-sm); padding: 12px 14px; margin: 0; }
  .next { list-style: none; padding: 0 0 0 12px; border-left: 3px solid var(--accent-soft); display: grid; gap: 10px; }
  .next li { display: grid; gap: 2px; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
