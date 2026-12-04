<script lang="ts">
  /**
   * Writing and posting a grower's report (round 142; GROWERS rounds 38 and 39): one screen, and the record does most of
   * it. From a plant, a batch, or memory; a growing report or, after a loss, a loss report.
   *
   * - From your record, as chips: each read by rule (`fromRecord`); a tap leaves one out, another puts it back. A chip the
   *   record cannot fill shows dashed with a plus and opens the place to record it; it is not in the report until then.
   * - The medium: round 138's group, written to the plant when the report is posted.
   * - One box for what the grower has learned; one photograph, the plant's latest or first, made again on this device so
   *   nothing of where it was taken goes with it.
   * - The foot: the name signed with, the setting and hemisphere, the licence; "Preview"; nothing leaves this device until
   *   "Post the report" on the next screen. Before a grower's first preview, the sheet that asks the name and says what the
   *   key is.
   * - The preview: the card exactly as the species page draws it, everything posted and what is never posted (the
   *   allow-list and the never-list, read from round 139's code), the words a post says, "Post the report", "Save a copy
   *   instead".
   * - After posting: what happens now. Without a connection: the draft is kept and nothing is posted later by itself.
   */
  import { untrack } from 'svelte';
  import { collection } from '$lib/db/collection.svelte';
  import { accNo, sowNo, type Accession, type Sowing } from '$lib/db/types';
  import { units } from '$lib/ui/units.svelte';
  import { temp } from '$core/units';
  import { site } from '$lib/ui/site.svelte';
  import { localDate } from '$core/dates';
  import { fromRecord, settingAlong, batchAlive, type Chip } from './from-record';
  import { checkReport, REPORT_FORMAT, CAUSES, SETTINGS, RAISED, NEVER, type Report, type Setting, type Raised, type Cause } from './report';
  import { fromFlat, isSet, toFlat, problem as mediumProblem, type Medium } from '$core/medium';
  import MediumFields from '$lib/ui/grow/MediumFields.svelte';
  import ReportCard from './ReportCard.svelte';
  import { ageWords, settingWords, raisedWords, utcDay } from './card';
  import { growerKeys, postingOpen, sendReport, myReports, EXAMPLE_NO_POST } from './client';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import { nameProblem, cleanName, draftFor } from './key';
  import { processImage } from '$lib/photo/process';
  import { stripJpegMeta } from '$lib/photo/strip';

  let { plant = null, batch = null, species, kind = 'growing', lostOn = null, lostCause = null, back }: {
    plant?: Accession | null;
    batch?: Sowing | null;
    species: { key: string; name: string; slug?: string | null };
    kind?: 'growing' | 'loss';
    lostOn?: string | null;
    /** The death line's own cause; chosen only where it is exactly one of the causes (round 39). */
    lostCause?: string | null;
    back: { href: string; label: string };
  } = $props();

  const subjectId = $derived(plant?.id ?? batch?.id ?? null);
  const memory = $derived(!subjectId);
  const u = $derived(units.current);
  const t = (c: number) => temp(c, u, 1);

  /* ---- the draft: one id for every later change to this report (GROWERS 33 a) ---- */
  // Round 173 (the review hand-off's 64.3): a plant's or a batch's draft is a keyed hash of the record's id and the kind
  // under the grower's key (`draftFor`), made when the report is posted, since the key is made then; it was the record's
  // id, which holds the device's id and the millisecond the record was made. A report from memory has a random one. The
  // preview never shows it, and "Save a copy" leaves it out.
  const DRAFT_PREFIX = 'report-';
  const kept = $derived(subjectId ? collection.settingRecord(`${DRAFT_PREFIX}${subjectId}`) : null);
  const newDraft = () => 'd' + [...crypto.getRandomValues(new Uint8Array(10))].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('');
  let memoryDraft = $state(newDraft());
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
  let hemiChosen = $state<'north' | 'south' | null>(null);
  const hemisphere = $derived<'north' | 'south' | null>(hemiChosen ?? (site.current ? (site.current.lat < 0 ? 'south' : 'north') : space?.lat != null ? (space.lat < 0 ? 'south' : 'north') : null));

  let leaveOut = $state<Set<Chip>>(new Set());
  const toggle = (c: Chip) => { const n = new Set(leaveOut); if (n.has(c)) n.delete(c); else n.add(c); leaveOut = n; };

  // From memory: the chips picked by hand.
  let mSetting = $state<Setting>('greenhouse');
  let mRaised = $state<Raised | ''>('');
  let mSince = $state('');
  let mAge = $state<string | number | null>('');
  let mAlive = $state(untrack(() => kind === 'growing'));

  let medium = $state<Medium>(untrack(() => fromFlat(plant ?? batch)));
  let words = $state('');
  let cause = $state<Cause | 'other' | ''>(untrack(() => lostCause && CAUSES.some((c) => c.label.toLowerCase() === lostCause!.trim().toLowerCase()) ? CAUSES.find((c) => c.label.toLowerCase() === lostCause!.trim().toLowerCase())!.k : ''));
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
      ? ({ format: REPORT_FORMAT, draft, kind, basis: 'memory', subject: 'plant', species: { key: species.key, name: species.name }, written: today, setting: mSetting, hemisphere: hemisphere ?? 'north', status: { state: kind === 'loss' || !mAlive ? 'lost' : 'alive', ...(numberOf(mAge) != null ? { ageMonths: Math.round(numberOf(mAge)! * 12) } : {}) }, licence: 'CC-BY-4.0', ...(mRaised ? { raised: mRaised } : {}), ...(/^\d{4}-\d{2}$/.test(mSince) ? { since: mSince } : {}) } as Report)
      : fromRecord({ kind, draft, written: today, species: { key: species.key, name: species.name }, plant: plant ?? undefined, batch: batchIn, events, space, path, setting: settingNow, hemisphere: hemisphere ?? 'north', lostOn: lostOn ?? undefined, photos: photos.length, leaveOut });
    const m = isSet(medium) && (medium.step || medium.pct != null) && !leaveOut.has('medium') ? toFlat(medium) : null;
    const out: Report = { ...base, ...(memory && kind === 'loss' ? { kind: 'loss' as const } : {}) };
    delete out.medium;
    if (m?.medStep) out.medium = { step: m.medStep, ...(m.medPct != null ? { pct: m.medPct } : {}), ...(m.medParts ? { parts: m.medParts } : {}), ...(m.medOther ? { other: m.medOther } : {}), ...(m.medPot ?? batch?.container ? { pot: (m.medPot ?? batch?.container)!.slice(0, 60) } : {}), ...(m.medWhy ? { why: m.medWhy } : {}) };
    if (out.kind === 'loss' && cause) out.cause = cause === 'other' ? (causeOther.trim() ? { other: causeOther.trim().slice(0, 40) } : undefined) : cause; else delete out.cause;
    if (!out.cause) delete out.cause;
    if (words.trim()) out.words = words.trim().slice(0, 1500); else delete out.words;
    if (photoPick) out.photo = { month: (photos.find((p) => p.id === photoPick)?.d ?? today).slice(0, 7), ...(caption.trim() ? { caption: caption.trim().slice(0, 80) } : {}) };
    else if (photoKeep && was?.report?.photo) out.photo = { month: was.report.photo.month, ...(caption.trim() ? { caption: caption.trim().slice(0, 80) } : {}) };
    else delete out.photo;
    return out;
  });
  const numberOf = (v: string | number | null) => (v === '' || v == null ? null : Number.isFinite(Number(v)) ? Number(v) : null);

  /** The chips, each with what it says and whether the record holds it; the dashed ones open the place to record it. */
  const full = $derived(memory ? null : fromRecord({ kind, draft, written: today, species, plant: plant ?? undefined, batch: batchIn, events, space, path, setting: settingNow, hemisphere: hemisphere ?? 'north', lostOn: lostOn ?? undefined, photos: photos.length }));
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const chips = $derived.by(() => {
    if (!full) return [];
    const at = plant ? `/plants/${encodeURIComponent(plant.id)}` : batch ? `/propagation/${encodeURIComponent(batch.id)}` : '';
    const sp = plant?.locationId ? `/places/${encodeURIComponent(plant.locationId)}` : '';
    const c: Array<{ k: Chip; label: string; held: boolean; add?: string }> = [
      { k: 'raised', label: full.raised ? cap(raisedWords(full.raised)) : 'How it was raised', held: !!full.raised, add: `${at}?edit=1` },
      { k: 'since', label: full.since ? `${full.raised === 'seed' ? 'Sown' : 'Since'} ${MON[Number(full.since.slice(5, 7)) - 1]} ${full.since.slice(0, 4)}` : 'Since when', held: !!full.since, add: `${at}?edit=1` },
      ...(batch ? [{ k: 'count' as Chip, label: full.count?.alive != null ? `${full.count.alive} alive` : full.count?.lost != null ? `${full.count.lost} of ${full.count.of} lost` : 'How many', held: !!full.count }] : []),
      { k: 'light', label: full.light ? [full.light.hours != null ? `${full.light.hours} h a day` : '', full.light.ppfd != null ? `${full.light.ppfd} µmol/m²/s` : ''].filter(Boolean).join(', ') : 'Light', held: !!full.light, add: sp },
      { k: 'watered', label: full.watered ? `Watered every ${full.watered.medianDays} days` : 'Watered (three gaps or more)', held: !!full.watered, add: at },
      { k: 'dryMonths', label: full.watered?.dryMonths ? `Dry ${full.watered.dryMonths.map((m) => MON[m - 1]).join(' ')}` : 'Months kept dry', held: !!full.watered?.dryMonths, add: sp },
      { k: 'floor', label: full.cold?.floorC != null ? `Space no colder than ${t(full.cold.floorC)}` : 'How cold the space gets', held: full.cold?.floorC != null, add: sp },
      { k: 'coldest', label: full.cold?.cameThrough ? `Came through ${t(full.cold.cameThrough.lowC)}` : 'A cold night', held: !!full.cold?.cameThrough, add: at ? `${at}#cold-nights` : '' },
      { k: 'flowered', label: full.flowered ? (full.flowered.ageMonths != null ? `First flowered at ${ageWords(full.flowered.ageMonths)}` : 'Has flowered') : 'Flowered', held: !!full.flowered, add: at },
      // Round 161 (the look hand-off's 55 e): the counts that stand behind the report, one chip; a tap leaves them out.
      ...(full.evidence ? [{ k: 'evidence' as Chip, label: `Counts from the record: ${[full.evidence.waterings ? `${full.evidence.waterings} waterings` : '', full.evidence.repots ? `${full.evidence.repots} repots` : '', full.evidence.photos ? `${full.evidence.photos} photographs` : ''].filter(Boolean).join(', ')}`, held: true }] : [])
    ];
    return c;
  });
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---- a change: what was posted, loaded (round 173; 64.7) ---- */
  // A plant or batch whose report this device posted opens its form on that report: the words, the cause, the caption,
  // the setting, the chips left out, and the photograph kept unless the grower removes or replaces it.
  let was = $state<{ rid: string; posted: string; report: Report | null; photo: boolean } | null>(null);
  let photoKeep = $state(false);
  $effect(() => {
    const rid = typeof kept?.rid === 'string' ? kept.rid : null;
    if (!rid || was || kept?.reportKind !== kind) return;
    void myReports().then((r) => {
      const m = r?.body.reports?.find((x) => x.rid === rid && x.state !== 'withdrawn' && x.state !== 'down');
      if (!m?.report) return;
      const p = m.report;
      was = { rid, posted: m.posted, report: p, photo: !!p.photo };
      words = p.words ?? '';
      if (p.cause) { if (typeof p.cause === 'object') { cause = 'other'; causeOther = p.cause.other; } else cause = p.cause; }
      caption = p.photo?.caption ?? '';
      photoKeep = !!p.photo;
      if (p.setting && p.setting !== settingRead) settingChosen = p.setting;
      if (full) {
        const absent = new Set<Chip>();
        const has: Record<string, boolean> = { raised: !!p.raised, since: !!p.since, count: !!p.count, light: !!p.light, watered: !!p.watered, dryMonths: !!p.watered?.dryMonths, floor: p.cold?.floorC != null, coldest: !!p.cold?.cameThrough, flowered: !!p.flowered, evidence: !!p.evidence, medium: !!p.medium };
        for (const c of chips) if (c.held && has[c.k] === false) absent.add(c.k);
        if (has.medium === false && full.medium) absent.add('medium');
        leaveOut = absent;
      }
    }).catch(() => { /* offline: the form opens empty, as before, and says nothing it does not know */ });
  });

  /* ---- the steps ---- */
  let step = $state<'form' | 'name' | 'preview' | 'posted'>('form');
  let nameDraft = $state(collection.grower?.name ?? '');
  let nameMsg = $state('');
  let msg = $state('');
  let busy = $state(false);
  let posted = $state<{ state: string; first: boolean; photo: string | null; slug: string | null; held: string | null } | null>(null);
  const signed = $derived(collection.grower?.name ?? null);
  const first = $derived(!collection.grower?.key || !signed);

  async function toPreview() {
    msg = '';
    const q = isSet(medium) ? mediumProblem(medium) : null;
    if (q) { msg = q.text; return; }
    if (!hemisphere) { msg = 'Say which hemisphere you grow in.'; return; }
    if (!memory && !settingNow) { msg = 'Say where it grows: the record does not.'; return; }
    if (nothingUp) { msg = 'Nothing in this batch is recorded as up yet. Record its germination first, or, if none came up, write a loss report.'; return; }
    const c = checkReport(report);
    if (!c.ok) { msg = `This cannot be posted as it stands: ${c.why}.`; return; }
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
    try {
      const open = await postingOpen();
      if (!open.open) { msg = open.words ?? 'Reports are not being taken yet.'; return; }
      const k = await growerKeys(true);
      const d = subjectId ? (draft !== memoryDraft ? draft : await draftFor(k!.key, subjectId, kind)) : memoryDraft;
      const r = await sendReport({ ...report, draft: d }, signed, photoData, photoKeep && !photoData);
      if (r.status !== 200 || !r.body.ok) { msg = r.body.error ?? `Not posted: the server answered ${r.status}.`; return; }
      // The draft and the report's address kept with the plant, so a later change replaces this report and its page says its state.
      if (subjectId) await collection.put('setting', `${DRAFT_PREFIX}${subjectId}`, { draft: d, rid: r.body.rid, reportKind: kind });
      const had = collection.settingRecord(POSTED)?.keys;
      const keys = Array.isArray(had) ? (had as string[]) : [];
      if (!keys.includes(species.key)) await collection.put('setting', POSTED, { keys: [...keys, species.key] });
      // What was set here is written to the plant (GROWERS 38).
      if (plant && isSet(medium)) await collection.put('accession', plant.id, toFlat(medium));
      posted = { state: r.body.state ?? 'waiting', first: !!r.body.first, photo: r.body.photo ?? null, slug: species.slug ?? null, held: r.body.held ?? null };
      step = 'posted';
    } catch {
      msg = 'Posting needs a connection. The report is kept here as it is; nothing is posted later by itself.';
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
  const left = $derived(1500 - words.length);
  const asCard = $derived({ id: collection.grower?.key ? 'you' : 'you', name: signed ?? 'You', reports: 1, recognised: null });
  const settingLine = $derived(`${memory || settingNow ? settingWords(report.setting) : 'where it grows to choose above'}, ${hemisphere ? `${hemisphere}ern hemisphere` : 'hemisphere to choose below'}`);
</script>

{#if step === 'form'}
  <form class="rform" id="report-form" onsubmit={(e) => { e.preventDefault(); void toPreview(); }}>
    {#if !memory}
      <div class="sechead"><span class="eyebrow">From your record</span><span class="faint small">tap to leave one out</span></div>
      <div class="chips" id="record-chips">
        {#each chips as c (c.k)}
          {#if c.held}
            <button type="button" class="rchip" class:out={leaveOut.has(c.k)} aria-pressed={!leaveOut.has(c.k)} data-chip={c.k} onclick={() => toggle(c.k)}>{c.label} <span aria-hidden="true">{leaveOut.has(c.k) ? '+' : '×'}</span><span class="sr">{leaveOut.has(c.k) ? ', left out: tap to put it back' : ', in the report: tap to leave it out'}</span></button>
          {:else if c.add}
            <a class="rchip dashed" href={c.add} data-chip={c.k}>{c.label} <span aria-hidden="true">+</span><span class="sr">: not in your record; opens where to record it</span></a>
          {/if}
        {/each}
      </div>
      <label class="field"><span>Where it grows {#if settingRead}<span class="faint">(from {plant ? "the plant's" : "the batch's"} space; change it if it is wrong)</span>{:else}<span class="faint">(the record does not say)</span>{/if}</span>
        <select id="r-setting" bind:value={settingChosen}>{#if settingRead}<option value="">{cap(settingWords(settingRead))}</option>{:else}<option value="" disabled>Choose…</option>{/if}{#each SETTINGS.filter((s) => s.k !== settingRead) as s (s.k)}<option value={s.k}>{cap(settingWords(s.k))}</option>{/each}</select></label>
      {#if nothingUp}<p class="small" id="r-nothing-up">Nothing in this batch is recorded as up yet, so a growing report has no plants to speak of. <a href="/propagation/{encodeURIComponent(batch!.id)}">Record its germination</a>, or, if none came up, write a loss report.</p>{/if}
    {:else}
      <div class="sechead"><span class="eyebrow">From memory</span><span class="faint small">said on the report's face</span></div>
      <div class="memgrid">
        <label class="field"><span>Where it grew</span><select id="m-setting" bind:value={mSetting}>{#each SETTINGS as s (s.k)}<option value={s.k}>{cap(settingWords(s.k))}</option>{/each}</select></label>
        <label class="field"><span>How it was raised <span class="faint">(optional)</span></span><select id="m-raised" bind:value={mRaised}><option value="">Not said</option>{#each RAISED as r (r.k)}<option value={r.k}>{cap(r.label)}</option>{/each}</select></label>
        <label class="field"><span>Since <span class="faint">(optional)</span></span><input id="m-since" type="month" bind:value={mSince} /></label>
        <label class="field"><span>How long held, in years <span class="faint">(optional)</span></span><input id="m-age" type="number" min="0" max="100" step="0.5" bind:value={mAge} /></label>
        {#if kind === 'growing'}<label class="check"><input id="m-alive" type="checkbox" bind:checked={mAlive} /> Still alive</label>{/if}
      </div>
    {/if}

    {#if report.kind === 'loss'}
      <div class="sechead"><span class="eyebrow">What you think killed {batch ? 'them' : 'it'}</span></div>
      <div class="chips" role="radiogroup" aria-label="What you think killed it">
        {#each CAUSES as c (c.k)}<button type="button" class="rchip pick" class:on={cause === c.k} aria-pressed={cause === c.k} onclick={() => (cause = cause === c.k ? '' : c.k)}>{c.label}</button>{/each}
        <button type="button" class="rchip pick" class:on={cause === 'other'} aria-pressed={cause === 'other'} onclick={() => (cause = cause === 'other' ? '' : 'other')}>Other…</button>
      </div>
      {#if cause === 'other'}<label class="field"><span>In a word or two</span><input id="cause-other" type="text" maxlength="40" bind:value={causeOther} /></label>{/if}
    {/if}

    <div class="sechead"><span class="eyebrow">Medium</span><span class="faint small">{plant ? 'kept on the plant for next time' : ''}</span></div>
    <MediumFields bind:value={medium} id="r-med" potLabel="Pot" />

    <div class="sechead"><span class="eyebrow">{report.kind === 'loss' ? 'What happened' : 'What you have learned'}</span></div>
    <label class="field words"><span class="sr">{report.kind === 'loss' ? 'What happened' : 'What you have learned'}</span><textarea id="r-words" rows="6" maxlength="1500" bind:value={words} placeholder={report.kind === 'loss' ? 'As far as you can tell.' : "What do you do that the habitat's figures would not suggest? What went wrong? What would you tell someone starting?"} aria-describedby="r-left"></textarea></label>
    <p class="faint small" id="r-left" aria-live="polite">{left <= 200 ? `${left} characters left` : ''}</p>

    {#if was?.photo}
      <div class="sechead"><span class="eyebrow">The photograph posted with it</span></div>
      <div class="chips" role="radiogroup" aria-label="The photograph posted with it" id="r-photo-was">
        <button type="button" class="rchip pick" class:on={photoKeep && !photoPick} aria-pressed={photoKeep && !photoPick} onclick={() => { photoKeep = true; photoPick = null; photoData = null; }}>Keep it</button>
        <button type="button" class="rchip pick" class:on={!photoKeep && !photoPick} aria-pressed={!photoKeep && !photoPick} onclick={() => { photoKeep = false; photoPick = null; photoData = null; }}>Remove it</button>
        {#if photoChoices.length}<span class="faint small">or choose another below</span>{/if}
      </div>
    {/if}
    {#if was}<p class="small" id="r-changing">You are changing the report posted on {utcDay(was.posted)}. Posting replaces it at the same address.</p>{/if}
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

    {#if !hemisphere}
      <fieldset class="hemi"><legend class="eyebrow">Which hemisphere do you grow in?</legend><label><input type="radio" name="hemi" value="north" onchange={() => (hemiChosen = 'north')} /> Northern</label> <label><input type="radio" name="hemi" value="south" onchange={() => (hemiChosen = 'south')} /> Southern</label></fieldset>
    {/if}

    <p class="foot small">{#if signed}Signed <b>{signed}</b> · {/if}{settingLine} · open to reuse with credit{#if signed} <button class="linkish" type="button" onclick={() => { nameDraft = signed ?? ''; step = 'name'; }}>Change</button>{/if}</p>
    {#if msg}<p class="bad small" role="alert" id="r-msg">{msg}</p>{/if}
    <button class="btn pri wide" type="submit" id="r-preview" disabled={busy}>Preview</button>
    <p class="faint small">Nothing leaves this device until you post it on the next screen.</p>
  </form>
{:else if step === 'name'}
  <form class="rform sheet" id="first-sheet" onsubmit={chooseName}>
    <h2 class="sheeth">Choose the name you sign with</h2>
    <label class="field"><span>Your name, as readers will see it</span><input id="g-name" type="text" minlength="2" maxlength="40" autocomplete="nickname" bind:value={nameDraft} /></label>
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
      <li>The lines above{report.words ? ', your words' : ''}{report.photo ? ' and one photograph' : ''}</li>
      <li><b>{settingLine}</b>{report.climate ? `, ${[report.climate.koppen, report.climate.usda ? `zone ${report.climate.usda}` : ''].filter(Boolean).join(', ')}` : ''}</li>
      <li>Signed <b>{signed}</b> · reuse with credit (CC BY 4.0)</li>
    </ul>
    <div class="sechead"><span class="eyebrow">Never posted</span></div>
    <p class="small" id="never-list">{cap(NEVER.join(', '))}.</p>
    <p class="small">By posting you say this is your own experience with your own plant, and that anyone may reuse it with credit.</p>
    {#if msg}<p class="bad small" role="alert" id="r-msg">{msg}</p>{/if}
    {#if PAGE_IN_DEMO}<p class="small" id="r-example">{EXAMPLE_NO_POST}</p>
    {:else}<button class="btn pri wide" type="button" id="r-post" disabled={busy} onclick={post}>Post the report</button>{/if}
    <button class="btn wide" type="button" onclick={saveCopy}>Save a copy instead</button>
    {#if first}<p class="faint small">This is your first, so the editor reads it before it appears. You can change or withdraw it from this device at any time.</p>{/if}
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
        <li><span class="eyebrow">Once it is read</span>It appears for everyone. This {batch ? "batch's" : "plant's"} page will say so.</li>
        <li><span class="eyebrow">After your first</span>Your later reports appear at once. A photograph is always looked at first.</li>
      {/if}
    </ol>
    {#if posted?.slug}<a class="btn pri wide" href="/species/{posted.slug}#s-growers">See it on the species page</a>{/if}
    <a class="btn wide" href={back.href}>{back.label}</a>
    {#if !memory}<p class="faint small">Change or withdraw it from this {batch ? "batch's" : "plant's"} page. Your grower's key is kept with your collection: it is in your backup and it syncs.</p>{/if}
  </div>
{/if}

<style>
  .rform { display: grid; gap: 10px; max-width: 34rem; }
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
  .words textarea { width: 100%; }
  .photos { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
  .pchoice { width: 84px; height: 84px; border: 2px solid var(--rule); border-radius: var(--r-sm); background: var(--sunk); position: relative; padding: 0; overflow: hidden; cursor: pointer; }
  .pchoice.on { border-color: var(--accent); }
  .pchoice img { width: 100%; height: 100%; object-fit: cover; }
  .pchoice span:not(.sr) { position: absolute; left: 4px; bottom: 2px; font-size: var(--fs-xs); color: var(--bg); text-shadow: 0 0 3px #000; }
  .hemi { border: 0; padding: 0; display: flex; gap: 14px; flex-wrap: wrap; align-items: center; }
  .foot { border-top: 1px solid var(--rule); padding-top: 10px; margin: 6px 0 0; }
  .wide { width: 100%; justify-content: center; min-height: 46px; }
  .sheeth { margin: 4px 0; }
  .postedbox { background: var(--accent-soft); border: 1px solid var(--accent); border-radius: var(--r-sm); padding: 12px 14px; margin: 0; }
  .next { list-style: none; padding: 0 0 0 12px; border-left: 3px solid var(--accent-soft); display: grid; gap: 10px; }
  .next li { display: grid; gap: 2px; }
  .linkish { border: 0; background: none; padding: 0; font: inherit; color: var(--link, var(--accent)); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
