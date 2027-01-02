<script lang="ts">
  import PlantName from '$lib/ui/PlantName.svelte';
  import NotHere from '$lib/ui/grow/NotHere.svelte'; // round 177 (70.14): the way on when the space is not on this device
  import { lightOf, heldAs, type LightHeld } from '$climate/lens-spaces';
  import Parked from '$lib/ui/Parked.svelte';
  import { units } from '$lib/ui/units.svelte';
  import { getForecast, forecastRefusal } from '$lib/weather/client';
  import { localDate, daysBetween } from '$core/dates';
  import { toast } from '$lib/ui/toast.svelte';
  import { temp, tempN, tempUnit, cToF, fToC } from '$core/units';
  import { ROOTS, LOW_RANGE } from '$core/cold';
  import { plural } from '$core/words';
  import { page } from '$app/state';
  import { accNo, sowNo } from '$lib/db/types';
  import { goto, beforeNavigate } from '$app/navigation';
  import { backTo } from '$lib/ui/back';
  import { onMount, tick } from 'svelte';
  import { collection } from '$lib/db/open';
  import Opening from '$lib/db/Opening.svelte';
  import WaitingRecord from '$lib/ui/WaitingRecord.svelte';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import { LOCATION_KINDS, type LocationKind } from '$lib/db/types';
  import type { Forecast, Alert } from '$lib/weather/forecast';
  import { setCrumb } from '$lib/ui/crumb.svelte';
  import { focusNext } from '$lib/ui/focus';
  import { site } from '$lib/ui/site.svelte';
  import { prefs } from '$lib/ui/prefs.svelte';
  import { plantHref } from '$lib/db/links';
  import { monthRuns } from '$lib/ui/today-words';
  import { growsWhenDry, seasonOf } from '$core/season';
  import { alertsUnchecked as uncheckedOf, alertsWhy, alertsRead, NO_ALERTS_SERVICE } from '$lib/ui/alert-words';
  import TownSearch from '$lib/ui/TownSearch.svelte';
  import SpaceTable from '$lib/ui/grow/SpaceTable.svelte'; // round 378: the space beside each plant's habitat
  import { addLeavesExample } from '$lib/ui/grow/example.svelte'; // the adds below lead out of the example first (round sixty-nine; triage-68 X7; R46-27)
  onMount(async () => {
    site.load(); // the frost watch falls back to the grower's site (round fifty-eight; the grower review)
    await collection.load();
    // /places/<id>?edit=1 from a plant page that found a figure missing here.
    if (page.url.searchParams.get('edit') === '1') startEdit();
  });

  const id = $derived(page.params.id!);
  const loc = $derived(collection.location(id));
  const waiting = $derived(loc ? undefined : collection.waiting('location', id));
  const path = $derived(collection.locationPath(id));
  const parentName = $derived(path.length > 1 ? path.slice(0, -1).map((p) => p.name).join(' › ') : null);
  const kids = $derived(collection.children(id));
  const here = $derived(collection.plantsAt(id, false));
  const deep = $derived(collection.plantsAt(id, true));
  /** Growing plants here whose own growing months fall in the months their space keeps dry (round 181; 75.5): stated, with the months, no advice. */
  const dryClash = $derived(deep.filter((a) => a.status === 'growing' && a.locationId).map((a) => ({ a, months: growsWhenDry(seasonOf(a), collection.conditions(a.locationId!).dryMonths) })).filter((x) => x.months.length && seasonOf(x.a)));
  const cond = $derived(collection.conditions(id));
  /** The space is under glass, its own or that of the nearest space above it that says: a bench in a greenhouse read "outdoors" (round 426). */
  const glass = $derived(/^(?:greenhouse|coldframe)$/.test(path.slice().reverse().find((l) => /^(?:greenhouse|coldframe|windowsill|garden|outdoor)$/.test(l.type ?? ''))?.type ?? ''));
  const today = () => localDate(); // read when the action runs, not when the page loaded (round twenty-four, 2)
  $effect(() => {
    if (loc) setCrumb([{ label: 'Spaces', href: '/places' }, ...path.slice(0, -1).map((p) => ({ label: p.name, href: `/places/${p.id}` })), { label: loc.name }]);
    return () => setCrumb([]);
  });
  /** The day's light, only where the hours are set (round 442): 12 assumed made a DLI of a reading that has none, drawn as large as a measured one. */
  const dli = $derived(cond.ppfd != null && cond.lightHours != null ? (cond.ppfd * cond.lightHours * 3600) / 1e6 : null);
  // The most recent watering of any plant here, and the longest wait among them, so "0 d ago" cannot stand for a place where two plants are at 35 d (round twenty-four, 12).
  const watering = $derived.by(() => { const ds = deep.map((a) => collection.lastWatered(a.id)); const dated = ds.filter((d): d is string => !!d).sort(); return { newest: dated.length ? dated[dated.length - 1] : null, oldest: dated.length ? dated[0] : null, never: ds.length - dated.length }; });
  const lastWater = $derived(watering.newest);
  const dueHere = $derived(deep.filter((a) => collection.isDue(a)).length); // the same figure Today and the list count (round twenty-six, 6), by each plant's rhythm (round fifty-eight)
  const lastAudit = $derived.by(() => { const ds = deep.map((a) => collection.events(a.id).find((e) => e.t === 'audit')?.d).filter((d): d is string => !!d).sort(); return ds.length ? ds[ds.length - 1] : null; });
  // The same set Today counts, by the collection's one reading: missed at the last audit, or not seen for ninety days in a place that has been audited (round twenty-five, 14; round fifty-eight).
  const unseen = $derived(deep.filter((a) => collection.unseenWhy(a.id)).length);
  const missedNow = $derived(deep.filter((a) => collection.missedAt(a.id)).length);

  /* ---- edit conditions ---- */
  let editing = $state(false);
  /** The light field's unit as typed (round 127): lux is turned to µmol/m²/s on save; what is stored is always µmol/m²/s. */
  let lightIn = $state<'umol' | 'lux'>('umol');
  /**
   * What the box's figure stands for, in µmol/m²/s, while its text is the one put there by the form (round 442): the
   * figure as stored, or as typed before its unit was changed. Such a figure is saved as it is, not as the box rounded it.
   */
  let lightHeld: LightHeld | null = null;
  /** The reading as the form opened: only another is written. */
  let lightOpen: number | null = null;
  function lightUnit(to: 'umol' | 'lux') {
    if (to === lightIn) return;
    const now = lightOf(f.ppfd, lightIn, lightHeld);
    // A figure over what its unit can be was typed before its unit was chosen: 16000 is a reading in lux, kept as typed.
    const over = lightIn === 'umol' && now != null && now > 3000;
    lightIn = to;
    lightHeld = over ? null : heldAs(now, to);
    if (lightHeld) f.ppfd = lightHeld.text;
    clearBad('ppfd');
  }
  let f = $state<{ name: string; kind: LocationKind | string; parent: string | null; indoor: '' | 'yes' | 'no'; floorC: string; floorHeld: 'held' | 'bottoms' | 'room'; ppfd: string; lightHours: string; lat: string; lon: string; altM: string; waterDays: string; dryMonths: number[] | null; notes: string }>({ name: '', kind: '', parent: null, indoor: '', floorC: '', floorHeld: 'bottoms', ppfd: '', lightHours: '', lat: '', lon: '', altM: '', waterDays: '', dryMonths: null, notes: '' });
  /** Places this one could sit inside: everything but itself and what is under it. */
  const homes = $derived.by(() => {
    const under = new Set(collection.subtree(id));
    return collection.locations.filter((l) => !under.has(l.id)).map((l) => ({ id: l.id, name: collection.locationName(l.id) }));
  });
  function startEdit() {
    if (!loc) return;
    lightIn = 'umol';
    lightOpen = loc.ppfd ?? null;
    lightHeld = heldAs(lightOpen, 'umol');
    f = { name: loc.name, kind: loc.type ?? '', parent: path.length > 1 ? path[path.length - 2].id : null, indoor: loc.indoor == null ? '' : loc.indoor ? 'yes' : 'no', floorC: loc.floorC == null ? '' : (units.current === 'us' ? +cToF(loc.floorC).toFixed(1) : +loc.floorC.toFixed(1)).toString(), floorHeld: loc.floorHeld ? 'held' : loc.floorRoom ? 'room' : 'bottoms', ppfd: loc.ppfd?.toString() ?? '', lightHours: loc.lightHours?.toString() ?? '', lat: loc.lat?.toString() ?? '', lon: loc.lon?.toString() ?? '', altM: loc.altM == null ? '' : (altFt ? Math.round(loc.altM / FT) : loc.altM).toString(), waterDays: loc.waterDays?.toString() ?? '', dryMonths: loc.dryMonths ? [...loc.dryMonths] : null, notes: loc.notes ?? '' };
    fOpen = { ...f, dryMonths: f.dryMonths ? f.dryMonths.join(',') : null };
    bad = {};
    formMsg = '';
    editing = true;
  }
  /** The Light card's "add hours" (round 442): the editor, at the hours. */
  async function addHours() {
    startEdit();
    await tick();
    document.getElementById('e-hours')?.focus();
  }
  /** The form as it opened: only what changed in it is written (round fifty-two, 4). */
  let fOpen: Record<string, unknown> = {};
  const formDirty = () => editing || movingIn || auditing;
  // A half-done form is not lost to a tab-bar tap or a reload without asking (round fifty-two, 4; the Add form has had this since round forty-nine).
  beforeNavigate((nav) => {
    if (!formDirty() || nav.type === 'leave' || nav.willUnload) return;
    if (!confirm('Leave this page? What you typed here will be lost.')) nav.cancel();
  });
  function guardUnload(e: BeforeUnloadEvent) {
    if (formDirty()) e.preventDefault();
  }
  /** A typed figure: null for an empty box (cleared on purpose, so inherited), NaN for anything that is not a number, which the checks below refuse rather than write as empty (round fifty-nine). */
  const num = (s: string) => (s.trim() === '' ? null : Number(s.trim().replace(/^\+/, '').replace('−', '-')));
  // Altitude in the reader's lengths, feet or metres, as Settings' "Lengths" sets them (or as the temperature goes, when
  // it follows); stored in metres whatever the display (round fifty-eight; round fifty-nine: it followed the temperature).
  const FT = 0.3048;
  const altFt = $derived(prefs.lengthUnits === 'in');
  const altShown = (m: number) => (altFt ? `${Math.round(m / FT)}\u00a0ft` : `${m}\u00a0m`);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  /** What the place above says, for the form's placeholders: the rhythm and the dry months this place inherits when it sets none. */
  const parentCond = $derived(loc?.parentId && collection.location(loc.parentId) ? collection.conditions(loc.parentId) : null);
  const inheritedDays = $derived(parentCond?.waterDays ?? null);
  const inheritedDry = $derived(parentCond?.dryMonths ?? null);
  /** What the form refused, by field, each a sentence under its field; and the one sentence the form says aloud (round fifty-nine). */
  let bad = $state<Record<string, string>>({});
  let formMsg = $state('');
  let saving = $state(false);
  const FIELD_IDS: Record<string, string> = { floorC: 'e-floor', ppfd: 'e-ppfd', lightHours: 'e-hours', lat: 'e-lat', lon: 'e-lon', altM: 'e-alt', waterDays: 'e-waterdays' };
  /** Each figure checked before anything is written: a number, in a range a place can have; a latitude needs its longitude. */
  function check(): Record<string, string> {
    const out: Record<string, string> = {};
    const said = (s: string) => s.trim();
    const isNum = (v: number | null) => v == null || Number.isFinite(v);
    const floor = num(f.floorC), us = units.current === 'us';
    if (!isNum(floor)) out.floorC = `${said(f.floorC)} is not a temperature; type a figure such as ${us ? '41' : '5'}, or leave it blank.`;
    else if (floor != null && (us ? floor < -58 || floor > 122 : floor < -50 || floor > 50)) out.floorC = `${said(f.floorC)} is outside ${us ? '−58 to 122\u00a0°F' : '−50 to 50\u00a0°C'}, the range a floor can be.`;
    const ppfd = num(f.ppfd);
    if (lightIn === 'lux') {
      if (!isNum(ppfd)) out.ppfd = `${said(f.ppfd)} is not a number; a reading in lux is such as 16000.`;
      else if (ppfd != null && (ppfd < 0 || ppfd > 160000)) out.ppfd = `${said(f.ppfd)} is outside 0 to 160,000 lux; full sun is about 100,000.`;
    } else if (!isNum(ppfd)) out.ppfd = `${said(f.ppfd)} is not a number; light is in µmol/m²/s, such as 300.`;
    else if (ppfd != null && (ppfd < 0 || ppfd > 3000)) out.ppfd = `${said(f.ppfd)} is outside 0 to 3000\u00a0µmol/m²/s; full sun is about 2000.`;
    const hours = num(f.lightHours);
    if (!isNum(hours)) out.lightHours = `${said(f.lightHours)} is not a number of hours.`;
    else if (hours != null && (hours < 0 || hours > 24)) out.lightHours = `${said(f.lightHours)} is outside 0 to 24 hours a day.`;
    const lat = num(f.lat), lon = num(f.lon);
    if (!isNum(lat)) out.lat = `${said(f.lat)} is not a latitude; use decimal degrees, such as 40.4.`;
    else if (lat != null && (lat < -90 || lat > 90)) out.lat = `${said(f.lat)} is outside −90 to 90; latitude is north (positive) or south (negative) of the equator.`;
    if (!isNum(lon)) out.lon = `${said(f.lon)} is not a longitude; use decimal degrees, such as -80.0.`;
    else if (lon != null && (lon < -180 || lon > 180)) out.lon = `${said(f.lon)} is outside −180 to 180; longitude is east (positive) or west (negative).`;
    if (!out.lat && !out.lon && (lat == null) !== (lon == null)) {
      if (lat == null) out.lat = 'A longitude needs its latitude: give both, or clear both.';
      else out.lon = 'A latitude needs its longitude: give both, or clear both.';
    }
    // An altitude the forecast source cannot take is refused here, with the likely reason, rather than on every frost check afterwards.
    const typedAlt = num(f.altM);
    if (!isNum(typedAlt)) out.altM = `${said(f.altM)} is not a number of ${altFt ? 'feet' : 'metres'}.`;
    else if (typedAlt != null) {
      const alt = altFt ? typedAlt * FT : typedAlt;
      if (alt < -500 || alt > 9000) out.altM = altFt ? `${said(f.altM)} is outside −1640 to 29527\u00a0ft.` : `${said(f.altM)} is outside −500 to 9000\u00a0m${alt > 9000 && alt < 30000 ? `; in feet that would be ${Math.round(alt * FT)}\u00a0m` : ''}.`;
    }
    // The plant form's rule and sentence (round fifty-nine): a whole number of days, 1 to 365; an empty box follows the place above.
    const wd = num(f.waterDays);
    if (wd != null && (!Number.isInteger(wd) || wd < 1 || wd > 365)) out.waterDays = `${said(f.waterDays)} is not a whole number of days from 1 to 365; leave it blank to follow ${inheritedDays ? 'the space above' : 'the default'}.`;
    return out;
  }
  async function save() {
    if (saving) return;
    bad = check();
    const first = Object.keys(FIELD_IDS).find((k) => bad[k]);
    if (first) {
      const n = Object.keys(bad).length;
      formMsg = `Not saved: ${bad[first]}${n > 1 ? ` And ${n - 1} more under ${n === 2 ? 'its field' : 'their fields'}.` : ''}`;
      document.getElementById(FIELD_IDS[first])?.focus();
      return;
    }
    formMsg = '';
    const typedAlt = num(f.altM);
    const alt = typedAlt == null ? null : altFt ? Math.round(typedAlt * FT * 10) / 10 : typedAlt; // metres, as stored (round fifty-eight; the grower review)
    // "Bottoms out" is the unset reading too: a place that never said is not given `floorHeld: false` by an unrelated edit (round forty-nine, 2; round thirty-five, R1-6).
    // The place's fields and its new parent are one commit: a page closed between the two left a place edited but not moved (round fifty-one, 3).
    const moving = (f.parent ?? null) !== (loc?.parentId ?? null) || collection.needsHome(id);
    const all: Record<string, unknown> = { name: f.name.trim() || loc?.name, type: f.kind || null, indoor: f.indoor === '' ? null : f.indoor === 'yes', floorC: (() => { const v = num(f.floorC); return v == null ? null : units.current === 'us' ? +fToC(v).toFixed(2) : v; })(), floorHeld: num(f.floorC) == null ? null : f.floorHeld === 'held' ? true : loc?.floorHeld ? false : (loc?.floorHeld ?? null), floorRoom: num(f.floorC) == null ? null : f.floorHeld === 'room' ? true : loc?.floorRoom ? false : (loc?.floorRoom ?? null), ppfd: lightOf(f.ppfd, lightIn, lightHeld), lightHours: num(f.lightHours), lat: num(f.lat), lon: num(f.lon), altM: alt, waterDays: num(f.waterDays), dryMonths: f.dryMonths ? [...f.dryMonths].sort((x, y) => x - y) : null, notes: f.notes.trim() || null };
    const asOpened = { ...f, dryMonths: f.dryMonths ? f.dryMonths.join(',') : null };
    const touched = new Set(Object.keys(asOpened).filter((k) => (asOpened as Record<string, unknown>)[k] !== fOpen[k]));
    // The light by its value, not the box's text: the same digits in another unit are another figure, and a changed unit alone is none (round 442).
    if (all.ppfd === lightOpen) touched.delete('ppfd'); else touched.add('ppfd');
    // Its kind changed and its figure not: the figure as it is held, not as the box rounded it (round 410).
    if (loc && !touched.has('floorC')) all.floorC = loc.floorC ?? null;
    const byForm: Record<string, string[]> = { name: ['name'], kind: ['type'], indoor: ['indoor'], floorC: ['floorC', 'floorHeld', 'floorRoom'], floorHeld: ['floorHeld', 'floorRoom', 'floorC'], ppfd: ['ppfd'], lightHours: ['lightHours'], lat: ['lat'], lon: ['lon'], altM: ['altM'], waterDays: ['waterDays'], dryMonths: ['dryMonths'], notes: ['notes'] };
    const write = new Set<string>();
    for (const k of touched) for (const fld of byForm[k] ?? []) write.add(fld);
    // A latitude and its longitude go together: one changed writes both, so the place never holds half a pair.
    if (write.has('lat') || write.has('lon')) { write.add('lat'); write.add('lon'); }
    const fields = Object.fromEntries(Object.entries(all).filter(([k]) => write.has(k)));
    // The write can be refused (storage full, a move into itself): the reason is said in the form, which stays open with
    // what was typed, so it can be tried again (round fifty-nine).
    saving = true;
    try {
      if (moving) collection.checkMove(id, f.parent ?? null);
      await collection.put('location', id, { ...fields, ...(moving ? { parentId: f.parent ?? null } : {}) });
      editing = false;
      // Opened from a species page's comparison to set a figure (round 210; the review hand-off's 80.4): Save goes back
      // to that page's year panel. Only a species page's own address is followed, never another site's.
      const back = backTo(page.url.searchParams.get('back'));
      if (back) void goto(back);
    } catch (e) {
      const why = collection.lastWriteError ?? (e instanceof Error ? e.message : String(e));
      formMsg = `Not saved: ${why.replace(/\.$/, '')}. What you typed is still here; try again.`;
    } finally {
      saving = false;
    }
  }
  const clearBad = (...ks: string[]) => { if (ks.some((k) => bad[k])) { const n = { ...bad }; for (const k of ks) delete n[k]; bad = n; } if (formMsg && !Object.keys(bad).length) formMsg = ''; };
  function useMyLocation() {
    navigator.geolocation?.getCurrentPosition((p) => { f.lat = p.coords.latitude.toFixed(4); f.lon = p.coords.longitude.toFixed(4); if (p.coords.altitude != null) f.altM = Math.round(altFt ? p.coords.altitude / FT : p.coords.altitude).toString(); }); // the device gives metres; the box is in the reader's units (round fifty-eight)
  }

  /* ---- water / feed the whole place ---- */
  let busy = $state('');
  async function waterAll(t: 'water' | 'feed') {
    if (busy) return; // a second tap before the first commits wrote every line twice (round fifty-two, 3)
    busy = t;
    // A place-wide line is not an observation of each plant, so it never counts as one being seen (round twenty-four, 3).
    const ids = await collection.addEventsIds(deep.map((a) => ({ acc: a.id, d: today(), t, note: `whole ${loc?.type ?? 'space'}: ${loc?.name ?? ''}` }))); // the grower's own action: a sighting, not an `auto` line (round fifty-eight)
    busy = '';
    const n = ids.length;
    // One tap wrote n lines; one tap takes exactly those back (round twenty-six, 5).
    toast.show(`${t === 'water' ? 'Watered' : 'Fed'} ${n} plant${n === 1 ? '' : 's'}.`, 8000, { label: 'Undo', run: () => { void collection.removeEvents(ids).then(() => toast.show(`Undone: the ${n} ${t === 'water' ? 'watering' : 'feeding'} line${n === 1 ? '' : 's'} removed.`)); } });
  }

  /* ---- a cold night for the whole space (round 138; GROWERS 32 b) ---- */
  // One cold line on each plant here, written by a place-wide action (`auto`): the night is the space's, so it never
  // counts as each plant being seen. The roots are the grower's to say; the outcome is each plant's, set on its own line.
  let coldOpen = $state(false);
  let coldD = $state(today());
  let coldLow = $state<string | number | null>('');
  let coldRoots = $state('');
  let coldMsg = $state('');
  function startCold() { coldD = today(); coldLow = ''; coldRoots = ''; coldMsg = ''; coldOpen = true; void focusNext('#cold-low'); }
  async function coldAll(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    const n0 = coldLow === '' || coldLow == null ? null : Number(coldLow);
    const lowC = n0 == null || !Number.isFinite(n0) ? null : Math.round((units.current === 'us' ? fToC(n0) : n0) * 100) / 100; // two decimals, as the floor: a figure typed in °F reads back as typed
    coldMsg = !coldD ? 'Give the night a date.' : coldD > today() ? `${coldD} is in the future.` : lowC == null ? 'Give the lowest it got down to.' : lowC < LOW_RANGE.min || lowC > LOW_RANGE.max ? `${n0}\u00a0${tempUnit(units.current)} is outside ${temp(LOW_RANGE.min, units.current)} to ${temp(LOW_RANGE.max, units.current)}; check the figure.` : '';
    if (coldMsg) return;
    busy = 'cold';
    const ids = await collection.addEventsIds(deep.map((a) => ({ acc: a.id, d: coldD, t: 'cold' as const, lowC, roots: coldRoots || null, auto: true, note: `whole ${loc?.type ?? 'space'}: ${loc?.name ?? ''}` })));
    busy = '';
    coldOpen = false;
    const n = ids.length;
    toast.show(`A cold night of ${temp(lowC!, units.current, 1)} recorded on ${n} plant${n === 1 ? '' : 's'}.`, 8000, { label: 'Undo', run: () => { void collection.removeEvents(ids).then(() => toast.show(`Undone: the ${n} cold-night line${n === 1 ? '' : 's'} removed.`)); } });
  }

  /* ---- move plants here ---- */
  /** A benchful moved in one go, from a list of growing plants elsewhere, filtered as typed; one commit, with each plant's move line (round forty-nine, 3). */
  let movingIn = $state(false);
  let moveQ = $state('');
  let moveChosen = $state<Record<string, boolean>>({});
  const movable = $derived(collection.accessions.filter((a) => a.status === 'growing' && !deep.some((d) => d.id === a.id)));
  const moveShown = $derived.by(() => { const n = moveQ.trim().toLowerCase(); return n ? movable.filter((a) => accNo(a).toLowerCase().includes(n) || a.taxonName.toLowerCase().includes(n) || (a.locationId ? collection.locationName(a.locationId).toLowerCase().includes(n) : false)) : movable; });
  const moveN = $derived(Object.values(moveChosen).filter(Boolean).length);
  // The button that opened the list is disabled while it is open, so focus goes to the list's filter, not to the page body (round fifty-eight; the accessibility review).
  function startMove() { movingIn = true; moveQ = ''; moveChosen = {}; void focusNext('#move-filter'); }
  let movingBusy = $state(false);
  async function finishMove() {
    if (movingBusy) return; // a second tap while the first commits wrote the move twice (round fifty-one, 4)
    const ids = Object.entries(moveChosen).filter(([, v]) => v).map(([k]) => k);
    if (!ids.length) { movingIn = false; return; }
    movingBusy = true;
    try {
      const { n, undo } = await collection.movePlantsUndoable(ids, id);
      movingIn = false;
      toast.show(`Moved ${n} plant${n === 1 ? '' : 's'} to ${loc?.name ?? 'here'}.`, 8000, { label: 'Undo', run: () => { void undo().then(() => toast.show(`Undone: ${n} plant${n === 1 ? '' : 's'} back where ${n === 1 ? 'it was' : 'they were'}.`)); } });
    } finally {
      movingBusy = false;
    }
  }

  /* ---- audit ---- */
  let auditing = $state(false);
  let present = $state<Record<string, boolean>>({});
  function startAudit() {
    present = Object.fromEntries(deep.map((a) => [a.id, false]));
    auditing = true;
    auditResult = '';
    confirmCancel = false;
    // The Audit button is disabled while the audit runs, which drops its focus to the page body: focus goes to the first
    // plant's box instead (round fifty-eight; the accessibility review).
    void focusNext('.auditrows input[type="checkbox"]');
  }
  /** Back to the button that started the audit, once it is enabled again (round fifty-eight; the accessibility review). */
  const backToAudit = () => void focusNext('#audit-start');
  const tickedN = $derived(Object.values(present).filter(Boolean).length);
  /** Tick every plant, then untick the one or two missing: a bench of forty where all but one are there was forty taps (round forty-nine, 3). */
  // Each of the two disables itself when pressed, so focus goes to the other (round fifty-eight; the accessibility review).
  const tickAll = (v: boolean) => { present = Object.fromEntries(deep.map((a) => [a.id, v])); void focusNext(v ? '#audit-clear' : '#audit-all'); };
  /** Cancel with ticks made asks once; the result stays under the list, where the finger is, until the next audit. */
  let confirmCancel = $state(false);
  let auditResult = $state('');
  function cancelAudit() {
    if (tickedN && !confirmCancel) { confirmCancel = true; void focusNext('#audit-cancel-yes'); return; } // the question that replaced the button (round fifty-eight; the accessibility review)
    auditing = false;
    confirmCancel = false;
    backToAudit();
  }
  function keepAuditing() {
    confirmCancel = false;
    void focusNext('#audit-cancel'); // round fifty-eight; the accessibility review
  }
  let auditBusy = false;
  async function finishAudit() {
    if (auditBusy) return;
    auditBusy = true;
    try {
    const seen = deep.filter((a) => present[a.id]);
    const missed = deep.filter((a) => !present[a.id]);
    // Both outcomes are logged: a plant not found at an audit carries that on its own timeline, and the row says so on every screen size (round twenty-three, 5).
    const d = today();
    await collection.addEvents([...seen.map((a) => ({ acc: a.id, d, t: 'audit' as const, note: null })), ...missed.map((a) => ({ acc: a.id, d, t: 'audit' as const, note: 'not seen' }))]);
    const missing = missed.length;
    auditResult = `Stock check recorded: ${seen.length} present${missing ? `, ${missing} not seen: ${missed.map(accNo).join(', ')}` : ''}.`;
    auditing = false;
    backToAudit();
    } finally {
      auditBusy = false;
    }
  }
  const daysSince = (d: string | null) => (d ? daysBetween(d) : null);
  /** Nothing to show in the cards or the facts: no floor, light, watering, audit, rhythm or dry months, here or above (round fifty-nine: the sentence said so over a Watering row). */
  const nothingRecorded = $derived(cond.floorC == null && cond.ppfd == null && !lastWater && !lastAudit && !cond.waterDays && !cond.dryMonths?.length);

  /* ---- frost watch for outdoor / unheated places with coordinates ---- */
  type ForecastAnswer = { forecast: Forecast; alerts: Alert[]; alertsStatus?: 'ok' | 'none' | 'refused' | 'unanswered' | 'n/a'; risk: { level: string; text: string }; attribution: string[] };
  /** The forecast, with the conditions it was asked for: an answer is shown only while those are still the place's (round thirteen, B1). */
  let got = $state<{ key: string; answer: ForecastAnswer } | null>(null);
  let forecastErr = $state('');
  // An outdoor or unheated place with no coordinates of its own or above it is watched at the grower's site, and says so;
  // `conditions` is not changed: the site is this device's setting, not the place's (round fifty-eight; the grower review).
  const ownCoords = $derived(cond.lat != null && cond.lon != null);
  const bySite = $derived(!ownCoords && cond.indoor !== true && !!site.current);
  const fLat = $derived(ownCoords ? cond.lat : bySite ? (site.current?.lat ?? null) : null);
  const fLon = $derived(ownCoords ? cond.lon : bySite ? (site.current?.lon ?? null) : null);
  const fAlt = $derived(ownCoords ? cond.altM : null); // the site carries no altitude; the place's would be another spot's
  const watchable = $derived(fLat != null && fLon != null && cond.indoor !== true);
  const condKey = $derived(watchable ? `${fLat},${fLon},${fAlt ?? ''},${units.current}` : '');
  const forecast = $derived(got && got.key === condKey ? got.answer : null);
  // A call the site held back is asked again once the server's wait is over, as its sentence promises (round sixty-two;
  // the server review, 6: it said "asked again in a few minutes" and was asked again only when the page was reopened).
  let reask = $state(0);
  $effect(() => {
    void reask;
    if (!condKey || (got && got.key === condKey)) return;
    const key = condKey; // what this request is for; a place edited before it answers makes the answer stale, and a stale answer is dropped
    let timer: ReturnType<typeof setTimeout> | undefined;
    let gone = false;
    forecastErr = '';
    getForecast<ForecastAnswer>(fLat!, fLon!, units.current, fAlt)
      .then((r) => {
        if (key !== condKey) return;
        if (!r.ok) {
          forecastErr = forecastRefusal(r);
          if (r.held && !gone) timer = setTimeout(() => { if (key === condKey) reask++; }, Math.min(r.retryAfter && r.retryAfter > 0 ? r.retryAfter : 60, 600) * 1000);
          return;
        }
        got = { key, answer: r.body };
      })
      // Whatever went wrong, the page says the check did not happen, never a status code, and never that the nights are clear; our own refusals are said as ours.
      .catch(() => { if (key === condKey) forecastErr = forecastRefusal(null); });
    return () => { gone = true; clearTimeout(timer); };
  });
  /**
   * A heater set-point protects the plants even outdoors, so with a floor set the first question is whether the outside
   * reaches it: its own level and wording, and a night that reaches it exactly counts (round thirteen, 11). A floor that
   * is not reached does not make the forecast clear: a frost or cold night the forecast itself found keeps its own level,
   * with the floor sentence added, so a place with a -5 °C floor never says "frost: clear" over a -2 °C night (round
   * fifteen, 11). An NWS warning in force is said whatever the floor, and alerts that were not checked are said not to
   * have been (round twelve, 9).
   */
  const effectiveRisk = $derived.by(() => {
    if (!forecast) return null;
    const floor = cond.floorC;
    if (floor == null) return forecast.risk;
    if (forecast.risk.level === 'warning') return forecast.risk;
    const F = temp(floor, units.current, 1);
    const gets = cond.floorRoom ? 'your room at night' : 'the coldest this space gets'; // round 359
    const nights = forecast.forecast.days.filter((d) => d.tmin <= floor);
    // A heater's set-point: outside reaching it is the heater's work, and the line says what the plants get, not a warning (round forty, own).
    if (cond.floorHeld) {
      const coldest = forecast.forecast.days.length ? forecast.forecast.days.reduce((a, b) => (b.tmin < a.tmin ? b : a)) : null;
      return { level: 'none', text: `Held at ${F} by its heater${coldest ? `; outside falls to ${temp(coldest.tmin, units.current, 1)} on ${coldest.date} (MET Norway)` : ''}. A plant that needs more than ${F} is the one at risk here.` };
    }
    if (nights.length) return { level: 'floor', text: `Forecast reaches ${F}, ${gets}, on ${nights[0].date} (${temp(nights[0].tmin, units.current, 1)} outside).` };
    const above = `Outside stays above ${F}, ${gets}, for the ${forecast.forecast.hoursCovered} hours of forecast.`;
    return forecast.risk.level === 'none' ? { level: 'none', text: above } : { level: forecast.risk.level, text: `${forecast.risk.text} ${above}` };
  });
  // The forecast route no longer answers 'held' for alerts: an NWS call always takes MET's share too (round sixty-two
  // second pass; the server review's 4). A refusal and no answer are both "not checked", each said in its own words: only
  // `refused` was read, and an NWS that did not answer gave "All clear." (round sixty-nine; triage-68 P1, R46-6).
  const alertsUnchecked = $derived(uncheckedOf(forecast?.alertsStatus));
  // "All clear." and "frost: clear" only where the alerts were read: a place no alerts service covers, or one not asked,
  // says the forecast is clear and that no alerts are read there (round seventy; triage-69 P4, R47-12).
  const alertsSeen = $derived(alertsRead(forecast?.alertsStatus));

  let confirmRemove = $state(false);
  /** The space's "···" menu (round 123; MYPLANTS 30): Feed all, Move plants here, New batch here, Labels, Select, Edit, Remove. */
  let menuOpen = $state(false);
  async function remove() {
    const r = await collection.removeLocation(id);
    const parts = [r.plants ? `${r.plants} plant${r.plants === 1 ? '' : 's'}` : '', r.batches ? `${r.batches} batch${r.batches === 1 ? '' : 'es'}` : '', r.places ? `${r.places} space${r.places === 1 ? '' : 's'}` : ''].filter(Boolean);
    toast.show(parts.length ? `Removed. ${parts.join(', ')} moved ${r.to ? `up to ${r.to}` : 'to the top level'}${r.plants ? ', and each plant\'s log says so' : ''}.` : 'Removed.');
    goto('/places');
  }
</script>

{#snippet ago(n: number | null)}{#if n == null}–{:else if n === 0}today{:else}{n}<span class="u">{'\u00a0d ago'}</span>{/if}{/snippet}

<svelte:head><title>{loc?.name ?? 'Space'} · Cultifolio</title></svelte:head>
<!-- Escape closes the space's menu wherever focus is: in Safari a click does not focus the button (round 123's WebKit gate). -->
<svelte:window onbeforeunload={guardUnload} onkeydown={(e) => { if (menuOpen && e.key === 'Escape') { e.preventDefault(); menuOpen = false; document.getElementById('space-menu-btn')?.focus(); } }} />

{#if !collection.ready}
  <Opening />
{:else if !loc}
  {#if waiting}<h1 class="q" style="margin-top: 24px">Not whole</h1><WaitingRecord kind="location" label="This space" {waiting} /><p class="muted"><a href="/places">All spaces</a>.</p>{:else}<h1 class="q" style="margin-top: 24px">Not here</h1><p class="muted">No space with this address on this device. <a href="/places">All spaces</a>.</p><NotHere what="space" />{/if}
{:else}
  <!-- No band above the card: it carried only the kind, which the line under the name says, and on a phone it was a grey
       block before anything the grower came for. The path to the place is in that line now (round fifty, 4). -->
  <div class="idcard flat">
    <div class="who">
      <h1 class="q" style="margin: 0">{loc.name}</h1>
      <!-- Round 260 (the UX hand-off's 94.8): no line of the rules under the name and no "held at" chip: the three tiles
           below say the coldest, the watering and the dry months once each. Lists of spaces keep their one-line summary. -->
      <p class="vern">{LOCATION_KINDS.find((k) => k.k === loc.type)?.label ?? 'Space'}{path.length > 1 ? ' inside ' + path.slice(0, -1).map((p) => p.name).join(' › ') : ''} · {plural(deep.length, 'growing plant')}{kids.length ? ` in ${plural(collection.subtree(id).length, 'space')}` : ''}{#if cond.indoor != null}{' · '}{cond.indoor ? 'indoors' : glass ? `under glass${cond.floorHeld ? '' : ', follows the weather'}` : 'outdoors'}{/if}</p>
      {#if cond.ppfd != null || (watchable && effectiveRisk) || (unseen && deep.length) || dueHere}
      <div class="pills">
        {#if dli != null}<span class="pill w">DLI {dli.toFixed(0)}</span>{:else if cond.ppfd != null}<span class="pill w">{cond.ppfd}&nbsp;µmol/m²/s</span>{/if}
        {#if watchable && effectiveRisk}<span class="pill {effectiveRisk.level === 'none' ? 'a' : effectiveRisk.level === 'cold' ? 'w' : 'b'}">{effectiveRisk.level === 'none' ? (alertsUnchecked ? 'forecast clear; alerts not checked' : alertsSeen ? 'frost: clear' : 'forecast clear') : effectiveRisk.level === 'cold' ? 'cold night coming' : effectiveRisk.level === 'floor' ? 'reaches its coldest' : effectiveRisk.level === 'warning' ? 'weather warning' : 'frost forecast'}</span>{/if}
        <!-- The due count where it is seen whatever is recorded: it was only in the Last watered card, absent until a first watering (round fifty-nine). -->
        {#if dueHere}<span class="pill w">{dueHere} due</span>{/if}
        {#if unseen && deep.length}<span class="pill w">{unseen} not seen{missedNow === unseen ? ' at the last stock check' : ' in 90 d'}</span>{/if}
      </div>
      {/if}
    </div>
  </div>

  <Parked kind="location" id={id} />
  {#if collection.needsHome(id)}
    <p class="small muted">This space needs a home: two devices moved spaces into each other while offline, so it was set free at the top level. <button type="button" class="linkish" onclick={startEdit}>Move it</button> where it belongs.</p>
  {/if}
  {#if editing}
    <form class="cult form" onsubmit={(e) => { e.preventDefault(); save(); }}>
      <label><span>Name</span><input id="e-name" type="text" bind:value={f.name} /></label>
      <!-- "this version of the app", not "this build": the glossary's plain words (round fifty-eight; the accessibility review). -->
      <label><span>Kind</span><select id="e-kind" bind:value={f.kind}><option value="">Not stated</option><!-- words, not a dash (round fifty-eight) -->{#if f.kind && !LOCATION_KINDS.some((k) => k.k === f.kind)}<option value={f.kind}>{f.kind} (a kind this version of the app does not know)</option>{/if}{#each LOCATION_KINDS as k}<option value={k.k}>{k.label}</option>{/each}</select></label>
      <label><span>Inside</span><select id="e-parent" bind:value={f.parent}><option value={null}>Top level</option>{#each homes as h}<option value={h.id}>{h.name}</option>{/each}</select></label>
      <!-- Round 181 (the review hand-off's 75.2 and 75.7): the conditions in short groups, each with one line of fact on how to give the figure; nothing on what a kind of window gives (rule 3). -->
      <div class="wide grp" id="e-grp-cold"><h3>Coldest it gets</h3><p class="small muted">The lowest temperature it reaches in winter, and whether a heater holds it there.</p></div>
      <label><span>Coldest it gets {tempUnit(units.current)}</span><input id="e-floor" type="text" inputmode="decimal" bind:value={f.floorC} placeholder="the coldest it gets" oninput={() => clearBad('floorC')} aria-invalid={!!bad.floorC} aria-describedby={bad.floorC ? 'e-floor-bad' : undefined} />{#if bad.floorC}<span class="bad small" id="e-floor-bad">{bad.floorC}</span>{/if}</label>
      <!-- A set-point and a bottoming-out figure read oppositely on a cold night: outside reaching a set-point is the heater's job; reaching a bottoming-out figure is the plants' (round forty, own). -->
      <label><span>That is</span><select id="e-floorkind" bind:value={f.floorHeld}><option value="bottoms">what it bottoms out at (unheated)</option><option value="held">held by a heater (its set-point)</option><option value="room">the room at night (no thermometer at the plant)</option></select></label>
      <div class="wide grp" id="e-grp-light"><h3>Light</h3><p class="small muted">At the plant: a phone's light-meter app reads lux at the leaf at midday; a grow light's sheet gives µmol/m²/s at a stated distance. A daylight reading is one moment's light, and the comparison reads it as held for the hours given. Light × hours gives this space's DLI, in mol/m²/day, which a plant's page sets beside its habitat's.</p></div>
      <label><span>{#if lightIn === 'lux'}Light in lux{:else}<span style="text-transform: none">µ</span>mol/m²/s of light{/if}</span><input id="e-ppfd" type="text" inputmode="decimal" bind:value={f.ppfd} oninput={() => { lightHeld = null; clearBad('ppfd'); }} aria-invalid={!!bad.ppfd} aria-describedby={bad.ppfd ? 'e-ppfd-bad' : 'e-ppfd-in'} />{#if bad.ppfd}<span class="bad small" id="e-ppfd-bad">{bad.ppfd}</span>{/if}</label>
      <!-- A light meter's reading in lux, turned to µmol/m²/s as it is saved (round 127; SPECIES 20): × 0.0185, Apogee Instruments' factor for sunlight, daylight through glass taken as sunlight. -->
      <label><span>Light typed in</span><select id="e-ppfd-unit" bind:value={() => lightIn, lightUnit}><option value="umol">µmol/m²/s</option><option value="lux">lux (saved as µmol/m²/s × 0.0185)</option></select><span class="small muted" id="e-ppfd-in">{lightIn === 'lux' ? "A reading in lux is saved as µmol/m²/s: × 0.0185, Apogee Instruments' factor for sunlight, daylight through glass taken as sunlight." : ''}</span></label>
      <label><span>Hours of light a day</span><input id="e-hours" type="text" inputmode="decimal" bind:value={f.lightHours} oninput={() => clearBad('lightHours')} aria-invalid={!!bad.lightHours} aria-describedby={bad.lightHours ? 'e-hours-bad' : undefined} />{#if bad.lightHours}<span class="bad small" id="e-hours-bad">{bad.lightHours}</span>{/if}</label>
      <div class="wide grp" id="e-grp-water"><h3>Watering</h3><p class="small muted">How often you water here in the growing months, and the months you keep it dry.</p></div>
      <!-- The grower's own watering rhythm, inherited by the places inside (round fifty-eight; the grower review): what "due" means here, and the months kept dry on purpose. -->
      <label><span>Water about every</span><span class="unitfield"><input id="e-waterdays" type="text" inputmode="numeric" bind:value={f.waterDays} placeholder={inheritedDays ? `${inheritedDays} (inherited)` : 'none set'} oninput={() => clearBad('waterDays')} aria-invalid={!!bad.waterDays} aria-describedby={bad.waterDays ? 'e-waterdays-bad' : undefined} /> days</span>{#if bad.waterDays}<span class="bad small" id="e-waterdays-bad">{bad.waterDays}</span>{/if}</label>
      <fieldset class="wide months"><legend>Kept dry in {f.dryMonths === null ? `(${inheritedDry?.length ? 'inherited: ' + inheritedDry.map((m) => MONTHS[m - 1]).join(', ') : 'none set'})` : ''}</legend>
        {#each MONTHS as m, i (i)}<label class="mo"><input type="checkbox" checked={(f.dryMonths ?? inheritedDry ?? []).includes(i + 1)} onchange={(e) => { const on = (e.currentTarget as HTMLInputElement).checked; const base = f.dryMonths ?? [...(inheritedDry ?? [])]; f.dryMonths = on ? [...new Set([...base, i + 1])] : base.filter((x) => x !== i + 1); }} />{m}</label>{/each}
        {#if f.dryMonths !== null}<button type="button" class="linkish small" onclick={() => (f.dryMonths = null)}>Inherit again</button>{/if}
      </fieldset>
      <div class="wide grp" id="e-grp-where"><h3>Where it is</h3><p class="small muted">Indoors leaves the space out of the frost watch. A position is sent with the frost watch's forecast, and with no location set Today offers it as your location.</p></div>
      <label><span>Indoors?</span><select id="e-indoor" bind:value={f.indoor}><option value="">Inherit{cond.indoorByKind && loc?.indoor == null ? ` (indoors: ${cond.from.indoor === loc?.name ? "by its kind" : `by ${cond.from.indoor}`})` : ""}</option><option value="yes">Yes</option><option value="no">No</option></select></label>
      <!-- Round 469 (the owner): a town or a postal code fills the two boxes under it. -->
      <div class="wide"><TownSearch id="e-town" inForm onpick={(p) => { f.lat = String(p.lat); f.lon = String(p.lon); clearBad('lat', 'lon'); }}>{#snippet said()}{#if f.lat && f.lon}<p class="small muted">The position below is filled in. Save keeps it.</p>{/if}{/snippet}</TownSearch></div>
      <label><span>Latitude</span><input id="e-lat" type="text" inputmode="decimal" bind:value={f.lat} oninput={() => clearBad('lat', 'lon')} aria-invalid={!!bad.lat} aria-describedby={bad.lat ? 'e-lat-bad' : undefined} />{#if bad.lat}<span class="bad small" id="e-lat-bad">{bad.lat}</span>{/if}</label>
      <label><span>Longitude</span><input id="e-lon" type="text" inputmode="decimal" bind:value={f.lon} oninput={() => clearBad('lon', 'lat')} aria-invalid={!!bad.lon} aria-describedby={bad.lon ? 'e-lon-bad' : undefined} />{#if bad.lon}<span class="bad small" id="e-lon-bad">{bad.lon}</span>{/if}</label>
      <label><span>Altitude {altFt ? 'ft' : 'm'}</span><input id="e-alt" type="text" inputmode="decimal" bind:value={f.altM} oninput={() => clearBad('altM')} aria-invalid={!!bad.altM} aria-describedby={bad.altM ? 'e-alt-bad' : undefined} />{#if bad.altM}<span class="bad small" id="e-alt-bad">{bad.altM}</span>{/if}</label>
      <label class="wide"><span>Notes</span><textarea id="e-notes" rows="2" bind:value={f.notes}></textarea></label>
      <!-- What stopped the save, said aloud: a figure refused, or the write itself refused (round fifty-nine). Always in the page, so a screen reader hears it change. -->
      <p class="bad small wide formmsg" id="e-msg" role="alert">{formMsg}</p>
      <div class="actions wide"><button class="btn" type="button" onclick={useMyLocation}>Use my location</button><span class="grow"></span><button class="btn" type="button" onclick={() => { editing = false; bad = {}; formMsg = ''; }}>Cancel</button><button class="btn pri" type="submit" disabled={saving}>Save</button></div>
    </form>
  {/if}

  <!-- Round 123 (MYPLANTS 30): two buttons, "Watered <space>" and "Add a plant here"; the rest behind the "···" menu. -->
  <div class="quickbar">
    {#if deep.length}<button class="btn pri" id="water-space" onclick={() => waterAll('water')} aria-disabled={!!busy}>Watered {loc.name}</button>{/if}
    <a class="btn" class:pri={!deep.length} href="/plants/new?loc={id}" onclick={(e) => addLeavesExample(e, `/plants/new?loc=${id}`)}>Add a plant here</a>
    <span class="grow"></span>
    <button class="btn dots" type="button" id="space-menu-btn" aria-expanded={menuOpen} aria-controls="space-menu" onclick={() => (menuOpen = !menuOpen)}><span aria-hidden="true">···</span><span class="sr">More for {loc.name}</span></button>
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div class="spacemenu" id="space-menu" role="group" aria-label="More for {loc.name}" hidden={!menuOpen} onkeydown={(e) => { if (e.key === 'Escape') { menuOpen = false; document.getElementById('space-menu-btn')?.focus(); } }}>
    {#if deep.length}<button class="btn" type="button" onclick={() => { menuOpen = false; void waterAll('feed'); }} aria-disabled={!!busy}>Feed all</button>{/if}
    {#if deep.length}<button class="btn" type="button" id="cold-space" onclick={() => { menuOpen = false; startCold(); }}>Record a cold night here</button>{/if}
    {#if movable.length}<button class="btn" type="button" onclick={() => { menuOpen = false; startMove(); }} disabled={movingIn}>Move plants here</button>{/if}
    <a class="btn" href="/propagation/new?loc={id}" onclick={(e) => addLeavesExample(e, `/propagation/new?loc=${id}`)}>New batch here</a>
    <a class="btn" href="/labels?loc={id}">Labels</a>
    {#if deep.length}<a class="btn" id="select-these" href="/plants?place={encodeURIComponent(id)}&select=1">Select</a>{/if}
    <button class="btn" type="button" onclick={() => { menuOpen = false; startEdit(); }}>Edit</button>
    <button class="btn danger" type="button" onclick={() => { menuOpen = false; confirmRemove = true; void focusNext('.dangerrow .btn.danger'); }}>Remove space</button>
  </div>

  {#if coldOpen}
    <form class="cult coldin" id="cold-form" onsubmit={coldAll}>
      <div class="sum">A cold night in {loc.name} <span class="hint">one line on each of its {deep.length} plant{deep.length === 1 ? '' : 's'}; how each came through goes on its own page</span></div>
      <div class="body coldbody">
        <label><span class="lab">Night of</span><input id="cold-d" type="date" bind:value={coldD} /></label>
        <label><span class="lab">Lowest at the plants ({tempUnit(units.current)})</span><input id="cold-low" type="number" step="0.1" inputmode="decimal" bind:value={coldLow} oninput={() => (coldMsg = '')} /></label>
        <label><span class="lab">Roots then <span class="faint">(optional)</span></span><select id="cold-roots" bind:value={coldRoots}><option value="">Not said</option>{#each ROOTS as r (r.k)}<option value={r.k}>{r.label}</option>{/each}</select></label>
      </div>
      {#if coldMsg}<p class="bad small" role="alert">{coldMsg}</p>{/if}
      <p class="faint small">Written for the whole space, so it does not count as each plant being seen. The coldest it gets stays the space's own setting: Edit.</p>
      <div class="actions"><button class="btn" type="button" onclick={() => (coldOpen = false)}>Cancel</button><button class="btn pri" type="submit" id="cold-save" aria-disabled={!!busy}>Record on {deep.length} plant{deep.length === 1 ? '' : 's'}</button></div>
    </form>
  {/if}

  {#if movingIn}
    <div class="cult movein">
      <div class="sum">Move plants here <span class="hint">tick the plants, then Move; each gets a move line on its timeline</span></div>
      <div class="body">
        <input class="searchbar" id="move-filter" type="search" placeholder="Filter by number, name or space…" bind:value={moveQ} aria-label="Filter plants to move" />
        <div class="rows moverows">
          {#each moveShown.slice(0, 200) as a (a.id)}
            <label class="azrow accrow row"><input type="checkbox" bind:checked={moveChosen[a.id]} /><span><span class="nm"><span class="accno lead">{accNo(a)}</span><PlantName plant={a} /></span><span class="fam">{a.locationId ? collection.locationName(a.locationId) : 'no space'}</span></span></label>
          {/each}
          {#if moveShown.length > 200}<p class="small muted">{moveShown.length - 200} more: filter to find them.</p>{/if}
          {#if !moveShown.length}<p class="small muted">No plant matches.</p>{/if}
        </div>
        <div class="actions"><span class="small muted">{moveN} picked</span><span class="grow"></span><button class="btn" type="button" onclick={() => (movingIn = false)}>Cancel</button><button class="btn pri" type="button" onclick={finishMove} disabled={!moveN || movingBusy}>Move {moveN || ''}</button></div>
      </div>
    </div>
  {/if}

  {#if nothingRecorded}
    <p class="empty" style="margin: 14px 0 0">Nothing recorded here yet: how cold it gets, light, watering or stock check. <button class="linkish" type="button" onclick={startEdit}>Set the coldest it gets and the light</button>{#if !watchable && cond.indoor !== true}, and coordinates for frost watch{/if}.</p>
  {:else}
  <!-- Round 123 (MYPLANTS 30): the three conditions as figures, each "from <space>" when inherited; one set nowhere is not shown. -->
  {#if cond.floorC != null || cond.waterDays != null || cond.dryMonths?.length}
  <div class="conds" id="space-conds">
    {#if cond.floorC != null}<div class="cond"><b>{tempN(cond.floorC, units.current, 1)}&nbsp;{tempUnit(units.current)}</b><span>{cond.floorHeld ? 'held at' : cond.floorRoom ? 'room at night' : 'bottoms out at'}</span>{#if cond.from.floorC && cond.from.floorC !== loc.name}<span class="muted">from {cond.from.floorC}</span>{/if}</div>{/if}
    {#if cond.waterDays != null}<div class="cond"><b>{cond.waterDays} days</b><span>between waterings</span>{#if cond.from.waterDays && cond.from.waterDays !== loc.name}<span class="muted">from {cond.from.waterDays}</span>{/if}</div>{/if}
    {#if cond.dryMonths?.length}<div class="cond"><b>{monthRuns(cond.dryMonths)}</b><span>kept dry</span>{#if cond.from.dryMonths && cond.from.dryMonths !== loc.name}<span class="muted">from {cond.from.dryMonths}</span>{/if}</div>{/if}
  </div>
  {#if dryClash.length}<p class="small" id="space-dry-grow">Growing, by the season set on its page, in months kept dry here: {#each dryClash.slice(0, 6) as x, i (x.a.id)}{i ? '; ' : ''}<a href={plantHref(x.a)}><span class="accno">{accNo(x.a)}</span> <PlantName plant={x.a} /></a> ({monthRuns(x.months)}){/each}{dryClash.length > 6 ? `; and ${dryClash.length - 6} more` : ''}.</p>{/if}
  {/if}
  {#if cond.ppfd != null || lastWater}
  <div class="cards">
    {#if cond.ppfd != null}<div class="card" id="light-card"><div class="lab">Light</div><div class="val">{dli == null ? cond.ppfd : dli.toFixed(0)}<span class="u">{dli == null ? '\u00a0µmol/m²/s' : '\u00a0DLI'}</span></div><div class="sub">{#if dli == null}The light at one moment{cond.from.ppfd && cond.from.ppfd !== loc.name ? `, from ${cond.from.ppfd}` : ''}. The day's light needs its hours: <button class="linkish" type="button" id="light-hours" onclick={addHours}>add hours</button>{:else}{cond.ppfd}&nbsp;µmol × {cond.lightHours}&nbsp;h{cond.from.ppfd && cond.from.ppfd !== loc.name ? ` · from ${cond.from.ppfd}` : ''}{/if}</div></div>{/if}
    {#if lastWater}<div class="card"><div class="lab">Last watered</div><div class="val">{@render ago(daysSince(lastWater))}</div><div class="sub">{lastWater ? `the most recently watered plant${watering.oldest === lastWater ? (deep.length > 1 && !watering.never ? ', and every plant here was watered that day' : '') : `; the longest waiting ${daysSince(watering.oldest)} d`}${watering.never ? `; ${watering.never} with no watering recorded` : ''}${dueHere ? `; ${dueHere} due` : ''}` : 'nothing recorded'}</div></div>{/if}
  </div>
  {/if}
  {/if}

  {#if watchable}
    <div class="secrule"><h2>Frost watch</h2><div class="line"></div></div>
    {#if bySite}<p class="small muted" id="frost-site">Forecast for your location, set in <a href="/settings#site">Settings</a>; <button type="button" class="linkish" onclick={startEdit}>give this space coordinates</button> to watch it on its own.</p>{/if}
    {#if forecastErr}<div class="notice">{forecastErr}</div>
    {:else if !forecast}<p class="muted">Fetching the forecast…</p>
    {:else}
      <div class="notice {effectiveRisk?.level === 'none' ? 'ok' : effectiveRisk?.level === 'cold' ? '' : 'err'}"><b>{effectiveRisk?.level === 'none' ? (alertsSeen ? 'All clear.' : 'Forecast clear.') : effectiveRisk?.level === 'cold' ? 'Cold night coming.' : effectiveRisk?.level === 'floor' ? 'Colder than it gets.' : effectiveRisk?.level === 'warning' ? 'Warning in force.' : 'Frost forecast.'}</b> {effectiveRisk?.text}{#if alertsUnchecked}{' '}Alerts not checked: {alertsWhy(forecast?.alertsStatus)}, and this is not a statement that no alert is in force.{:else if !alertsSeen && effectiveRisk?.level === 'none'}{' '}{NO_ALERTS_SERVICE}{/if}</div>
      <p class="small muted">{forecast.attribution.join(' · ')}. <a href="/today#frost">Full forecast</a>.</p>
    {/if}
  {:else if cond.indoor !== true && !nothingRecorded}
    <p class="small muted" style="margin-top: 10px"><button type="button" class="linkish" onclick={startEdit}>Add coordinates</button> to this space (or a parent), or set your location in <a href="/settings#site">Settings</a>, to watch the forecast for frost.</p>
  {/if}

  <!-- Round 260 (94.8): the watering and the dry months are the tiles' alone (this grid said them a third time). -->
  {#if cond.lat != null || cond.altM != null || loc.notes}
    <div class="factgrid">
      {#if cond.lat != null}<div><b>Coordinates</b>{cond.lat}, {cond.lon}{#if cond.from.lat && cond.from.lat !== loc.name}<span class="small muted">{' · '}from {cond.from.lat}</span>{/if}</div>{/if}
      <!-- Its own row: an altitude saved without coordinates showed nowhere but the edit form (round fifty-nine). -->
      {#if cond.altM != null}<div><b>Altitude</b>{altShown(cond.altM)}{#if cond.from.altM && cond.from.altM !== loc.name}<span class="small muted">{' · '}from {cond.from.altM}</span>{/if}</div>{/if}
      {#if loc.notes}<div class="wide"><b>Notes</b><span style="white-space: pre-wrap">{loc.notes}</span></div>{/if}
    </div>
  {/if}

  {#if kids.length}
    <div class="secrule"><h2>Inside</h2><div class="line"></div><span class="n">{kids.length}</span></div>
    <div class="rows">
      {#each kids as k}
        {@const kl = LOCATION_KINDS.find((x) => x.k === k.type)?.label ?? 'Space'}
        <!-- The tile is decoration; the name and the kind on one line with a dot between, a box with its own margins, since the spaces at a tag's edge are dropped ("Bench 1BENCH"; round fifty-eight, round fifty-nine), and a hidden comma for a screen reader. -->
        <a class="azrow inside" href="/places/{k.id}"><span class="im" aria-hidden="true">{kl.slice(0, 5)}</span><span class="namekind"><span class="nm" style="font-style: normal">{k.name}</span><span class="dot" aria-hidden="true">·</span><span class="sr">{', '}</span><span class="fam">{kl}</span></span><span class="fig"><span class="sr">{', '}</span>{plural(collection.plantsAt(k.id).length, 'plant')}</span></a>
      {/each}
    </div>
  {/if}

  {#if deep.length}{#key id}<SpaceTable {id} plants={deep} onset={(field) => { startEdit(); void focusNext(field); }} />{/key}{/if}

  <div class="secrule"><h2>{auditing ? 'Stock check: tick what you can see' : `Plants${kids.length ? ' (including spaces inside)' : ''}`}</h2><div class="line"></div><span class="n">{deep.length}</span></div>
  {#if !deep.length}
    <div class="cult"><div class="none">Nothing here yet. <a href="/plants/new?loc={id}" onclick={(e) => addLeavesExample(e, `/plants/new?loc=${id}`)}>Add a plant here</a>, <a href="/propagation/new?loc={id}" onclick={(e) => addLeavesExample(e, `/propagation/new?loc=${id}`)}>make a new batch here</a>, or bring plants in with Move plants here, in the ··· menu.</div></div>
  {:else}
    <div class="rows" class:auditrows={auditing}>
      {#each deep as a (a.id)}
        {@const seen = collection.lastSeen(a.id)}
        {@const ds = daysSince(seen)}
        {@const missedAt = collection.missedAt(a.id)}
        {@const missed = missedAt != null}
        {#if auditing}
          <label class="azrow accrow row"><input type="checkbox" bind:checked={present[a.id]} /><span><span class="nm"><span class="accno lead">{accNo(a)}</span><PlantName plant={a} /></span></span><span class="fig">{a.locationId !== id ? collection.location(a.locationId!)?.name ?? '' : ''}</span></label>
        {:else}
          <a class="azrow accrow row" href={plantHref(a)}>
            <!-- "Never audited" is said only once this place has had an audit: before the first, every row said it, which read as a reproach on a new grower's first bench (round forty-nine, 3). -->
            {#if lastAudit || ds != null}<span class="dot statedot {missed ? 'wake' : ds == null ? '' : ds > 90 ? 'wake' : 'grow'}" role="img" aria-label={ds == null ? 'never checked' : ds > 90 ? `not seen for ${ds} days` : `seen ${ds} days ago`} title={ds == null ? 'never checked' : ds > 90 ? `not seen for ${ds} days` : `seen ${ds} days ago`}></span>{:else}<span class="dot statedot" aria-hidden="true"></span>{/if}
            <span><span class="nm"><span class="accno lead">{accNo(a)}</span><PlantName plant={a} /></span><span class="fam">{a.locationId !== id ? collection.location(a.locationId!)?.name ?? '' : ''}</span></span>
            <span class="fig" class:due={missed || (ds != null && ds > 90)}>{missed ? `not seen at the stock check of ${missedAt}` : ds == null ? (lastAudit ? 'never checked' : '') : ds > 90 ? `not seen for ${ds} days` : ds === 0 ? 'seen today' : ds === 1 ? 'seen yesterday' : `seen ${ds} d ago`}</span>
            {#if missed || (ds != null && ds > 90) || (ds == null && lastAudit)}<span class="fam due phoneonly">{missed ? `not seen at the stock check of ${missedAt}` : ds == null ? 'never checked' : `not seen for ${ds} days`}</span>{:else if ds != null && ds <= 1}<span class="fam phoneonly">{ds === 0 ? 'seen today' : 'seen yesterday'}</span>{/if}
          </a>
        {/if}
      {/each}
    </div>
    {#if auditing}
      <p class="actions auditacts" style="margin-top: 10px">
        <button class="btn" id="audit-all" type="button" onclick={() => tickAll(true)} disabled={tickedN === deep.length}>Tick all</button>
        <button class="btn" id="audit-clear" type="button" onclick={() => tickAll(false)} disabled={!tickedN}>Clear</button>
        <span class="small muted">{tickedN} of {deep.length} ticked</span>
        {#if confirmCancel}<span class="small">Drop the {tickedN} tick{tickedN === 1 ? '' : 's'}?</span><button class="btn" id="audit-cancel-yes" type="button" onclick={cancelAudit}>Yes, cancel</button><button class="btn" type="button" onclick={keepAuditing}>Keep going</button>{:else}<button class="btn" id="audit-cancel" type="button" onclick={cancelAudit}>Cancel</button>{/if}
        <button class="btn pri" onclick={finishAudit}>Finish stock check</button>
      </p>
    {:else if auditResult}
      <p class="small auditresult" role="status" id="audit-result">{auditResult}</p>
    {/if}
  {/if}

  <!-- Round 123 (MYPLANTS 30): two rows under the plants, a label for the space, and the audit with when it was last done. -->
  {#if !auditing}
  <ul class="spacerows">
    <li><a href="/labels?space={encodeURIComponent(id)}" id="space-label"><span class="t">A label for this space</span><span class="small muted">its code opens this page; one scan for a bench, as a plant's label is one for a pot</span></a></li>
    <!-- Round 211 (85.5): a photograph of each plant here, one after the other, each also counted as seen. -->
    {#if deep.some((a) => a.status === 'growing')}<li><a href="/plants/round?space={encodeURIComponent(id)}" id="space-photo-round"><span class="t">Photo round</span><span class="small muted">photograph each plant here in turn; each photographed is counted as seen</span></a></li>{/if}
    {#if deep.length}<li><button type="button" id="audit-start" onclick={startAudit}><span class="t">Stock check</span><span class="small muted">tick what you can see · {lastAudit ? `last done ${lastAudit}` : 'never checked'}</span></button></li>{/if}
  </ul>
  {/if}
  {#if confirmRemove}
  <!-- Asked from the menu's Remove space (round 123). -->
  <div class="dangerrow">
    <span>Removing a space keeps every plant's records: its plants, batches and spaces move up to {parentName ?? 'the top level'}, and each plant's log gets a line saying so.</span>
    <span><button class="btn danger small" onclick={remove}>Yes, remove</button> <button class="btn small" onclick={() => { confirmRemove = false; document.getElementById('space-menu-btn')?.focus(); }}>Keep</button></span>
  </div>
  {/if}
{/if}

<style>
  .dangerrow { margin: 46px 0 10px; display: flex; gap: 14px; align-items: center; justify-content: space-between; flex-wrap: wrap; font-size: var(--fs-md); color: var(--ink3); }
  .idcard.flat { margin-top: 14px; }
  .muted { color: var(--ink3); }
  .movein { margin-top: 12px; }
  .movein .body { padding: 10px 14px 14px; font-family: var(--ui); font-size: var(--fs-md); white-space: normal; } /* a form, not a note: not the notes' serif (round fifty-two, 6) */
  .movein .searchbar { width: 100%; margin-bottom: 6px; }
  .moverows { max-height: 50vh; overflow: auto; }
  .movein .actions { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
  .auditacts { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .auditresult { color: var(--accent); font-weight: 600; margin: 10px 0 0; }
  .form { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px 12px; padding: 14px 17px; margin-top: 16px; }
  .form label { display: grid; gap: 4px; }
  .form label > span { font-size: var(--fs-xs); color: var(--ink3); font-weight: 700; }
  .form input:not([type='radio']):not([type='checkbox']), .form select, .form textarea { width: 100%; /* not a tick box: round 170 */ font: inherit; font-size: 0.875rem; padding: 8px 11px; min-height: var(--tap); border: 1px solid var(--field-edge); border-radius: var(--r); background: var(--card); color: var(--ink); }
  .wide { grid-column: 1 / -1; }
  .grp { margin-top: 6px; }
  .grp h3 { font-size: var(--fs-md); font-weight: 600; margin: 0 0 2px; color: var(--ink); }
  .grp p { margin: 0; max-width: 72ch; }
  .actions { display: flex; gap: 8px; margin: 0; }
  .grow { flex: 1; }
  .factgrid .wide { grid-column: 1 / -1; }
  .row { grid-template-columns: 24px minmax(0, 1fr) auto; }
  .row .dot { margin: 0 auto; }
  .row input[type='checkbox'] { width: 18px; height: 18px; margin: 0 auto; }
  .accrow .nm .accno { font-style: normal; vertical-align: 2px; }
  /* Rows of two lines, about 56px; a name wraps between words, never inside one ("Astrophytu m"): the theme's anywhere is for the catalogue's tiles (round fifty-eight; the grower review). */
  .rows .azrow { min-height: 56px; }
  .rows .azrow .nm { overflow-wrap: break-word; word-break: normal; }
  .azrow.accrow .fam.phoneonly { display: none; } /* outranks the theme's .azrow.accrow .fam { display: flex }, which printed the status twice at desktop width (round twenty-five, 13) */
  .fam.due { color: var(--warm-ink); }
  .namekind { display: flex; flex-wrap: wrap; align-items: baseline; min-width: 0; }
  .namekind .dot { margin: 0 0.45em; color: var(--ink3); }
  .namekind .fam { margin-top: 0; }
  @media (max-width: 640px) { .form { grid-template-columns: 1fr 1fr; } .idcard.flat { margin-top: 10px; } .azrow .fig { display: none; } .azrow.accrow .fam.phoneonly { display: flex; } }
  .unitfield { display: flex; align-items: center; gap: 6px; }
  .formmsg { margin: 0; }
  .formmsg:empty { margin-bottom: -10px; } /* kept in the page for the live region, without its row's gap */
  .form .bad { color: var(--bad); }
  .unitfield input { width: 6em; }
  /* Twelve boxes as six by two, each a finger wide; the form one column on a phone, whose two columns cut its own hints (round sixty; the grower review, 13; the accessibility review, 6). */
  .months { border: 0; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 4px 8px; }
  .months legend, .months > .linkish { grid-column: 1 / -1; }
  @media (max-width: 520px) { .form { grid-template-columns: minmax(0, 1fr) !important; } }
  .months legend { font-size: var(--fs-sm); font-weight: 600; color: var(--ink2); padding: 0; margin-bottom: 4px; }
  .mo { display: inline-flex; align-items: center; gap: 4px; min-height: var(--tap); min-width: var(--tap); font-size: var(--fs-md); }
  .spacemenu { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 10px; padding: 10px; border: 1px solid var(--rule); border-radius: var(--r); }
  .spacemenu[hidden] { display: none; }
  .conds { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin: 14px 0; }
  .cond { display: grid; gap: 1px; padding: 10px 12px; border-radius: var(--r-card); background: var(--card-bg); box-shadow: var(--card-sh); font-size: var(--fs-sm); } /* round 190 (76.16): a figure on the white 10 px card */
  .cond b { font-size: var(--fs-lg, 1.15rem); color: var(--ink); }
  .spacerows { list-style: none; margin: 18px 0 0; padding: 0; border-top: 1px solid var(--rule); }
  /* Round 260 (the UX hand-off's 94.8): each row the chevron row of "How Today decides" (theme.css, details.why > summary):
     the drawn "›" before it, the muted words that take the link colour on hover; the whole row the hit area. They were
     ink headings over a grey line, with no sign that they open anything. */
  .spacerows li > * { display: grid; grid-template-columns: 1em minmax(0, 1fr); column-gap: 6px; align-content: center; width: 100%; min-height: 56px; padding: 8px 0; border: 0; border-bottom: 1px solid var(--rule); background: none; color: inherit; font: inherit; text-align: start; text-decoration: none; cursor: pointer; }
  .spacerows li > *::before { content: '›'; content: '›' / ''; grid-row: 1 / span 2; align-self: center; font-size: var(--fs-md); color: var(--mut); }
  .spacerows li > * > span { grid-column: 2; }
  .spacerows .t { font-family: var(--ui); font-weight: 600; color: var(--ink2); }
  .spacerows li > *:hover .t, .spacerows li > *:hover::before { color: var(--link); }
  .coldin { margin: 12px 0; }
  .coldbody { display: flex; flex-wrap: wrap; gap: 10px 14px; }
  .coldbody label { display: grid; gap: 4px; }
</style>
