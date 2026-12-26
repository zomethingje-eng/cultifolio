<script lang="ts">
  import { collectedAtOf } from '$core/collected-at';
  import { recordsUnchecked } from '$core/no-gbif';
  import { SvelteSet } from 'svelte/reactivity';
  import NotChecked from '$lib/ui/NotChecked.svelte';
  import { units } from '$lib/ui/units.svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import { site, readerLat } from '$lib/ui/site.svelte';
  import { defaultSheet, fitClauses } from '$lib/ui/label-sheet';
  import { readSetting, writeSetting } from '$lib/ui/stored';
  /**
   * Printable labels. Pick plants, pick a sheet, print. The page shows the
   * sheet at true size; @media print hides everything else and sets the page
   * size, so what you see is what the printer gets. A QR code on each label
   * opens the plant's page on this site, by the number printed beside it (round eighty-seven, t3).
   */
  import { onMount, onDestroy, tick } from 'svelte';
  import { frame } from '$lib/ui/frame.svelte';
  import { accNo, PROP_METHODS } from '$lib/db/types';
  import { page } from '$app/state';
  import QRCode from 'qrcode';
  import { collection } from '$lib/db/open';
  import Opening from '$lib/db/Opening.svelte';
  import { kindOf, sowNo, type Accession, type Sowing } from '$lib/db/types';
  /**
   * What a label is printed for: a plant, or a propagation batch (round forty-one, R10). A seed sower labels trays
   * first; the batch label carries the number, the name, the date sown and the count, and its code opens the batch.
   */
  type Item = { id: string; batch: boolean; no: string; taxonName: string; cultivar: string | null; fieldNumber: string | null; parentage: string | null; taxonKey: number | null; locationId: string | null; sourceFrom: string | null; lot: string | null; when: string | null; locality: string | null; count: number | null; method: string | null; rec: Accession | Sowing };
  const ofPlant = (a: Accession): Item => ({ id: a.id, batch: false, no: accNo(a), taxonName: a.taxonName, cultivar: a.cultivar ?? null, fieldNumber: a.fieldNumber ?? null, parentage: a.parentage ?? null, taxonKey: a.taxonKey ?? null, locationId: a.locationId ?? null, lot: a.sourceRef ?? null, sourceFrom: a.sourceFrom ?? null, when: a.acquired ?? null, locality: collectedAtOf(a as unknown as Record<string, unknown>).locality, count: null, method: null, rec: a });
  const ofBatch = (s: Sowing): Item => ({ id: s.id, batch: true, no: sowNo(s), taxonName: s.taxonName, cultivar: s.cultivar ?? null, fieldNumber: s.fieldNumber ?? null, parentage: s.parentage ?? null, taxonKey: s.taxonKey ?? null, locationId: s.locationId ?? null, lot: s.sourceRef ?? null, sourceFrom: s.sourceFrom ?? null, when: s.sown ?? null, locality: null, count: s.count ?? null, method: s.method ?? null, rec: s });
  import { sheetForNameOr, sheetsFor, isUnreached, waitLeft, type Sheet as SpeciesSheet, type Unreached } from '$lib/ui/index.svelte';
  import { unreachedClause, againWords } from '$lib/ui/reach-words';
  import { slugify, speciesSlug, speciesOf, parseName } from '$core/names';
  import { numberOrNull } from '$core/units';
  import { careLine } from '$core/note';
  import { listReadLine } from '$lib/ui/ref/source-line';
  import { spanOf, sheetReadRow } from '$dossier/read-day';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import PlantName from '$lib/ui/PlantName.svelte';
  import HemiChoice from '$lib/ui/HemiChoice.svelte';
  import { addLeavesExample } from '$lib/ui/grow/example.svelte'; // the add below leads out of the example first (round sixty-nine; triage-68 X7; S-C4)
  import { plantQrUrl } from '$lib/ui/grow/qr'; // round sixty, agent F: the species in the code's fragment; by its own path, not the grow barrel (round sixty-one; the accessibility review, 3)

  /** Sheet geometry in mm. Avery numbers are the common US and A4 stocks; the strip is for cutting by hand. */
  const SHEETS = [
    { k: '5160', label: 'Avery 5160 · 30 per sheet · 2⅝ × 1\u00a0in', page: [215.9, 279.4], cols: 3, rows: 10, w: 66.675, h: 25.4, left: 4.7625, top: 12.7, gapX: 3.175, gapY: 0, qr: true },
    { k: '5163', label: 'Avery 5163 · 10 per sheet · 4 × 2\u00a0in', page: [215.9, 279.4], cols: 2, rows: 5, w: 101.6, h: 50.8, left: 4.0, top: 12.7, gapX: 4.7, gapY: 0, qr: true },
    { k: '5167', label: 'Avery 5167 · 80 per sheet · 1¾ × ½\u00a0in (pot rim)', page: [215.9, 279.4], cols: 4, rows: 20, w: 44.45, h: 12.7, left: 7.62, top: 12.7, gapX: 7.62, gapY: 0, qr: false }, // 0.3 in each side and between: 7.3 and 7.6 set every column a third of a millimetre left (round sixty-two; A36)
    { k: 'L7160', label: 'Avery L7160 · 21 per sheet · 63.5 × 38.1\u00a0mm (A4)', page: [210, 297], cols: 3, rows: 7, w: 63.5, h: 38.1, left: 7.2, top: 15.1, gapX: 2.5, gapY: 0, qr: true },
    // Round 225 (the review hand-off's 84.29): the A4 stocks beside 5163 and 5167, so a grower on A4 has the same three
    // sizes. The margins are what the page leaves around the labels and the gaps between them: L7163, 2 by 7 at 99.1 by
    // 38.1 mm with 2.5 mm between the columns; L7651, 5 by 13 at 38.1 by 21.2 mm with 2.5 mm between, too small for a code
    // beside the words, as 5167 is.
    { k: 'L7163', label: 'Avery L7163 · 14 per sheet · 99.1 × 38.1\u00a0mm (A4)', page: [210, 297], cols: 2, rows: 7, w: 99.1, h: 38.1, left: 4.65, top: 15.15, gapX: 2.5, gapY: 0, qr: true },
    { k: 'L7651', label: 'Avery L7651 · 65 per sheet · 38.1 × 21.2\u00a0mm (A4, small)', page: [210, 297], cols: 5, rows: 13, w: 38.1, h: 21.2, left: 4.75, top: 10.7, gapX: 2.5, gapY: 0, qr: false },
    { k: 'strip', label: 'Strips to cut · 70 × 18\u00a0mm · 3 across', page: [215.9, 279.4], cols: 3, rows: 14, w: 70, h: 18, left: 3, top: 10, gapX: 2, gapY: 1, qr: true },
    // Label tape for a P-touch-style printer (round eighty-seven, t3; plan F10): one label a page, the page the tape's
    // width high and the label's length wide, so the printer's own dialog, set to the tape, prints each label as it is.
    // `pad` is the margin kept inside the tape's width, top and bottom: the code and the text stay inside the middle
    // 9, 14 or 18 mm, clear of the edges a tape printer does not print to. A backup label is `bw` long.
    { k: 'tape12', label: 'Label tape 12\u00a0mm (P-touch and the like) · one label a page · 50\u00a0mm long', page: [50, 12], cols: 1, rows: 1, w: 50, h: 12, left: 0, top: 0, gapX: 0, gapY: 0, qr: true, tape: true, pad: 1.5, bw: 26 },
    { k: 'tape18', label: 'Label tape 18\u00a0mm · one label a page · 60\u00a0mm long', page: [60, 18], cols: 1, rows: 1, w: 60, h: 18, left: 0, top: 0, gapX: 0, gapY: 0, qr: true, tape: true, pad: 2, bw: 30 },
    { k: 'tape24', label: 'Label tape 24\u00a0mm · one label a page · 70\u00a0mm long', page: [70, 24], cols: 1, rows: 1, w: 70, h: 24, left: 0, top: 0, gapX: 0, gapY: 0, qr: true, tape: true, pad: 3, bw: 34 }
  ] as const;
  /** A stock that is tape: one label a page, no cells to skip. */
  const isTape = (s: Sheet): s is Extract<Sheet, { tape: true }> => 'tape' in s && s.tape;
  type Sheet = (typeof SHEETS)[number];

  // US Letter stock for the US and Canada, A4 for everyone else, until the grower picks one (it is remembered then): en-GB
  // opened on Avery 5160 and a first print came out on the wrong paper (round sixty; the grower review, 9).
  // The choice is read here, as the page starts, not after the collection has opened: the saving effect below ran first
  // with the defaults and wrote them over the grower's choice on every load (round sixty-one; the grower review, 1). It is
  // this device's (the stock in the printer); in the sample collection a change is kept for the tab only (`stored.ts`).
  const LABELS_KEY = 'cultifolio.labels';
  /** The habitat line's own source: the record low went from it in round 394, and NASA POWER with it. */
  const LINE_SOURCES = ['CHELSA'] as const;
  const stored = (() => { try { const s = readSetting(LABELS_KEY, 'device'); const o = s ? JSON.parse(s) : null; return o && typeof o === 'object' ? (o as { sheetK?: unknown; withQr?: unknown; withCare?: unknown; withSource?: unknown; withLocality?: unknown; bigNo?: unknown; backup?: unknown }) : null; } catch { return null; } })();
  let sheetK = $state<Sheet['k']>(SHEETS.find((x) => x.k === stored?.sheetK)?.k ?? defaultSheet(typeof navigator !== 'undefined' ? navigator.language : undefined));
  const sheet = $derived(SHEETS.find((s) => s.k === sheetK)!);
  let skip = $state<number | null>(0); // cells already used on a part-used sheet; null once cleared (Svelte binds an emptied number input to null)
  /** The skip as a whole number inside the sheet: a cleared box is 0, 2.5 is 2, 99 on a 30-cell sheet is 29 (round thirteen, 10). */
  /** Round 394: the enlarged label's scale: two and a half times, less where the label or the screen is wide or narrow. */
  let enlEl = $state<HTMLElement | null>(null);
  let enlW = $state(0);
  $effect(() => {
    const el = enlEl;
    if (!el) return;
    const read = () => (enlW = el.clientWidth);
    read();
    addEventListener('resize', read);
    return () => removeEventListener('resize', read);
  });
  const enlK = $derived(Math.round(100 * Math.min(2.5, Math.min(enlW || 340, 480) / (sheet.w * 96 / 25.4))) / 100);
  let withQr = $state(typeof stored?.withQr === 'boolean' ? stored.withQr : true);
  let withCare = $state(typeof stored?.withCare === 'boolean' ? stored.withCare : false); // round 394: off until ticked, for a grower who has chosen nothing here; a choice kept on this device stands
  let withSource = $state(typeof stored?.withSource === 'boolean' ? stored.withSource : false);
  /** Round 205 (85.3): where the plant or its seed was collected, as written, on its own line. */
  let withLocality = $state(typeof stored?.withLocality === 'boolean' ? stored.withLocality : false);
  /** The number set large, to read from a step away (round eighty-seven, t3; plan F10). */
  let bigNo = $state(typeof stored?.bigNo === 'boolean' ? stored.bigNo : false);
  /** A second label for each, the number alone: for the back of the pot or under it, if the first fades or is lost (round eighty-seven, t3). */
  let backupLabel = $state(typeof stored?.backup === 'boolean' ? stored.backup : false);
  let q = $state('');
  let chosen = $state<Set<string>>(new Set());
  /** What the link picked (?acc=, ?batch=, ?loc=): listed first, so ten plants just potted up are not scattered through three hundred (round fifty-eight; the grower review). */
  let arrived = $state<Set<string>>(new Set());
  /** Numbers in the link that name more than one plant: picked by nobody, said under the head. */
  let ambiguous = $state<string[]>([]);
  let qrs = $state<Record<string, string>>({});
  /** The space whose own label this page prints (round 123), and its code. */
  let spaceId = $state<string | null>(null);
  let spaceQr = $state('');
  const spaceLoc = $derived(spaceId ? collection.location(spaceId) : undefined);
  $effect(() => {
    if (!spaceId) return;
    const url = `${location.origin}/places/${encodeURIComponent(spaceId)}`;
    void QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' }).then((svg: string) => (spaceQr = svg));
  });
  const qrInflight = new Set<string>();
  /** What the codes held were made for: a sheet (s), or a tape's bare code at error correction L (12 mm) or M (wider). */
  let qrTape = 's';
  let care = $state<Record<string, string | null>>({}); // '' while asked, null when the reference was not reached

  onMount(async () => {
    site.load();
    await collection.load();
    const acc = page.url.searchParams.get('acc');
    const batch = page.url.searchParams.get('batch');
    const loc = page.url.searchParams.get('loc');
    // Round 123 (MYPLANTS 30): ?space=<id> is the space's own label, alone: its name and a code that opens its page.
    const sp = page.url.searchParams.get('space');
    if (sp && collection.location(sp)) { spaceId = sp; chosen = new Set(); return; }
    if (rememberedPicks) {
      // The plants picked on this very page before a reload, as they were: "Print 0 labels" after a reload lost a
      // filtered pick (round sixty-two; the grower review, 11). This tab's only, kept with the address it was made at,
      // so a later visit from the menu, or from another plant's Label, starts afresh (round sixty-two, at the merge: a
      // pick of one plant's label was being offered again from the menu).
      chosen = new Set(rememberedPicks.filter((id) => collection.accession(id) || collection.sowing(id)));
      if (acc || batch || loc) arrived = new Set(chosen);
    } else if (acc) {
      // Numbers or ids in the URL; identities inside. A number two plants share picks neither, and says so: picking one
      // by load order printed a label for the wrong plant (round sixty; the self-review's 2).
      const ids: string[] = [];
      const shared: string[] = [];
      for (const x of acc.split(',')) {
        const hits = collection.withNumber('accession', x);
        if (hits.length > 1) shared.push(x);
        else if (hits[0]) ids.push(hits[0].id);
      }
      chosen = new Set(ids);
      ambiguous = shared;
    }
    else if (batch) chosen = new Set(batch.split(',').map((x) => collection.sowing(x)?.id).filter((x): x is string => !!x)); // a tray's label from the batch page (round forty-one, R10)
    else if (loc) chosen = new Set(collection.plantsAt(loc, true).map((a) => a.id));
    if (rememberedPicks) { /* chosen above */ }
    else if (acc || batch || loc) arrived = new Set(chosen);
    else {
      // From the menu: every growing plant is picked when they fit a sheet or two; past that nothing is, since a tap
      // on Print was three hundred labels, and "Pick all shown" is one tap (round forty-nine, 3).
      const growing = collection.accessions.filter((a) => a.status === 'growing');
      chosen = new Set(growing.length <= 24 ? growing.map((a) => a.id) : []);
    }
  });
  /**
   * The plants picked, kept for this tab across a reload (`stored.ts`, scope 'tab'): "Print 0 labels" after a reload lost a
   * filtered pick (round sixty-two; the grower review, 11). Written as the page goes (`pagehide`) and read once, and only
   * when the page is this one reloaded, so a later visit from the menu or from another plant's Label starts afresh, as it did before
   * (round sixty-two, at the merge: a remembered pick of one plant's label was being offered again from the menu).
   */
  const PICKED_KEY = 'cultifolio.labelsPicked';
  const rememberedPicks = (() => {
    try {
      const v = JSON.parse(readSetting(PICKED_KEY, 'tab') ?? 'null') as { at?: unknown; ids?: unknown } | null;
      writeSetting(PICKED_KEY, 'tab', null);
      // Only when this very page was reloaded: the document's own navigation is a reload, of this address.
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
      // A reload, or a return through history: Safari may restore a tab it discarded, after the app itself was ended, as
      // `back_forward` rather than `reload` (round sixty-seven; triage-66 P9, S-E8). The key is this tab's and is cleared
      // on any move inside the app, so a back_forward that finds it is this page coming back.
      const reloaded = (nav?.type === 'reload' || nav?.type === 'back_forward') && new URL(nav.name).pathname === page.url.pathname && new URL(nav.name).search === page.url.search;
      return reloaded && v && v.at === page.url.search && Array.isArray(v.ids) ? v.ids.filter((x): x is string => typeof x === 'string') : null;
    } catch { return null; }
  })();
  // Written when the page is hidden too: Safari on an iPhone gives no `pagehide` to a tab it discards in the background,
  // and reloads it when the grower comes back, so a pick made before switching to another app was lost (round sixty-six;
  // the all-engines run's look at r62g 9, from WebKit's page lifecycle). Leaving the page inside the app forgets the copy
  // written then, so a later visit from the menu still starts afresh.
  $effect(() => {
    const keep = () => { if (collection.ready) writeSetting(PICKED_KEY, 'tab', JSON.stringify({ at: page.url.search, ids: [...chosen] })); };
    const hidden = () => { if (document.visibilityState === 'hidden') keep(); };
    window.addEventListener('pagehide', keep);
    document.addEventListener('visibilitychange', hidden);
    return () => { window.removeEventListener('pagehide', keep); document.removeEventListener('visibilitychange', hidden); writeSetting(PICKED_KEY, 'tab', null); };
  });
  // Saved when the grower changes a choice, not on the first run, which is the page starting with what it read (round sixty-one; the grower review, 1).
  let saveArmed = false;
  $effect(() => {
    const v = JSON.stringify({ sheetK, withQr, withCare, withSource, withLocality, bigNo, backup: backupLabel });
    if (!saveArmed) { saveArmed = true; return; }
    writeSetting(LABELS_KEY, 'device', v);
  });

  const all = $derived<Item[]>([...collection.accessions.filter((a) => a.status === 'growing' || chosen.has(a.id)).map(ofPlant), ...collection.sowings.filter((b) => b.status === 'active' || chosen.has(b.id)).map(ofBatch)]);
  // The filter reads the place and the source too, and matches every word, as the plants list does: "Windowsill" and "Mesa" find their plants (round twenty-six, 15).
  const filtered = $derived.by(() => { const words = q.toLowerCase().split(/\s+/).filter(Boolean); return all.filter((a) => { const hay = `${a.no} ${a.taxonName} ${(a.rec as Partial<Accession>).knownAs ?? ''} ${a.cultivar ?? ''} ${a.fieldNumber ?? ''} ${a.locationId ? collection.locationName(a.locationId) : ''} ${a.sourceFrom ?? ''}`.toLowerCase(); return words.every((w) => hay.includes(w)); }); });
  const picked = $derived(all.filter((a) => chosen.has(a.id)));
  /** Picked, and not among what the filter shows (round 410): Print prints them, and nothing on the page said so. */
  const outside = $derived.by(() => { if (!q.trim()) return 0; const shown = new Set(filtered.map((a) => a.id)); return picked.filter((a) => !shown.has(a.id)).length; });
  /** Round 311: each picked plant's species sheet as the read line's row, kept as its care line is. */
  const careRead = $state<Record<string, ReturnType<typeof sheetReadRow>>>({});
  const careReadLine = $derived(listReadLine(LINE_SOURCES, spanOf(picked.flatMap((a) => (careRead[a.id] ? [careRead[a.id]] : [])))));
  /** Round 332 (found by round 318's audit): while a picked plant's sheet is still to be read, the line's room is held, in the
   *  words of a span of days, so the preview under it does not drop when the line arrives (62 px on a phone). */
  const careReadHeld = $derived(withCare && !careReadLine && picked.some((a) => kindOf(a.rec) !== 'hybrid' && (care[a.id] === undefined || asking.has(a.id))));
  /** In the form the line will most likely take: one day for one species, a span of days for several (the reference's
   *  pages were read over weeks). The words' length is what holds the room. */
  const heldReadLine = $derived(listReadLine(LINE_SOURCES, { any: true, held: true, span: new Set(picked.map((a) => a.taxonName)).size > 1 ? { from: '2026-09-20', to: '2026-11-30' } : { from: '2026-11-30', to: '2026-11-30' } }));
  // A stable split, not a re-sort: within each part the list keeps its own order (round fifty-eight; the grower review).
  const arrivedFirst = (xs: Item[]) => (arrived.size ? [...xs.filter((x) => arrived.has(x.id)), ...xs.filter((x) => !arrived.has(x.id))] : xs);
  const plantsShown = $derived(arrivedFirst(filtered.filter((x) => !x.batch)));
  const batchesShown = $derived(arrivedFirst(filtered.filter((x) => x.batch)));
  /** No plant on file at all, said as such rather than as an empty picker; a filter that matches nothing is a different sentence (round fifty-eight; the grower review). */
  const noPlants = $derived(collection.ready && !collection.accessions.length);
  const toggle = (id: string) => {
    const n = new Set(chosen);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    chosen = n;
  };
  /** Pick or clear what one section shows under the filter: plants from the plants' row, batches from the batches' own; one button for both picked the seed tray a grower had already labelled (round sixty; the grower review, 10). */
  const pickAll = (on: boolean, batch = false) => { const shown = new Set((batch ? batchesShown : plantsShown).map((a) => a.id)); chosen = on ? new Set([...chosen, ...shown]) : new Set([...chosen].filter((id) => !shown.has(id))); }; // a set, not a scan per id (round fifty-two, 5)

  /** A plant's species sheet, by hash bucket: the labels page never names or keys the species it prints. Five Astrophytum labels are one lookup in one cached bucket. */
  async function dossierFor(a: Item): Promise<SpeciesSheet | null | 'unreachable'> {
    const d = await sheetForNameOr(a.taxonName, a.taxonKey); // read, never written back: printing a label is not an edit (round fifty-eight)
    if (isUnreached(d)) { careWhy = d; nowMs = Date.now(); return 'unreachable'; }
    return d === 'none' ? null : d;
  }
  /** Why the last care line could not be made, so a refusal is said as one (round sixty-seven; triage-66 S8). */
  let careWhy = $state<Unreached | null>(null);
  /** The clock for "Try again" while a Retry-After runs. */
  let nowMs = $state(Date.now());
  const careWait = $derived(waitLeft(careWhy, nowMs));
  $effect(() => {
    if (!careWhy?.retryAfter) return;
    const t = setInterval(() => { nowMs = Date.now(); if (!waitLeft(careWhy, nowMs)) clearInterval(t); }, 1000);
    return () => clearInterval(t);
  });
  const careClause = $derived(careWhy ? unreachedClause(careWhy, 'the species sheets', nowMs) : 'the species sheets did not answer');
  /** The preview cell's few words for a line not made. */
  // A sheet the server answered it could not read just now is neither a refusal nor silence (round sixty-nine; triage-68 W6).
  const careCell = $derived(careWhy?.kind === 'refused' ? 'the server refused the sheets' : careWhy?.kind === 'limited' ? 'the server refused the sheets for now' : careWhy?.kind === 'unread' ? 'the sheets could not be read just now' : 'the reference was not reached');
  /** Care lines that could not be made because the reference was not reached: said on the sheet and on the page, never printed as if the species had no data (round thirteen, 6). */
  const unchecked = $derived(picked.filter((a) => care[a.id] === null));
  /** Plants whose species' climate was refused when the reference was built: printed as "climate not checked", counted on the page (round fifteen, 5). */
  const refused = $derived(picked.filter((a) => care[a.id] === 'climate not checked'));
  /** And those whose climate is still to be built: said apart from a refusal (round fifty-two, 6). */
  const stillPending = $derived(picked.filter((a) => care[a.id] === 'climate pending'));
  // Reactive sets mutated in place: a copy of the set per answer was quadratic over a thousand plants (round fifty-two, 5).
  /** Plants whose sheet has been asked for and not yet answered: its own set, since an answer can be an empty line (a species with no climate) and must count as answered (round fourteen, 3). */
  const asking = new SvelteSet<string>();
  const pending = $derived(withCare && picked.some((a) => asking.has(a.id)));
  /** Round 380: care lines whose months are the habitat's because no hemisphere is said ("(hab., S)", `careParts`): the page says so and asks. */
  const habMonths = $derived(withCare ? picked.filter((a) => /\(hab\., [NS]\)/.test(care[a.id] ?? '')).length : 0);
  /** Asked and answered: the care lines are made again in the reader's months, and the question goes, so focus goes to the preview's heading. */
  function hemiSaid() { care = {}; void tick().then(() => document.getElementById('preview-h')?.focus()); }
  function retryCare() {
    if (waitLeft(careWhy)) return; // asked sooner, it was refused again at once (R45-11)
    careWhy = null;
    const again: Record<string, string | null> = { ...care };
    for (const a of unchecked) delete again[a.id];
    care = again;
  }
  // QR codes and care lines are made once per plant, lazily.
  $effect(() => {
    // Every bucket the picked plants need, asked for in one request; the per-plant lookups below then find their bucket cached.
    // Asked once per plant, not once per effect run: every answer re-ran the effect, which asked for every slug again (round fifty-two, 5).
    if (withCare) { const slugs = picked.filter((a) => care[a.id] === undefined && !asking.has(a.id) && kindOf(a.rec) !== 'hybrid').map((a) => speciesSlug(a.taxonName)); if (slugs.length) void sheetsFor(slugs); }
    // The codes are made in one batch and assigned once: one assignment per code copied the whole map each time, which
    // with fifteen hundred plants was thirty seconds with the page frozen (round fifty-one, 5).
    // A stock with no room for a code makes none (round fifty-eight; the grower review).
    // A tape's code is the bare address and a sheet's carries the name too, so each is made for its stock; a change of
    // stock between the two makes them again (round eighty-seven, t3).
    // The 12 mm tape's code is drawn at error correction L, which keeps it at 29 modules with the plant's identity tag
    // (qr.ts, ID_TAG_LEN; round eighty-seven, the stage 3 fixes): a change of stock between the kinds makes them again.
    const tape = isTape(sheet);
    const ecl: 'L' | 'M' = sheetK === 'tape12' ? 'L' : 'M';
    const mode = tape ? `t${ecl}` : 's';
    if (mode !== qrTape) { qrTape = mode; qrs = {}; qrInflight.clear(); }
    const needQr = withQr && sheet.qr ? picked.filter((a) => !qrs[a.id] && !qrInflight.has(a.id)) : [];
    if (needQr.length) {
      for (const a of needQr) qrInflight.add(a.id);
      // Each code is made inside its own promise, so a name that cannot be made into an address fails only its own code: one
      // threw out of this effect and the sheet printed with no code at all (round sixty-one; the records review, 3).
      void Promise.all(needQr.map((a) => Promise.resolve().then(() => QRCode.toString(a.batch ? `${location.origin}/propagation/${encodeURIComponent(a.no)}` : plantQrUrl(location.origin, a.rec as Accession, tape), { type: 'svg', errorCorrectionLevel: ecl, margin: 0 })).then((svg) => [a.id, svg] as const, () => [a.id, ''] as const))).then((pairs) => {
        const next = { ...qrs };
        for (const [id, svg] of pairs) { if (svg) next[id] = svg; qrInflight.delete(id); }
        qrs = next;
      });
    }
    for (const a of picked) {
      if (withCare && care[a.id] === undefined && !asking.has(a.id) && kindOf(a.rec) !== 'hybrid') {
        asking.add(a.id);
        const done = () => { asking.delete(a.id); };
        dossierFor(a).then(async (d) => {
          done();
          if (d === 'unreachable') { care[a.id] = null; return; } // not "no data": not reached
          const lat = readerLat(collection.locations); // the site, else the first place with coordinates: one helper with Today and the plant page (round sixty)
          const line = careLine({ scientific: a.taxonName, climateStatus: d && recordsUnchecked(d) ? 'unchecked' : d?.climate.status, family: d?.name.family, months: d?.climate.status === 'ok' ? d.climate.months : null, extremes: d?.climate.status === 'ok' ? (d.climate.extremes ?? null) : null, extremesStatus: d?.climate.status === 'ok' ? d.climate.extremesStatus : null, lat: d?.habitatLat ?? null, units: units.current }, { readerLat: lat });
          // A cf. or aff. plant is not that species: its care line says whose care it borrows (round sixty-two; A21).
          const p = parseName(a.taxonName);
          const asFor = line && line !== 'climate not checked' && line !== 'climate pending' && p.qualifier && p.epithet ? `as for ${p.genus.charAt(0)}. ${p.epithet}: ` : '';
          care[a.id] = asFor + line; // one key, not a copy of the map per answer (round fifty-one, 5)
          careRead[a.id] = sheetReadRow(d); // round 311: its species' day read, for the care lines' line
        }).catch(() => { done(); care[a.id] = null; });
      }
    }
  });

  /** Cells per page, with `skip` blanks first; then pages. */
  const perPage = $derived(sheet.cols * sheet.rows);
  const skipN = $derived(Math.min(Math.max(0, Math.floor(numberOrNull(skip) ?? 0)), Math.max(0, perPage - 1)));
  /** One cell a label: the label, and with a backup label its number-only twin straight after it. */
  type Cell = { a: Item; backup: boolean };
  const cells = $derived<Array<Cell | null>>([...Array(skipN).fill(null), ...picked.flatMap((a) => (backupLabel ? [{ a, backup: false }, { a, backup: true }] : [{ a, backup: false }]))]);
  const labelCount = $derived(cells.length - skipN);
  // The box says what the sheet uses: 99 typed on a 30-cell sheet, or 25 left over from a 30-cell sheet after choosing a
  // 24-cell one, becomes the clamped figure in the box itself, not only in the print (round twenty-three, 18).
  $effect(() => {
    if (skip != null && skip !== skipN && (skip < 0 || skip > perPage - 1 || !Number.isInteger(skip))) skip = skipN;
  });
  const pages = $derived(Array.from({ length: Math.max(1, Math.ceil(cells.length / perPage)) }, (_, p) => cells.slice(p * perPage, (p + 1) * perPage)));
  // Round 211 (85.7): the lot number with the source, so a batch from a seed exchange carries its lot on the label.
  const sourceLine = (a: Item) => [a.sourceFrom, a.lot ? `lot ${a.lot}` : null, a.when].filter(Boolean).join(' · ');
  /** A batch's own line: the date sown, the count, the method. */
  // The method's own unit and verb: "12 cuttings, started", not "sown … 12 cutting" (round fifty-eight).
  const batchLine = (a: Item) => {
    const m = PROP_METHODS.find((x) => x.k === (a.method ?? 'seed')) ?? PROP_METHODS[0];
    const unit = a.count === 1 ? (m.unit === 'leaves' ? 'leaf' : m.unit.replace(/s$/, '')) : m.unit;
    return [a.when ? `${m.veg ? 'started' : 'sown'} ${a.when}` : null, a.count != null ? `${a.count} ${unit}` : null].filter(Boolean).join(' · ');
  };
  const tiny = $derived(!isTape(sheet) && sheet.h < 16);

  // The footer waits for the preview, which is drawn once the collection is open (the merge, round eighty-five; W12), as
  // My plants' waits for its list.
  const releaseFooter = frame.hold();
  onDestroy(releaseFooter);
  $effect(() => { if (collection.ready) releaseFooter(); });
</script>

<svelte:head>
  <title>Labels · Cultifolio</title>
  {@html `<style>@page { size: ${sheet.page[0]}mm ${sheet.page[1]}mm; margin: 0; }${isTape(sheet) ? `@page tapebk { size: ${sheet.bw}mm ${sheet.page[1]}mm; margin: 0; }` : ''}</style>`}
</svelte:head>

<div class="ui">
  <PageHead title="Labels" kick="My plants" places={false} sub="Pick plants or batches and a sheet, then print at 100%; each label carries the number, the name and a code that opens the record on a device that holds your collection." />
  {#if ambiguous.length}<p class="notice" id="lb-ambiguous" role="status">{ambiguous.join(', ')} {ambiguous.length === 1 ? 'is the number of more than one plant' : 'are each the number of more than one plant'}, so {ambiguous.length === 1 ? 'it was' : 'they were'} not picked: tick the one you mean below, or renumber one from its page.</p>{/if}

  <div class="cult opts">
    <div class="body">
      <div class="row">
        <label class="field"><span>Sheet</span><select id="lb-sheet" bind:value={sheetK}>{#each SHEETS as s}<option value={s.k}>{s.label}</option>{/each}</select></label>
        {#if !isTape(sheet)}<label class="field"><span>Skip used cells</span><input id="lb-skip" type="number" inputmode="numeric" min="0" max={perPage - 1} bind:value={skip} onchange={() => (skip = skipN)} /></label>{/if}
        <!-- A stock that cannot carry a code shows the box empty, not ticked and greyed: a ticked box read as "the code will print" on 5167. The choice is kept for the next sheet that can (round fifty-eight; the grower review). -->
        <label class="check"><input id="lb-qr" type="checkbox" checked={withQr && sheet.qr} onchange={(e) => (withQr = e.currentTarget.checked)} disabled={!sheet.qr} aria-describedby={sheet.qr ? undefined : 'lb-qr-why'} /> QR code{#if !sheet.qr}{' '}<span class="faint small" id="lb-qr-why">(not on this stock: at {sheet.h}&nbsp;mm tall the label has no room for a code)</span>{/if}</label>
        <label class="check"><input type="checkbox" bind:checked={withCare} /> Habitat line</label>
        <label class="check"><input type="checkbox" bind:checked={withSource} /> Source and date</label>
        <label class="check"><input type="checkbox" id="labels-locality" bind:checked={withLocality} /> Locality</label>
        <label class="check"><input id="lb-big" type="checkbox" bind:checked={bigNo} /> Large number</label>
        <label class="check"><input id="lb-backup" type="checkbox" bind:checked={backupLabel} /> A backup label each (the number alone)</label>
        <span class="grow"></span>
        <button id="lb-print" class="btn pri" onclick={() => window.print()} disabled={(!picked.length && !spaceLoc) || pending}>{#if spaceLoc}Print the label for {spaceLoc.name}{:else}<span class="lbstack"><span>{pending ? 'Reading the reference…' : `Print ${labelCount} ${labelCount === 1 ? 'label' : 'labels'}`}</span></span>{/if}</button>
      </div>
    </div>
  </div>

  <div class="secrule"><h2>Plants</h2><div class="line"></div>{#if collection.ready && !noPlants}<span class="n">{picked.filter((x) => !x.batch).length} of {all.filter((x) => !x.batch).length} picked</span>{/if}</div>
  {#if !collection.ready}
    <!-- Until the collection has opened, the page says so: it said "No plant is growing" and "0 of 0 picked", and "Pick
         all shown" picked nothing, then the list arrived and the pick was gone (round sixty-six; the all-engines run,
         r62g 9, where Safari's engine on the PC opened the collection after the grower had picked; rule 2). -->
    <div class="cult picklist" id="lb-opening"><Opening cls="none" /></div>
  {:else if noPlants}
    <!-- Nothing on file is said, with the way to fix it, not shown as an empty filter and an empty list (round fifty-eight; the grower review). -->
    <div class="cult picklist" id="lb-noplants"><p class="none">No plants yet. <a href="/plants/new" onclick={(e) => addLeavesExample(e, '/plants/new')}>Add a plant</a> and its label can be printed here.</p></div>
  {:else}
  <div class="toolrow" style="position: static">
    <input id="lb-q" class="searchbar" type="search" placeholder="Filter by name or number" aria-label="Filter plants" bind:value={q} />
    <button class="chipbtn" id="lb-pick-plants" onclick={() => pickAll(true)}>Pick all shown</button>
    <button class="chipbtn" onclick={() => pickAll(false)}>Clear shown</button>
  </div>
  {#if outside}<p class="small notice" id="lb-outside">{outside === 1 ? '1 picked is outside this filter, and prints too.' : `${outside} picked are outside this filter, and print too.`} <button class="linkish" type="button" id="lb-outside-clear" onclick={() => { const shown = new Set(filtered.map((a) => a.id)); chosen = new Set([...chosen].filter((x) => shown.has(x))); }}>Clear {outside === 1 ? 'it' : 'them'}</button></p>{/if}
  <div class="cult picklist">
    {#each plantsShown as a (a.id)}
      <label class="pick"><input type="checkbox" checked={chosen.has(a.id)} onchange={() => toggle(a.id)} /><span class="accno">{a.no}</span><span class="nm"><PlantName plant={a.rec} /></span>{#if a.fieldNumber}<span class="fnchip">{a.fieldNumber}</span>{/if}{#if a.locationId}<span class="faint">{collection.locationName(a.locationId)}</span>{/if}</label>
    {:else}
      <!-- An empty filter is not "no match": with nothing typed, the plants on file are all past growing (round fifty-eight; the grower review). -->
      <div class="none">{q.trim() ? 'No plants match.' : 'No plant is growing; labels are made for growing plants and open batches.'}</div>
    {/each}
  </div>
  {/if}

  {#if batchesShown.length || collection.sowings.some((b) => b.status === 'active')}
    <div class="secrule"><h2>Batches</h2><div class="line"></div><span class="n">{picked.filter((x) => x.batch).length} of {all.filter((x) => x.batch).length} picked</span></div>
    {#if batchesShown.length}<div class="chiprow batchpick"><button class="chipbtn" id="lb-pick-batches" onclick={() => pickAll(true, true)}>Pick all shown batches</button><button class="chipbtn" onclick={() => pickAll(false, true)}>Clear shown batches</button></div>{/if}
    <div class="cult picklist" id="batch-picks">
      {#each batchesShown as a (a.id)}
        <label class="pick"><input type="checkbox" checked={chosen.has(a.id)} onchange={() => toggle(a.id)} /><span class="accno">{a.no}</span><span class="nm"><PlantName plant={a.rec} /></span><span class="faint">{batchLine(a)}</span></label>
      {:else}
        <div class="none">No batches match.</div>
      {/each}
    </div>
  {/if}

  <!-- The preview is drawn once the collection is open, and the footer waits for it: drawn before, under "Opening your
       collection…", it was pushed down by the list's arrival on every load (the merge, round eighty-five; review-w W12:
       a shift of 0.081 with 30 or 374 plants). Before the collection opens there is nothing to preview. -->
  {#if collection.ready}
  <div class="secrule"><h2 id="preview-h" tabindex="-1">Preview</h2><div class="line"></div><span class="n">{pages.length} {pages.length === 1 ? 'page' : 'pages'}</span></div>
  {#if isTape(sheet)}
    <!-- Tape is one label a page (round eighty-seven, t3): the printer's dialog takes the tape's width. -->
    <p class="small muted previewnote" id="lb-tape-note">Each label is a page {sheet.page[0]}&nbsp;mm long and {sheet.h}&nbsp;mm high, shown at its true size{backupLabel ? `, each backup label ${sheet.bw}\u00a0mm long` : ''}. In the print dialog choose the tape printer, set the tape to {sheet.h}&nbsp;mm, and print at 100%; the code and the text keep {sheet.pad}&nbsp;mm clear of each edge of the tape.</p>
  {:else}
    <p class="small muted previewnote">The sheet is shown at its true size, {sheet.page[0]}&nbsp;mm wide; on a narrow screen it scrolls sideways.</p>
  {/if}
  <!-- Round 280 (the layout-shift audit, 6): the care lines' notices come once the species sheets are read; drawn here,
       over the preview, they move no control (they stood above the plant list and its checkboxes). -->
  <div class="noprint carenotes">
        <!-- Round 311 (the owner's D52): the care lines' habitat figures, their sources and the span of days read. -->
        {#if withCare && careReadLine}<p class="small muted" id="read-line">{careReadLine}</p>{:else if careReadHeld}<p class="small muted heldline" aria-hidden="true">{heldReadLine}</p>{/if}
        {#if habMonths}
          <p class="small" id="lb-months">{habMonths === 1 ? 'One habitat line gives' : `${habMonths} habitat lines give`} the habitat's own months, marked (hab., S) or (hab., N) for its hemisphere. <HemiChoice id="lb-hemi" onpick={hemiSaid} /></p>
        {/if}
        {#if withCare && stillPending.length}
          <p class="small muted" role="status">{stillPending.length === 1 ? 'One habitat line' : `${stillPending.length} habitat lines`} {stillPending.length === 1 ? 'says' : 'say'} "climate pending": the reference has not built that species' climate yet.</p>
        {/if}
        {#if withCare && refused.length}
          <p class="small muted" role="status">{refused.length === 1 ? 'One habitat line' : `${refused.length} habitat lines`} <NotChecked inline why="The climate source did not answer when the species page was built." />: the preview marks {refused.length === 1 ? 'it' : 'them'}; the printed labels leave {refused.length === 1 ? 'it' : 'them'} blank.</p>
        {/if}
        {#if withCare && unchecked.length}
          <div class="notice" id="lb-unchecked" role="status">{unchecked.length === 1 ? 'One habitat line' : `${unchecked.length} habitat lines`} <NotChecked inline why={`${careClause[0].toUpperCase()}${careClause.slice(1)}.`} />: the preview marks {unchecked.length === 1 ? 'it' : 'them'}; the printed labels leave {unchecked.length === 1 ? 'it' : 'them'} blank. <button type="button" class="linkish" onclick={retryCare} aria-disabled={careWait > 0}>{againWords(careWhy, nowMs).replace('Check again', 'Try again')}</button> before printing.</div>
        {/if}
  </div>
  {/if}
</div>

{#snippet front(a: Item)}
  <!-- The code's box is drawn with the label, empty until the code is made, so a code arriving after the label does not move the text beside it (round eighty-seven, t3; W12). -->
  {#if withQr && sheet.qr}<div class="qr" aria-hidden="true">{#if qrs[a.id]}{@html qrs[a.id]}{/if}</div>{/if}<!-- the code is for a phone's camera, and a screen reader said "image", unnamed, before each label; the number beside it is its text (round sixty-three; U4) -->
  <div class="txt">
    <div class="no">{a.no}{#if a.fieldNumber}{' '}<span class="fn">{a.fieldNumber}</span>{/if}</div>
    <div class="sci"><SpeciesName name={a.taxonName} />{#if a.cultivar}{' '}<span class="cv">‘{a.cultivar}’</span>{/if}{#if kindOf(a.rec) === 'hybrid' && a.parentage}{' '}<span class="cv">({a.parentage})</span>{/if}</div>
    {#if a.batch && batchLine(a)}<div class="src">{batchLine(a)}</div>{/if}
    {#if withCare && care[a.id]}{@const cls = care[a.id]!.split(' · ')}<!-- careLine's clauses, joined by " · " (careParts): shown whole or dropped whole, never cut mid-figure (round eighty-one; review W6) --><div class="care" class:unchecked={care[a.id] === 'climate not checked' || care[a.id] === 'climate pending'} use:fitClauses={`${sheetK} ${care[a.id]}`}>{#each cls as cl, ci}{#if ci}{' '}{/if}<span class="cl">{cl}{#if ci < cls.length - 1}<span class="sep">{' ·'}</span>{/if}</span>{/each}</div>{:else if withCare && care[a.id] === null}<div class="care unchecked">habitat line not checked: {careCell}</div>{:else if withCare && kindOf(a.rec) !== 'hybrid' && !tiny}<div class="care held" aria-hidden="true"></div>{/if}<!-- the care line's room, held while it is asked and kept when there is none, so the number and the name above it never move (round eighty-seven, t3; W12) -->
    {#if withSource && sourceLine(a)}<div class="src">{sourceLine(a)}</div>{/if}
    {#if withLocality && a.locality}<div class="src loc">{a.locality}</div>{/if}
  </div>
{/snippet}
<!-- The preview scrolls sideways on a narrow screen: reachable and scrollable by keyboard, and named (round fifty-eight; the accessibility review). -->
{#if collection.ready}
{#if spaceLoc}<p class="small muted noprint" id="space-label-help">A label for {spaceLoc.name}: its code opens this space's page, one scan for the whole bench. On an iPhone or iPad a scanned code opens Safari, as a plant's does, so the page finds the space where the collection is in Safari, or synced into it.</p>{/if}
{#if !spaceLoc && picked.length}
  <!-- Round 394: the sheets are drawn at the size they print, too small to read on a screen; the first label once more, enlarged. -->
  <div class="enl noprint" class:tape={isTape(sheet)} class:t12={sheetK === 'tape12'} class:bigno={bigNo} class:tiny bind:this={enlEl} style="--lw: {sheet.w}mm; --lh: {sheet.h}mm; --k: {enlK}{isTape(sheet) ? `; --pad: ${sheet.pad}mm` : ''}">
    <p class="small muted">{picked.length === 1 ? 'The label' : 'The first label'}, enlarged. The sheet below is at the size it prints.</p>
    <div class="enbox" aria-hidden="true"><div class="enlab">{@render front(picked[0])}</div></div>
  </div>
{/if}
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="sheets" class:tape={isTape(sheet)} class:t12={sheetK === 'tape12'} class:bigno={bigNo} tabindex="0" role="region" aria-label="Label sheets as they will print" style="--pw: {sheet.page[0]}mm; --ph: {sheet.page[1]}mm; --lw: {sheet.w}mm; --lh: {sheet.h}mm; --left: {sheet.left}mm; --top: {sheet.top}mm; --gx: {sheet.gapX}mm; --gy: {sheet.gapY}mm; --cols: {sheet.cols}{isTape(sheet) ? `; --pad: ${sheet.pad}mm; --bw: ${sheet.bw}mm` : ''}">
  {#if spaceLoc}
    <!-- The space's own label, in the chosen sheet's first cell (round 123): its name, where it sits, and a code to its page. -->
    <div class="page" class:tiny id="space-label-page">
      <div class="label spacelabel" style="left: var(--left); top: var(--top)">
        {#if sheet.qr}<div class="qr" aria-hidden="true">{@html spaceQr}</div>{/if}
        <div class="txt"><div class="no">{spaceLoc.name}</div>{#if collection.locationName(spaceLoc.id) !== spaceLoc.name}<div class="src">{collection.locationName(spaceLoc.id)}</div>{/if}</div>
      </div>
    </div>
  {:else}
  {#each pages as cellsOnPage, pi}
    <div class="page" class:tiny class:bk={isTape(sheet) && cellsOnPage[0]?.backup}>
      {#each cellsOnPage as c, i}
        {@const col = i % sheet.cols}
        {@const row = Math.floor(i / sheet.cols)}
        {@const a = c?.a}
        <div class="label" class:backup={c?.backup} style="left: calc(var(--left) + {col} * (var(--lw) + var(--gx))); top: calc(var(--top) + {row} * (var(--lh) + var(--gy)))">
          {#if a && c?.backup}
            <!-- The backup label: the number alone, as large as the label holds (round eighty-seven, t3; plan F10). -->
            <div class="bkno">{a.no}</div>
          {:else if a}
            {@render front(a)}
          {/if}
        </div>
      {/each}
    </div>
  {/each}
  {/if}
</div>
{/if}

<style>
  /* Round 280: Print holds the width of its widest words, so its words changing never moves it. */
  .lbstack { display: inline-grid; }
  .lbstack > span, .lbstack::before { grid-area: 1 / 1; }
  .lbstack::before { content: 'Reading the reference…'; visibility: hidden; }
  .opts .body { padding: 12px 17px; font-family: var(--ui); }
  .picklist { font-family: var(--ui); }
  .row { display: flex; flex-wrap: wrap; align-items: end; gap: 10px 16px; }
  .field { display: grid; gap: 4px; }
  .field > span { font-size: var(--fs-xs); letter-spacing: 0.09em; text-transform: uppercase; color: var(--ink3); font-weight: 700; }
  .field select, .field input { font: inherit; font-size: var(--fs-md); padding: 7px 10px; min-height: var(--tap); border: 1px solid var(--field-edge); border-radius: var(--r); background: var(--card); color: var(--ink); }
  .field input { width: 5em; }
  .check { display: flex; align-items: center; gap: 6px; font-size: var(--fs-md); padding-bottom: 8px; }
  .grow { flex: 1; }
  .faint { color: var(--ink3); }
  .picklist { max-height: 320px; overflow: auto; padding: 4px 8px; }
  .pick { display: flex; align-items: center; gap: 10px; padding: 7px 9px; border-radius: var(--r-sm); cursor: pointer; font-size: var(--fs-md); }
  .pick:hover { background: var(--sunk); }
  .pick .nm { font-family: var(--serif); font-size: var(--fs-base); }
  .pick .faint { margin-left: auto; font-size: var(--fs-sm); }
  .batchpick { margin: 0 0 8px; }
  @media (max-width: 640px) { .batchpick .chipbtn { min-height: 44px; } }
  .none { padding: 14px; margin: 0; color: var(--ink3); font-style: italic; }
  /* A row to tick and the option boxes are a thumb's tap on a phone: 44px (round fifty-eight; the grower review). */
  @media (max-width: 640px) { .pick, .check { min-height: 44px; } .check { padding-bottom: 0; } .toolrow .chipbtn { min-height: 44px; } }

  /* The sheet, at true size on screen and on paper. */
  .sheets { margin: 12px 0 40px; display: grid; gap: 16px; overflow-x: auto; }
  .page, .enbox { background: #fff; color: #000; }
  .page { position: relative; width: var(--pw); height: var(--ph); box-shadow: none; outline: 1px solid var(--rule); } /* a sheet's edge as a thin rule, no shadow (DESIGN-87) */
  /* A page off screen is not laid out until it scrolls near: fifty preview pages were twenty-six thousand nodes laid out at once (round fifty-one, 5). Print lays out every page. */
  @media screen { .page { content-visibility: auto; contain-intrinsic-size: auto var(--pw) auto var(--ph); } }
  .label { position: absolute; }
  /* The enlarged one is laid out as the label is, then scaled, so its lines break where the print's do. */
  .enl { margin: 12px 0 0; }
  .enl p { margin: 0 0 6px; }
  .enbox { width: calc(var(--lw) * var(--k)); height: calc(var(--lh) * var(--k)); overflow: hidden; }
  .enlab { transform: scale(var(--k)); transform-origin: 0 0; }
  .label, .enlab { width: var(--lw); height: var(--lh); display: flex; gap: 1.5mm; padding: 1.6mm 2mm; box-sizing: border-box; overflow: hidden; outline: 0.2mm dashed #bbb; outline-offset: -0.2mm; }
  /* The code never takes more than 22 mm: on a tall label (4 × 2 in) the name, not the code, gets the room. */
  .qr { flex: none; height: 100%; max-height: 22mm; aspect-ratio: 1; align-self: center; }
  .qr :global(svg) { width: 100%; height: 100%; display: block; }
  .txt { min-width: 0; flex: 1; display: flex; flex-direction: column; justify-content: center; line-height: 1.15; }
  /* The preview's text is the print's, at true size: 7.5 pt numbers and a 6 pt care line are what the label carries, and
     the point of the preview is to show what the sheet will hold. The accessibility review counted it as the only text
     under 11 px; that is kept on purpose, and the same words are on each plant's page at reading size (round sixty). */
  .no { font-family: var(--mono); font-size: 7.5pt; font-weight: 700; letter-spacing: 0.02em; }
  .no .fn { font-weight: 400; color: #333; margin-left: 1mm; }
  /* A name is never cut to "…": it wraps to a second line before anything else gives way. */
  .sci { font-family: var(--serif); font-size: 9.5pt; font-weight: 400; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .sci .cv { font-style: normal; font-weight: 500; }
  .care.unchecked { font-style: italic; color: #666; }
  @media print { .care.unchecked { display: none; } .noprint { display: none; } } /* on paper the line is simply blank: a label lives in a pot for years, and the notice belongs on the screen, not in the pot */
  .care { font-family: var(--ui); font-size: 6.2pt; color: #222; margin-top: 0.6mm; overflow: hidden; line-height: 1.2; max-height: 2.4em; }
  /* Two lines' room whether the line holds one or two, or is still asked: its arrival never moves the number and the name (round eighty-seven, t3; W12). */
  .care { height: 2.4em; }
  :is(.sheets, .enl).t12 .care.held { display: none; }
  .heldline { visibility: hidden; } /* round 332: the read line's room while the sheets are read */
  /* Two lines of whole clauses: a clause that does not end within them is dropped whole by fitClauses, with the
     separator before it, never cut to "…" mid-figure (round eighty-one; review W6). */
  .care :global([hidden]) { display: none; } /* set by fitClauses, after the markup: :global so the compiler keeps it */
  .src { font-family: var(--ui); font-size: 6pt; color: #444; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  :is(.page, .enl).tiny :is(.label, .enlab) { padding: 0.8mm 1.5mm; }
  :is(.page, .enl).tiny .no { font-size: 6pt; }
  :is(.page, .enl).tiny .sci { font-size: 7pt; -webkit-line-clamp: 1; line-clamp: 1; }
  :is(.page, .enl).tiny .care, :is(.page, .enl).tiny .src { display: none; }

  /* The large number (round eighty-seven, t3; plan F10): read from a step away; the name gives way to one line. */
  .bigno .no { font-size: 14pt; letter-spacing: 0.01em; }
  .bigno .page.tiny .no, .enl.bigno.tiny .no { font-size: 9pt; }
  .bigno .sci { -webkit-line-clamp: 1; line-clamp: 1; }
  /* The backup label: the number alone, as large as the label holds, centred (round eighty-seven, t3). */
  .label.backup { align-items: center; justify-content: center; }
  .bkno { font-family: var(--mono); font-weight: 700; font-size: min(calc(var(--lh) * 0.42), 20pt); line-height: 1; white-space: nowrap; letter-spacing: 0.02em; }
  /* Tape: one label a page, its height the tape's; the code and the text inside the tape's middle (round eighty-seven, t3). */
  .sheets.tape .label, .enl.tape .enlab { padding: var(--pad) 2mm; align-items: center; gap: 2mm; }
  .sheets.tape .page.bk, .sheets.tape .page.bk .label { width: var(--bw); }
  :is(.sheets, .enl).tape .qr { max-height: none; height: 100%; }
  :is(.sheets, .enl).tape .no { font-size: calc(var(--lh) * 0.2); }
  :is(.sheets, .enl).tape .sci { font-size: calc(var(--lh) * 0.2); }
  :is(.sheets, .enl).tape.bigno .no { font-size: calc(var(--lh) * 0.36); }
  .sheets.tape .bkno { font-size: calc(var(--lh) * 0.42); }
  :is(.sheets, .enl).t12 .sci { -webkit-line-clamp: 1; line-clamp: 1; }
  :is(.sheets, .enl).t12 .care, :is(.sheets, .enl).t12 .src { display: none; }

  @media print {
    .sheets.tape .page.bk { page: tapebk; }
    /* The body's side padding is zeroed too: the sheet started 16 px in, was 16 px wider than the paper, and every browser's
       fit-to-page shrank it to about 98%, so the labels drifted off their cells by a millimetre a row (round sixty-one; the
       grower review, 2). */
    :global(body) { background: #fff !important; padding: 0 !important; margin: 0 !important; }
    :global(#topbar), :global(#tabbar), :global(footer), .ui { display: none !important; }
    /* The app around the page is hidden for every printed page by the theme; said again here, where a stray card costs a sheet of labels (round sixty; the self-review's 6). */
    :global(.install), :global(.frostbar), :global(.frostrow), :global(#navbar), :global(.clockbar), :global(.vaultnote), :global(.toastregion), :global(.cmppill), :global(.tray), :global(.demobar), :global(.backupnudge), :global(.iosfirst) { display: none !important; }
    :global(main.wrap) { max-width: none !important; padding: 0 !important; margin: 0 !important; }
    .sheets { margin: 0; gap: 0; overflow: visible; display: block; }
    .page { box-shadow: none; outline: 0; page-break-after: always; break-after: page; margin: 0; }
    .page:last-child { page-break-after: auto; break-after: auto; }
    .label { outline: 0; }
  }
  /* Round eighty-seven, stage-3 integration (DESIGN-87: data looks like data, no chips): a number as plain figures. */
  .pick .accno { background: none; padding: 0; border-radius: 0; font-variant-numeric: tabular-nums lining-nums; }
</style>
