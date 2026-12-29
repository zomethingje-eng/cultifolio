<script lang="ts">
  /**
   * Writing and posting a grower's report (round 142; GROWERS rounds 38 and 39): one screen, and the record does most of
   * it. From a plant, a batch, or memory; a growing report or, after a loss, a loss report.
   *
   * - From your record, as chips: each read by rule (`fromRecord`); a tap leaves one out, another puts it back. A chip the
   *   record cannot fill shows dashed with a plus and opens the place to record it; it is not in the report until then.
   * - The medium: round 138's group, written to the plant when the report is posted.
   * - Two boxes for the grower's own words (round 406; one until then); one photograph, the plant's latest or first, made again on this device so
   *   nothing of where it was taken goes with it.
   * - The foot: the name signed with, the setting and hemisphere, the licence; "Preview"; nothing leaves this device until
   *   "Post the report" on the next screen. Before a grower's first preview, the sheet that asks the name and says what the
   *   key is.
   * - The preview: the card exactly as the species page draws it, everything posted and what is never posted (the
   *   allow-list and the never-list, read from round 139's code), the words a post says, "Post the report", "Save a copy
   *   instead".
   * - After posting: what happens now. Without a connection: the draft is kept and nothing is posted later by itself.
   *
   * Round 189 (the review hand-off's 65.3, 65.4, 65.5, 65.20, 65.23): the form is kept as it is typed, with the record on
   * this device (the setting `reportdraft-<record>-<kind>`, or `reportdraft-mem-<species>` from memory), and comes back
   * whole: a dashed chip that opens the place to record something, a reload, Back. From memory, unticking "Still alive"
   * makes it a loss report, with its causes and the month lost; the grower may state the winter minimum, the dry months,
   * the coldest night come through and the flowering months, each said as from memory, and add one photograph from the
   * device; "where it grew" starts with no choice. A loss report opens with the death line's note in its second box,
   * said as from the record and the grower's to change. The hemisphere is kept with the grower's name and can be changed.
   * The preview links the posting terms and says "this is your first" from the server's answer.
   *
   * Round 406 (Design's reply 22, 1 and 2): what shows first is where it grew, how long it has stood there and two boxes,
   * either of which is enough; the hemisphere, which a report cannot be posted without; then one fold with everything
   * else, closed until something in it is filled (by the record, a kept draft or the report being changed), and the way
   * on to Post. A field refused inside the closed fold opens it and takes the focus.
   *
   * Round 411: from a record the fold stays closed and says in one line what the entry holds (`heldLine`), and opens by
   * itself only on what the grower has typed or chosen in it. It begins with the water and the light in their own words.
   * A plant whose log is on fewer than two days is reported from memory (`logEarns`), and the form says so. Where the
   * species' page has no habitat climate, the first box asks how they grow it (`hasClimate`). The preview names, dates and
   * licenses the report as the published card will.
   */
  import { untrack, onMount, tick } from 'svelte';
  import { beforeNavigate } from '$app/navigation';
  import { collection, sync } from '$lib/db/open';
  import { accNo, sowNo, type Accession, type Sowing } from '$lib/db/types';
  import { units } from '$lib/ui/units.svelte';
  import { temp, fToC, cToF, tempUnit } from '$core/units';
  import { site } from '$lib/ui/site.svelte';
  import { localDate, localDateOf } from '$core/dates';
  import { fromRecord, heldItems, heldLine, settingAlong, batchAlive, FORM_OPT_IN, type Chip } from './from-record';
  import { factsOf, sinceDraft } from './since-draft';
  import { WATERS, SUNS, SUN_SETTINGS, type Water, type Sun } from './report';
  import { germinationWords, sizeWords } from './card';
  import { SEEN, seenAs } from './news';
  import { SAY_ONE, saysSomething } from './says';
  import { stoodQuestion } from './stood';
  import { checkReport, LIMITS, REPORT_FORMAT, CAUSES, SETTINGS, RAISED, NEVER, type Report, type Setting, type Raised, type Cause } from './report';
  import { fromFlat, isSet, toFlat, problem as mediumProblem, type Medium } from '$core/medium';
  import MediumFields from '$lib/ui/grow/MediumFields.svelte';
  import ReportCard from './ReportCard.svelte';
  import { ageWords, plainDegrees, settingWords, raisedWords, sinceWords, utcDay } from './card';
  import { growerKeys, postingOpen, sendReport, myReports, EXAMPLE_NO_POST } from './client';
  import { sentBack } from './slip';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import { nameProblem, cleanName, draftFor } from './key';
  import { processImage } from '$lib/photo/process';
  import { stripJpegMeta } from '$lib/photo/strip';

  let { plant = null, batch = null, species, kind = 'growing', lostOn = null, lostCause = null, lostNote = null, memDraft = null, hasClimate = true, noFlowers = false, back }: {
    plant?: Accession | null;
    batch?: Sowing | null;
    species: { key: string; name: string; slug?: string | null };
    kind?: 'growing' | 'loss';
    lostOn?: string | null;
    /** The death line's own cause; chosen only where it is exactly one of the causes (round 39). */
    lostCause?: string | null;
    /** Round 189 (65.5): the death line's note, opened in "What happened" as from the record, the grower's to change. */
    lostNote?: string | null;
    /** Round 191 (65.12): a report from memory being changed, by its draft id, from My reports. */
    memDraft?: string | null;
    /**
     * Round 411: whether the species' page draws a habitat climate. Round 424: the first box asks how they grow it on every
     * plant (a beginner has no figures to set an answer against); with a climate, a line under it says the figures may be spoken to.
     */
    hasClimate?: boolean;
    /** Round 432: a fern, horsetail or clubmoss is not asked for the months it flowered; round 436: nor a plant that bears cones. */
    noFlowers?: boolean;
    back: { href: string; label: string };
  } = $props();

  const subjectId = $derived(plant?.id ?? batch?.id ?? null);
  const memory = $derived(!subjectId);
  const u = $derived(units.current);
  const t = plainDegrees((c) => temp(c, u, 1));

  /* ---- the draft: one id for every later change to this report (GROWERS 33 a) ---- */
  // Round 173 (the review hand-off's 64.3): a plant's or a batch's draft is a keyed hash of the record's id and the kind
  // under the grower's key (`draftFor`), made when the report is posted, since the key is made then; it was the record's
  // id, which holds the device's id and the millisecond the record was made. A report from memory has a random one. The
  // preview never shows it, and "Save a copy" leaves it out.
  const DRAFT_PREFIX = 'report-';
  // Round 191 (65.12): a report from memory keeps its draft id and address with the collection too (`report-mem-<draft>`).
  const kept = $derived(subjectId ? collection.settingRecord(`${DRAFT_PREFIX}${subjectId}`) : memDraft ? collection.settingRecord(`${DRAFT_PREFIX}mem-${memDraft}`) : null);
  const newDraft = () => 'd' + [...crypto.getRandomValues(new Uint8Array(10))].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('');
  let memoryDraft = $state(untrack(() => (memDraft && /^d[a-z2-9]{10,20}$/.test(memDraft) ? memDraft : newDraft())));
  /** The draft in the report as it stands; a placeholder of the right shape until the post makes the real one. */
  const draft = $derived(kept?.reportKind === kind && typeof kept?.draft === 'string' && /^d[a-z2-9]{10,20}$/.test(kept.draft) ? kept.draft : memoryDraft);
  /** Every species key this device has posted a report on, so a species page asks the server for the grower's own only where there is one (64.5). */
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
  /** A batch's growing report needs something recorded as up (64.2): forty seeds sown and none up is no plant alive. */
  const nothingUp = $derived(!!batch && kind === 'growing' && batchAlive(stats?.germinated, stats?.lost) == null);
  const batchIn = $derived(batch ? { ...batch, germinated: stats?.germinated, lost: stats?.lost } : undefined);
  // Round 189 (65.23): the hemisphere chosen is kept with the grower's name, and stays a choice that can be changed.
  // Round 431 (an outside review): the kept one, and the zone and class below, are read as they stand, not once as the form is drawn.
  // On /growers/write loaded in full that is before the collection opens: Settings' hemisphere stood in the kept one's place, and
  // Preview wrote the empty zone over the kept one. What the writer chooses here comes before both.
  let hemiChosen = $state<'north' | 'south' | null>(null);
  const hemiKept = $derived(collection.growerHemisphere);
  const hemiSet = $derived<'north' | 'south' | null>(site.current ? (site.current.lat < 0 ? 'south' : 'north') : site.hemi ? (site.hemi === 's' ? 'south' : 'north') : null);
  const hemisphere = $derived<'north' | 'south' | null>(hemiChosen ?? hemiKept ?? hemiSet ?? (space?.lat != null ? (space.lat < 0 ? 'south' : 'north') : null));
  /** Where the two disagree neither is taken in silence: whose is shown is said beside it. */
  const hemiFrom = $derived(!hemiChosen && hemiKept && hemiSet && hemiKept !== hemiSet ? `As you last chose on a report; your settings say ${hemiSet}ern.` : null);

  let leaveOut = $state<Set<Chip>>(new Set());
  const toggle = (c: Chip) => { const n = new Set(leaveOut); if (n.has(c)) n.delete(c); else n.add(c); leaveOut = n; };
  /** Round 187: the chips left out until ticked (the cultivar or field number), and those ticked in. */
  let optIn = $state<Set<Chip>>(new Set());
  const toggleIn = (c: Chip) => { const n = new Set(optIn); if (n.has(c)) n.delete(c); else n.add(c); optIn = n; };
  /** Round 187 (65.10): what the grower states on the form: the water, a mount or no medium, the sun outdoors and under glass. */
  let water = $state<Water | ''>('');
  let mounted = $state(false);
  let sunKind = $state<Sun | ''>('');
  let sunPct = $state<string | number | null>('');
  /** Round 411: the water and the light in the grower's own words, and what covered the plant on its coldest night. */
  let waterWords = $state('');
  let lightWords = $state('');
  let cover = $state('');
  /** Round 187 (65.2): the grower's zone or climate class, as they state it, kept with their name; no position leaves the device. */
  let usdaChosen = $state<string | null>(null);
  let koppenChosen = $state<string | null>(null);
  const zoneUsda = $derived(usdaChosen ?? collection.growerClimate.usda ?? '');
  const zoneKoppen = $derived(koppenChosen ?? collection.growerClimate.koppen ?? '');
  const climate = $derived(zoneUsda || zoneKoppen ? { ...(zoneUsda ? { usda: zoneUsda } : {}), ...(zoneKoppen ? { koppen: zoneKoppen } : {}) } : null);
  const USDA = Array.from({ length: 13 }, (_, i) => [`${i + 1}a`, `${i + 1}b`]).flat();
  const KOPPEN: ReadonlyArray<[string, string]> = [['Af', 'tropical rainforest'], ['Am', 'tropical monsoon'], ['Aw', 'tropical savanna'], ['BWh', 'hot desert'], ['BWk', 'cold desert'], ['BSh', 'hot steppe'], ['BSk', 'cold steppe'], ['Csa', 'hot-summer Mediterranean'], ['Csb', 'warm-summer Mediterranean'], ['Cwa', 'monsoon subtropical'], ['Cwb', 'subtropical highland'], ['Cfa', 'humid subtropical'], ['Cfb', 'oceanic'], ['Cfc', 'subpolar oceanic'], ['Dfa', 'hot-summer continental'], ['Dfb', 'warm-summer continental'], ['Dfc', 'subarctic'], ['Dwa', 'monsoon continental'], ['Dwb', 'monsoon warm-summer continental'], ['ET', 'tundra']];

  // From memory: the chips picked by hand. Where it grew starts with no choice (round 189; 65.4: it was "Greenhouse").
  let mSetting = $state<Setting | ''>('');
  let mRaised = $state<Raised | ''>('');
  let mSince = $state('');
  let mAge = $state<string | number | null>('');
  /**
   * Round 424: how long it was held in years, asked beside how long it has stood there and when it was got, was one question
   * three times. The month it was got is asked; the years only where a report or a draft already gives them, so that a
   * change keeps them.
   */
  let ageGiven = $state(false);
  let mAlive = $state(untrack(() => kind === 'growing'));
  /** Round 189 (65.4): from memory, unticking "Still alive" makes it a loss report. */
  const kindNow = $derived<'growing' | 'loss'>(memory ? (kind === 'loss' || !mAlive ? 'loss' : 'growing') : kind);
  // What a grower from memory may state (65.4), each said on the card as from memory and counted apart in the tiles.
  let mLost = $state('');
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

  let medium = $state<Medium>(untrack(() => fromFlat(plant ?? batch)));
  // Round 189 (65.5): a loss report opens with the death line's note, said as from the record; the grower's to change.
  const fromNote = untrack(() => kind === 'loss' && !!lostNote?.trim());
  // Round 406: two boxes; `words` is the first (round 424: how they grow it, and what happened), `wrong` the second, where the note goes.
  let words = $state('');
  let wrong = $state(untrack(() => (kind === 'loss' && lostNote?.trim() ? lostNote.trim().slice(0, 1500) : '')));
  /** Round 406: how long it has stood where it grows, in years as the grower types it; never worked out from the record. */
  let stood = $state<string | number | null>('');
  let cause = $state<Cause | 'other' | ''>(untrack(() => lostCause && CAUSES.some((c) => c.label.toLowerCase() === lostCause!.trim().toLowerCase()) ? CAUSES.find((c) => c.label.toLowerCase() === lostCause!.trim().toLowerCase())!.k : ''));
  const cause0 = untrack(() => cause);
  let causeOther = $state('');
  let photoPick = $state<string | null>(null);
  let photoData = $state<string | null>(null);
  let caption = $state('');

  const photos = $derived(plant ? collection.photos(plant.id).filter((p) => p.w && p.h) : batch ? collection.photosOfSowing(batch.id).filter((p) => p.w && p.h) : []);
  const photoChoices = $derived(photos.length ? [...new Map([[photos[photos.length - 1].id, { id: photos[photos.length - 1].id, label: 'latest', d: photos[photos.length - 1].d }], [photos[0].id, { id: photos[0].id, label: 'first', d: photos[0].d }]]).values()] : []);
  const thumbs = $state<Record<string, string>>({});
  $effect(() => { for (const p of photoChoices) if (!thumbs[p.id]) void collection.photoUrls(p.id).then((x) => { if (x) thumbs[p.id] = x.thumb; }); });

  const today = localDate();
  /** The document as it stands: the record's chips by rule, less what is left out; or the chips picked by hand. */
  const report = $derived.by((): Report => {
    const base = memory
      ? ({ format: REPORT_FORMAT, draft, kind: kindNow, basis: 'memory', subject: 'plant', species: { key: species.key, name: species.name }, written: today, setting: (mSetting || 'windowsill') as Setting, hemisphere: hemisphere ?? 'north', ...(climate ? { climate } : {}), status: { state: kindNow === 'loss' ? 'lost' : 'alive', ...(numberOf(mAge) != null ? { ageMonths: Math.round(numberOf(mAge)! * 12) } : {}), ...(kindNow === 'loss' && /^\d{4}-\d{2}$/.test(mLost) ? { lostMonth: mLost } : {}) }, licence: 'CC-BY-4.0', ...(mRaised ? { raised: mRaised } : {}), ...(/^\d{4}-\d{2}$/.test(mSince) ? { since: mSince } : {}), ...memCold, ...(mDry.length ? { dryMonths: mDry } : {}), ...(mFlower.length ? { flowered: { months: mFlower } } : {}) } as Report)
      : fromRecord({ kind, draft, written: today, species: { key: species.key, name: species.name }, plant: plant ?? undefined, batch: batchIn, events, space, path, setting: settingNow, hemisphere: hemisphere ?? 'north', climate, lostOn: lostOn ?? undefined, photos: photos.length, leaveOut, optIn });
    const m = isSet(medium) && (medium.step || medium.pct != null) && !leaveOut.has('medium') ? toFlat(medium) : null;
    const out: Report = { ...base };
    delete out.medium;
    if (m?.medStep) out.medium = { step: m.medStep, ...(m.medPct != null ? { pct: m.medPct } : {}), ...(m.medParts ? { parts: m.medParts } : {}), ...(m.medOther ? { other: m.medOther } : {}), ...(m.medPot ?? batch?.container ? { pot: (m.medPot ?? batch?.container)!.slice(0, 60) } : {}), ...(m.medWhy ? { why: m.medWhy } : {}) };
    // Round 187: what the grower states: a mount or no medium in place of a medium, the water, the sun outdoors and under glass.
    if (mounted) { out.mounted = true; delete out.medium; } else delete out.mounted;
    if (water) out.water = water; else delete out.water;
    if (sunKind && SUN_SETTINGS.has(out.setting)) out.sun = { kind: sunKind, ...(sunKind === 'shade' && numberOf(sunPct) != null && numberOf(sunPct)! >= 1 && numberOf(sunPct)! <= 99 ? { pct: Math.round(numberOf(sunPct)!) } : {}) }; else delete out.sun;
    if (out.kind === 'loss' && cause) out.cause = cause === 'other' ? (causeOther.trim() ? { other: causeOther.trim().slice(0, 40) } : undefined) : cause; else delete out.cause;
    if (!out.cause) delete out.cause;
    if (words.trim()) out.words = words.trim().slice(0, 1500); else delete out.words;
    if (out.words) out.asked = 'how';
    if (waterWords.trim()) out.waterWords = waterWords.trim().slice(0, LIMITS.short);
    if (lightWords.trim()) out.lightWords = lightWords.trim().slice(0, LIMITS.short);
    if (out.cold?.cameThrough && cover.trim()) out.cold = { ...out.cold, cameThrough: { ...out.cold.cameThrough, cover: cover.trim().slice(0, LIMITS.cover) } };
    if (wrong.trim()) out.wrong = wrong.trim().slice(0, 1500);
    const there = Math.round((numberOf(stood) ?? 0) * 12);
    if (there >= 1) out.stoodMonths = there;
    if (photoPick) out.photo = { month: (photos.find((p) => p.id === photoPick)?.d ?? today).slice(0, 7), ...(caption.trim() ? { caption: caption.trim().slice(0, 80) } : {}) };
    else if (memory && photoData && /^\d{4}-\d{2}$/.test(mPhotoMonth)) out.photo = { month: mPhotoMonth, ...(caption.trim() ? { caption: caption.trim().slice(0, 80) } : {}) };
    else if (photoKeep && was?.report?.photo) out.photo = { month: was.report.photo.month, ...(caption.trim() ? { caption: caption.trim().slice(0, 80) } : {}) };
    else delete out.photo;
    return out;
  });
  const numberOf = (v: string | number | null) => (v === '' || v == null ? null : Number.isFinite(Number(v)) ? Number(v) : null);

  /** The chips, each with what it says and whether the record holds it; the dashed ones open the place to record it. */
  const full = $derived(memory ? null : fromRecord({ kind, draft, written: today, species, plant: plant ?? undefined, batch: batchIn, events, space, path, setting: settingNow, hemisphere: hemisphere ?? 'north', lostOn: lostOn ?? undefined, photos: photos.length, optIn: FORM_OPT_IN }));
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const chips = $derived.by(() => {
    if (!full) return [];
    const at = plant ? `/plants/${encodeURIComponent(plant.id)}` : batch ? `/propagation/${encodeURIComponent(batch.id)}` : '';
    const sp = plant?.locationId ? `/places/${encodeURIComponent(plant.locationId)}` : '';
    const n = (x: number, one: string, many: string) => `${x.toLocaleString('en-GB')} ${x === 1 ? one : many}`;
    const c: Array<{ k: Chip; label: string; held: boolean; add?: string; optin?: boolean }> = [
      { k: 'raised', label: full.raised ? cap(raisedWords(full.raised)) : 'How it was raised', held: !!full.raised, add: `${at}?edit=1` },
      { k: 'since', label: full.since ? cap(sinceWords(full)!) : 'Since when', held: !!full.since, add: `${at}?edit=1` },
      ...(batch ? [{ k: 'count' as Chip, label: full.count?.alive != null ? `${full.count.alive} alive` : full.count?.lost != null ? `${full.count.lost} of ${full.count.of} lost` : 'How many', held: !!full.count, add: at }] : []),
      // Round 187 (65.1): a batch's germination, from its own record.
      ...(batch ? [{ k: 'germination' as Chip, label: full.germination ? cap(germinationWords(full) ?? 'Germination') : 'Germination', held: !!full.germination, add: at }] : []),
      { k: 'light', label: full.light ? [full.light.hours != null ? `${full.light.hours}\u00a0h a day` : '', full.light.ppfd != null ? `${full.light.ppfd}\u00a0µmol/m²/s` : ''].filter(Boolean).join(', ') : 'Light', held: !!full.light, add: sp },
      // Round 187 (65.8): the waterings by month over the whole record; the dry months their own chip.
      { k: 'watered', label: full.waterings ? `Waterings by month, ${n(full.waterings.byMonth.reduce((a, b) => a + b, 0), 'watering', 'waterings')}` : 'Waterings', held: !!full.waterings, add: at },
      { k: 'dryMonths', label: full.dryMonths ? `Kept dry ${full.dryMonths.map((m) => MON[m - 1]).join(' ')}` : 'Months kept dry', held: !!full.dryMonths, add: plant ? `${at}?edit=1` : sp },
      { k: 'floor', label: full.cold?.floorC != null ? `Space no colder than ${t(full.cold.floorC)}` : 'How cold the space gets', held: full.cold?.floorC != null, add: sp },
      { k: 'coldest', label: full.cold?.cameThrough ? `Came through ${t(full.cold.cameThrough.lowC)}` : 'A cold night', held: !!full.cold?.cameThrough, add: at ? `${at}#cold-nights` : '' },
      { k: 'flowered', label: full.flowered ? `${full.flowered.ageMonths != null ? `First flowered at ${ageWords(full.flowered.ageMonths)}` : 'Has flowered'}${full.flowered.months?.length ? `, in ${full.flowered.months.map((m) => MON[m - 1]).join(' ')}` : ''}` : 'Flowered', held: !!full.flowered, add: at },
      ...(full.fed ? [{ k: 'fed' as Chip, label: `Fed ${n(full.fed.lastYear, 'time', 'times')} in the last year`, held: true }] : []),
      ...(full.size ? [{ k: 'size' as Chip, label: cap(sizeWords(full) ?? 'Size'), held: true }] : []),
      // The cultivar or field number names one plant more nearly: out until the grower ticks it.
      ...(full.form ? [{ k: 'form' as Chip, label: [full.form.cultivar ? `'${full.form.cultivar.replace(/^'|'$/g, '')}'` : '', full.form.field ? `field number ${full.form.field}` : ''].filter(Boolean).join(', '), held: true, optin: true }] : []),
      // Round 161 (the look hand-off's 55 e): the counts that stand behind the report, one chip; a tap leaves them out.
      ...(full.evidence ? [{ k: 'evidence' as Chip, label: `Counts from the record: ${[!full.evidence.waterings && !full.evidence.repots && !full.evidence.photos && full.evidence.lines ? n(full.evidence.lines, 'dated line', 'dated lines') : '', full.evidence.waterings ? n(full.evidence.waterings, 'watering', 'waterings') : '', full.evidence.repots ? n(full.evidence.repots, 'repot', 'repots') : '', full.evidence.photos ? n(full.evidence.photos, 'photograph', 'photographs') : ''].filter(Boolean).join(', ')}`, held: true }] : [])
    ];
    return c;
  });
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---- a change: what was posted, loaded (round 173; 64.7) ---- */
  // A plant or batch whose report this device posted opens its form on that report: the words, the cause, the caption,
  // the setting, the chips left out, and the photograph kept unless the grower removes or replaces it.
  let was = $state<{ rid: string; posted: string; report: Report | null; photo: boolean } | null>(null);
  let photoKeep = $state(false);

  /* ---- the one fold (round 406) ---- */
  /** What of the report the fold holds; the log's own count of lines, there on every record, is no figure filled. */
  const FIGURES = ['raised', 'since', 'count', 'light', 'waterings', 'dryMonths', 'germination', 'cold', 'flowered', 'fed', 'size', 'form', 'medium', 'mounted', 'water', 'sun', 'waterWords', 'lightWords', 'cause', 'photo'] as const;
  const filled = $derived(FIGURES.some((k) => k in report) || report.status.ageMonths != null || !!report.status.lostMonth || !!report.evidence?.repots || !!report.evidence?.photos);
  // Round 411: a plant with a record filled the fold by itself, so it stood open and the way to Post was four phone screens
  // down. From a record it opens only on what the grower typed or chose in it; the line on it says what the entry holds.
  const typed = $derived(memory ? filled : !!(water || mounted || sunKind || waterWords.trim() || lightWords.trim() || cover.trim() || photoPick || photoKeep || (cause && cause !== cause0)));
  const held = $derived(memory ? null : heldLine(heldItems(report, t)));
  let figures = $state(untrack(() => typed));
  // Opened when something in it is filled, by the grower or a form brought back; the grower may close it again.
  $effect(() => { if (typed) figures = true; });
  /**
   * The browser refuses a field inside the closed fold: the fold is opened, then the field is asked again, so its message
   * and the focus come to a field that can be seen. Asked again a moment later, since Safari's engine gives neither to a
   * field drawn in the same instant. Only for the form's first refused field: the browser goes to that one.
   */
  function refused(e: Event) {
    const el = e.target as HTMLInputElement;
    if (figures || !el.closest('#r-figures')) return;
    e.preventDefault();
    if (el !== el.form?.querySelector('input:invalid, select:invalid, textarea:invalid')) return;
    figures = true;
    requestAnimationFrame(() => setTimeout(() => el.reportValidity()));
  }
  /** Taken to a field, the fold opened first where the field is in it. */
  async function goTo(id: string) {
    if (document.getElementById(id)?.closest('#r-figures')) { figures = true; await tick(); }
    const e = document.getElementById(id);
    e?.scrollIntoView({ block: 'center' });
    (e?.matches('input, select, textarea') ? e : e?.querySelector<HTMLElement>('input, select, textarea, button'))?.focus({ preventScroll: true });
  }
  /** Where a field the check refuses is typed. */
  const AT: Record<string, string> = { words: 'r-words', wrong: 'r-wrong', stoodMonths: 'r-stood', since: 'm-since', status: 'm-lost', cold: 'm-floor', waterWords: 'r-water-words', lightWords: 'r-light-words', medium: 'r-med', cause: 'cause-other', sun: 'r-sun-pct', photo: 'r-caption' };
  const past = $derived(report.kind === 'loss');
  const it = $derived(batch ? 'they' : 'it');

  $effect(() => {
    const rid = typeof kept?.rid === 'string' ? kept.rid : null;
    if (!rid || was || (!memory && kept?.reportKind !== kind)) return; // from memory the kind is the report's own (round 191)
    void myReports().then((r) => {
      const m = r?.body.reports?.find((x) => x.rid === rid && x.state !== 'withdrawn' && (x.state !== 'down' || sentBack(x.reason))); // round 193: a slip sent back opens to be corrected
      if (!m?.report) return;
      const p = m.report;
      was = { rid, posted: m.posted, report: p, photo: !!p.photo };
      if (restoredDraft) return; // the draft kept on this device is newer than what was posted (round 189)
      // A loss report of before round 406 has its one text on what happened: the second box's.
      if (p.kind === 'loss' && p.format < 4) { words = ''; wrong = p.words ?? ''; } else { words = p.words ?? ''; wrong = p.wrong ?? ''; }
      stood = p.stoodMonths ? Math.round((p.stoodMonths / 12) * 100) / 100 : '';
      if (p.cause) { if (typeof p.cause === 'object') { cause = 'other'; causeOther = p.cause.other; } else cause = p.cause; }
      caption = p.photo?.caption ?? '';
      photoKeep = !!p.photo;
      if (p.setting && p.setting !== settingRead) settingChosen = p.setting;
      if (full) {
        const absent = new Set<Chip>();
        const has: Record<string, boolean> = { raised: !!p.raised, since: !!p.since, count: !!p.count, light: !!p.light, watered: !!(p.waterings ?? p.watered), dryMonths: !!(p.dryMonths ?? p.watered?.dryMonths), floor: p.cold?.floorC != null, coldest: !!p.cold?.cameThrough, flowered: !!p.flowered, evidence: !!p.evidence, medium: !!p.medium, germination: !!p.germination, fed: !!p.fed, size: !!p.size };
        for (const c of chips) if (c.held && !c.optin && has[c.k] === false) absent.add(c.k);
        // What the grower stated, and the cultivar or field number ticked in (round 189: a change kept none of them).
        if (p.form) optIn = new Set<Chip>(['form']);
        if (has.medium === false && full.medium) absent.add('medium');
        leaveOut = absent;
      }
      waterWords = p.waterWords ?? ''; lightWords = p.lightWords ?? ''; cover = p.cold?.cameThrough?.cover ?? '';
      water = p.water ?? ''; mounted = !!p.mounted; sunKind = p.sun?.kind ?? ''; sunPct = p.sun?.pct ?? '';
      if (memory) {
        // Round 191 (65.12): a report from memory opened from My reports: its fields as posted, each the grower's to change.
        const inU = (c: number | undefined) => (c == null ? '' : u === 'us' ? Math.round(cToF(c) * 10) / 10 : c);
        mSetting = p.setting; mRaised = p.raised ?? ''; mSince = p.since ?? ''; mAge = p.status.ageMonths != null ? Math.round((p.status.ageMonths / 12) * 10) / 10 : '';
        ageGiven = mAge !== '';
        mAlive = p.status.state === 'alive'; mLost = p.status.lostMonth ?? '';
        mFloor = inU(p.cold?.floorC); mCold = inU(p.cold?.cameThrough?.lowC);
        mDry = [...(p.dryMonths ?? [])]; mFlower = [...(p.flowered?.months ?? [])];
        if (p.medium) medium = fromFlat({ medStep: p.medium.step, medPct: p.medium.pct ?? null, medParts: p.medium.parts ?? null, medOther: p.medium.other ?? null, medPot: p.medium.pot ?? null, medWhy: p.medium.why ?? null } as Parameters<typeof fromFlat>[0]);
      }
    }).catch(() => { /* offline: the form opens empty, as before, and says nothing it does not know */ });
  });

  /* ---- the form kept as it is typed (round 189; the review hand-off's 65.3) ---- */
  // A dashed chip, a reload or Back lost everything typed. The form's state is kept with the record on this device, a
  // setting record (so it is in the backup and syncs, as the record does), written a moment after typing stops and when
  // the page is left; it is brought back whole when the form opens again, and cleared when the report is posted.
  // Round 244 (the second review's private side, 3): a report from memory keeps its form under its own draft, and a new one
  // under the species' "new"; until this round every report from memory on a species shared one kept form, so opening
  // "change B" brought back A's words and draft, and posting it, or a "new" report, replaced A.
  const FORM_KEY = untrack(() => (subjectId ? `reportdraft-${subjectId}-${kind}` : memDraft ? `reportdraft-mem-d-${memDraft}` : `reportdraft-mem-new-${species.key}`));
  /** The one kept form per species from before round 244, read once into the form it belongs to and then cleared. */
  const LEGACY_KEY = untrack(() => (subjectId ? null : `reportdraft-mem-${species.key}`));
  const snapshot = $derived({ settingChosen, hemiChosen, leaveOut: [...leaveOut], optIn: [...optIn], water, waterWords, lightWords, cover, mounted, sunKind, sunPct, mSetting, mRaised, mSince, mAge, mAlive, mLost, mFloor, mCold, mDry, mFlower, mPhotoMonth, medium, words, wrong, stood, cause, causeOther, caption, photoPick, memoryDraft });
  let restoredDraft = $state(false);
  let restoredAt = $state<string | null>(null);
  /** Round 442: what the record holds now and did not when the draft was kept (`since-draft.ts`), each with its way out. */
  let since = $state<{ chips: Chip[]; nowRecord: boolean }>({ chips: [], nowRecord: false });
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
    if (Array.isArray(f.leaveOut)) leaveOut = new Set(f.leaveOut.filter((x): x is Chip => typeof x === 'string'));
    if (Array.isArray(f.optIn)) optIn = new Set(f.optIn.filter((x): x is Chip => typeof x === 'string'));
    water = (str(f.water) ?? '') as Water | '';
    waterWords = (str(f.waterWords) ?? '').slice(0, LIMITS.short);
    lightWords = (str(f.lightWords) ?? '').slice(0, LIMITS.short);
    cover = (str(f.cover) ?? '').slice(0, LIMITS.cover);
    mounted = f.mounted === true;
    sunKind = (str(f.sunKind) ?? '') as Sun | '';
    sunPct = numOrText(f.sunPct);
    mSetting = (str(f.mSetting) ?? '') as Setting | '';
    mRaised = (str(f.mRaised) ?? '') as Raised | '';
    mSince = str(f.mSince) ?? '';
    mAge = numOrText(f.mAge);
    ageGiven = mAge !== '';
    if (typeof f.mAlive === 'boolean') mAlive = f.mAlive;
    mLost = str(f.mLost) ?? '';
    mFloor = numOrText(f.mFloor);
    mCold = numOrText(f.mCold);
    mDry = months(f.mDry);
    mFlower = months(f.mFlower);
    mPhotoMonth = str(f.mPhotoMonth) ?? '';
    if (f.medium && typeof f.medium === 'object') medium = f.medium as Medium;
    words = (str(f.words) ?? '').slice(0, 1500);
    wrong = (str(f.wrong) ?? '').slice(0, 1500);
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
        // The old shared form goes to the report it was for: the one changed (its draft), or a new one when its draft is
        // no report posted from this device; any other form opens empty and the old one stays for the form it belongs to.
        const old = collection.settingRecord(LEGACY_KEY), of = old?.form as Record<string, unknown> | null | undefined;
        const md = of && typeof of === 'object' ? str(of.memoryDraft) : null;
        if (of && typeof of === 'object' && (memDraft ? md === memDraft : !md || !collection.settingRecord(`${DRAFT_PREFIX}mem-${md}`))) {
          rec = old; f = of;
          void collection.put('setting', FORM_KEY, { form: of, at: str(old?.at) }).then(() => collection.put('setting', LEGACY_KEY, { form: null, at: null })).catch(() => { /* not moved: the form holds it, and the old one is read again next time */ });
        }
      }
      if (f && typeof f === 'object') { apply(f as Record<string, unknown>); restoredDraft = true; restoredAt = str(rec?.at); if (full) { const s = sinceDraft((f as { had?: unknown }).had, full); since = { ...s, chips: s.chips.filter((c) => (FORM_OPT_IN.has(c) ? optIn.has(c) : !leaveOut.has(c))) }; } }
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
  /** One photograph from the device, from memory (65.4). */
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

  /** What stops the report, as the form stands, and where it is typed. Round 442: read again as the form changes, so its words go once it is put right. */
  function problem(): { text: string; at: string } | null {
    const q = mediumProblem(medium, true);
    if (q) return { text: q.text, at: 'r-med' };
    if (!hemisphere) return { text: 'Say which hemisphere you grow in.', at: 'r-hemi' }; // round 256: taken to it, wherever it is
    if (memory && !mSetting) return { text: 'Say where it grew.', at: 'm-setting' };
    if (memory && photoData && !/^\d{4}-\d{2}$/.test(mPhotoMonth)) return { text: 'Give the month the photograph was taken.', at: 'm-photo-month' };
    if (!memory && !settingNow) return { text: 'Say where it grows: the record does not.', at: 'r-setting' };
    if (nothingUp) return { text: 'Nothing in this batch is recorded as up yet. Record its germination first, or, if none came up, write a loss report.', at: '' };
    const c = checkReport(report);
    if (!c.ok) return { text: `This cannot be posted as it stands: ${c.why}.`, at: AT[c.field] ?? '' };
    // Round 406: either box is enough. Round 431: what the record fills by itself is not (`saysSomething`, the server's rule too).
    return saysSomething(report) ? null : { text: SAY_ONE, at: 'r-words' };
  }
  let stopped = $state(false);
  $effect(() => { if (stopped && !problem()) { stopped = false; msg = ''; } });
  async function toPreview() {
    msg = stoodAsk = '';
    const no = problem();
    stopped = !!no;
    if (no) { msg = no.text; return goTo(no.at); }
    // The years in the place against the years held (the reviewer's reply 106, 4): asked beside the box, neither changed.
    stoodAsk = stoodQuestion({ stoodMonths: report.stoodMonths, since: memory ? mSince : full?.since, heldMonths: memory && numberOf(mAge) != null ? Math.round(numberOf(mAge)! * 12) : null, until: (report.kind === 'loss' && (memory ? mLost : lostOn)) || today, batch: batch ? (full?.raised === 'seed' || full?.raised === 'spore' ? 'sown' : 'started') : null, seasons: report.setting === 'seasons' }) ?? '';
    if (stoodAsk) return goTo('r-stood');
    // Kept with the name for the next report; the step does not wait for the write (the form holds it meanwhile).
    if (hemiChosen && hemiChosen !== collection.growerHemisphere) void collection.setGrower({ hemisphere: hemiChosen });
    // Round 187: the zone or class stated is kept with the name, for the next report.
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
    // Round 173 (64.5): the name is kept on the device; the key is made when the report is posted, and nothing is sent before.
    await collection.setGrower({ name: cleanName(nameDraft) });
    step = 'preview';
  }
  const toBase64 = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] ?? ''); r.onerror = () => rej(r.error); r.readAsDataURL(b); });

  async function post() {
    msg = '';
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { msg = 'Posting needs a connection. The report is kept here as it is; nothing is posted later by itself.'; return; }
    busy = true;
    let d: string | null = null, sent = false;
    try {
      const open = await postingOpen();
      if (!open.open) { msg = open.words ?? 'Reports are not being taken yet.'; return; }
      // Round 244 (the second review's private side, 5): a device that syncs and holds no grower's key asks its vault
      // first, so a key another device made is used, not a second made beside it: two keys were two growers, their counts
      // split, and one key's reports could no longer be changed once sync kept the other. Not reached, the key is made
      // here as before. (Here, not in the growers' client: the desk's link on /about/how loads that.)
      if (!collection.grower?.key) {
        try { if (sync?.configured) await sync.run(); } catch { /* sync not reached: the key is made here */ }
      }
      const k = await growerKeys(true);
      d = subjectId ? (draft !== memoryDraft ? draft : await draftFor(k!.key, subjectId, kind)) : memoryDraft;
      sent = true;
      let r: Awaited<ReturnType<typeof sendReport>> | null = await sendReport({ ...report, draft: d }, signed, photoData, photoKeep && !photoData).catch(() => null);
      // Round 244 (the second review's private side, 7): no answer, or the server's own failure, does not say the report
      // was not posted: it may have been written before the failure. The grower's reports are read: found under this
      // draft, it was posted; not found, or not read, it is said as not known, never as not posted.
      if (!r || r.status >= 500) {
        const m = (await myReports().catch(() => null))?.body.reports?.find((x) => x.draft === d && x.state !== 'withdrawn' && x.report);
        if (!m) { msg = r ? `The server answered ${r.status}; whether the report was posted is not known. It is under My reports if it was; posting again replaces it, never adds a second.` : 'No answer from the server; whether the report was posted is not known. It is under My reports if it was; posting again replaces it, never adds a second.'; return; }
        r = { status: 200, body: { ok: true, rid: m.rid, state: m.state, photo: m.photo, first: false, held: null } };
      }
      if (r.status !== 200 || !r.body.ok) { msg = r.body.error ?? `Not posted: the server answered ${r.status}.`; return; }
      // The draft and the report's address kept with the plant, so a later change replaces this report and its page says its state.
      if (subjectId) await collection.put('setting', `${DRAFT_PREFIX}${subjectId}`, { draft: d, rid: r.body.rid, reportKind: kind });
      // Round 191 (65.12): a report from memory is kept with the collection by its draft, so My reports can change it on any device.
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
      msg = sent ? 'The report may have been posted: see My reports. Posting again replaces it, never adds a second.' : 'Posting needs a connection. The report is kept here as it is; nothing is posted later by itself.';
    } finally {
      busy = false;
    }
  }
  function saveCopy() {
    const a = document.createElement('a');
    const { draft: _, ...copy } = report;
    a.href = URL.createObjectURL(new Blob([JSON.stringify(copy, null, 1)], { type: 'application/json' }));
    a.download = `grower-report-${species.name.replace(/\s+/g, '-').toLowerCase()}-${today}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const asCard = $derived({ id: collection.grower?.key ? 'you' : 'you', name: shownName ?? 'You', reports: 1, recognised: null });
  /** The preview's setting (the preview opens only once both are chosen). */
  const settingLine = $derived(`${settingWords(report.setting)}, ${hemisphere}ern hemisphere`);
  /** Round 256 (the UX hand-off's 93.7): the form's foot as sentences; while something is still to choose it says so
   *  ("where it grows to choose above, hemisphere to choose below" read as a template left unfilled). */
  const footLine = $derived.by(() => {
    const todo = [(memory ? mSetting : settingNow) ? '' : 'where it grows', hemisphere ? '' : 'your hemisphere'].filter(Boolean);
    const said = todo.length ? `Still to choose: ${todo.join(', ')}.` : `${settingLine[0].toUpperCase()}${settingLine.slice(1)}.`;
    return `${said} Open to reuse with credit.`;
  });
</script>

{#snippet hemiField()}
  <fieldset class="hemi" id="r-hemi"><legend class="eyebrow">Which hemisphere do you grow in?</legend><label><input type="radio" name="hemi" value="north" checked={hemisphere === 'north'} onchange={() => (hemiChosen = 'north')} /> Northern</label> <label><input type="radio" name="hemi" value="south" checked={hemisphere === 'south'} onchange={() => (hemiChosen = 'south')} /> Southern</label>{#if hemiFrom}<span class="faint small" id="r-hemi-from">{hemiFrom}</span>{/if}</fieldset>
{/snippet}

{#snippet box(id: 'r-words' | 'r-wrong', ask: string)}
  {@const left = 1500 - (id === 'r-words' ? words : wrong).length}
  <label class="field words"><span>{ask}</span>{#if id === 'r-words'}<textarea {id} rows="4" maxlength="1500" bind:value={words} aria-describedby="{id}-left"></textarea>{:else}<textarea {id} rows="4" maxlength="1500" bind:value={wrong} aria-describedby="{id}-left"></textarea>{/if}</label>
  <p class="faint small left" id="{id}-left" aria-live="polite">{left <= 200 ? `${left} characters left` : ''}</p>
{/snippet}

{#if step === 'form'}
  <!-- A field the browser itself refuses (a number past its limit) inside the closed fold could not take the focus, and
       the press did nothing: the fold opens first (round 406). -->
  <form class="rform" id="report-form" oninvalidcapture={refused} onsubmit={(e) => { e.preventDefault(); void toPreview(); }}>
    {#if restoredDraft}<p class="small kept" id="r-draft-back">Your draft{restoredDay ? ` from ${restoredDay}` : ''} is back, as you left it. <button class="linkish" type="button" id="r-start-again" onclick={startAgain}>Start again</button></p>{/if}
    {#if since.chips.length || since.nowRecord}
      <div class="small kept" id="r-draft-since">
        <p>The {batch ? "batch's" : "plant's"} record has changed since.{since.nowRecord ? ' The report is now from your record.' : ''}{since.chips.length ? ' New or changed in it; tap one to leave it out:' : ''}</p>
        {#if since.chips.length}<div class="chips">{#each chips.filter((c) => c.held && since.chips.includes(c.k)) as c (c.k)}{@const off = c.optin ? !optIn.has(c.k) : leaveOut.has(c.k)}<button type="button" class="rchip" class:out={off} aria-pressed={!off} data-since={c.k} onclick={() => (c.optin ? toggleIn(c.k) : toggle(c.k))}>{c.label} <span aria-hidden="true">{off ? '+' : '×'}</span><span class="sr">{off ? ', left out: tap to put it back' : ': tap to leave it out'}</span></button>{/each}</div>{/if}
      </div>
    {/if}
    <div class="sechead"><span class="eyebrow">{report.basis === 'memory' ? 'From memory' : 'From your record'}</span><span class="faint small">said on the report's face</span></div>
    {#if !memory && report.basis === 'memory'}<p class="faint small" id="r-why-memory">A report is from your record once {batch ? "the batch's" : "the plant's"} log holds lines on two days or more. The day you got it does not count, nor does a last watering or repotting that an imported sheet brought. The days your entry does hold are still shown, and said to be from your record.</p>{/if}
    {#if was}<p class="small" id="r-changing">You are changing the report posted on {utcDay(was.posted)}. Posting replaces it at the same address.</p>{/if}
    <div class="memgrid first">
      {#if memory}
        <label class="field"><span>Where it grew</span><select id="m-setting" bind:value={mSetting}><option value="" disabled>Choose…</option>{#each SETTINGS as s (s.k)}<option value={s.k}>{cap(settingWords(s.k))}</option>{/each}</select></label>
      {:else}
        <label class="field"><span>Where it grows {#if settingRead}<span class="faint">(from {plant ? "the plant's" : "the batch's"} space; change it if it is wrong)</span>{:else}<span class="faint">(the record does not say)</span>{/if}</span>
          <select id="r-setting" bind:value={settingChosen}>{#if settingRead}<option value="">{cap(settingWords(settingRead))}</option>{:else}<option value="" disabled>Choose…</option>{/if}{#each SETTINGS.filter((s) => s.k !== settingRead) as s (s.k)}<option value={s.k}>{cap(settingWords(s.k))}</option>{/each}</select></label>
      {/if}
      <label class="field"><span>{report.setting === 'seasons' ? `How long ${past ? 'had' : batch ? 'have' : 'has'} ${it} been grown so?` : `How long ${past ? 'had' : batch ? 'have' : 'has'} ${it} stood there?`} <span class="faint">(in years, optional)</span></span><input id="r-stood" type="number" inputmode="decimal" min="0" max="100" step="any" bind:value={stood} aria-describedby={stoodAsk ? 'r-stood-ask' : undefined} /></label>
      {#if stoodAsk}<p class="bad small stoodask" role="alert" id="r-stood-ask">{stoodAsk}</p>{/if}
    </div>
    {#if memory && kind === 'growing'}
      <label class="check"><input id="m-alive" type="checkbox" bind:checked={mAlive} /> Still alive</label>
    {/if}
    {#if nothingUp}<p class="small" id="r-nothing-up">Nothing in this batch is recorded as up yet, so a growing report has no plants to speak of. <a href="/propagation/{encodeURIComponent(batch!.id)}">Record its germination</a>, or, if none came up, write a loss report.</p>{/if}
    {@render box('r-words', `How ${past ? 'did' : 'do'} you grow ${batch ? 'them' : 'it'}, and what happened?`)}
    {#if hasClimate}<p class="faint small" id="r-words-habitat">If you {past ? 'did' : 'do'} anything the habitat's figures on the plant's page would not suggest, say that too.</p>{/if}
    {#if fromNote}<p class="faint small" id="r-words-note">Opened with the note on the Died line of your record. It is yours to change; nothing is sent until you post.</p>{/if}
    {@render box('r-wrong', 'What went wrong, or what did you lose?')}
    <!-- Round 436 (an outside review): "Never posted: your town" is true of the record's fields, not of what is typed. -->
    <p class="small" id="r-open">Readers see everything you type here, including any place you name.</p>
    <!-- Round 189 (65.23): the hemisphere stays a choice, kept with the name you sign with; a wrong tap can be undone.
         Round 256 (the UX hand-off's 98): it is asked before the months, which are the fold's (round 406). -->
    {@render hemiField()}

    <details class="figures" id="r-figures" bind:open={figures}>
      <summary>{#if held}<span id="r-held">{held}</span> <span class="more">Open to see all of it, leave any of it out, or add {past ? `what you think killed ${batch ? 'them' : 'it'}, ` : ''}water, light, or a photograph (optional)</span>{:else}Add more (optional): {past ? `what you think killed ${batch ? 'them' : 'it'}, how you watered` : 'how you water'}, light, coldest night, pot and mix, a photograph{/if}</summary>
      <div class="figin">
        <!-- Round 411: /growers says a report holds the watering and the light, and no box asked for either in words. -->
        <label class="field"><span>How often {past ? 'did' : 'do'} you water it, in summer and in winter? <span class="faint">(optional)</span></span><textarea id="r-water-words" rows="2" maxlength={LIMITS.short} bind:value={waterWords}></textarea></label>
        <label class="field"><span>Where {past ? 'did' : 'does'} its light come from? <span class="faint">(optional)</span></span><textarea id="r-light-words" rows="2" maxlength={LIMITS.short} bind:value={lightWords}></textarea></label>
        {#if !memory}
          <div class="sechead"><span class="eyebrow">What your record holds</span><span class="faint small">tap to leave one out</span></div>
          <p class="faint small" id="r-kept-hint">A dashed one opens where to record it; this report is kept as you left it.</p>
          <div class="chips" id="record-chips">
            {#each chips as c (c.k)}
              {#if c.held}
                {@const off = c.optin ? !optIn.has(c.k) : leaveOut.has(c.k)}
                <button type="button" class="rchip" class:out={off} aria-pressed={!off} data-chip={c.k} onclick={() => (c.optin ? toggleIn(c.k) : toggle(c.k))}>{c.label} <span aria-hidden="true">{off ? '+' : '×'}</span><span class="sr">{off ? (c.optin ? ', left out until you tick it: tap to put it in' : ', left out: tap to put it back') : ', in the report: tap to leave it out'}</span></button>
              {:else if c.add}
                <a class="rchip dashed" href={c.add} data-chip={c.k} onclick={() => saveDraft()}>{c.label} <span aria-hidden="true">+</span><span class="sr">: not in your record; opens where to record it, and this report is kept as you left it</span></a>
              {/if}
            {/each}
          </div>
        {:else}
          <div class="memgrid">
            <label class="field"><span>How it was raised <span class="faint">(optional)</span></span><select id="m-raised" bind:value={mRaised}><option value="">Not said</option>{#each RAISED as r (r.k)}<option value={r.k}>{cap(r.label)}</option>{/each}</select></label>
            <label class="field"><span>When you got it <span class="faint">(optional)</span></span><input id="m-since" type="month" bind:value={mSince} /></label>
            {#if ageGiven}<label class="field"><span>How long held, in years <span class="faint">(as you gave it before)</span></span><input id="m-age" type="number" inputmode="decimal" min="0" max="100" step="any" bind:value={mAge} /></label>{/if}
            {#if kindNow === 'loss'}<label class="field"><span>The month it was lost <span class="faint">(optional)</span></span><input id="m-lost" type="month" max={today.slice(0, 7)} bind:value={mLost} /></label>{/if}
            <label class="field"><span>Its winter minimum, in {tempUnit(u)} <span class="faint">(optional)</span></span><input id="m-floor" type="number" step="0.5" min={u === 'us' ? -58 : -50} max={u === 'us' ? 122 : 50} bind:value={mFloor} /></label>
            <label class="field"><span>The coldest night it came through, in {tempUnit(u)} <span class="faint">(optional)</span></span><input id="m-cold" type="number" step="0.5" min={u === 'us' ? -76 : -60} max={u === 'us' ? 122 : 50} bind:value={mCold} /></label>
          </div>
          <fieldset class="months field" id="m-dry"><legend class="lbl">Months kept dry <span class="faint">(optional)</span></legend><div class="mgrid">{#each MON as mo, i (mo)}<button type="button" class="mchip" aria-pressed={mDry.includes(i + 1)} onclick={() => (mDry = toggleMonth(mDry, i + 1))}>{mo}</button>{/each}</div></fieldset>
          {#if !noFlowers}<fieldset class="months field" id="m-flower"><legend class="lbl">Months it flowered <span class="faint">(optional)</span></legend><div class="mgrid">{#each MON as mo, i (mo)}<button type="button" class="mchip" aria-pressed={mFlower.includes(i + 1)} onclick={() => (mFlower = toggleMonth(mFlower, i + 1))}>{mo}</button>{/each}</div></fieldset>{/if}
          <p class="faint small">Each is said on the report as from memory, and counted apart from records.</p>
        {/if}
        {#if report.cold?.cameThrough}<label class="field"><span>What covered it on its coldest night? <span class="faint">(optional)</span></span><input id="r-cover" type="text" maxlength={LIMITS.cover} bind:value={cover} /></label>{/if}
        {#if report.kind === 'loss'}
          <div class="sechead"><span class="eyebrow">What you think killed {batch ? 'them' : 'it'}</span></div>
          <div class="chips" role="radiogroup" aria-label="What you think killed it">
            {#each CAUSES as c (c.k)}<button type="button" class="rchip pick" class:on={cause === c.k} aria-pressed={cause === c.k} onclick={() => (cause = cause === c.k ? '' : c.k)}>{c.label}</button>{/each}
            <button type="button" class="rchip pick" class:on={cause === 'other'} aria-pressed={cause === 'other'} onclick={() => (cause = cause === 'other' ? '' : 'other')}>Other…</button>
          </div>
          {#if cause === 'other'}<label class="field"><span>In a word or two</span><input id="cause-other" type="text" maxlength="40" bind:value={causeOther} /></label>{/if}
        {/if}

        <div class="sechead"><span class="eyebrow">Medium</span><span class="faint small">{plant ? 'kept on the plant for next time' : ''}</span></div>
        <label class="check" id="r-mounted-l"><input id="r-mounted" type="checkbox" bind:checked={mounted} /> Mounted, or grown with no medium</label>
        {#if !mounted}<MediumFields bind:value={medium} id="r-med" potLabel="Pot" />{/if}

        <!-- Round 187 (65.10, 65.2): what the grower states, each optional and said on the card as theirs. -->
        <div class="sechead"><span class="eyebrow">What you state</span><span class="faint small">optional; said on the report as yours</span></div>
        <div class="memgrid">
          <label class="field"><span>Water</span><select id="r-water" bind:value={water}><option value="">Not said</option>{#each WATERS as w (w.k)}<option value={w.k}>{cap(w.label)}</option>{/each}</select></label>
          {#if SUN_SETTINGS.has(report.setting)}
            <label class="field"><span>{report.setting === 'seasons' ? 'Sun, in summer' : 'Sun'}</span><select id="r-sun" bind:value={sunKind}><option value="">Not said</option>{#each SUNS as s (s.k)}<option value={s.k}>{cap(s.label)}</option>{/each}</select></label>
            {#if sunKind === 'shade'}<label class="field"><span>Shade cloth, % <span class="faint">(optional)</span></span><input id="r-sun-pct" type="number" min="1" max="99" step="1" bind:value={sunPct} /></label>{/if}
          {/if}
          <label class="field"><span>Your zone <span class="faint">(USDA)</span></span><select id="r-usda" bind:value={() => zoneUsda, (v) => (usdaChosen = v)}><option value="">Not said</option>{#each USDA as z (z)}<option value={z}>{z}</option>{/each}</select></label>
          <label class="field"><span>Your climate <span class="faint">(Köppen)</span></span><select id="r-koppen" bind:value={() => zoneKoppen, (v) => (koppenChosen = v)}><option value="">Not said</option>{#each KOPPEN as [k, w] (k)}<option value={k}>{k}, {w}</option>{/each}</select></label>
        </div>
        <p class="faint small" id="r-zone-hint">Your zone or class, chosen here, is kept with the name you sign with. Your hemisphere, and a zone or class you choose, are shown on the report. Your town and its coordinates are not: they stay on this device.</p>

        {#if was?.photo}
          <div class="sechead"><span class="eyebrow">The photograph posted with it</span></div>
          <div class="chips" role="radiogroup" aria-label="The photograph posted with it" id="r-photo-was">
            <button type="button" class="rchip pick" class:on={photoKeep && !photoPick} aria-pressed={photoKeep && !photoPick} onclick={() => { photoKeep = true; photoPick = null; photoData = null; }}>Keep it</button>
            <button type="button" class="rchip pick" class:on={!photoKeep && !photoPick} aria-pressed={!photoKeep && !photoPick} onclick={() => { photoKeep = false; photoPick = null; photoData = null; }}>Remove it</button>
            {#if photoChoices.length}<span class="faint small">or choose another below</span>{/if}
          </div>
        {/if}
        {#if photoChoices.length}
          <div class="sechead"><span class="eyebrow">A photograph</span><span class="faint small">optional</span></div>
          <div class="photos">
            {#each photoChoices as p (p.id)}
              <button type="button" class="pchoice" class:on={photoPick === p.id} aria-pressed={photoPick === p.id} onclick={() => { photoPick = photoPick === p.id ? null : p.id; photoData = null; if (photoPick) photoKeep = false; }}>{#if thumbs[p.id]}{@const objectUrl = thumbs[p.id]}<img src={objectUrl} alt="" />{/if}<span>{p.label}</span><span class="sr"> photograph, {p.d}</span></button>
            {/each}
            <p class="faint small">From this {batch ? "batch's" : "plant's"} photographs. Where it was taken is removed.</p>
          </div>
          {#if photoPick || photoKeep}<label class="field"><span>Caption <span class="faint">(optional)</span></span><input id="r-caption" type="text" maxlength="80" bind:value={caption} /></label>{/if}
        {/if}

        {#if memory}
          <div class="sechead"><span class="eyebrow">A photograph</span><span class="faint small">optional; from this device</span></div>
          {#if mPhotoUrl}
            {@const objectUrl = mPhotoUrl}
            <div class="photos"><img class="mphoto" src={objectUrl} alt="The photograph chosen" /><button class="btn" type="button" id="m-photo-drop" onclick={dropDevicePhoto}>Remove it</button></div>
            <label class="field"><span>The month it was taken</span><input id="m-photo-month" type="month" max={today.slice(0, 7)} bind:value={mPhotoMonth} /></label>
            <label class="field"><span>Caption <span class="faint">(optional)</span></span><input id="r-caption" type="text" maxlength="80" bind:value={caption} /></label>
          {:else}
            <label class="field"><span class="sr">Choose a photograph</span><input id="m-photo" type="file" accept="image/*" onchange={fromDevice} /></label>
          {/if}
          <p class="faint small">Made again on this device: where it was taken and the rest of the file's details are removed.</p>
        {/if}
      </div>
    </details>

    <p class="foot small">{#if signed}Signed <b>{signed}</b>.{' '}{/if}{footLine}{#if signed} <button class="linkish" type="button" onclick={() => { nameDraft = signed ?? ''; step = 'name'; }}>Change</button>{/if}</p>
    {#if msg}<p class="bad small" role="alert" id="r-msg">{msg}</p>{/if}
    <button class="btn pri wide" type="submit" id="r-preview" disabled={busy}>Preview</button>
    <p class="faint small" id="r-nothing-yet">{signed ? 'Nothing is posted until you press Post on the next screen.' : 'You choose a name next. Nothing is posted until you press Post on the screen after it.'}</p>
  </form>
{:else if step === 'name'}
  <form class="rform sheet" id="first-sheet" onsubmit={chooseName}>
    <h2 class="sheeth">Choose the name you sign with</h2>
    <label class="field"><span>Your name, as readers will see it</span><input id="g-name" type="text" minlength="2" maxlength="40" autocomplete="nickname" bind:value={nameDraft} /></label>
    <p class="small" id="g-nickname">A nickname will do.</p>
    {#if nameMsg}<p class="bad small" role="alert">{nameMsg}</p>{/if}
    <p class="small">A key made on this device signs what you post. It is kept with your collection: it is in your backup, and it syncs. If you lose your collection and have no backup, your reports stay and you can no longer change them.</p>
    <p class="faint small">No email, no password, nothing else is asked.</p>
    <div class="actions"><button class="btn" type="button" onclick={() => (step = 'form')}>Back</button><button class="btn pri" type="submit" id="g-name-go">Go on to the preview</button></div>
  </form>
{:else if step === 'preview'}
  <div class="rform" id="report-preview">
    <p class="small"><button class="linkish" type="button" onclick={() => (step = 'form')}>‹ Back to the report</button></p>
    <h2 class="sheeth">This is the whole report</h2>
    <p class="muted">It will read like this on the species page.</p>
    <ReportCard {report} grower={asCard} posted={new Date().toISOString()} rid="draft" temp={t} link={false} photo={photoData ? `data:image/jpeg;base64,${photoData}` : null} />
    <div class="sechead"><span class="eyebrow">Everything that is posted</span></div>
    <ul class="small" id="posted-list">
      <li>The lines above{report.words || report.wrong ? ', your words' : ''}{report.waterWords || report.lightWords ? ', your answers on water and light' : ''}{report.photo ? ' and one photograph' : ''}</li>
      <li><b>{settingLine}</b>{report.climate ? `, ${[report.climate.koppen, report.climate.usda ? `zone ${report.climate.usda}` : ''].filter(Boolean).join(', ')}` : ''}</li>
      <li id="r-signed">Signed <b>{shownName}</b> <button class="linkish" type="button" id="r-name-change" onclick={() => { nameDraft = signed ?? ''; step = 'name'; }}>Change the name</button>{#if heldName && heldName !== signed}<span class="faint" id="r-name-waits">{` Your new name, ${signed}, shows once the editor has read it.`}</span>{/if}</li>
      <li id="r-dated">Dated <b>{dayPosted}</b><span class="faint">{dayHere === dayPosted ? ', the day in UTC, as every report is' : `, the day in UTC, as every report is; where you are it is ${dayHere}`}</span></li>
      <li id="r-licence">Free to reuse with credit (CC BY 4.0)</li>
    </ul>
    <div class="sechead"><span class="eyebrow">These private fields are left out</span></div>
    <p class="small" id="never-list">{cap(NEVER.join(', '))}.</p>
    <p class="small">By posting you say this is your own experience with your own plant, and that anyone may reuse it with credit. <a href="/about/posting" target="_blank" rel="noopener" id="r-terms">The posting terms</a> <span class="faint">(open in a new tab; this preview stays)</span></p>
    {#if msg}<p class="bad small" role="alert" id="r-msg">{msg}</p>{/if}
    {#if PAGE_IN_DEMO}<p class="small" id="r-example">{EXAMPLE_NO_POST}</p>
    {:else}<button class="btn pri wide" type="button" id="r-post" disabled={busy} onclick={post}>Post the report</button>{/if}
    <button class="btn wide" type="button" onclick={saveCopy}>Save a copy instead</button>
    {#if first}<p class="faint small">This is your first, so the editor reads it before it appears. One person reads first reports, by hand, and there is no set time. You can change or withdraw it from this device at any time.</p>{/if}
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
        <li><span class="eyebrow">Once it is read</span>{#if memory}It appears for everyone, and <a href="/growers/mine">My reports</a> says so.{:else}It appears for everyone. This {batch ? "batch's" : "plant's"} page will say so.{/if}</li>
        <li><span class="eyebrow">After your first</span>Your later reports appear at once. A photograph waits for the editor, until the editor trusts your photographs.</li>
      {/if}
    </ol>
    {#if posted?.slug}<a class="btn pri wide" href="/species/{posted.slug}#s-growers">See it on the species page</a>{/if}
    <a class="btn wide" href={back.href}>{back.label}</a>
    {#if !memory}<p class="faint small">Change or withdraw it from this {batch ? "batch's" : "plant's"} page. Your grower's key is kept with your collection: it is in your backup and it syncs.</p>{/if}
  </div>
{/if}

<style>
  .rform { display: grid; gap: 10px; max-width: 34rem; }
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
  .rchip.dashed { border-style: dashed; border-color: var(--ink3); background: none; color: var(--ink2); }
  .rchip.pick { border-color: var(--rule); background: var(--card); }
  .rchip.pick.on { background: var(--ink); color: var(--bg); border-color: var(--ink); }
  .memgrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr)); gap: 8px 14px; }
  .memgrid.first { align-items: end; } /* one label in two lines beside one in one: the boxes stand level */
  .words textarea { width: 100%; }
  .field.words > span:first-child { color: var(--ink); font-weight: 600; font-size: var(--fs-base); letter-spacing: 0; text-transform: none; }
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
  .hemi { border: 0; padding: 0; display: flex; gap: 14px; flex-wrap: wrap; align-items: center; }
  .foot { border-top: 1px solid var(--rule); padding-top: 10px; margin: 6px 0 0; }
  .wide { width: 100%; justify-content: center; min-height: 46px; }
  .sheeth { margin: 4px 0; }
  .postedbox { background: var(--accent-soft); border: 1px solid var(--accent); border-radius: var(--r-sm); padding: 12px 14px; margin: 0; }
  .next { list-style: none; padding: 0 0 0 12px; border-left: 3px solid var(--accent-soft); display: grid; gap: 10px; }
  .next li { display: grid; gap: 2px; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
