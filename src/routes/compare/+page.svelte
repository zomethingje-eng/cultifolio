<script lang="ts">
  import SiteHead from '$lib/ui/SiteHead.svelte';
  import { phoneImgUrl } from '$core/img';
  import NotChecked from '$lib/ui/NotChecked.svelte';
  import { asCultigenWords, cultigenOf } from '$core/cultigen';
  import { habitatLatOf } from '$core/hemisphere';
  /**
   * Species side by side: the same figures in the same order for each, with a
   * climograph per column, and the sheet's one-line rows beneath. Nothing is
   * compared for you: the columns are the pages' own figures next to each
   * other, each with its source, and a missing figure stays missing.
   */
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import Placeholder from '$lib/ui/Placeholder.svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import { cultivationSheet, growingYear, CARD_ORDER, tiedMonths, monthNames, monthThere, extremesWhyTag } from '$core/sheet';
  import { fromRecords } from '$core/few-records';
  import { spotIn, SPOT_OUTSIDE } from '$core/spot-words';
  import { lapseCause } from '$core/lapse';
  import { frostWording, isPartSea, readsWarm, readWarmIn, seaWarning } from '$core/extremes';
  import { compare } from '$lib/ui/compare.svelte';
  import { pairHref, pairLine } from '$lib/browse/compare-pairs';
  import { onMount } from 'svelte';
  import { searchCatalogue } from '$lib/ui/index.svelte';
  import { units } from '$lib/ui/units.svelte';
  import { temp, rain, ruleRain, ruleDeltaT } from '$core/units';
  import { photoCredit, detailSentence, shownAttribution } from '$lib/ui/ref/head';
  import { heroOf } from '$dossier/dedupe';
  import { unitName } from '$core/region-names';
  import { climateDetail } from '$lib/ui/ref/upstream';
  import { showable } from '$lib/ui/ref/photos';
  import { yearRain } from '$climate/year-rain';
  import { highCard } from '$core/rain-gauge-words';
  import { yearLowsOf } from '$lib/ui/ref/cold-words';
  import { PAIR_ROWS, pairSide } from '$lib/ui/front-pair';
  import { cardLine, spanOf, spansApart, spanText } from '$core/alike-words';
  import { sixPropsOf } from '$lib/ui/ref/six-props';
  import { heightFact, recordsFact, rainTicks } from '$lib/ui/compare-facts';
  import { sourceLinesOf } from '$lib/ui/ref/source-line';
  import { recordsUnchecked, uncheckedSentence } from '$core/no-gbif';
  import { failedBeforeHydration } from '$lib/ui/ref/failed';
  import { site } from '$lib/ui/site.svelte';
  import { readerLat } from '$lib/ui/ref/reader-lat.svelte';
  import { inMyMonths, myMonthsShift } from '$climate/my-months';
  import HemiChoice from '$lib/ui/HemiChoice.svelte';
  let { data } = $props();
  const u = $derived(units.current);
  // Round 380 (the reviewer's reply 91): one calendar for every row, named once over the table (`monthsOf`). Round 407
  // (Design's reply 22): the reader chooses which, as on a species page: theirs, each habitat turned by its own hemisphere
  // (`by`), or each habitat's own; every row, both charts and both tables are drawn from the months so turned.
  const lat = $derived(readerLat(data.hemiLat));
  const mine = $derived(lat != null && site.months === 'mine');
  type D = (typeof data.items)[number];
  type Month = { tmax: number; tmin: number; precipMm: number; dli?: number };
  const col = (d: D) => {
    const cl = d.climate;
    const ok = cl.status === 'ok', { planted, outside } = data.notes?.[d.key] ?? { planted: false, outside: false };
    const year = cl.status === 'ok' ? growingYear(cl.months, habitatLatOf(d)) : null;
    const by = year && mine ? myMonthsShift(year.south, lat, year.shiftable) : 0;
    const m: Month[] | null = cl.status === 'ok' ? inMyMonths(cl.months, by) : null;
    const idx = (f: (x: Month) => number, hi: boolean) => (m ? m.reduce((b: number, x: Month, i: number) => ((hi ? f(x) > f(m[b]) : f(x) < f(m[b])) ? i : b), 0) : 0);
    const hot = idx((x) => x.tmax, true), cold = idx((x) => x.tmin, false);
    // Every month that ties as printed, named (round sixty-one; visitor 5: Copiapoa humilis, 23 °C in January and February, read "Jan").
    const at = (f: (x: Month) => number, hi: boolean, fmt: (v: number) => string) => (m && cl.status === 'ok' ? monthThere(...([m, cl.months] as Month[][]).map((x) => monthNames(tiedMonths(x.map(f), hi, fmt), 'short')) as [string, string]) : '');
    const dlis = m ? m.map((x) => x.dli).filter((x): x is number => x != null) : [];
    const sheet = cultivationSheet({ planted, outside, scientific: d.name.scientific, climateStatus: recordsUnchecked(d) ? 'unchecked' : cl.status, family: d.name.family, months: cl.status === 'ok' ? cl.months : null, p10: cl.status === 'ok' ? cl.p10 : null, p90: cl.status === 'ok' ? cl.p90 : null, annualP10: cl.status === 'ok' ? (cl.annualRain?.p10 ?? null) : null, annualP90: cl.status === 'ok' ? (cl.annualRain?.p90 ?? null) : null, annualP50: cl.status === 'ok' ? (cl.annualRain?.p50 ?? null) : null, extremes: cl.status === 'ok' ? (cl.extremes ?? null) : null, extremesStatus: cl.status === 'ok' ? cl.extremesStatus : null, extremesLapse: cl.status === 'ok' ? (cl.extremesLapse ?? null) : null, landFraction: cl.status === 'ok' ? (cl.landFraction ?? null) : null, lat: habitatLatOf(d), readerLat: mine ? lat : null, units: u, habitatCalendar: true });
    const shown = d.photos.filter(showable); // a Commons photograph with no thumbnail is not shown (round sixty-two; outside review A35)
    const hero = heroOf(shown); // the species page's lead, by its one rule (round eighty-two; the independent review's 13)
    return {
      d,
      hero,
      ok,
      m,
      by,
      floor: sheet.floor,
      // Round 412: under a dozen records behind the climate, said under each figure it gives, as the coastal warning is.
      few: cl.status === 'ok' ? fromRecords(cl.records, planted) : '',
      planted,
      outside: outside && cl.status === 'ok' && !!cl.extremes,
      ex: cl.status === 'ok' ? (cl.extremes ?? null) : null,
      land: cl.status === 'ok' ? (cl.landFraction ?? null) : null,
      hot: m ? { v: m[hot].tmax, mo: at((x) => x.tmax, true, (v) => temp(v, u)) } : null,
      cold: m ? { v: m[cold].tmin, mo: at((x) => x.tmin, false, (v) => temp(v, u, 1)) } : null,
      rain: m ? m.reduce((a, x) => a + x.precipMm, 0) : null,
      rainYr: m && cl.status === 'ok' ? yearRain(m, cl.annualRain) : null,
      wet: m ? { mo: at((x) => x.precipMm, true, (v) => rain(v, u)), n: m.filter((x) => x.precipMm >= 25).length } : null,
      dli: dlis.length ? { lo: Math.min(...dlis), hi: Math.max(...dlis) } : null,
      sheet,
      cards: CARD_ORDER.map((c) => ({ title: c, rows: sheet.rows.filter((r) => r.card === c) }))
    };
  };
  const cols = $derived(data.items.map(col));
  /** Whose months the page prints, said once: the hemisphere every habitat shares, or each by name. */
  const monthsOf = $derived.by(() => {
    const has = cols.filter((c) => c.sheet.year);
    const s = has.filter((c) => c.sheet.year!.south), n = has.filter((c) => !c.sheet.year!.south);
    const names = (xs: typeof cols) => xs.map((c) => c.d.name.scientific);
    // In the reader's months: whose year is moved, and whose cannot be though it lies in the other hemisphere.
    const still = mine ? has.filter((c) => !c.sheet.year!.shiftable && c.sheet.year!.south !== (lat! < 0)) : [];
    return !has.length ? null : { south: names(s), north: names(n), mixed: s.length > 0 && n.length > 0, one: has.length === 1, all: has.length, moved: names(has.filter((c) => c.by)), still: names(still), movable: has.some((c) => c.sheet.year!.shiftable) };
  });
  /** Nobody has said where the reader grows, and some year here could be moved: "My months" asks first, as the year panel's does. */
  const ask = $derived(lat == null && !!monthsOf?.movable);
  let asking = $state(false);
  // Offered where it moves something, and once drawn it stays: an answer that moves nothing does not take its row away.
  let kept = $state(false);
  const offered = $derived(kept || (!!monthsOf?.movable && (!mine || monthsOf.moved.length > 0)));
  $effect(() => { if (offered) kept = true; });
  /** From the line over the table down to the choice, which stands by the charts. */
  function toChoice() {
    const b = document.getElementById('cmp-mine');
    b?.scrollIntoView({ block: 'center' });
    b?.focus({ preventScroll: true });
  }
  const pressMine = () => { if (ask) asking = !asking; else site.setMonths('mine'); };
  const answered = () => { asking = false; site.setMonths('mine'); document.getElementById('cmp-mine')?.focus(); };
  const sideWord = $derived(lat != null && lat < 0 ? 'southern' : 'northern');
  const and = (xs: string[]) => xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
  /** Said under each chart and over each table (the page may be read from there). */
  const calendar = $derived(mine ? `In your months, ${sideWord} hemisphere${monthsOf?.still.length ? `; ${and(monthsOf.still)} in the habitat's own` : ''}.` : "In each habitat's own months.");
  /** Round 309: each column's five figures as the front page's pair reads them (`pairSide`), and the sources' line. */
  const pairCols = $derived(data.items.map((d) => pairSide(d.slug, d.name.scientific, sixPropsOf(d))));
  const srcLines = $derived(sourceLinesOf(data.items.map((d) => ({ name: d.name.scientific, src: sixPropsOf(d)?.src }))));
  const cardTitles = $derived(CARD_ORDER.filter((t) => cols.some((c) => c.cards.find((x) => x.title === t)?.rows.length)));
  /** Why a column has no climate, as its source did: a refusal said as one (round sixty-two, second pass; the grower review's 2). */
  const climateWhy = (d: D) => detailSentence(climateDetail(d.climate.status === 'refused' ? d.climate.detail : undefined, d.upstream), 'A source did not answer when this page was built').replace('when this page was built', 'when the species page was built');
  /** A sentence ended once: the climate's words may end their own (round sixty-seven; triage-66 P5, S-F11). */
  const ended = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`);
  // A page without a GBIF key (round seventy-nine): not checked, and why, before "pending".
  const climateWord = (d: D) => (d.climate.status === 'ok' ? '' : recordsUnchecked(d) ? `Climate not asked. ${uncheckedSentence(d)}` : d.climate.status === 'pending' ? 'Climate pending' : d.climate.status === 'refused' ? `Climate not checked. ${climateWhy(d)}` : 'No habitat climate derived');
  onMount(() => { compare.load(); });

  type C = (typeof cols)[number];
  /* ---- what differs, by a fixed rule, said on the page (round fifty-eight; the first-impression review) ---- */
  // The habitat's own figures only: the archetype table's convention is never a floor here either (round sixty; self-review 3).
  const coldOf = (c: (typeof cols)[number]) => (c.ex ? c.ex.minP01 : c.cold?.v ?? null);
  // A night is compared only with a night of the same kind: a 1st-percentile night and a month's mean night are different
  // figures, and ranking one against another was a comparison the rule does not make (round fifty-nine).
  const coldKind = (c: (typeof cols)[number]) => (c.ex ? 'night' : c.cold ? 'mean' : null);
  const coldKinds = $derived(new Set(cols.map(coldKind).filter(Boolean)));
  // The year's rain is compared only where it is of one kind across the row: the median of the cells' own years, or the
  // monthly medians added (round sixty-three; REVIEW-TRIAGE-61), as the nights are.
  const rainKinds = $derived(new Set(cols.filter((c) => c.rainYr).map((c) => (c.rainYr!.cells ? 'cells' : 'months'))));
  const spread = (xs: Array<number | null>) => { const v = xs.filter((x): x is number => x != null); return v.length > 1 ? Math.max(...v) - Math.min(...v) : 0; };
  /**
   * Round 422 (the fourth outside review): a third plant whose night reads warm took the mark off two that could be compared. With
   * three plants, the figures that do not read warm are compared among themselves where there are two of them, and the row says
   * which plant is left out. With two plants, one reading warm, there is no pair to compare, as before.
   */
  const sound = $derived(cols.map((c) => !(c.ex && isPartSea(c.land))));
  /** The rain row's own: a year's rain that reads high is left out as a warm night is (the reviewer's reply 127). */
  const soundRain = $derived(pairCols.map((p) => !p?.rainHigh));
  const soundOf = (key: string) => (key === 'rain' ? soundRain : sound);
  const kept2 = <T,>(xs: readonly T[], key = 'cold') => xs.filter((_, i) => soundOf(key)[i]);
  const hasFig = (key: string, i: number) => (key === 'cold' ? coldOf(cols[i]) != null : key === 'rain' ? cols[i].rainYr != null : key === 'cold-typical' ? pairCols[i]?.coldTypical != null : pairCols[i]?.coldRecord != null);
  /** The year's rain differs: figures of one kind, the larger more than a quarter and 10 mm above the smaller. */
  const rainApart = (cs: readonly C[]) => { const v = cs.flatMap((c) => (c.rainYr?.mm != null ? [c.rainYr.mm] : [])); return v.length > 1 && new Set(cs.flatMap((c) => (c.rainYr ? [!!c.rainYr.cells] : []))).size === 1 && Math.max(...v) > 1.25 * Math.min(...v) + 10; };
  /** Of a cold row's own figures, how many are read in a weather cell part sea (round 409; the reviewer's reply 107: one, some, both or all). */
  const seaIn = (key: string) => {
    const has = cols.map((_, i) => i).filter((i) => hasFig(key, i));
    return { n: has.filter((i) => !soundOf(key)[i]).length, of: has.length };
  };
  const coldApart = $derived({
    cold: coldKinds.size === 1 && spread(cols.map(coldOf)) > 2,
    // Round 374 (the reviewer's reply 85): only where the typical places' spans do not meet and the figures are over 2 °C apart.
    'cold-typical': spansApart(pairCols.flatMap((p) => (p?.coldIsMean && p.coldTypical != null ? [{ meanC: p.coldTypical, a: p.alike }] : []))),
    'cold-record': spread(pairCols.map((p) => p?.coldRecord ?? null)) > 2,
    rain: rainApart(cols)
  });
  /** Round 376 (the reviewer's reply 92): a night read in a weather cell part sea reads too mild, so its rows are not marked; round 404: a row that would be says why. */
  const unmarked = (key: string) => key in coldApart && !!coldApart[key as keyof typeof coldApart] && seaIn(key).n > 0 && !pairLeft(key);
  /** The sound figures of a row, compared without those that read warm: whether two or more are left, and whether they differ. */
  const pairLeft = (key: string) => key in coldApart && seaIn(key).n > 0 && seaIn(key).of - seaIn(key).n > 1;
  const soundApart = $derived({
    cold: coldKinds.size === 1 && spread(kept2(cols).map(coldOf)) > 2,
    'cold-typical': spansApart(kept2(pairCols).flatMap((p) => (p?.coldIsMean && p.coldTypical != null ? [{ meanC: p.coldTypical, a: p.alike }] : []))),
    'cold-record': spread(kept2(pairCols).map((p) => p?.coldRecord ?? null)) > 2,
    rain: rainApart(kept2(cols, 'rain'))
  });
  /** Who is left out of a marked row, by name: "Compared without Copiapoa cinerea, which reads warm." */
  const leftNames = (key: string) => (pairLeft(key) && differs[key as keyof typeof differs] ? outOf(key) : []);
  const outOf = (key: string) => cols.filter((_, i) => hasFig(key, i) && !soundOf(key)[i]).map((c) => c.d.name.scientific);
  /** With three plants, a row left with one figure: nothing is marked, and the row says why (the reviewer's reply 127). */
  const oneLeft = (key: string) => (key in coldApart && cols.length > 2 && seaIn(key).n > 0 && seaIn(key).of - seaIn(key).n === 1 ? outOf(key) : []);
  const readsWord = (key: string, n: number) => `${n === 1 ? 'reads' : 'read'} ${key === 'rain' ? 'high' : 'warm'}`;
  /** A cell of a marked row that the mark does not count. */
  const leftOut = (key: string, i: number) => pairLeft(key) && !soundOf(key)[i];
  const differs = $derived({
    cold: pairLeft('cold') ? soundApart.cold : coldApart.cold && !seaIn('cold').n,
    'cold-typical': pairLeft('cold-typical') ? soundApart['cold-typical'] : coldApart['cold-typical'] && !seaIn('cold-typical').n,
    'cold-record': pairLeft('cold-record') ? soundApart['cold-record'] : coldApart['cold-record'] && !seaIn('cold-record').n,
    'warm-high': spread(cols.map((c) => c.hot?.v ?? null)) > 2,
    rain: pairLeft('rain') ? soundApart.rain : coldApart.rain && !seaIn('rain').n,
    light: spread(cols.map((c) => c.dli?.hi ?? null)) > 5
  });

  /** Round 370 (Design's reply 6): how each leading figure is read, opened from its row; the older rows that gave the same figure again are gone. */
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  /**
   * Round 371 (the reviewer's reply 81): the year the rain rule uses, the twelve monthly medians added, is said here, in the
   * rain row's working, where it is not the row's own figure; the older Rain and Seasons rows say no second total.
   */
  const ruleYear = (c: C) => (c.rainYr?.cells && c.sheet.year && rain(c.sheet.year.annualMm, u) !== rain(c.rainYr.mm, u) ? `. The rain rule uses ${rain(c.sheet.year.annualMm, u)}${c.sheet.year.high ? ' (reads high)' : ''}, the twelve monthly medians added up; the two need not agree` : '');
  const oneTotal = (t: string) => t.replace(/^Habitat rain .+? in the median year, w/, 'W').replace(/\((?:[^()]|\([^()]*\))+ in the median year\)/, `(one is named from ${ruleRain(120, u)} a year)`);
  const working = (key: (typeof PAIR_ROWS)[number]['key'], c: C): string => {
    if (key === 'cold-typical') { const l = c.ex?.lows, yl = l ? yearLowsOf(l) : null; return l && yl ? `the lowest night of each year, averaged over ${yl.n} years, ${l.from} to ${l.from + l.t.length - 1}, ${spotIn(c.outside)}${isPartSea(c.land) ? `. ${seaWarning(c.land!).replace(/\.$/, '')}` : ''}` : ''; }
    if (key === 'cold-record') return c.ex ? `the lowest in ${c.ex.years} years, ${frostWording(c.ex, c.land)}` : '';
    if (key === 'warm-high') return c.hot ? `${c.hot.mo}, the month's mean daily high` : '';
    if (key === 'light') return c.dli ? 'mol/m²/day, lowest to highest month, under the open sky (CHELSA shortwave)' : '';
    if (key === 'rain' && c.rainYr && c.wet) return `${c.rainYr.cells ? "the median of the range's cells' own yearly totals" : 'the twelve monthly medians added up'}; ${c.wet.n === 0 ? `no month of ${ruleRain(25, u)} or more` : `${c.wet.n} month${c.wet.n === 1 ? '' : 's'} of ${ruleRain(25, u)} or more`} · ${c.wet.mo === 'every month' ? 'the same in every month' : `wettest ${c.wet.mo}`}${ruleYear(c)}`;
    return '';
  };

  /* ---- the overlaid year: every column's mean day and mean night on one chart, so a phone sees them together ---- */
  // Round 219 (the review hand-off's 84.11): each species' lines are named at their right end, beside a mark of the
  // species' own shape, so they are told apart without colour (the first and third, dark green and dark grey, were 1.16
  // to 1 in lightness); LABW is the room for the names. The figures drawn are in a table under the chart.
  const W = 340, H = 150, PADL = 30, PADB = 18, LABW = 92;
  /** A species' short name for its line's end: the genus's initial and the rest ("C. cinerea"). */
  const shortName = (n: string) => n.replace(/^(\S)\S*\s+/, '$1. ');
  const COLOURS = ['var(--accent)', 'var(--warm)', 'var(--ink2)'];
  const overlay = $derived.by(() => {
    const ok = cols.filter((c) => c.m);
    if (ok.length < 2) return null;
    const series = ok.map((c) => c.m!);
    const all = series.flatMap((m) => m.flatMap((x) => [x.tmax, x.tmin]));
    const lo = Math.floor(Math.min(...all) / 5) * 5, hi = Math.ceil(Math.max(...all) / 5) * 5;
    const x = (i: number) => PADL + (i * (W - PADL - 6)) / 11;
    const y = (t: number) => 6 + ((hi - t) * (H - PADB - 6)) / Math.max(1, hi - lo);
    const line = (m: Array<{ tmax: number; tmin: number }>, f: 'tmax' | 'tmin') => m.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v[f]).toFixed(1)}`).join('');
    const ticks = Array.from({ length: Math.floor((hi - lo) / 5) + 1 }, (_, i) => lo + i * 5);
    // The names at the lines' ends, moved apart where two would overlap (12 user units a line).
    const ends = ok.map((c, i) => ({ i, at: y(series[i][11].tmax) })).sort((a, b) => a.at - b.at);
    for (let k = 1; k < ends.length; k++) ends[k].at = Math.max(ends[k].at, ends[k - 1].at + 12);
    const labelY = (i: number) => ends.find((e) => e.i === i)!.at;
    return { lines: ok.map((c, i) => ({ c, colour: COLOURS[i], shape: i, day: line(series[i], 'tmax'), night: line(series[i], 'tmin'), endX: x(11), endY: y(series[i][11].tmax), labY: labelY(i), months: series[i] })), ticks, y, x };
  });
  const allMoved = $derived(!!overlay && overlay.lines.every((l) => !!l.c.by));
  /** Round 396 (the outside review's C 29): each habitat's rain by month, on one scale, in the months the chart above uses; each line's points take the species' own shape. */
  const wet = $derived.by(() => {
    if (!overlay) return null;
    const ticks = rainTicks(Math.max(...overlay.lines.flatMap((l) => l.months.map((m) => m.precipMm))), u);
    const top = ticks[ticks.length - 1].mm;
    const y = (mm: number) => 8 + ((top - mm) * (H - PADB - 8)) / top;
    const ends = overlay.lines.map((l, i) => ({ i, at: y(l.months[11].precipMm) })).sort((a, b) => a.at - b.at);
    for (let k = 1; k < ends.length; k++) ends[k].at = Math.max(ends[k].at, ends[k - 1].at + 12);
    const over = ends[ends.length - 1].at - (H - PADB);
    if (over > 0) for (let k = ends.length - 1; k >= 0; k--) ends[k].at = Math.min(ends[k].at, H - PADB - 12 * (ends.length - 1 - k)); // never onto the months' letters
    return { ticks, y, lines: overlay.lines.map((l, i) => ({ ...l, path: l.months.map((m, k) => `${k ? 'L' : 'M'}${overlay.x(k).toFixed(1)} ${y(m.precipMm).toFixed(1)}`).join(''), labY: ends.find((e) => e.i === i)!.at })) };
  });
  /* ---- a picker on the page itself: the tray was the only way to choose ---- */
  let pq = $state('');
  let found = $state<Array<{ slug: string; name: string }>>([]);
  /** Every word typed is too common for the server to list what matches (round seventy-seven): said under the field. */
  let tooMany = $state(false);
  let seq = 0;
  $effect(() => {
    const text = pq.trim();
    const n = ++seq;
    if (text.length < 2) { found = []; tooMany = false; return; }
    const t = setTimeout(() => { void searchCatalogue(text, 6).then((r) => { if (n === seq && Array.isArray(r)) { found = r.map((e) => ({ slug: e.slug, name: e.name })); tooMany = r.narrow === true; } }); }, 200);
    return () => clearTimeout(t);
  });
  /** The header photograph's credit, its licence named once, as the species page's gallery words it: one helper (round sixty-two; outside review A35). */
  const creditOf = photoCredit;
  /** Which header photographs have loaded, and which failed: none is shown until it has, so a failure before hydration never draws the browser's broken-image glyph (round sixty; visitor 4). */
  let shownImg = $state<Record<string, 'ok' | 'fail'>>({});
  // Its own update, which takes the key: it returned `failedBeforeHydration`'s, whose update takes the failure's function,
  // so when the columns were drawn again (the hemisphere read once the site loaded) the key replaced the function, and a
  // photograph failing after that threw "TypeError: n is not a function" (round eighty-two; the second review's lead).
  const loaded = (img: HTMLImageElement, key: string) => {
    let k = key;
    const mark = () => { if (img.complete && img.naturalWidth > 0) shownImg = { ...shownImg, [k]: 'ok' }; };
    img.addEventListener('load', mark);
    mark();
    failedBeforeHydration(img, () => (shownImg = { ...shownImg, [k]: 'fail' }));
    return { update(next: string) { k = next; } };
  };
  /* ---- the column names, pinned while the table scrolls on a phone, and moved sideways with it (round sixty; visitor 10) ---- */
  let table = $state<HTMLElement | null>(null);
  let shift = $state(0);
  let headGone = $state(false);
  $effect(() => {
    if (!table) return;
    const t = table;
    const onX = () => (shift = t.scrollLeft);
    t.addEventListener('scroll', onX, { passive: true });
    const head = t.querySelector('.head');
    const io = head ? new IntersectionObserver(([e]) => (headGone = !e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: '-44px 0px 0px 0px' }) : null;
    if (head && io) io.observe(head);
    return () => { t.removeEventListener('scroll', onX); io?.disconnect(); };
  });
  // With no columns yet, the tray's species come first: the tray's own route here (its "pick one more", the phone's pill) has
  // no `?s=`, and a species picked on this page dropped the one in the tray (round eighty-one; the desktop review's 2, the phone review's 5).
  const shownSlugs = $derived(cols.length ? cols.map((c) => c.d.slug) : compare.picks.map((p) => p.slug));
  const withSlug = (slug: string) => `/compare?s=${[...new Set([...shownSlugs, slug])].slice(-3).join(',')}`;
  /** A slug said as the name it was made from ("welwitschia-mirabilis" as "Welwitschia mirabilis"), for a species this page did not load. */
  const slugWords = (slug: string) => { const t = slug.replace('-', ' '); return t.charAt(0).toUpperCase() + t.slice(1); }; // the genus ends at the first hyphen; an epithet keeps its own ("ficus-indica")
  /** The family and the first two regions, and how many more, as the species page's line says them. */
  const famLine = (d: D) => `${d.name.family ?? ''}${d.distribution.native.length ? ' · ' + d.distribution.native.slice(0, 2).map((r) => unitName(r.name)).join(', ') + (d.distribution.native.length > 2 ? ` +${d.distribution.native.length - 2}` : '') + asCultigenWords(cultigenOf((d.distribution as { kew?: { area?: string } }).kew?.area)) : ''}`;
  const without = (slug: string) => `/compare?s=${cols.map((c) => c.d.slug).filter((x) => x !== slug).join(',')}`;
</script>

<SiteHead title={cols.length ? `Compare ${cols.map((c) => c.d.name.scientific).join(' · ')}` : 'Compare species'} path="/compare" robots="noindex" description="Up to three species side by side: each species page's own habitat figures next to each other, each with its source, and no verdict drawn." />

{#snippet mark(shape: number, x: number, y: number, fill: string, r: number)}{#if shape === 0}<circle cx={x} cy={y} {r} {fill} />{:else if shape === 1}<rect x={x - r} y={y - r} width={2 * r} height={2 * r} {fill} />{:else}<path d="M{x} {y - r - 1}L{x + r + 1} {y + r}L{x - r - 1} {y + r}Z" {fill} />{/if}{/snippet}
<!-- Round 422: in the reader's months, a moved plant's figure says the habitat's own month, as its page's table does. -->
{#snippet jul(k: number)}<span class="pp"><span class="visually-hidden">, </span>{MON[(k + 6) % 12]} there</span>{/snippet}
<!-- Design's reply 30: where every plant's figures are moved it is said once, under the month's name; else under the moved ones. -->
{#snippet there(c: C, k: number)}{#if c.by && !allMoved}{@render jul(k)}{/if}{/snippet}
{#snippet italics(xs: string[])}{#each xs as x, i (x)}{i ? ' and ' : ''}<i>{x}</i>{/each}{/snippet}
<PageHead title="Side by side" places={false} sub="Each page's own figures side by side, each with its source. No verdict is given." />
{#if data.missing.length}<p class="notice">Not in the reference: {data.missing.join(', ')}.</p>{/if}
<!-- A page the reference lists but whose data could not be read just now is not an absence (round sixty; A6). -->
{#if data.leftOut?.length}
  <!-- A shared link with a fourth species: said, with a way to swap it in (round sixty-two; visitor-words 13). -->
  <p class="notice" id="left-out">Three at a time: {#each data.leftOut as s, i (s)}{i ? (i === data.leftOut.length - 1 ? ' and ' : ', ') : ''}<i>{slugWords(s)}</i>{/each} {data.leftOut.length === 1 ? 'was' : 'were'} left out. {#if cols.length}<a href={withSlug(data.leftOut[0])} data-sveltekit-noscroll>Compare <i>{slugWords(data.leftOut[0])}</i> in place of <i>{cols[0].d.name.scientific}</i></a>.{/if}</p>
{/if}
{#if data.unreadable?.length}<p class="notice">Could not be read just now: {data.unreadable.join(', ')}. The reference lists {data.unreadable.length === 1 ? 'it' : 'them'}; reload to try again.</p>{/if}
<div class="cmpwrap" class:under={cols.length > 1}>
<div class="picker">
  <label for="cmp-q">{cols.length >= 3 ? 'Swap in a species' : 'Add a species'}</label>
  <input id="cmp-q" class="searchbar" type="search" bind:value={pq} placeholder="A name or a genus" autocomplete="off" />
  <!-- Announced as the answers change, and mounted from the start so a screen reader hears the first one (round sixty; a11y 11). -->
  {#if tooMany && pq.trim().length >= 2}<p class="muted small" role="status">Too many species match “{pq.trim()}” to list them. Type another letter or word.</p>
  {:else}<p class="visually-hidden" role="status">{pq.trim().length >= 2 ? `${found.length} match${found.length === 1 ? '' : 'es'}` : ''}</p>{/if}
  {#if found.length}
    <ul class="found">{#each found as f (f.slug)}<li><a href={withSlug(f.slug)} data-sveltekit-noscroll onclick={() => { pq = ''; }}><i>{f.name}</i></a>{#if cols.length >= 3}<span class="muted small">{' '}replaces <i>{cols[0].d.name.scientific}</i></span>{/if}</li>{/each}</ul>
  {/if}
</div>
{#if !cols.length && data.pairs?.length}
  <!-- Round 273 (UX-5 5.3): an empty Compare starts from a pair, each figure its pages' own (compare-pairs.ts says the rule). -->
  <section class="pairs" id="cmp-pairs" aria-labelledby="cmp-pairs-h">
    <h2 id="cmp-pairs-h">Or start with a pair</h2>
    <ul>{#each data.pairs as p (p.a.slug)}<li><a href={pairHref(p)}><i>{p.a.name}</i> and <i>{p.b.name}</i></a><span class="pline">{pairLine(p, u)}</span></li>{/each}</ul>
  </section>
{/if}
{#if !cols.length}
  <div class="emptybox">
    <p>Search for a species above, or press <b>Compare</b> on a species page. Up to three. The tray at the foot of the page brings you here.</p>
    {#if compare.picks.length >= 2}<p><a class="btn pri wrap" href={compare.href}>Compare these {compare.picks.length}</a> <span class="small muted">{#each compare.picks as p, i (p.slug)}{i ? ', ' : ''}<i>{p.name}</i>{/each}</span></p>{:else if compare.picks.length === 1}<p class="small muted">In the tray: <i>{compare.picks[0].name}</i>. One more to compare.</p>{/if}
  </div>
{/if}

{#if cols.length}
  {#if cols.length > 2}<p class="small muted swipehint">{cols.length} species side by side. On a narrow screen the table swipes sideways, and the third column shows at the edge.</p>{/if}
  {#if monthsOf}<p class="small muted" id="cmp-months">{#if mine}Months are yours, {#if monthsOf.moved.length === monthsOf.all}{monthsOf.one ? "the habitat's" : "each habitat's"} moved by six.{:else}{sideWord} hemisphere{#if monthsOf.moved.length}: those of {@render italics(monthsOf.moved)} are moved by six{/if}.{/if}{#if monthsOf.still.length}{' '}{@render italics(monthsOf.still)} {monthsOf.still.length === 1 ? 'keeps its' : 'keep their'} own months: too near the equator, or too even in warmth, to be moved.{/if}{:else if monthsOf.mixed}Months are each habitat's own: southern hemisphere for {@render italics(monthsOf.south)}, northern for {@render italics(monthsOf.north)}.{:else}{monthsOf.one ? "The habitat's" : "Each habitat's"} own months, {monthsOf.south.length ? 'southern' : 'northern'} hemisphere.{/if}{#if offered}{' '}<button type="button" class="linkish" onclick={toChoice}>Change<span class="visually-hidden">{' '}whose months</span></button>{/if}</p>{/if}
  <!-- The species' names, pinned under the top bar once the photographs have scrolled away, and moved sideways with the
       table, so every row below says whose figure is whose (round sixty; visitor 10). For the eye only: the table's own
       column headers name each value for a screen reader. -->
  <div class="pinnames" class:on={headGone} aria-hidden="true"><div class="pinrow" style="--n: {cols.length}; transform: translateX({-shift}px)">{#each cols as c (c.d.key)}<span><i>{c.d.name.scientific}</i></span>{/each}</div></div>
  <!-- A table to assistive technology: each value is announced with its row's figure and its column's species (round sixty; a11y 11). It scrolls sideways on a phone: reachable and scrollable by keyboard, and named (round fifty-eight; the accessibility review). -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="cmp" class:three={cols.length > 2} style="--n: {cols.length}" tabindex="0" role="table" aria-label="Species side by side" bind:this={table}>
    <div class="row head" role="row">
      <span class="visually-hidden" role="columnheader">Figure</span>
      {#each cols as c, ci (c.d.key)}
        <div class="cell" role="columnheader">
          <!-- A photograph that failed, or none on file, is said in the box with the name, as the tiles say it, never a blank slab (the merge, round eighty-five; review-w W11). -->
          <div class="hero">{#if c.hero && shownImg[c.d.key] !== 'fail'}<img src={phoneImgUrl(c.hero.thumb ?? c.hero.url)} alt="{c.d.name.scientific}; photograph {shownAttribution(c.hero)}" loading="eager" fetchpriority={ci === 0 ? 'high' : undefined} class:ready={shownImg[c.d.key] === 'ok'} use:loaded={String(c.d.key)} />{:else}<Placeholder name={c.d.name.scientific} family={c.d.name.family ?? ''} caption={c.hero ? 'photograph did not load' : 'no open photograph on file'} />{/if}</div>
          <!-- Round 318 (the audit's second pass; r67v V10's class, mended by round 309 on the front page): a photograph that
               fails after the first paint keeps its credit's room, hidden and kept from a screen reader and the keyboard, so
               the rows under it no longer rise (23 px at 1280, 41 at 390). -->
          {#if c.hero && shownImg[c.d.key] !== 'fail'}<a class="cred" href={c.hero.page ?? c.hero.url} rel="noopener">{creditOf(c.hero)}</a>{:else if c.hero}<span class="cred gone" aria-hidden="true">{creditOf(c.hero)}</span>{/if}
          <a class="nm" href="/species/{c.d.slug}"><SpeciesName name={c.d.name.scientific} /></a>
          <!-- The first two regions and how many more, as the species page's line under the name says them (round eighty-two; the independent review's 20). -->
          <div class="fam">{famLine(c.d)}</div>
          {#if cols.length > 1}<a class="drop small" href={without(c.d.slug)} data-sveltekit-noscroll aria-label="Remove {c.d.name.scientific} from the comparison">Remove</a>{/if}
          {#if c.d.climate.status === 'refused'}<div class="small muted hnote"><NotChecked what="Climate" why={climateWhy(c.d)} /></div>{:else if !c.ok}<div class="small muted hnote">{climateWord(c.d)}</div>{/if}
        </div>
      {/each}
    </div>

    <!-- Round 369 (Design's hand-off of 22 December, stage 7): the five figures lead the table, in the species page's names
         (PAIR_ROWS). Round 370 (Design's reply 6, the reviewer's reply 78): each names its source and is marked by the fixed
         rules, and holds the working of the older row that gave the same figure again, which is gone. -->
    <!-- Round 409 (Design's reply 23): what a row's figures need said stands on its own line under its heading, a sentence each;
         in the heading the notes ran on from the source and from each other. -->
    {#snippet notes(span: boolean, warm: string, kinds: boolean, key: string)}{@const out = leftNames(key)}{@const one = oneLeft(key)}{#if span || warm || kinds || out.length || one.length}<span class="notes">{#if span}Under each figure: what its typical places read.{/if}{#if one.length}{' '}Not compared: only one figure is left without {@render italics(one)}, which {readsWord(key, one.length)}.{:else if warm}{' '}Not marked as differing: {warm}.{/if}{#if out.length}{' '}Compared without {@render italics(out)}, which {readsWord(key, out.length)}.{/if}{#if kinds && !one.length}{' '}Figures of different kinds, not compared.{/if}</span>{/if}{/snippet}
    {#each PAIR_ROWS as r (r.key)}
      {@const works = cols.map((c) => ({ c, t: working(r.key, c) })).filter((x) => x.t)}
      <div class="row pairrow {r.cls}" class:differs={differs[r.key]} role="row">
        <div class="rowlab" role="rowheader"><span class="rl">{r.label}</span> <span class="tail"><span class="src">· {r.src}</span>{#if differs[r.key]}<span class="dif">differs</span>{/if}{#if works.length}{' '}<details class="work"><summary class="hit">Working<span class="visually-hidden">: {r.label}</span></summary>{#each works as x (x.c.d.key)}<p><i>{x.c.d.name.scientific}</i>: {x.t}.</p>{/each}</details>{/if}</span>{@render notes(r.key === 'cold-typical' && pairCols.some((p) => spanOf(p?.alike)), !differs[r.key] && unmarked(r.key) ? readWarmIn(seaIn(r.key).n, seaIn(r.key).of, r.key === 'rain' ? 'high' : 'warm') : '', !differs[r.key] && !unmarked(r.key) && r.key === 'rain' && rainKinds.size > 1, r.key)}</div>
        {#each pairCols as p, i (cols[i].d.key)}{@const v = p ? r.cell(p, u) : null}<div class="cell fig" class:out={leftOut(r.key, i)} role="cell">{#if v}<b>{v}</b>{#if r.key === 'cold-typical' && p?.coldIsMean}{@const s = spanOf(p.alike, p.coldTypical)}<span class="alk">{p.seaLand != null ? readsWarm(p.seaLand) : s ? spanText(s, p.coldTypical, u) : cardLine(p.alike, u)}</span>{:else if r.key === 'cold-record' && p?.seaLand != null}<span class="alk">{readsWarm(p.seaLand)}</span>{:else if r.key === 'rain' && p?.rainHigh}<span class="alk">{highCard(cols[i].d.climate as { gaugePlain?: true })}</span>{/if}{#if cols[i].outside && r.key.startsWith('cold-')}<span class="alk out">{SPOT_OUTSIDE}</span>{/if}{#if cols[i].few}<span class="alk few">{cols[i].few}</span>{/if}{:else}<span class="muted small">{p ? r.none : climateWord(cols[i].d) || 'no figure'}</span>{/if}</div>{/each}
      </div>
    {/each}
    <!-- "not used", not "set aside": what it means (round fifty-eight; the accessibility review). -->
    <div class="row" class:differs={differs.cold} role="row">
      <!-- The figure's own name, as on the species page's glance row (round sixty-one; visitor 1). -->
      <div class="rowlab" role="rowheader">{coldKinds.has('mean') ? (coldKinds.has('night') ? 'Cold floor (1 night in 100), or coldest month, mean nightly low' : 'Coldest month, mean nightly low') : 'Cold floor (1 night in 100)'}{#if differs.cold}<span class="dif">differs</span>{/if}{@render notes(false, !differs.cold && unmarked('cold') ? readWarmIn(seaIn('cold').n, seaIn('cold').of) : '', !differs.cold && !unmarked('cold') && coldKinds.size > 1, 'cold')}</div>
      {#each cols as c, i (c.d.key)}<div class="cell fig" class:out={leftOut('cold', i)} role="cell">{#if c.ex}<b>{temp(c.ex.minP01, u, 1)}</b><span>cold floor, 1 night in 100 colder {spotIn(c.outside)} (NASA POWER)</span>{#if isPartSea(c.land)}<span class="alk">{readsWarm(c.land!)}</span>{/if}{#if c.few}<span class="alk few">{c.few}</span>{/if}{:else if c.cold}<b>{temp(c.cold.v, u, 1)}</b><span>coldest month's mean nightly low, {c.cold.mo} (CHELSA), not a floor; {extremesWhyTag(c.d.climate.status === 'ok' ? c.d.climate.extremesStatus : null, c.d.climate.status === 'ok' && c.d.climate.extremesLapse ? lapseCause({ months: c.d.climate.months, extremes: c.d.climate.extremesLapse }) : null, u)}</span>{#if c.few}<span class="alk few">{c.few}</span>{/if}{:else}<span class="muted small">{climateWord(c.d) || 'no figure'}</span>{/if}</div>{/each}
    </div>
    <!-- Round 396 (the outside review's C 29): how high, and from how many records. -->
    <div class="row factrow" role="row">
      <div class="rowlab" role="rowheader">Elevation where it grows <span class="src">· ETOPO 2022</span></div>
      {#each cols as c (c.d.key)}{@const f = heightFact(c.d, u)}<div class="cell fig" role="cell">{#if f}<b>{f.v}</b><span>{f.note}</span>{:else}<span class="muted small">{climateWord(c.d) || 'no figure'}</span>{/if}</div>{/each}
    </div>
    <div class="row factrow" role="row">
      <div class="rowlab" role="rowheader">{cols.some((c) => c.planted) ? 'Spots' : 'Wild spots'} its climate is read from <span class="src">· GBIF</span></div>
      {#each cols as c (c.d.key)}{@const f = recordsFact(c.d, c.planted)}<div class="cell fig" role="cell">{#if f}<b>{f.v}</b><span>{f.note}</span>{:else}<span class="muted small">{climateWord(c.d) || 'no figure'}</span>{/if}</div>{/each}
    </div>
    <!-- Each species' own chart is on its page: in a column of this table it was too small to read at any width, labels of
         four pixels at 1280 (round fifty-nine; the interface review). One small link per column (round sixty; visitor 10). -->
    <div class="row yearrow" role="row">
      <div class="rowlab" role="rowheader">The year</div>
      {#each cols as c (c.d.key)}
        <div class="cell" role="cell">
          {#if c.ok && c.d.climate.status === 'ok'}
            <a class="small hit" href="/species/{c.d.slug}#s-climate">Chart on its page<span class="visually-hidden">: {c.d.name.scientific}</span> ›</a>
          {:else}
            <!-- The words end their own sentence: a full stop added here made "built.." (round sixty-seven; triage-66 P5, S-F11). -->
            <div class="none small muted">{ended(climateWord(c.d))}</div>
          {/if}
        </div>
      {/each}
    </div>

    {#each cardTitles as t (t)}
      <div class="row" role="row">
        <div class="rowlab" role="rowheader">{t}</div>
        {#each cols as c (c.d.key)}
          <div class="cell sheet" role="cell">
            {#each c.cards.find((x) => x.title === t)?.rows ?? [] as r}<p>{oneTotal(r.short ?? r.s)}</p>{:else}<p class="muted small">{climateWord(c.d) || 'no figure'}</p>{/each}
          </div>
        {/each}
      </div>
    {/each}
  </div>
  <!-- Round 370 (Design's reply 6): on a phone a head is a small photograph and a name, so the five figures are on one
       screen; what the heads hold on a wider screen stands here. -->
  <div class="cmpfoot small">
    {#if cols.some((c) => c.hero && shownImg[c.d.key] !== 'fail')}<p class="creds">Photographs: {#each cols.filter((c) => c.hero && shownImg[c.d.key] !== 'fail') as c, i (c.d.key)}{i ? ' · ' : ''}<i>{shortName(c.d.name.scientific)}</i>, <a class="hit" href={c.hero!.page ?? c.hero!.url} rel="noopener">{creditOf(c.hero!)}</a>{/each}</p>{/if}
    {#each cols as c (c.d.key)}<p class="who"><span><i>{c.d.name.scientific}</i>{famLine(c.d) ? ` · ${famLine(c.d)}` : ''}</span>{#if cols.length > 1}<a class="hit" href={without(c.d.slug)} data-sveltekit-noscroll aria-label="Remove {c.d.name.scientific} from the comparison">Remove</a>{/if}</p>{/each}
  </div>
  <!-- Round 309 (the reviewer's reply 15; rule 1): the figures' sources and the days they were read, one line where the
       species agree, else one a species, from the function the front page's hero card and pair draw theirs with. -->
  <p class="small muted" id="cmp-not">Fog, dew and shade are not measured.</p>
  {#each srcLines as l (l.name ?? '')}<p class="small muted cmpsrc">{#if l.name}<i>{l.name}</i>:{' '}{/if}{l.text}</p>{/each}
  <!-- Round 407 (Design's reply 22): the page's one choice of months, over the charts it is mostly read for. On a phone the
       five leading figures fill the first screen, so it cannot stand over the table (r369b 2); the line there says which. -->
  {#if offered}<div class="whose">
    <div class="seg" role="group" aria-label="Whose months">
      <button type="button" id="cmp-mine" class:on={mine} aria-pressed={mine} aria-expanded={ask ? asking : undefined} onclick={pressMine}>My months</button>
      <button type="button" class:on={!mine} aria-pressed={!mine} onclick={() => { asking = false; site.setMonths('habitat'); }}>Each habitat's own months</button>
    </div>
    {#if ask && asking}<p class="small" id="cmp-ask"><HemiChoice id="cmp-hemi" onpick={answered} /></p>{/if}
  </div>{/if}
  {#if overlay}
    <div class="rowlab">The year, overlaid</div>
    <figure class="overlay">
      <svg viewBox="0 0 {W + LABW} {H}" role="img" aria-labelledby="ov-t"><title id="ov-t">Mean daily high and mean nightly low by month, each species' lines named at their end; the figures are under the chart</title>
        {#each overlay.ticks as t (t)}<line x1={PADL} x2={W - 4} y1={overlay.y(t)} y2={overlay.y(t)} class="grid" /><text x={PADL - 4} y={overlay.y(t) + 3} class="tick" text-anchor="end">{temp(t, u, 0).replace(/ ?°[CF]$/, '°')}</text>{/each}
        {#each ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'] as m, i (i)}<text x={overlay.x(i)} y={H - 4} class="tick" text-anchor="middle">{m}</text>{/each}
        {#each overlay.lines as l (l.c.d.key)}<path d={l.day} fill="none" stroke={l.colour} stroke-width="2" /><path d={l.night} fill="none" stroke={l.colour} stroke-width="2" stroke-dasharray="4 3" />{/each}
        {#each overlay.lines as l (l.c.d.key)}
          {@const mx = l.endX + 10}
          {@const my = l.labY}
          {@render mark(l.shape, mx, my, l.colour, 3.5)}
          <text x={mx + 7} y={my + 4} class="endlab" fill={l.colour}>{shortName(l.c.d.name.scientific)}</text>
        {/each}
      </svg>
      <figcaption class="small muted">{#each overlay.lines as l, i (l.c.d.key)}{i ? ' · ' : ''}<span class="sw" class:sq={l.shape === 1} class:tri={l.shape === 2} style:background={l.colour}></span><i>{l.c.d.name.scientific}</i>{/each}. Solid: mean daily high; dashed: mean nightly low (CHELSA). {calendar}</figcaption>
    </figure>
    <!-- The figures drawn, as the year panel gives its chart's (round 219; 84.11). -->
    <details class="figs"><summary class="hit">The figures drawn<span class="visually-hidden">: the year</span></summary>
    <div class="scroll-x overtable" role="region" aria-label="The year, overlaid: the figures" tabindex="-1">
      <table class="wx">
        <caption class="small muted">Each month's median across the habitat's grid cells (CHELSA V2.1, 1981–2010), as on its page. {calendar}</caption>
        <thead><tr><th scope="col">Month</th>{#each overlay.lines as l (l.c.d.key)}<th scope="col"><i>{shortName(l.c.d.name.scientific)}</i> high</th><th scope="col"><i>{shortName(l.c.d.name.scientific)}</i> low</th>{/each}</tr></thead>
        <tbody>
          {#each MON as m, k (k)}
            <tr><th scope="row">{m}{#if allMoved}{@render jul(k)}{/if}</th>{#each overlay.lines as l (l.c.d.key)}<td>{temp(l.months[k].tmax, u, 0)}{@render there(l.c, k)}</td><td>{temp(l.months[k].tmin, u, 0)}</td>{/each}</tr>
          {/each}
        </tbody>
      </table>
    </div></details>
  {/if}
  {#if wet && overlay}
    <div class="rowlab">Rain by month, overlaid</div>
    <figure class="overlay" id="cmp-rain">
      <svg viewBox="0 0 {W + LABW} {H}" role="img" aria-labelledby="ov-r"><title id="ov-r">Rain by month, each species' line named at its end; the figures are under the chart</title>
        {#each wet.ticks as t (t.mm)}<line x1={PADL} x2={W - 4} y1={wet.y(t.mm)} y2={wet.y(t.mm)} class="grid" /><text x={PADL - 4} y={wet.y(t.mm) + 3} class="tick" text-anchor="end">{t.t}</text>{/each}
        {#each ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'] as m, i (i)}<text x={overlay.x(i)} y={H - 4} class="tick" text-anchor="middle">{m}</text>{/each}
        {#each wet.lines as l (l.c.d.key)}
          <path d={l.path} fill="none" stroke={l.colour} stroke-width="2" />
          {#each l.months as m, i (i)}{@render mark(l.shape, overlay.x(i), wet.y(m.precipMm), l.colour, 2.5)}{/each}
          {@render mark(l.shape, l.endX + 10, l.labY, l.colour, 3.5)}
          <text x={l.endX + 17} y={l.labY + 4} class="endlab" fill={l.colour}>{shortName(l.c.d.name.scientific)}</text>
        {/each}
      </svg>
      <figcaption class="small muted">{#each wet.lines as l, i (l.c.d.key)}{i ? ' · ' : ''}<span class="sw" class:sq={l.shape === 1} class:tri={l.shape === 2} style:background={l.colour}></span><i>{l.c.d.name.scientific}</i>{/each}. Rain in each month, in {u === 'us' ? 'inches' : 'millimetres'} (CHELSA).{#each wet.lines.filter((l) => l.c.d.climate.status === 'ok' && l.c.d.climate.gauges === 'high') as l (l.c.d.key)}{' '}<i>{shortName(l.c.d.name.scientific)}</i> reads high.{/each} {calendar}</figcaption>
    </figure>
    <details class="figs"><summary class="hit">The figures drawn<span class="visually-hidden">: rain by month</span></summary>
    <div class="scroll-x overtable" role="region" aria-label="Rain by month: the figures" tabindex="-1">
      <table class="wx" id="cmp-rain-table">
        <caption class="small muted">Each month's median across the habitat's grid cells (CHELSA V2.1, 1981–2010), as on its page. Added up they need not be the year's rain above, which is the median of the cells' own years where the page has one. {calendar}</caption>
        <thead><tr><th scope="col">Month</th>{#each wet.lines as l (l.c.d.key)}<th scope="col"><i>{shortName(l.c.d.name.scientific)}</i></th>{/each}</tr></thead>
        <tbody>
          {#each MON as m, k (k)}
            <tr><th scope="row">{m}{#if allMoved}{@render jul(k)}{/if}</th>{#each wet.lines as l (l.c.d.key)}<td>{rain(l.months[k].precipMm, u)}{@render there(l.c, k)}</td>{/each}</tr>
          {/each}
        </tbody>
      </table>
    </div></details>
  {/if}
  <p class="small muted" style="margin-top: 14px">Each figure is the species page's own, with the same source. The sheet lines are the cards' one-line forms. A row marked "differs" is shaded by a fixed rule, not a verdict. Cold: the average coldest nights are more than {ruleDeltaT(2, u)} apart, and the ranges their typical places read do not overlap; the lowest nights on record, or the cold floors where they are figures of one kind, are more than {ruleDeltaT(2, u)} apart. The lowest night on record and the cold floor are read at the place shown alone, and are marked by their figures alone. A figure that reads warm, or rain that reads high, is left out, and the row says so; with fewer than two figures left, the row is not marked. Heat: the warmest months' typical daily highs are more than {ruleDeltaT(2, u)} apart. Rain: the larger year is more than a quarter above the smaller, and by more than {ruleRain(10, u)}, where both are read the same way. Light: the brightest months are more than 5 DLI apart. Open a column's page for the spans, the cells and the evidence.</p>
{/if}
</div>

<style>
  .cmp { display: grid; gap: 0; margin-top: 14px; }
  #cmp-months { margin: 14px 0 0; }
  .whose { margin: 22px 0 0; }
  .whose p { margin: 6px 0 0; }
  /* Round 309: the sources and days under the table, as the front page names them. */
  .cmpsrc, #cmp-not { margin: 8px 0 0; }
  .visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .row > .rowlab { grid-column: 1 / -1; }
  .head img { visibility: hidden; }
  .head img.ready { visibility: visible; }
  .head .cred { display: block; padding: 4px 14px 0; font-size: var(--fs-xs); color: var(--ink3); overflow-wrap: anywhere; }
  .head .cred.gone { visibility: hidden; }
  .pinnames { position: sticky; top: var(--bar-h, 53px); z-index: 30; height: 0; overflow-x: clip; overflow-y: visible; pointer-events: none; } /* clipped sideways: unclipped, the moved row widened the page on a phone */
  .pinnames .pinrow { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 12px; background: var(--bg); border-bottom: 1px solid var(--rule); padding: 6px 0; opacity: 0; transition: opacity 0.15s; }
  .pinnames.on .pinrow { opacity: 1; }
  .pinnames span { font-family: var(--serif); font-size: var(--fs-md); font-weight: 400; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 0 6px; }
  @media (prefers-reduced-motion: reduce) { .pinnames .pinrow { transition: none; } }
  .swipehint { margin: 10px 0 0; display: none; }
  .row { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 12px; }
  .rowlab { font-size: var(--fs-xs); color: var(--ink3); font-weight: 700; margin: 18px 0 6px; font-family: var(--ui); }
  .cell { background: var(--card); border-radius: var(--r); box-shadow: var(--sh); padding: 12px 14px; min-width: 0; }
  .head .cell { padding: 0 0 12px; overflow: hidden; }
  .head .hero { width: 100%; aspect-ratio: 4 / 3; max-height: 240px; background: var(--sunk); } /* the box is there whether the photograph is or not, so the names line up; at most 240 px, so the first figures are on a laptop's first screen (review-w W11) */
  .head img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .rowlab .dif { margin-left: 8px; letter-spacing: 0.04em; text-transform: none; font-weight: 600; }
  .rowlab .dif { color: var(--warm-ink); }
  .rowlab .src { letter-spacing: 0; text-transform: none; font-weight: 500; white-space: nowrap; }
  /* Round 371 (Design's reply 8): the source, "differs" and Working keep together, so Working ends the label's last line on every row. */
  .rowlab .notes { display: block; margin-top: 2px; font-size: var(--fs-sm); font-weight: 400; letter-spacing: 0; text-transform: none; color: var(--ink3); }
  .tail { white-space: nowrap; }
  .work p { white-space: normal; }
  .work { display: inline-block; margin-left: 8px; letter-spacing: 0; text-transform: none; font-weight: 400; color: var(--ink2); }
  .work[open] { display: block; margin-left: 0; }
  .work summary { cursor: pointer; font-weight: 500; text-decoration: underline; list-style: none; }
  .work summary::-webkit-details-marker { display: none; }
  .work p { margin: 4px 0; font-size: var(--fs-sm); line-height: 1.45; }
  .cmpfoot { display: none; }
  .btn.wrap { white-space: normal; height: auto; }
  .head .nm { display: block; padding: 10px 14px 0; font-family: var(--serif); font-style: italic; font-size: var(--fs-xl); font-weight: 400; color: var(--ink); }
  /* The names and the chart's link under a finger (round eighty-one; the phone review's 10: 36 to 38 px and 16 px tall). */
  @media (pointer: coarse) { .head .nm { min-height: var(--tap); } a.small[href*='#s-climate'] { display: inline-flex; align-items: center; min-height: var(--tap); } }
  .head .fam { padding: 3px 14px 0; font-size: var(--fs-sm); color: var(--ink2); }
  .head .hnote { padding: 6px 14px 0; }
  .fig b { display: block; font-family: var(--ui); font-variant-numeric: var(--figs); font-size: var(--fs-2xl); font-weight: 400; letter-spacing: 0; }
  .fig span { display: block; font-size: var(--fs-sm); color: var(--ink2); line-height: 1.45; margin-top: 3px; }
  .fig .alk { font-size: var(--fs-xs); color: var(--ink3); }
  .sheet p { margin: 0 0 6px; font-size: var(--fs-md); line-height: 1.5; }
  .sheet p:last-child { margin: 0; }
  .muted { color: var(--ink3); }
  .cell :global(.climo) { margin: 0; padding: 0; box-shadow: none; }
  .notice { margin: 10px 0 0; }
  .row.differs .cell { background: color-mix(in srgb, var(--ink) 9%, var(--card)); } /* Design's reply 30: a neutral, a step darker than --sunk; the cream was the last on a white page */
  .wx .pp { display: block; font-size: var(--fs-xs); color: var(--ink3); }
  .row.differs .cell.out { background: var(--card); }
  .drop { display: inline-flex; align-items: center; margin: 2px 14px 0; color: var(--ink3); min-height: var(--tap); min-width: var(--tap); } /* 44 px under a finger (round sixty; a11y 6) */
  .pairs { margin: 20px 0 0; max-width: 40rem; }
  .pairs h2 { font-size: var(--fs-md); margin: 0 0 6px; }
  .pairs ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
  .pairs li { display: grid; gap: 2px; padding: 10px 0; border-top: 1px solid var(--rule); }
  .pairs li:last-child { border-bottom: 1px solid var(--rule); }
  .pairs a { font-weight: 600; min-height: 24px; }
  .pairs .pline { color: var(--ink2); font-size: var(--fs-sm); }
  .picker { position: relative; margin: 12px 0 0; display: grid; gap: 4px; max-width: 28rem; min-width: 0; }
  .picker .searchbar { min-width: 0; width: 100%; }
  .picker label { font-size: var(--fs-sm); font-weight: 600; color: var(--ink2); }
  .picker input { min-height: 44px; }
  .found { list-style: none; margin: 0; padding: 4px 0; background: var(--card); border-radius: var(--r); box-shadow: var(--sh2); }
  .found a { display: block; padding: 10px 14px; min-height: 44px; }
  .overlay { margin: 0; background: var(--card); border-radius: var(--r); box-shadow: var(--sh); padding: 10px 12px; }
  .overlay svg { width: 100%; max-width: 610px; height: auto; display: block; margin: 0 auto; } /* stretched to 960 its labels were 25 px (round fifty-nine) */
  .overlay .grid { stroke: var(--rule); stroke-width: 1; }
  .overlay .tick { font-size: 12px; fill: var(--ink3); font-family: var(--ui); font-variant-numeric: var(--figs); } /* user units: 11 px or more on a phone, where the chart is drawn about 1:1 */
  .overlay .sw { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 4px; vertical-align: -1px; }
  .overlay .sw.sq { border-radius: 0; }
  .overlay .sw.tri { border-radius: 0; clip-path: polygon(50% 0, 100% 100%, 0 100%); }
  .overlay .endlab { font-size: 12px; font-family: var(--ui); font-style: italic; }
  /* Round 396 (Design's reply 18): each chart's twelve months, closed under it. */
  .figs { margin-top: 6px; }
  .figs > summary { cursor: pointer; font-size: var(--fs-sm); font-weight: 500; color: var(--accent); text-decoration: underline; }
  .overtable { margin-top: 10px; }
  .overtable caption { caption-side: top; text-align: start; padding: 0 0 6px; }
  .overtable tbody th { font-family: var(--ui); font-size: var(--fs-sm); font-weight: 600; letter-spacing: normal; text-transform: none; color: var(--ink); text-align: left; padding: 8px 10px; }
  @media (max-width: 700px) {
    /* One scroller for the whole table, not one per row: a thumb drags the columns and every row follows, and the row labels stay put. */
    /* `relative`: the words for a screen reader are placed absolutely, and without it stood outside this box and widened the page (round 389). */
    .cmp { position: relative; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 4px; margin-right: -16px; padding-right: 16px; }
    /* Two to a phone's width and the third showing at the edge, a column's width short of whole, so it is seen to be there
       (round sixty; visitor 10: it was a 6 px sliver). */
    .row { grid-template-columns: repeat(var(--n), minmax(calc(43% - 6px), 1fr)); }
    .pinnames .pinrow { grid-template-columns: repeat(var(--n), minmax(calc(43% - 6px), 1fr)); width: max-content; min-width: 100%; }
    /* Round 455: a row is as wide as its columns, by the table's own width, so a label held at the left has the whole swipe
       to stay in and the strip of names reaches the edge. Without `cqi` the rows stay as above. */
    @supports (width: 1cqi) {
      .cmp, .pinnames { container-type: inline-size; }
      .row, .pinnames .pinrow { --col: calc(43cqi - 6px); grid-template-columns: repeat(var(--n), minmax(var(--col), 1fr)); width: calc(var(--n) * var(--col) + (var(--n) - 1) * 12px); min-width: 100%; }
      .row > .rowlab { width: min(100cqi, calc(100vw - 40px)); } /* never wider than the table, where the window has a scroll bar */
      .pinnames { margin-right: -16px; padding-right: 16px; } /* to the screen's edge, as the table goes */
      .pinnames .pinrow { box-shadow: 16px 0 0 var(--bg); }
    }
    .row .cell { scroll-snap-align: start; }
    /* Round 183 (the review hand-off's 76.18): the label wraps within the screen in sentence case, where it ran 709 px in
       capitals and was cut; the photograph fills its box, which the theme's 150 px cap on a phone's hero image left a grey
       slab under. */
    .rowlab { position: sticky; left: 0; width: calc(100vw - 40px); max-width: calc(100vw - 40px); background: var(--bg); padding: 0 8px 0 2px; font-size: var(--fs-md); text-transform: none; font-weight: 600; color: var(--ink2); }
    .head .hero { aspect-ratio: 3 / 2; max-height: none; }
    .head .hero img { max-height: none; }
    .swipehint { display: block; }
    .head .nm { font-size: var(--fs-md); line-height: 1.25; }
    /* Round 369: the photographs are small heads to the columns, and the five figures that lead are close set, so two plants'
       five are on one screen. */
    .head .cell { display: grid; grid-template-columns: 52px minmax(0, 1fr); column-gap: 8px; align-items: center; padding: 8px; }
    .head .hero { width: 52px; height: 52px; aspect-ratio: 1; border-radius: var(--r-card); overflow: hidden; grid-column: 1; grid-row: 1; }
    /* Round 372: a plant with no photograph shows its letter whole: the theme's box for one is 200 px tall. Its words are read out. */
    .head .hero { min-height: 0; }
    .head .hero :global(.ph) { height: 100%; padding: 0; }
    .head .hero :global(.ph .cap) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    .head .nm { grid-column: 2; grid-row: 1; padding: 0; display: flex; align-items: center; }
    /* Round 371: three plants' columns are 148 px, where "Astrophytum" lost its last letter: a smaller head there, and a longer word breaks. */
    .cmp.three .head .cell { grid-template-columns: 36px minmax(0, 1fr); column-gap: 6px; }
    .cmp.three .head .hero { width: 36px; height: 36px; }
    .cmp.three .head .nm { font-size: var(--fs-sm); overflow-wrap: anywhere; }
    .head .cred, .head .fam, .head .drop { display: none; } /* under the table (.cmpfoot) */
    .head .hnote { grid-column: 1 / -1; margin: 0; padding: 0; }
    .cmpfoot { display: block; margin: 10px 0 0; color: var(--ink2); }
    .cmpfoot p { margin: 4px 0; overflow-wrap: anywhere; }
    .cmpfoot .who { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .cmpfoot .who a { white-space: nowrap; flex: none; } /* round 407: "Remove" stood broken over two lines beside a long name */
    .cmpwrap.under { display: flex; flex-direction: column; align-items: stretch; }
    .cmpwrap.under > :global(*) { min-width: 0; }
    .cmpwrap.under > .picker { order: 1; max-width: none; margin-top: 18px; }
    #cmp-months { font-size: var(--fs-sm); }
    .cmpwrap.under > #cmp-months { margin: -8px 0 0; } /* closer under the heading's line, and one line of it with its "Change" (round 407): the five figures still end above the tab bar (r369b 2) */
    .pairrow .rowlab { margin: 8px 0 3px; }
    /* The finger's 44 px stays; its room is the row's own, so five rows are on one screen (Design's reply 6). */
    .row.pairrow { row-gap: 4px; }
    .pairrow .work:not([open]) { height: 22px; margin-bottom: -10px; }
    .pairrow .work:not([open]) summary { margin-block: -11px; }
    .pairrow .cell { padding: 6px 10px; }
    .pairrow .fig b { font-size: var(--fs-lg); }
    .pairrow .fig span { margin-top: 0; line-height: 1.3; }
  }
</style>
