<script lang="ts">
  import NotHere from '$lib/ui/grow/NotHere.svelte'; // round 177 (70.14)
  import { imgUrl } from '$core/img';
  import LossOffer from '$lib/growers/LossOffer.svelte';
  import PlantReportLine from '$lib/growers/PlantReportLine.svelte';
  import MomentOffer from '$lib/growers/MomentOffer.svelte';
  import { batchMoments, batchLossAsked, lossAnswered, restoredWithin } from '$lib/growers/moments';
  import MediumFields from '$lib/ui/grow/MediumFields.svelte';
  import { emptyMedium, fromFlat, toFlat, isSet as mediumSet, problem as mediumProblem, mediumLine, pottedMedium, type Medium } from '$core/medium';
  import { readSetting, writeSetting } from '$lib/ui/stored';
  import Parked from '$lib/ui/Parked.svelte';
  import { restoredWords } from '$lib/ui/held-words';
  import ReplacedNotes from '$lib/ui/ReplacedNotes.svelte';
  import { units } from '$lib/ui/units.svelte';
  import { localDate } from '$core/dates';
  import { temp, tempUnit, cToF, bottomHeat as heatCheck, numberOrNull } from '$core/units';
  import { plural } from '$core/words';
  import { page } from '$app/state';
  import { accNo, sowNo } from '$lib/db/types';
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import { prefs } from '$lib/ui/prefs.svelte';
  import { collection } from '$lib/db/open';
  import Opening from '$lib/db/Opening.svelte';
  import { CLOSED_WORDS } from '$lib/db/demo';
  import WaitingRecord from '$lib/ui/WaitingRecord.svelte';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import { settlePlaces } from '$lib/ui/places-pending';
  import LocationPicker from '$lib/ui/LocationPicker.svelte';
  import { slugify, speciesSlug } from '$core/names';
  import { EVENT_LABEL, PROP_METHODS, inPots, kindOf, type PropMethod, type Provenance } from '$lib/db/types';
  import { setCrumb } from '$lib/ui/crumb.svelte';
  import { entriesFor } from '$lib/ui/index.svelte';
  import type { IndexEntry } from '$lib/server/dossiers';
  import PhotoImg from '$lib/ui/PhotoImg.svelte';
  import PhotoAdd from '$lib/ui/PhotoAdd.svelte';
  import Lightbox from '$lib/ui/Lightbox.svelte';
  import { photoLabel } from '$lib/ui/photo-label';
  import ToggleGroup from '$lib/ui/ToggleGroup.svelte';
  import { focusNext } from '$lib/ui/focus';
  import { toast } from '$lib/ui/toast.svelte';
  import { today as day } from '$lib/ui/day.svelte';
  import RefPhotoOffer from '$lib/ui/RefPhotoOffer.svelte';
  import { plantHref, batchHref } from '$lib/db/links';
  import PlantName from '$lib/ui/PlantName.svelte';
  import { plantLabel } from '$lib/ui/plant-label';
  import type { Sowing } from '$lib/db/types';
  // Round eighty-seven, F4 and F5: the cross the seed came from, the graft's stock, the checkpoints and the losses by cause.
  import PlantRef from '$lib/ui/grow/PlantRef.svelte';
  import { crossOf, linkId } from '$lib/db/lineage';
  import { checkpointsOf, lossesByCause, LOSS_CAUSES } from '$lib/ui/grow/checkpoints';
  onMount(() => collection.load());
  const param = $derived(page.params.id!);
  /** Every live batch the address names: several under one number are listed to choose from, by identity, never one picked by load order (round sixty). */
  const choices = $derived(collection.ready ? (collection.withNumber('sowing', param) as Sowing[]) : []);
  const s = $derived(choices.length === 1 ? choices[0] : undefined);
  const waiting = $derived(s ? undefined : collection.waiting('sowing', param));
  const id = $derived(s?.id ?? param);
  const m = $derived(PROP_METHODS.find((x) => x.k === s?.method) ?? (s?.method ? { k: s.method, label: s.method, unit: 'units', veg: false } : PROP_METHODS[0])); // a method this build does not know is shown by its word (round thirty, 1)
  const st = $derived(collection.sowingStats(id));
  /** Round 189 (65.26): a batch's losses asked about only when given up, or half or more of those up lost. */
  const lossAsk = $derived(!!s && batchLossAsked({ failed: s.status === 'failed', germinated: st.germinated, lost: st.lost }));
  const events = $derived(collection.events(id));
  // The number repair's note on a batch whose latest stamp is marked is dated by the day the repair was written, when the
  // note carries that time (round sixty-three; outside review B9): read from the log when the lines change, by line.
  let lineDates = $state<Map<string, string>>(new Map());
  let linesAsked = 0;
  $effect(() => {
    void events;
    const seq = ++linesAsked;
    collection.recordedLineDates(id).then((m) => { if (seq === linesAsked) lineDates = m; }, () => {});
  });
  // The lines in the order of the dates they show, newest first, as the plant page orders its timeline: a repair note
  // shown under the day it was written sat among lines of its stored day, months back (round sixty-three; the fix pass, R2 9).
  const shownEvents = $derived([...events].sort((a, b) => (lineDates.get(b.id) ?? b.d).localeCompare(lineDates.get(a.id) ?? a.d) || b.id.localeCompare(a.id)));
  /** The line the batch's start is shown before: the first, newest first, dated before the start (a typed date); null when none is, and the start is last (round eighty-two; the independent review's 16). */
  const startBefore = $derived(s?.sown ? (shownEvents.find((e) => (lineDates.get(e.id) ?? e.d) < s!.sown)?.id ?? null) : null);
  const raised = $derived(collection.raisedFrom(id));
  const photos = $derived(collection.photosOfSowing(id));
  let lightbox = $state<number | null>(null);
  const parent = $derived(s?.parentAcc ? collection.accession(s.parentAcc) : undefined);
  /** The cross the seed was sown from, read through its line (validated on read: a line that is no cross is none). */
  const crossFrom = $derived(s?.cross ? crossOf(collection.event(s.cross)) : null);
  const stockOf = $derived(s?.method === 'graft' ? linkId(s.stockAcc) : null);
  /** Each count with what was in the pot that day, and the losses by what the grower said caused them (round eighty-seven, F5). */
  /** Round 432: spores, whose count is the pots sown: no share of them, and more young plants than pots. */
  const pots = $derived(inPots(s?.method));
  const counted = $derived(events.some((e) => e.t === 'germinate'));
  const checkpoints = $derived(s ? checkpointsOf(events, pots ? null : s.count) : []);
  const causes = $derived(lossesByCause(events));
  const today = () => localDate();
  // A batch of cuttings is not sown and does not germinate: the verbs and the count's name follow the method
  // (round twenty-three, 15). The record kinds and event types underneath are unchanged.
  const upWord = $derived(m.veg ? 'struck' : 'up');
  const countFirst = $derived(m.veg ? 'Count what has struck first' : pots ? 'Count the young plants first' : 'Count the seedlings first');
  const eventLabel = (t: string) => (t === 'germinate' ? (m.veg ? 'Struck count' : pots ? 'Young plants counted' : 'Germination count') : (EVENT_LABEL[t as keyof typeof EVENT_LABEL] ?? t));
  let idx = $state<IndexEntry | undefined>(undefined);
  let thumbFailed = $state(false);
  $effect(() => {
    if (s) {
      setCrumb([{ label: 'Propagation', href: '/propagation' }, { label: `${sowNo(s)} · ${s.taxonName}` }]);
      entriesFor([speciesSlug(s.taxonName)]).then((m) => (idx = m?.get(speciesSlug(s.taxonName))));
    }
    return () => setCrumb([]);
  });

  // The batch believes what it is told, so what it is told is checked: a date on or after the sowing and not in the
  // future, a count that cannot exceed what went in or fall below what was already counted, a loss or a potting that
  // cannot exceed what is in the pot. Each refusal is a sentence under the form, never a silent no.
  const dateProblem = (d: string, what: string): string | null => {
    if (!d) return `Give the ${what} a date.`;
    if (d > today()) return `${what[0].toUpperCase()}${what.slice(1)} dated ${d} is in the future.`;
    if (s && d < s.sown) return `${what[0].toUpperCase()}${what.slice(1)} dated ${d} is before the ${m.veg ? 'batch was started' : 'sowing'} on ${s.sown}.`;
    // A potting or a loss takes from what a count put in the pot, so it cannot be dated before the first count that found anything (round twenty-eight, 6).
    if ((what === 'potting' || what === 'loss') && st.firstUp && d < st.firstUp) return `${what[0].toUpperCase()}${what.slice(1)} dated ${d} is before the first count that found anything ${upWord}, on ${st.firstUp}.`;
    return null;
  };
  /**
   * What was in the pot on a day: the latest count up to that day, less what had been potted or lost by then. A count
   * on the same day comes first. `without` leaves one count out, for the question "could this count go?" (round twenty-nine, 5).
   */
  const inPotOn = (d: string, without?: string): number => {
    const ev = collection.events(id).filter((e) => e.id !== without && e.d <= d);
    const counts = ev.filter((e) => e.t === 'germinate').map((e) => e.n ?? 0);
    const up = counts.length ? Math.max(...counts) : 0;
    return up - ev.filter((e) => e.t === 'potup' || e.t === 'loss').reduce((n, e) => n + (e.n ?? 0), 0);
  };
  /**
   * A potting or a loss of n on day d must fit what was in the pot that day and on every later day something was potted
   * or lost: taking 2 on the 12th from a pot that was emptied on the 20th leaves the 20th at −2 (round twenty-nine, 5; round thirty, R2-4).
   */
  const fitsOn = (d: string, n: number, what: string): string => {
    const days = [d, ...collection.events(id).filter((e) => (e.t === 'potup' || e.t === 'loss') && e.d > d).map((e) => e.d)];
    for (const day of days) {
      const had = inPotOn(day);
      if (n > had) return day === d ? `Only ${Math.max(0, had)} ${had === 1 ? 'was' : 'were'} in the pot on ${d} by the counts recorded; ${what} ${n} cannot be dated then.` : `${what[0].toUpperCase()}${what.slice(1)} ${n} on ${d} would leave the pot short on ${day}, when only ${Math.max(0, had)} ${had === 1 ? 'was' : 'were'} left by the counts recorded.`;
    }
    return '';
  };
  /** A count can go only if, on every day something was potted or lost, the counts that remain still cover it: the batch never says 0 up and 2 potted (round twenty-nine, 5: judged by date, not by totals). */
  const canDropCount = (eventId: string): boolean => collection.events(id).filter((e) => e.t === 'potup' || e.t === 'loss').every((e) => inPotOn(e.d, eventId) >= 0);
  /* germination count */
  let gd = $state(day.current);
  let gn = $state<number | '' | null>(''); // null once a typed figure is cleared
  let gnote = $state('');
  let gmsg = $state('');
  let countBusy = false;
  /**
   * Growers count what is in the pot, while the log keeps the total up so far. In "In the pot now" the figure typed is
   * what is there on the count's date, and the total is that plus what had been potted up and lost by then; the sum is
   * shown before saving, and the total is what is checked and recorded (round fifty-eight; the grower review).
   * The choice is remembered on this device only, as a convenience; nothing about it goes in the log.
   */
  let gmode = $state<'total' | 'now'>('total');
  onMount(() => { try { if (readSetting('cultifolio.countMode', 'device') === 'now') gmode = 'now'; } catch { /* fine */ } });
  function setCountMode(v: 'total' | 'now') {
    gmode = v;
    gmsg = '';
    writeSetting('cultifolio.countMode', 'device', v);
  }
  /** Potted up and lost on or before a day: the same reading of the log as inPotOn, so a count dated back is summed against that day's figures, not today's. */
  const outBy = (d: string) => { const ev = collection.events(id).filter((e) => e.d <= d); const sum = (t: string) => ev.filter((e) => e.t === t).reduce((n, e) => n + (e.n ?? 0), 0); return { potted: sum('potup'), lost: sum('loss') }; };
  const gNow = $derived(gn == null || gn === '' || !Number.isFinite(Number(gn)) || Number(gn) < 0 ? null : Math.floor(Number(gn)));
  const gOut = $derived(gmode === 'now' && s ? outBy(gd || today()) : { potted: 0, lost: 0 });
  /** What the count records: the figure as typed, or in the pot plus potted up plus lost. */
  const gTotal = $derived(gNow == null ? null : gmode === 'now' ? gNow + gOut.potted + gOut.lost : gNow);
  async function count(e: SubmitEvent) {
    e.preventDefault();
    if (countBusy || !s || gn == null || gn === '' || gn < 0 || gTotal == null) return;
    const n = gTotal; // whole seedlings: 2.5 is 2, as on the Add form (round fifty-eight; the grower review)
    // The same checks on the total in either mode; in "In the pot now" the sentence shows the sum it judged.
    const said = gmode === 'now' ? `${gNow} in the pot, ${gOut.potted} potted up and ${gOut.lost} lost make ${n} ${upWord},` : `${n} is`;
    gmsg = dateProblem(gd, 'count') ?? (n > s.count && !pots ? `${said} more than the ${s.count} that went in; edit the batch if the count was wrong.` : n < st.germinated ? (gmode === 'now' ? `${said} fewer than the ${st.germinated} already counted; record what died or went missing as losses first.` : `${n} is fewer than the ${st.germinated} already counted; the count is the total ${upWord} so far, so record losses instead.`) : '');
    if (gmsg) return;
    countBusy = true;
    try {
      await collection.addEvent({ acc: id, d: gd, t: 'germinate', n, note: gnote.trim() || null });
    } finally {
      countBusy = false;
    }
    toast.show(gmode === 'now' ? `Recorded: ${n} ${upWord} so far (${gNow} in the pot).` : `Recorded: ${n} ${upWord} so far.`);
    gn = ''; gnote = '';
  }
  /* loss */
  let ld = $state(day.current);
  let ln = $state<number | '' | null>('');
  let lcause = $state('');
  let lmsg = $state('');
  let lossBusy = false;
  async function loss(e: SubmitEvent) {
    e.preventDefault();
    if (lossBusy || ln == null || ln === '' || ln < 1) return;
    const n = Number(ln);
    lmsg = dateProblem(ld, 'loss') ?? (n > st.remaining ? (st.remaining ? `Only ${st.remaining} in the pot to lose.` : `Nothing in the pot to lose: ${countFirst.toLowerCase()}.`) : fitsOn(ld, n, 'losing'));
    if (lmsg) return;
    lossBusy = true;
    try {
      await collection.addEvent({ acc: id, d: ld, t: 'loss', n, cause: lcause.trim() || null });
    } finally {
      lossBusy = false;
    }
    toast.show(`Recorded: ${n} lost.`);
    ln = ''; lcause = '';
  }
  /* pot up */
  let potting = $state(false);
  let pd = $state(day.current);
  let pn = $state<number | null>(1);
  let ploc = $state<string | null>(null);
  let pnote = $state('');
  /** Round 138: the plants take the batch's medium, unless the pot-up gives them one of their own. */
  let pOwnMed = $state(false);
  let pmed = $state<Medium>(emptyMedium());
  /** The batch's medium as a group, in its edit (round 138). */
  let seMed = $state<Medium>(emptyMedium());
  let seMedKey = $state(0);
  let potted = $state<string[]>([]);
  let pottedIds = $state<string[]>([]);
  let pmsg = $state('');
  let pottingBusy = $state(false);
  async function potUp(e: SubmitEvent) {
    e.preventDefault();
    if (pottingBusy) return; // a second submit while the first commits potted twice (round fifty-two, 3)
    const n = Math.floor(numberOrNull(pn) ?? 0); // whole plants: a cleared box or 0.5 is refused with a sentence, never a silent return (round fifteen, 10)
    // A number is never reused, so a slip here would burn numbers for good: the pot decides how many can be potted.
    pmsg = n < 1 ? 'Say how many to pot up: each gets a number that is never reused.' : (dateProblem(pd, 'potting') ?? (st.remaining < 1 ? `Nothing in the pot to pot up: ${countFirst.toLowerCase()}.` : n > st.remaining ? `Only ${st.remaining} in the pot; each potted plant gets a number that is never reused.` : fitsOn(pd, n, 'potting up')));
    if (pmsg) return;
    pottingBusy = true;
    try {
      await settlePlaces('p-loc'); // this form's own picker (round sixty-seven; triage-66 R12): a new place named and not yet added is made, and the seedlings go there
      if (pOwnMed && mediumProblem(pmed)) { pmsg = mediumProblem(pmed)!.text; return; }
      const made = await collection.potUp(id, n, { date: pd, locationId: ploc, note: pnote.trim() || null, medium: pOwnMed ? pmed : null });
      potted = made.map((a) => accNo(a));
      pottedIds = made.map((a) => a.id); // the labels link carries identities, as the plant page's Label does (round fifty-eight; the grower review)
      // No toast: the notice under the cards says the same, with the numbers as links (round fifty-one, 5).
      potting = false;
      pnote = '';
    } catch {
      /* lastWriteError is shown on the page; the form stays open (round fifteen, 9) */
    } finally {
      pottingBusy = false;
    }
  }
  /* note */
  let nd = $state(day.current);
  // The forms on this page are always open, so their default dates follow the calendar while the page stays open; a
  // date the grower typed is left alone (round twenty-four, 2).
  let dayDefault = day.current; // the forms and the store start from the same day, so a page opened just after midnight cannot be pulled back to yesterday by a store not yet ticked (round twenty-five, 7)
  $effect(() => {
    const t = day.current;
    if (t === dayDefault) return;
    if (gd === dayDefault) gd = t;
    if (ld === dayDefault) ld = t;
    if (pd === dayDefault) pd = t;
    if (nd === dayDefault) nd = t;
    dayDefault = t;
  });
  let ntext = $state('');
  let nmsg = $state('');
  async function note(e: SubmitEvent) {
    e.preventDefault();
    if (!ntext.trim()) return;
    nmsg = dateProblem(nd, 'note') ?? '';
    if (nmsg) return;
    await collection.addEvent({ acc: id, d: nd, t: 'note', note: ntext.trim() });
    ntext = '';
  }
  let confirmEvent = $state<string | null>(null);
  let confirmDone = $state(false); // Mark done with plants still in the pot asks first: done means nothing more will be potted from it (round twenty-eight, 10)
  /** Mark failed asks once and can be undone from the toast: it ends the batch in a tap (round forty-nine, 3). */
  let confirmFailed = $state(false);
  async function setStatus(status: 'active' | 'done' | 'failed') {
    // The change goes in the log, dated today, so the batch's own timeline says when and the page says it happened (round twenty-three, 16); status and line in one commit (round forty-nine, 1).
    const said = status === 'failed' ? 'Marked failed' : status === 'done' ? 'Marked done' : 'Reopened';
    const was = s?.status ?? 'active';
    const ev = await collection.addEventWith({ acc: id, d: today(), t: 'note', note: said }, 'sowing', id, { status });
    if (status === 'failed') toast.show(`${said}.`, 8000, { label: 'Undo', run: () => { void collection.addEventWith({ acc: id, d: today(), t: 'note', note: 'Reopened (undo)' }, 'sowing', id, { status: was }).then(() => collection.removeEvents([ev.id])).then(() => toast.show('Undone: the batch is open again.')); } });
    else toast.show(`${said}.`);
  }
  let confirmRemove = $state(false);
  async function remove() {
    if (raised.length) return;
    // The record's id read now, as on the plant page: once the batch is removed the page's `id` falls back to the address (round sixty-three).
    const id = s?.id ?? param, no = s ? sowNo(s) : id;
    await collection.remove('sowing', id);
    goto('/propagation');
    // One tap removed it; the toast on the list puts it back (round forty-nine, 3).
    toast.show(`${no} removed.`, 8000, { label: 'Undo', run: () => { void collection.restore('sowing', id).then((moved) => { const back = collection.sowing(id); void goto(back ? batchHref(back) : `/propagation/${encodeURIComponent(id)}`); if (moved) toast.show(restoredWords(moved, 'batch')); }); } });
  }

  /* edit */
  let editing = $state(false);
  let f = $state({ taxonName: '', cultivar: '', method: 'seed' as PropMethod, sown: '', count: 0, sourceFrom: '', sourceRef: '', fieldNumber: '', provenance: 'unknown' as Provenance, medium: '', container: '', treatment: '', bottomHeatC: '' as string | number | null, covered: false, locationId: null as string | null, notes: '' });
  let notesBaseStamp: string | null = null; // the notes the edit form opened on, so a text that arrives meanwhile is not written over as if seen (round twenty-six, 2)
  function startEdit() {
    if (!s) return;
    notesBaseStamp = collection.notesStamp('sowing', id);
    edMsg = '';
    seMed = fromFlat(s); seMedKey++;
    f = { taxonName: s.taxonName, cultivar: s.cultivar ?? '', method: s.method, sown: s.sown, count: s.count, sourceFrom: s.sourceFrom ?? '', sourceRef: s.sourceRef ?? '', fieldNumber: s.fieldNumber ?? '', provenance: s.provenance ?? 'unknown', medium: s.medium ?? '', container: s.container ?? '', treatment: s.treatment ?? '', bottomHeatC: s.bottomHeatC == null ? '' : String(units.current === 'us' ? +cToF(s.bottomHeatC).toFixed(1) : s.bottomHeatC), covered: s.covered ?? false, locationId: s.locationId ?? null, notes: s.notes ?? '' };
    editing = true;
  }
  let heatMsg = $state('');
  let edMsg = $state('');
  /** The edit form is checked as the log forms are: a start date in the future, or after a line already on the log, and a started count below what has been counted are refused with a sentence (round twenty-eight, 5). */
  const editProblem = (): string => {
    if (!s) return '';
    // Only what this edit typed is judged, as on the plant form: a batch whose stored date or count is already wrong (an older file) can still have its medium edited, and the wrong field corrected when the grower gets to it (round twenty-nine, 5).
    if (mediumProblem(seMed)) return mediumProblem(seMed)!.text;
    const sown = f.sown || s.sown;
    if (sown !== s.sown) {
      if (sown > today()) return `The ${m.veg ? 'start' : 'sowing'} date ${sown} is in the future.`;
      const first = events.reduce<string | null>((d, e) => (!d || e.d < d ? e.d : d), null);
      if (first && sown > first) return `The ${m.veg ? 'start' : 'sowing'} date ${sown} is after the batch's first log entry on ${first}.`;
    }
    const count = Math.max(1, Number(f.count) || s.count);
    if (count !== s.count && !inPots(f.method) && count < st.germinated) return `${count} started is fewer than the ${st.germinated} already counted ${upWord}.`;
    return '';
  };
  /** A Save under way: a second press writes nothing (round sixty-seven; triage-66 R11). */
  let saveBusy = $state(false);
  async function saveEdit() {
    if (saveBusy) return;
    saveBusy = true;
    try { await saveEditNow(); } catch { /* refused: the page says so from lastWriteError, and the form stays open */ } finally { saveBusy = false; }
  }
  async function saveEditNow() {
    if (!s) return;
    const heat = heatCheck(f.bottomHeatC, units.current); // the same check as the new-batch form: 77 does not save as 77 °C here either
    const known = PROP_METHODS.find((x) => x.k === f.method);
    const veg = known ? known.veg : null; // a method this build does not know says nothing about the provenance, so the edit leaves it alone (round thirty-three, 2)
    heatMsg = heat.msg;
    if (heatMsg) {
      document.getElementById('se-heat')?.focus();
      return;
    }
    edMsg = editProblem();
    if (edMsg) return;
    // This form's own picker only (round sixty-seven; triage-66 R12); a place that could not be made says why there, and nothing is saved.
    try { await settlePlaces('se-loc'); } catch { return; }
    if (!s) return;
    await collection.put('sowing', id, {
      taxonName: f.taxonName.trim() || s.taxonName, cultivar: f.cultivar.trim() || null, method: f.method, sown: f.sown || s.sown, count: Math.max(1, Number(f.count) || s.count),
      // The seed fields are kept whatever the method: a batch switched to cuttings by mistake keeps its seed source, lot and
      // field number for the switch back, and the page hides them while the method is vegetative (round twenty-eight, 2).
      // Only the provenance follows the method, since 'veg' is what a vegetative batch is and the seed select cannot show it.
      sourceFrom: f.sourceFrom.trim() || null, sourceRef: f.sourceRef.trim() || null, fieldNumber: f.fieldNumber.trim() || null,
      // A provenance the batch never had, left on the default, stays unset (round thirty-five, R1-5); unless the method is
      // vegetative, which says what the provenance is: 'veg', not null (round thirty-seven, R1 small).
      provenance: veg ? 'veg' : s.provenance == null && f.provenance === 'unknown' ? null : veg == null ? f.provenance : f.provenance === 'veg' ? 'unknown' : f.provenance,
      // Every line here is one field, on its own line: round twenty-seven's fix put this comment at the end of a line
      // that went on, and Medium and Container were never saved again (round twenty-eight, 1).
      medium: f.medium.trim() || null, container: f.container.trim() || null,
      ...(({ medPot: _p, ...rest }) => rest)(toFlat(seMed)),
      treatment: f.treatment.trim() || null, bottomHeatC: heat.c, covered: f.covered || null, locationId: f.locationId ?? null, notes: f.notes.trim() || null, notesBase: notesBaseStamp
    });
    editing = false;
  }
  const pct = (r: number | null) => (r == null ? '–' : `${Math.round(r * 100)}%`);
  /** Two records under one number, not yet repaired: a reading of the log does not write to it, so the grower asks (round fifty-six, 3). */
  const sharedWith = $derived(s && collection.ready ? collection.sharesNumber('sowing', s.id) : []);
  let renumbering = $state(false);
  /** Which of the records under the number the repair renumbers: said before the button, and the button does that and nothing else (round fifty-eight). */
  const plan = $derived(s && sharedWith.length ? collection.numberPlan('sowing', s.id) : null);
  const othersIds = $derived((plan ? [plan.keeper, ...plan.renumbered].filter((x) => x !== s?.id) : []).map((x) => { const o = collection.sowing(x); return { id: x, name: o ? plantLabel(o) : 'another batch' }; }));
  async function renumberShared() {
    if (!s || renumbering) return;
    const id = s.id, before = sowNo(s);
    renumbering = true;
    try {
      const ok = await collection.repairNumbers({ kind: 'sowing', no: before });
      if (!ok || collection.sharesNumber('sowing', id).length) {
        toast.show(`The number is still shared: ${collection.lastWriteError ?? 'the repair was not saved'}. Nothing else changed.`);
        return;
      }
      const now = collection.sowing(id);
      if (now && sowNo(now) !== before) {
        toast.show(`This batch is now ${sowNo(now)}; a note on it says why.`);
        if (param !== id) await goto(`/propagation/${encodeURIComponent(id)}`, { replaceState: true });
      } else toast.show(`${before} stays with this batch, recorded first; the other was given the next free number.`);
    } finally {
      renumbering = false;
    }
  }

</script>

<svelte:head><title>{s ? `${sowNo(s)} ${s.taxonName}` : param} · Cultifolio</title></svelte:head>

{#if collection.lastWriteError}
  <div class="notice err" role="alert" id="write-error">This change was not saved: {collection.lastWriteError}.{#if collection.lastWriteError !== CLOSED_WORDS}{' '}Free space or <a href="/backup">back up now</a>.{/if}</div><!-- the example closed in another tab is not a full phone (round sixty-nine; triage-68 X9; S-C5) -->
{/if}
{#if s && sharedWith.length}
  <!-- The other batch is a link by its identity (round sixty). -->
  {#snippet others()}{#each othersIds as o, i (o.id)}{i ? (i === othersIds.length - 1 ? ' and ' : ', ') : ''}<a href="/propagation/{encodeURIComponent(o.id)}">{o.name}</a>{/each}{/snippet}
  <div class="notice" id="shared-number">{#if plan?.keeper === s.id}{#if othersIds.length === 1}Another batch, {@render others()}, has{:else}{othersIds.length} other batches ({@render others()}) have{/if} the number {sowNo(s)} too: two devices gave it out while offline, or a file was merged in. This batch was recorded first and keeps it; renumbering gives {othersIds.length === 1 ? 'the other' : 'the others'} the next free number, with a note saying so.{:else}This batch shares the number {sowNo(s)} with {@render others()}, recorded before it: two devices gave it out while offline, or a file was merged in. Renumbering gives this batch the next free number, with a note saying so.{/if} <button class="btn" onclick={renumberShared} disabled={renumbering}>Renumber now</button></div>
{/if}
{#if !collection.ready}
  <Opening />
{:else if choices.length > 1}
  <h1 class="q" style="margin-top: 24px">{param}</h1>
  <p class="muted" id="number-chooser-why">{choices.length} batches have the number {param}: two devices gave it out while offline, or a file was merged in. Open the one you mean; its page offers to renumber it.</p>
  <ul class="chooser" id="number-chooser">
    {#each choices as c (c.id)}
      <li><a class="azrow accrow" href="/propagation/{encodeURIComponent(c.id)}"><span class="txt"><span class="nm"><span class="accno lead">{sowNo(c)}</span>{' '}<PlantName plant={c} /></span><span class="fam">{c.locationId && collection.placeOf(c.locationId) ? collection.locationName(c.locationId) : 'no space'} · started {c.sown}{c.status !== 'active' ? ` · ${c.status}` : ''}</span></span></a></li>
    {/each}
  </ul>
{:else if !s}
  <h1 class="q" style="margin-top: 24px">{param}</h1>
  {#if waiting}<WaitingRecord kind="sowing" label={param} {waiting} />{:else}<p class="muted">No batch with this number on this device.</p><NotHere what="batch" />{/if}
{:else}
  <!-- Round 183 (the review hand-off's 76.3): the species' photograph at its own size in a 320 px square beside the card on
       a desktop, where it was a 500 px photograph stretched to 1,080 by 220; on a phone it stays above. -->
  <div class="top" class:sp={!!idx?.thumb && prefs.referencePhotos && !thumbFailed}>
  <div class="hero">
    {#if idx?.thumb && prefs.referencePhotos && !thumbFailed}<img src={imgUrl(idx.thumb)} alt={s.taxonName} class="spthumb" onerror={() => (thumbFailed = true)} /><span class="cred">species photograph{idx.credit ? ` (${idx.credit})` : ''}</span>{:else if idx?.thumb && prefs.referencePhotos}<div class="ph empty" style="height: 120px">No photograph yet.</div>{:else}<div class="ph" style="height: auto; min-height: 120px; flex-direction: column; gap: 10px; padding: 16px 16px 56px">{m.label}{#if idx?.thumb && !prefs.referencePhotos}<RefPhotoOffer link what="a reference photograph" /><!-- one line, the host's disclosure behind it; the full choice is in Settings (round sixty; the grower review, §3) -->{/if}</div>{/if}
  </div>
  <div class="idcard">
    <div class="who">
      <h1 class="sci"><span class="accno big lead">{sowNo(s)}</span>{' '}<SpeciesName name={s.taxonName} />{#if s.cultivar}{' '}<span style="font-style: normal">‘{s.cultivar}’</span>{/if}{#if kindOf(s) !== 'species'}{' '}<span class="pill c" style="vertical-align: middle">{kindOf(s)}</span>{/if}</h1>
      {#if kindOf(s) === 'hybrid' && s.parentage}<p class="vern"><SpeciesName name={s.parentage} /></p>{/if}
      <p class="vern">
        {s.count} {m.unit} on {s.sown}
        {#if parent}{' '}from <a class="mono" href={plantHref(parent)}>{accNo(parent)}</a>{:else if s.sourceFrom}{' '}from {s.sourceFrom}{/if}{#if !m.veg && s.fieldNumber}{' · '}<span class="fnchip">{s.fieldNumber}</span>{/if}{#if !m.veg && s.sourceRef}{' · lot '}{s.sourceRef}{/if}
        {#if crossFrom}{' · '}<span id="batch-cross">seed from the cross <PlantRef id={crossFrom.seed} short /> × <PlantRef id={crossFrom.pollen} short />{crossFrom.d ? `, ${crossFrom.d}` : ''}</span>{:else if s.cross && collection.isRemoved('event', s.cross)}{' · '}<span id="batch-cross">from a cross: the line it came from was removed <button class="linkish" type="button" id="batch-cross-back" onclick={() => void collection.restore('event', s.cross!)}>Bring the line back</button></span>{:else if s.cross}{' · '}<span id="batch-cross">from a cross whose line is not on this device</span>{/if}
        {#if stockOf}{' · '}on stock <PlantRef id={stockOf} short />{/if}
        {#if !m.veg}{' · '}{@const w = pots ? 'spores' : 'seed'}{s.provenance === 'wild' ? `wild-collected ${w}` : s.provenance === 'f1' ? `${w} from F1 plants in cultivation` : s.provenance === 'fn' ? `${w} from cultivated plants` : `${pots ? 'spore' : 'seed'} provenance not stated`}{/if}
      </p>
      <div class="pills">
        <span class="pill {s.status === 'active' ? 'a' : s.status === 'failed' ? 'b' : ''}">{s.status === 'active' ? 'in progress' : s.status}</span>
        <span class="pill">{m.label}</span>
        {#if s.locationId}<a class="pill" href="/places/{s.locationId}">{collection.locationName(s.locationId)}</a>{/if}
        {#if s.bottomHeatC != null}<span class="pill w">bottom heat {temp(s.bottomHeatC, units.current, 1)}</span>{/if}
        {#if s.covered}<span class="pill c">covered</span>{/if}
      </div>
    </div>
    <div class="acts">
      <a class="btn" href="/species/{speciesSlug(s.taxonName)}">Species page</a>
      <a class="btn" href="/labels?batch={s.id}">Label</a>
      <button class="btn" onclick={startEdit}>Edit</button>
      {#if s.status === 'active'}
        {#if confirmDone}
          <span class="small" id="done-ask">{st.remaining} still in the pot:{' '}</span><button class="btn" id="done-yes" onclick={() => { confirmDone = false; setStatus('done'); }}>Mark done anyway</button><button class="btn" onclick={() => (confirmDone = false)}>Keep open</button>
        {:else}
          <button class="btn" onclick={() => (st.remaining > 0 ? (confirmDone = true, void focusNext('#done-yes')) : setStatus('done'))}>Mark done</button>
        {/if}
        {#if !raised.length}{#if confirmFailed}<button class="btn" id="failed-yes" onclick={() => { confirmFailed = false; setStatus('failed'); }}>Yes, mark failed</button><button class="btn" onclick={() => (confirmFailed = false)}>Keep open</button>{:else}<button class="btn" onclick={() => { confirmFailed = true; void focusNext('#failed-yes'); }}>Mark failed</button>{/if}{/if}
      {:else}
        <button class="btn" onclick={() => setStatus('active')}>Reopen</button>
      {/if}
    </div>
  </div>
  </div>

  {#if editing}
    <form class="cult editform" onsubmit={(e) => { e.preventDefault(); saveEdit(); }}>
      <label><span>Species</span><input id="se-name" type="text" bind:value={f.taxonName} /></label>
      <label><span>Cultivar</span><input id="se-cv" type="text" bind:value={f.cultivar} /></label>
      <!-- "this version of the app", not "this build", here and under Seed provenance (round fifty-eight; the accessibility review). -->
      <label><span>Method</span><select id="se-method" bind:value={f.method} onchange={() => { const k = PROP_METHODS.find((x) => x.k === f.method); if (k && f.provenance === 'veg' && !k.veg) f.provenance = 'unknown'; }}>{#if !PROP_METHODS.some((x) => x.k === f.method)}<option value={f.method}>{f.method} (a method this version of the app does not know)</option>{/if}{#each PROP_METHODS as pm}<option value={pm.k}>{pm.label}</option>{/each}</select></label>
      <label><span>Date</span><input id="se-date" type="date" bind:value={f.sown} /></label>
      <label><span>Started</span><input id="se-count" type="number" inputmode="numeric" min="1" bind:value={f.count} /></label>
      {#if !(PROP_METHODS.find((x) => x.k === f.method) ?? m).veg}
        <label><span>{inPots(f.method) ? 'Spores' : 'Seed'} from</span><input id="se-from" type="text" bind:value={f.sourceFrom} /></label>
        <label><span>Field number</span><input id="se-fn" type="text" bind:value={f.fieldNumber} placeholder="e.g. KK 1462" /></label>
        <label><span>Lot</span><input id="se-ref" type="text" bind:value={f.sourceRef} placeholder="the seller's or the exchange's lot number" /></label>
        <label><span>{inPots(f.method) ? 'Spores' : 'Seed'} provenance</span><select id="se-prov" bind:value={f.provenance}>{#if !['unknown', 'wild', 'f1', 'fn', 'veg'].includes(f.provenance)}<option value={f.provenance}>{f.provenance} (a word this version of the app does not know)</option>{/if}<option value="unknown">Not stated</option><option value="wild">Wild-collected {inPots(f.method) ? 'spores' : 'seed'} (plants raised will be F1)</option><option value="f1">{inPots(f.method) ? 'Spores' : 'Seed'} from F1 plants in cultivation (plants raised will be Fn)</option><option value="fn">{inPots(f.method) ? 'Spores' : 'Seed'} from cultivated plants (Fn)</option></select></label>
      {/if}
      <label><span>Medium</span><input id="se-medium" type="text" bind:value={f.medium} /></label>
      <label><span>Container</span><input id="se-container" type="text" bind:value={f.container} /></label>
      <div class="wide"><span class="lbl">How much of it is mineral, and its parts</span>{#key seMedKey}<MediumFields bind:value={seMed} id="se-med" pot={false} />{/key}</div>
      <label><span>Pre-treatment</span><input id="se-treat" type="text" bind:value={f.treatment} /></label>
      <label><span>Bottom heat {tempUnit(units.current)}</span><input id="se-heat" type="number" inputmode="decimal" step="0.5" bind:value={f.bottomHeatC} placeholder="blank if none" oninput={() => (heatMsg = '')} aria-invalid={!!heatMsg} aria-describedby={heatMsg ? 'se-heat-bad' : undefined} />{#if heatMsg}<span class="bad small" id="se-heat-bad">{heatMsg}</span>{/if}</label>
      <label class="row"><input id="se-covered" type="checkbox" bind:checked={f.covered} /> Covered</label>
      <div class="wide"><span class="lbl">Where</span><LocationPicker bind:value={f.locationId} id="se-loc" label="Where" /></div>
      <label class="wide"><span>Notes</span><textarea id="se-notes" rows="3" bind:value={f.notes}></textarea></label>
      {#if edMsg}<p class="bad small wide" id="se-msg" role="alert" style="margin: 0">{edMsg}</p>{/if}
      <div class="actions wide"><button class="btn" type="button" onclick={() => (editing = false)}>Cancel</button><button class="btn pri" type="submit" aria-disabled={saveBusy}>Save</button></div>
    </form>
  {/if}

  <Parked kind="sowing" id={id} />
  <div class="cards">
    <div class="card"><div class="lab">Day</div><div class="val">{st.days}</div><div class="sub">since {s.sown}</div></div>
    <div class="card"><div class="lab">{m.veg ? 'Struck' : pots ? 'Young plants up' : 'Germinated'}</div>{#if pots && !counted}<div class="val">–</div><div class="sub" id="spores-uncounted">{plural(s.count, 'pot', 'pots')} · no count of young plants</div>{:else}<div class="val">{st.germinated}{#if !pots}<span class="u">{' / '}{s.count}</span>{/if}</div>{#if !pots}<div class="gauge"><i style="width: {Math.min(100, (st.rate ?? 0) * 100)}%"></i></div>{/if}<div class="sub">{pots ? `from ${plural(s.count, 'pot', 'pots')}` : pct(st.rate)}{#if st.daysToFirst != null}{' · '}first at day {st.daysToFirst}{/if}</div>{/if}</div>
    <div class="card"><div class="lab">Potted up</div><div class="val">{st.potted}</div><div class="sub">{raised.length ? `${raised.length} numbered plant${raised.length === 1 ? '' : 's'}` : 'none yet'}</div></div>
    <div class="card"><div class="lab">{m.veg ? 'Struck, not yet potted' : 'Still in the pot'}</div>{#if !counted && !st.potted && !st.lost}<div class="val">–</div><div class="sub">not counted yet</div>{:else}<div class="val">{st.remaining}</div><div class="sub">{st.lost ? `${st.lost} lost` : 'no losses recorded'}</div>{/if}</div>
  </div>

  {#if st.overdrawn}
    <!-- Two devices that potted or counted losses from the same pot offline merge to more out than came up: said, not clamped to zero (round fifty-two, 3). -->
    <div class="notice err" id="overdrawn">{st.potted + st.lost} potted or lost against {st.germinated} counted up: {st.overdrawn} more than the pot held. Two devices may have potted the same {pots ? 'young plants' : 'seedlings'} while apart, or a count was missed; correct the count, or remove the line that is wrong.</div>
  {/if}
  {#if potted.length}
    <!-- New pots want labels: the notice opens the labels page with just these plants picked (round fifty-eight; the grower review). -->
    <div class="notice ok potnotice">Potted up {potted.length}: {#each potted as p, i}{#if i}{', '}{/if}{@const pr = pottedIds[i] ? collection.accession(pottedIds[i]) : undefined}<a class="mono" href={pr ? plantHref(pr) : `/plants/${p}`}>{p}</a>{/each}.{#if pottedIds.length}{' '}<a class="btn" id="potted-labels" href="/labels?acc={pottedIds.join(',')}">Print {pottedIds.length} {pottedIds.length === 1 ? 'label' : 'labels'}</a>{/if}</div>
  {/if}

  {#if s.status !== 'active'}
    <p class="empty" style="margin: 14px 0">This batch is {s.status === 'done' ? 'done' : 'marked failed'}; Reopen it to record more.</p>
  {:else}
  <div class="acts3">
    <form class="cult act" onsubmit={count}>
      <div class="sum">{m.veg ? 'Count what has struck' : pots ? 'Count young plants' : 'Count seedlings'} <span class="hint">{gmode === 'now' ? 'what is in the pot now' : `the total ${upWord} so far`}</span></div>
      <div class="fields">
        <!-- What the figure means, chosen by the grower; the log still records the total (round fifty-eight; the grower review). The one toggle group (round fifty-eight; the accessibility review). -->
        <ToggleGroup label="What the figure counts" options={[{ value: 'total', label: `Total ${upWord} so far`, id: 'g-mode-total' }, { value: 'now', label: 'In the pot now', id: 'g-mode-now' }]} value={gmode} onchange={setCountMode} />
        <!-- Each field with a visible name: three date boxes stood side by side on this page with nothing to tell them apart but a placeholder or nothing (round fifty-eight; the accessibility review). -->
        <div class="row"><label class="fl"><span class="eyebrow">Date counted</span><input id="g-date" type="date" bind:value={gd} /></label><label class="fl"><span class="eyebrow">{gmode === 'now' ? 'In the pot now' : `${m.veg ? 'Struck' : 'Up'} so far`}</span><input id="g-n" type="number" min="0" step="1" aria-describedby={gmode === 'now' && gTotal != null ? 'g-sum' : undefined} bind:value={gn} /></label></div>
        {#if gmode === 'now' && gTotal != null}<p class="small muted gsum" id="g-sum" role="status">Records {gTotal} {upWord} so far: {gNow} in the pot, {gOut.potted} potted up, {gOut.lost} lost{gd && gd !== today() ? ` by ${gd}` : ''}.</p>{/if}
        <label class="fl"><span class="eyebrow">Note (optional)</span><input id="g-note" type="text" bind:value={gnote} /></label>
        {#if gmsg}<p class="refuse" role="alert">{gmsg}</p>{/if}
        <div class="end"><button class="btn pri" type="submit" disabled={gn == null || gn === ''}>Record count</button></div>
      </div>
    </form>
    <form class="cult act" onsubmit={loss}>
      <div class="sum">Record losses <span class="hint">damping off, drying out, eaten, rot</span></div>
      <div class="fields">
        <!-- round fifty-eight; the accessibility review: visible names, as above -->
        <div class="row"><label class="fl"><span class="eyebrow">Date of loss</span><input id="l-date" type="date" bind:value={ld} /></label><label class="fl"><span class="eyebrow">How many lost</span><input id="l-n" type="number" min="1" bind:value={ln} /></label></div>
        <!-- The usual causes offered as the grower types; any words are kept as typed (round eighty-seven, F5). -->
        <label class="fl"><span class="eyebrow">Cause (optional)</span><input id="l-cause" type="text" list="l-causes" bind:value={lcause} /></label>
        <datalist id="l-causes">{#each LOSS_CAUSES as c}<option value={c}></option>{/each}</datalist>
        {#if lmsg}<p class="refuse" role="alert">{lmsg}</p>{/if}
        <div class="end"><button class="btn" type="submit" disabled={ln == null || ln === ''}>Record loss</button></div>
      </div>
    </form>
    <div class="cult act">
      <div class="sum">Pot up <span class="hint">split the batch into plants, each with its own number</span></div>
      {#if potting}
        <form onsubmit={potUp} class="fields">
          <!-- round fifty-eight; the accessibility review: visible names, as above -->
          <div class="row"><label class="fl"><span class="eyebrow">Date potted up</span><input id="p-date" type="date" bind:value={pd} /></label><label class="fl"><span class="eyebrow">How many to pot up</span><input id="p-n" type="number" min="1" bind:value={pn} /></label></div>
          <LocationPicker bind:value={ploc} id="p-loc" label="Where they go" />
          <label class="fl"><span class="eyebrow">Note (optional)</span><input id="p-note" type="text" bind:value={pnote} /></label>
          <!-- Round 138 (GROWERS 32 a): the batch's medium by default; a pot-up that sets one keeps its own. -->
          <label class="samemed"><input id="p-own-medium" type="checkbox" bind:checked={pOwnMed} onchange={() => { if (pOwnMed) pmed = fromFlat({ ...s, medPot: s?.container ?? null }); }} /> A medium of their own <span class="faint">(else the batch's: {mediumLine(fromFlat({ ...s, medPot: s.container ?? null })) ?? 'not recorded'})</span></label>
          {#if pOwnMed}<MediumFields bind:value={pmed} id="p-med" />{/if}
          {#if pmsg}<p class="refuse" role="alert">{pmsg}</p>{/if}
          <div class="end"><button class="btn" type="button" onclick={() => (potting = false)}>Cancel</button><button class="btn pri" type="submit" disabled={pottingBusy}>Pot up {Math.floor(numberOrNull(pn) ?? 0) || ''}</button></div>
        </form>
      {:else}
        <div class="fields"><p class="small muted" style="margin: 0">{st.remaining ? `${st.remaining} in the pot. ` : ''}The batch becomes their provenance: {m.veg ? 'the parent plant and the method' : `${pots ? 'spore' : 'seed'} source, lot and the right provenance class`} carry to every plant.</p><div class="end"><button class="btn pri" disabled={st.remaining < 1} title={st.remaining < 1 ? countFirst : undefined} onclick={() => { potting = true; pmsg = ''; pn = 1; ploc = s.locationId ?? null; }}>Pot up…</button></div></div>
      {/if}
    </div>
  </div>
  {/if}

  {#if checkpoints.length}
    <!-- Every count as a checkpoint: what was up by then, what was alive in the pot that day, and the share of what went in (round eighty-seven, F5). -->
    <div class="secrule" id="checkpoints"><h2>Checkpoints</h2><div class="line"></div><span class="n">{checkpoints.length}</span></div>
    <table class="cp">
      <caption class="sr">Each count recorded, with what was in the pot that day</caption>
      <thead><tr><th scope="col">Date</th><th scope="col">Day</th><th scope="col">{m.veg ? 'Struck so far' : 'Up so far'}</th>{#if !pots}<th scope="col">Of {s.count}</th>{/if}<th scope="col">Potted by then</th><th scope="col">Lost by then</th><th scope="col">Alive in the pot</th></tr></thead>
      <tbody>
        {#each checkpoints as c (c.id)}
          <tr><th scope="row" data-l="Date">{c.d}</th><td data-l="Day">{s.sown && c.d >= s.sown ? Math.round((Date.parse(c.d) - Date.parse(s.sown)) / 86_400_000) : '–'}</td><td data-l={m.veg ? 'Struck so far' : 'Up so far'}>{c.up}</td>{#if !pots}<td data-l="Of {s.count}">{c.pct == null ? '–' : `${c.pct}%`}</td>{/if}<td data-l="Potted by then">{c.potted}</td><td data-l="Lost by then">{c.lost}</td><td data-l="Alive in the pot">{c.alive}</td></tr>
        {/each}
      </tbody>
    </table>
  {/if}
  {#if causes.length}
    <div class="secrule" id="losses"><h2>Losses by cause</h2><div class="line"></div><span class="n">{st.lost}</span></div>
    <table class="cp causes">
      <caption class="sr">The plants lost, by the cause recorded</caption>
      <thead><tr><th scope="col">Cause</th><th scope="col">Lost</th><th scope="col">Lines</th><th scope="col">Last</th></tr></thead>
      <tbody>
        {#each causes as c (c.cause ?? '')}
          <tr><th scope="row" data-l="Cause">{c.cause ?? 'not stated'}</th><td data-l="Lost">{c.n}</td><td data-l="Lines">{c.lines}</td><td data-l="Last">{c.last}</td></tr>
        {/each}
      </tbody>
    </table>
  {/if}

  {#if raised.length}
    <div class="secrule"><h2>Plants raised from this batch</h2><div class="line"></div><span class="n">{raised.length}</span></div>
    <div class="rows">
      {#each raised as a}
        {@const own = collection.cover(a.id)}
        <a class="azrow accrow" href={plantHref(a)}><span class="im">{#if own}<PhotoImg id={own.id} alt="" loading="lazy" />{:else}–{/if}</span><span><span class="nm"><span class="accno lead">{accNo(a)}</span><PlantName plant={a} /></span><span class="fam">{a.acquired ?? ''}{#if a.locationId}{' · '}{collection.locationName(a.locationId)}{/if}</span></span><span class="fig">{a.status}</span></a>
      {/each}
    </div>
  {/if}

  <div class="secrule" id="photos"><h2>Photographs</h2><div class="line"></div><span class="n">{photos.length || ''}</span></div>
  <div class="cult addrow"><PhotoAdd sowing={id} id="sow-photo" compact={photos.length > 0} /></div>
  {#if photos.length}
    <div class="phgrid">
      {#each photos as ph, i (ph.id)}
        <!-- Named by the batch, the day and the caption; the image inside is then decorative (round fifty-eight; the accessibility review). -->
        <button class="ph" type="button" onclick={() => (lightbox = i)} title={ph.caption ?? ph.d} aria-label="{ph.d}: {photoLabel(ph)}"><PhotoImg id={ph.id} alt="" loading="lazy" /><span class="pd">{ph.d}</span></button>
      {/each}
    </div>
  {/if}
  {#if lightbox != null && photos.length}<Lightbox {photos} bind:index={lightbox} onclose={() => (lightbox = null)} />{/if}

  {#snippet startLine()}
  <div class="tlrow" id="log-start">
    <span class="d">{s?.sown}</span>
    <!-- Plain spaces: at 320 px with the text at 200% the line "Sown 10 seeds" held together by non-breaking spaces ran
         5 px past the screen (r67h engines 3, at the merge of round eighty-two). -->
    <span class="t">{m.veg ? 'Started' : 'Sown'}{#if s?.count != null}{' '}<b>{s.count}</b>{' '}{m.unit}{/if}</span>
    <span class="x small muted">the batch's own record</span>
  </div>
  {/snippet}
  <!-- The batch's own start is the log's first line, from the batch's record: a batch just sown read "0 entries, Nothing
       recorded yet" (round eighty-two; the independent review's 16). It is counted, and it cannot be removed here. -->
  <div class="secrule"><h2>Log</h2><div class="line"></div><span class="n">{plural(events.length + (s.sown ? 1 : 0), 'entry', 'entries')}</span></div>
  <form class="noteform" onsubmit={note}>
    <!-- round fifty-eight; the accessibility review: visible names, as above -->
    <label class="fl"><span class="eyebrow">Date of the note</span><input id="n-date" type="date" bind:value={nd} /></label><label class="fl"><span class="eyebrow">Note</span><input id="n-text" type="text" placeholder="Add a note to the log" bind:value={ntext} /></label><button class="btn" type="submit" disabled={!ntext.trim()}>Add</button>
  </form>
  {#if nmsg}<p class="refuse" role="alert">{nmsg}</p>{/if}
  {#if !events.length && !s.sown}
    <div class="cult"><div class="none">Nothing recorded yet.</div></div>
  {:else}
    <div class="tl">
      <!-- The start sits where its date puts it among the lines, newest first: before the first line dated earlier (a typed date), else last. -->
      {#each shownEvents as e}
        {#if e.id === startBefore}{@render startLine()}{/if}
        <div class="tlrow">
          <span class="d">{lineDates.get(e.id) ?? e.d}</span>
          <span class="t">{eventLabel(e.t)}{#if e.n != null}&nbsp;<b>{e.n}</b>{/if}{#if e.plants?.length}<span class="x2">{' · '}{#each e.plants as pid, i (pid)}{#if i}{', '}{/if}{@const pl = collection.accession(pid)}{#if pl}<a class="mono" href={plantHref(pl)}>{accNo(pl)}</a>{:else}a plant since removed{/if}{/each}</span>{/if}{#if e.cause}<span class="x2">{' · '}{e.cause}</span>{/if}{#if e.note}<span class="x2">{' · '}{e.note}</span>{/if}</span>
          {#if e.t === 'potup'}<span class="x small muted">kept: the plants exist</span>{:else if e.t === 'germinate' && !canDropCount(e.id)}<span class="x small muted" title="Without this count the batch would show fewer up than were potted and lost">kept: the potted plants rest on it</span>{:else if confirmEvent === e.id}<button class="rm confirm" type="button" aria-label="Remove? {eventLabel(e.t)}, {lineDates.get(e.id) ?? e.d}: press again to remove it" onclick={() => { collection.remove('event', e.id); confirmEvent = null; }}>Remove?</button>{:else}<button class="rm" type="button" title="Remove this entry" aria-label="Remove this entry: {eventLabel(e.t)}, {lineDates.get(e.id) ?? e.d}" onclick={() => { confirmEvent = e.id; void focusNext('.rm.confirm'); }}>×</button>{/if}
        </div>
      {/each}
      {#if s.sown && !startBefore}{@render startLine()}{/if}
    </div>
  {/if}

  <div class="secrule"><h2>{m.veg ? 'How it was started' : 'How it was sown'}</h2><div class="line"></div></div>
  <div class="factgrid">
    <div><b>Medium</b>{s.medium ?? 'not stated'}</div>
    <div><b>Container</b>{s.container ?? 'not stated'}</div>
    <div id="batch-mineral"><b>Mineral share and parts</b>{mediumLine(fromFlat(s)) ?? 'not recorded'}</div>
    <div><b>Pre-treatment</b>{s.treatment ?? 'not stated'}</div><!-- a blank box is not "none": the grower never said the seed was untreated (round eighty-one; review W8) -->
    <div><b>Warmth and cover</b>{s.bottomHeatC != null ? `bottom heat ${temp(s.bottomHeatC, units.current, 1)}` : 'no bottom heat'}{s.covered ? ' · covered' : ''}</div>
    {#if s.notes}<div class="wide"><b>Notes</b><span style="white-space: pre-wrap">{s.notes}</span></div>{/if}
    <div class="wide"><ReplacedNotes kind="sowing" id={s.id} /></div>
  </div>
  <!-- Round 189 (65.1, 65.26): losses asked about only when the batch is given up or has lost half or more of those up; one card at a time, the loss first, then potted up, then the first germination. -->
  {#if lossAsk}<LossOffer id={s.id} href="/propagation/{encodeURIComponent(s.id)}/report?kind=loss" recorded={`${s.status === 'failed' ? 'given up, ' : ''}${st.lost}${pots ? '' : ` of ${s.count}`} lost`} />{/if}
  <PlantReportLine id={s.id} href="/propagation/{encodeURIComponent(s.id)}/report" loss={s.status === 'failed'} />
  <MomentOffer id={s.id} href="/propagation/{encodeURIComponent(s.id)}/report" moments={batchMoments({ veg: m.veg, pots, failed: s.status === 'failed', germinated: st.germinated, potted: st.potted, restored: restoredWithin(), lossAsked: lossAsk && !lossAnswered(collection.settingRecord(`report-${s.id}`)) })} />
  <!-- Round 142 (GROWERS 38): a grower's report from this batch's record; after its losses, a loss report. -->
  <p class="small" id="batch-report"><a href="/propagation/{encodeURIComponent(s.id)}/report{s.status === 'failed' ? '?kind=loss' : ''}" class="hit">{s.status === 'failed' ? 'Write up what happened' : "Write a grower's report on this batch"} ›</a></p>

  {#if !raised.length}
    <div class="dangerrow">
      <span class="small muted">A batch that raised no plants can be removed; one that did keeps its number.</span>
      {#if confirmRemove}<span><button class="btn danger" id="remove-yes" onclick={remove}>Yes, remove {s ? sowNo(s) : ''}</button> <button class="btn" onclick={() => (confirmRemove = false)}>Keep</button></span>{:else}<button class="btn danger" onclick={() => { confirmRemove = true; void focusNext('#remove-yes'); }}>Remove batch</button>{/if}
    </div>
  {/if}
{/if}

<style>
  .linkish { font-weight: 600; }
  .hero { margin-top: 14px; }
  .hero .spthumb { max-height: 220px; }
  .top { display: contents; }
  @media (min-width: 721px) {
    .top.sp { display: grid; grid-template-columns: 320px minmax(0, 1fr); column-gap: 20px; align-items: start; }
    .top.sp > .hero { min-height: 320px; border-radius: var(--r); }
    .top.sp > .hero .spthumb { width: 320px; height: 320px; max-height: none; object-fit: cover; }
    .top.sp > .idcard { margin: 14px 0 0; }
  }
  .hero .ph { background: linear-gradient(135deg, var(--sunk), color-mix(in srgb, var(--sunk) 70%, var(--accent-soft))); }
  .muted { color: var(--ink3); }
  .editform { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px 12px; padding: 14px 17px; margin-top: 16px; }
  .editform label { display: grid; gap: 4px; }
  .editform label > span, .editform .lbl { font-size: var(--fs-xs); color: var(--ink3); font-weight: 700; }
  .editform label.row { display: flex; align-items: center; gap: 8px; align-self: end; font-size: var(--fs-md); }
  .editform input:not([type='radio']):not([type='checkbox']), .editform select, .editform textarea, .fields input:not([type='radio']):not([type='checkbox']) { width: 100%; /* not a tick box: round 170 */ font: inherit; font-size: 0.875rem; padding: 8px 11px; min-height: var(--tap); border: 1px solid var(--field-edge); border-radius: var(--r); background: var(--card); color: var(--ink); }
  .wide { grid-column: 1 / -1; }
  .actions, .end { display: flex; justify-content: flex-end; gap: 8px; margin: 0; }
  .addrow { padding: 12px 17px; margin-top: 12px; }
  .im :global(img) { width: 100%; height: 100%; object-fit: cover; }
  .phgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; margin-top: 12px; }
  .phgrid .ph { position: relative; display: block; padding: 0; border: 0; background: var(--sunk); border-radius: var(--r); overflow: hidden; aspect-ratio: 1; cursor: zoom-in; box-shadow: var(--sh); }
  .phgrid .ph :global(img) { width: 100%; height: 100%; object-fit: cover; display: block; }
  .phgrid .pd { position: absolute; left: 8px; bottom: 7px; font-family: var(--mono); font-size: var(--fs-xs); color: #fff; background: rgba(8, 20, 16, 0.6); padding: 2px 6px; border-radius: var(--r-sm); }
  .acts3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 16px 0; }
  .act { margin: 0; display: flex; flex-direction: column; }
  .fields { display: grid; gap: 8px; padding: 13px 17px 15px; }
  .fields .row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .noteform { display: grid; grid-template-columns: 10rem 1fr auto; gap: 8px; margin-bottom: 10px; }
  .noteform input { width: 100%; min-width: 0; min-height: var(--tap); font: inherit; font-size: var(--fs-md); padding: 8px 11px; border: 1px solid var(--field-edge); border-radius: var(--r); background: var(--card); color: var(--ink); }
  .tlrow .x2 { font-weight: 400; color: var(--ink2); font-size: var(--fs-md); }
  .factgrid .wide { grid-column: 1 / -1; }
  .accrow .nm .accno { font-style: normal; vertical-align: 2px; }
  /* Data as data: thin rules, tabular figures; on a phone each row a stack of label and value (round eighty-seven; DESIGN-87). */
  .cp { width: 100%; border-collapse: collapse; font-size: var(--fs-md); margin: 4px 0 10px; font-variant-numeric: tabular-nums lining-nums; }
  .cp th, .cp td { text-align: right; padding: 6px 8px; border-bottom: 1px solid var(--rule); white-space: nowrap; }
  .cp th:first-child, .cp tbody th { text-align: left; padding-left: 0; font-weight: 600; }
  .cp.causes tbody th { white-space: normal; }
  .cp thead th { font-size: var(--fs-xs); color: var(--ink3); font-weight: 600; border-bottom: 1px solid var(--ink); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  @media (max-width: 640px) {
    .cp thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    .cp tr { display: block; padding: 6px 0; border-bottom: 1px solid var(--rule); }
    .cp th, .cp td { display: flex; justify-content: space-between; gap: 12px; border: 0; padding: 2px 0; text-align: left; white-space: normal; }
    .cp td::before, .cp tbody th::before { content: attr(data-l); color: var(--ink3); font-weight: 400; }
  }
  .refuse { margin: 6px 0 0; font-size: var(--fs-md); color: var(--bad); }
  /* The count's two meanings, side by side; and the sum it will record, under the figure (round fifty-eight; the grower review). */
  /* :global, since the switch is the toggle group's own markup (round fifty-eight; the accessibility review). */
  .fields :global(.seg) { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid var(--field-edge); border-radius: var(--r); overflow: hidden; }
  .fields :global(.seg button) { font: inherit; font-size: var(--fs-md); font-weight: 600; padding: 7px 8px; border: 0; background: var(--card); color: var(--ink2); cursor: pointer; min-height: var(--tap); }
  .fields :global(.seg button + button) { border-left: 1px solid var(--rule); }
  .fields :global(.seg button.on) { background: var(--accent-soft); color: var(--accent); }
  /* A field with its small name over it (round fifty-eight; the accessibility review). */
  .fl { display: grid; gap: 3px; min-width: 0; }
  .noteform { align-items: end; }
  .gsum { margin: 0; }
  .potnotice .btn { margin-left: 6px; vertical-align: middle; }
  @media (max-width: 640px) { .fields :global(.seg button), .potnotice .btn { min-height: 44px; } }
  .rm { border: 0; background: none; color: var(--ink3); font: inherit; cursor: pointer; min-width: var(--tap); min-height: var(--tap); border-radius: var(--r-sm); }
  .rm:hover { color: var(--bad); background: var(--sunk); }
  .rm.confirm { color: var(--bad); font-size: var(--fs-md); font-weight: 600; }
  .dangerrow { margin: 46px 0 10px; padding: 0; display: flex; gap: 14px; align-items: center; justify-content: space-between; flex-wrap: wrap; font-size: var(--fs-md); color: var(--ink3); }
  a.pill { color: inherit; }
  .chooser { list-style: none; margin: 12px 0; padding: 0; display: grid; gap: 6px; }
  .chooser .azrow { grid-template-columns: minmax(0, 1fr); min-height: 56px; }
  /* 200% text at 320 px: the count cards and the name may shrink to the screen, the name wraps between words and a pill wraps (round sixty; the accessibility review, 5). */
  .cards { grid-template-columns: repeat(auto-fit, minmax(min(100%, 206px), 1fr)); }
  .cards .card { min-width: 0; }
  .card .val { overflow-wrap: anywhere; }
  .idcard h1.sci { overflow-wrap: break-word; word-break: normal; }
  .idcard .pills .pill { white-space: normal; overflow-wrap: break-word; max-width: 100%; }
  /* The batch's state as words, a dot between them, not bordered pills (DESIGN-87; round eighty-seven's stage-3 integration). */
  .idcard .pills { gap: 4px 8px; }
  .idcard .pills .pill { border: 0; background: none; padding: 0; border-radius: 0; letter-spacing: 0; font-size: var(--fs-md); }
  .idcard .pills .pill + .pill::before { content: '·'; margin-right: 8px; color: var(--mut); font-weight: 400; }
  .idcard .pills .pill.a { color: var(--accent); }
  .idcard .pills .pill.w { color: var(--warm-ink); }
  .idcard .pills .pill.b { color: var(--bad); }
  .idcard .pills .pill.c { color: var(--cool); }
  .idcard .pills a.pill { color: var(--link); text-decoration: underline; display: inline-flex; align-items: center; min-height: var(--tap); }
  @media (max-width: 720px) { .acts3 { grid-template-columns: 1fr; } .editform { grid-template-columns: 1fr 1fr; } .noteform { grid-template-columns: minmax(0, 1fr); } .hero { margin-top: 0; } }
  /* Round eighty-seven, stage-3 integration (DESIGN-87: data looks like data, no chips): a number as plain figures. */
  .accno { background: none; padding: 0; border-radius: 0; font-variant-numeric: tabular-nums lining-nums; }
  .samemed { display: flex; align-items: center; gap: 8px; min-height: var(--tap); font-size: var(--fs-sm); flex-wrap: wrap; }
  .samemed input { margin: 0; accent-color: var(--accent); }
</style>
