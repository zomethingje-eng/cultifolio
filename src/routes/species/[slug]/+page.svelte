<script lang="ts">
  import { rememberLooked } from '$lib/browse/recent';
  import { alikeOf, chosenOf } from '$climate/kept-spot';
  import { chosenWords, IN_PART, ONE_IN_FORTY, restsOn } from '$lib/ui/ref/sourcing';
  import { imgUrl, imgSrcset, imgHosts, leadImgUrl, phoneImgUrl, LEAD_PHONE_Q80 } from '$core/img';
  import '$lib/ui/lists.css'; // round 305: the list sources' rows' styles (ls-*), filled by round 297
  import { tileLines } from '$lib/browse/row-words';
  import RelRead from '$lib/ui/ref/RelRead.svelte';
  import { leadQ80 } from '$dossier/img-wanted';
  import '$lib/published/published.css'; // round 464: its HTML is the server's, so no script comes with it
  import FromGrowers from '$lib/growers/FromGrowers.svelte';
  import { settingWords, guidesCounted, lostAmong } from '$lib/growers/card';
  import { ownSynonyms, isAutonymName, namesAndParts, partShort, partsShown } from '$core/shown-names';
  import Fold from '$lib/ui/ref/Fold.svelte';
  import YearStrip from '$lib/ui/ref/YearStrip.svelte';
  import { closedLines, indexFacts } from '$lib/ui/ref/closed-lines';
  import { aLabel } from '$core/arch';
  import { growersSites } from '$lib/ui/ref/growers-sites';
  import { myMonthsShift } from '$climate/my-months';
  import { sideUnknown } from '$core/runs';
  import UnitSwitch from '$lib/ui/ref/UnitSwitch.svelte';
  import HabitatLine from '$lib/ui/ref/HabitatLine.svelte';
  import { besideHabitat, coldBeside } from '$core/beside';
  import { roundedSeen, roundedWords } from '$core/rounded-words';
  import { zoneWords } from '$core/alike-words';
  import SetBeside from '$lib/ui/ref/SetBeside.svelte';
  import { sixPropsOf } from '$lib/ui/ref/six-props';
  // Round 311 (the owner's D52): the tiles' line (their sources and span of days read) and the growers' tiles' source line.
  import { sourceLineOf, sourceLineText } from '$lib/ui/ref/source-line';
  import { SPAN_WORDS } from '$climate/small-scale';
  import { airErrorWords, readsAsSea, seaAirWords } from '$climate/chelsa-error';
  import Term from '$lib/ui/ref/Term.svelte';
  import Placeholder from '$lib/ui/Placeholder.svelte';
  import { replaceState, beforeNavigate, afterNavigate } from '$app/navigation';
  import { holdScroll, releaseScroll } from '$lib/ui/ref/hold-scroll';
  import { page } from '$app/state';
  import { motion } from '$lib/ui/focus';
  import { failedBeforeHydration } from '$lib/ui/ref/failed';
  import { leadShape } from '$lib/ui/ref/lead-shape';
  import { afterLead, idleAfterLead, fetchesAtIdle } from '$lib/ui/ref/after-lead';
  import { markUnprinted } from '$lib/ui/ref/print-gaps';
  import { summaryRevision, summaryRoute, summaryWhat } from '$lib/ui/ref/credit-days';
  import { asCultigenWords, cultigenOf } from '$core/cultigen';
  import { habitatLatOf } from '$core/hemisphere';
  import { lowYear } from '$lib/ui/ref/brief';
  import { frostWording, isPartSea, NO_ZONE_SEA } from '$core/extremes';
  import { habitatBrief, firstSentence, briefDescription, titleWords, coldTitle } from '$lib/ui/ref/brief';
  import { HABITAT_ZONE, notDerived, coldSectionDrawn } from '$lib/ui/ref/cold-words';
  import { firstSentences as cutSentences } from '$lib/ui/ref/sentences';
  import { growing, plantSlug } from '$lib/browse/lens';
  import { localDateOf, changedSince } from '$core/dates';
  import { elevationOf } from '$lib/ui/ref/six-answers';
  import { trustHtml } from '$lib/ui/ref/trust-words';
  import { VIEW_KEY, foldsHere, fullView, openedSections, startsOpen } from '$lib/ui/ref/fold-rule';
  import { usdaRead, meanOfLows } from '$dossier/hardiness';
  import { commonOf, speciesTitle, speciesDescription, climateOnlyDescription, noClimateDescription, brandTitle, tileCredit, detailSentence, creditParts, groupLine, OG_ALT, photoAlt } from '$lib/ui/ref/head';
  import { plantHref } from '$lib/db/links';
  import NotChecked from '$lib/ui/NotChecked.svelte';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import { accNo, sowNo } from '$lib/db/types';
  import Photos from '$lib/ui/Photos.svelte';
  import PhotoImg from '$lib/ui/PhotoImg.svelte';
  import { photoLabel } from '$lib/ui/photo-label';
  import Provenance from '$lib/ui/Provenance.svelte';
  import RecordParts from '$lib/ui/ref/RecordParts.svelte';
  import Literature from '$lib/ui/ref/Literature.svelte';
  import FollowButton from '$lib/ui/FollowButton.svelte';
  import CompareButton from '$lib/ui/CompareButton.svelte';
  import ShareCard from '$lib/ui/ShareCard.svelte';
  import { isDatasetDoi, literatureOff } from '$dossier/sources/openalex';
  import { ownSize, photoAt, photoOf, srcsetOf, shownAt, inatLargeSize } from '$dossier/photo-size';
  import { heroOf, spreadByObserver } from '$dossier/dedupe';
  import { showable, photoSourceGaps, markWords, UNMARKED_WORDS, CULTIVATED_WORDS, NONE_WORDS, markCounts, marksLine } from '$lib/ui/ref/photos';
  import { notAnswered, climateDetail, registersNotChecked, namesSource, UPSTREAM_NAME, askedDay, registerRow } from '$lib/ui/ref/upstream';
  import { noGbif, recordsUnchecked, kewKeysSentence, uncheckedSentence, leftWords, unplacedWords, type KeyLeft, type KeyUnplaced } from '$core/no-gbif';
  import { climateReason, outsideCount, outsideOnly, outsideUnused, wideRange, wideRangeSaid } from '$dossier/range-via';
  import { citedNote, rangeNote, olderNames, summaryOlderName, alsoCalledOrder } from '$lib/ui/ref/notes';
  import { wasLine, gbifNameLine, plainWords } from '$lib/ui/ref/was-words';
  import { firstSentences, clip, debrisWords } from '$core/text';
  import { cultivationSheet, CARD_ORDER } from '$core/sheet';
  import { lapseSetAside } from '$core/lapse';
  import { collection } from '$lib/db/open';
  import { PAGE_IN_DEMO } from '$lib/db/demo'; // round 280: the example's plants teach the device nothing
  import { addLeavesExample } from '$lib/ui/grow/example.svelte'; // in the example, an add leads out of it first (round sixty-seven; triage-66 V1)
  import { slugify, genusOf, speciesSlug, canonicalSynonym, parseName } from '$core/names';
  import { unitName } from '$core/region-names';
  import { onMount, tick, untrack } from 'svelte';
  import { units } from '$lib/ui/units.svelte';
  import { site } from '$lib/ui/site.svelte';
  import { readerLat as readerLatOf } from '$lib/ui/ref/reader-lat.svelte';
  import HemiChoice from '$lib/ui/HemiChoice.svelte';
  import { temp, deltaT, rain, tempUnit, rainUnit, cToF, mmToIn, fixed, ruleRain } from '$core/units';
  import { FOG_RAIN_MM } from '$lib/ui/ref/six-answers';
  import { drawNear, drawAll, keepForOffline } from '$lib/map/near';
  import { fewRecords, fewRecordsSentence, tooFewForZone, tooFewWords } from '$core/few-records';
  import { lowNoteOf, lowTail } from '$core/low-note';
  import { isHigh, rainTail } from '$core/rain-note';
  import { coarseSentence } from '$core/coarse';
  import { rangeCaption, UNITS_NOTE } from '$lib/ui/ref/range-words';
  import { srcWords, count } from '$lib/ui/ref/src-words';
  import { readerWords, describedBy } from '$lib/ui/ref/words';
  // Round eighty-seven, stage 2: each agent's section, mounted where the owner's look puts it (the integration).
  import Hardiness from '$lib/ui/ref/Hardiness.svelte';
  import Late from '$lib/ui/ref/Late.svelte';
  import { lensBus } from '$lib/ui/ref/lens-bus.svelte';
  // Round 299: the year section's three parts arrive after the first download (late.ts); their styles stay in this
  // page's stylesheet (scripts/late-css.mjs), so the server's markup is drawn styled before their code is here.
  import 'virtual:late-css';
  import Flowering from '$lib/ui/ref/Flowering.svelte';
  import Elsewhere from '$lib/ui/ref/Elsewhere.svelte';
  import Parents from '$lib/ui/ref/Parents.svelte';
  import RiskLine from '$lib/ui/ref/RiskLine.svelte';
  import CitesLine from '$lib/ui/ref/CitesLine.svelte';
  import ChromosomeLine from '$lib/ui/ref/ChromosomeLine.svelte';
  import NameAgreement from '$lib/ui/ref/NameAgreement.svelte';
  import { notesLine } from '$lib/ui/ref/notes-line';
  let { data } = $props();
  let allPapers = $state(false);
  const u = $derived(units.current);
  const d = $derived(data.d);
  /** Kew's words where it lists the plant only as a cultigen (round eighty-six; review D's D1): the region is never said as native alone. */
  const cultigen = $derived(cultigenOf((d.distribution as { kew?: { area?: string } }).kew?.area));
  /**
   * Round 182 (the review hand-off's 68.17 and 68.25): where Kew's World Checklist gives no native region, the section is
   * "Where it is recorded" and its records are records, not "in-range records" of a range no source states; where Kew's
   * only regions are marked extinct, the top says so in Kew's terms (Encephalartos woodii: "native range not verified").
   */
  const noWild = $derived(!d.distribution.native.length);
  /** Round 436: nor does it grow wild where Kew gives regions for a cultigen, or IUCN gives the plant as extinct in the wild. The regions are listed as ever. */
  const recordedOnly = $derived(noWild || !!cultigen || !!data.wildGone);
  const planted = $derived(!!data.food); // its records are counted as spots, not wild ones
  const asCultigen = $derived(asCultigenWords(cultigen));
  // The three maps (the native range, the close-up of the records, and the close-up in the photograph's place on a page
  // with none), each drawn by the server (round 269; +page.server.ts): in the page's own HTML a mark the hook fills, which
  // Svelte keeps as the server drew it (round eighty-three), and in a move inside the app's data the map itself. The
  // page's script carries no map drawing: about 7.7 kB of its first download (the species page's ceiling).
  const worldMap = $derived(data.worldMark ?? '');
  const regionMap = $derived(data.regionMark ?? '');
  const leadMap = $derived(!d.photos.length && d.distribution.boxes.length ? (data.leadMark ?? null) : null);
  let maprow: HTMLDivElement | undefined = $state();
  // Drawn again for each page the row shows (a move inside the app draws new maps into the same row).
  $effect(() => {
    void worldMap;
    void regionMap;
    if (!maprow) return;
    const undo = drawNear(maprow);
    const unkeep = keepForOffline(maprow);
    return () => { undo(); unkeep(); };
  });
  // The index's own rule, so the page and the catalogue show one name first: the chosen English name, then its alternatives, up to four (round sixty-one; decision 7).
  const common = $derived(data.commonNames); // chosen on the server with the corpus's genera, as the index chooses (round sixty-one; decision 7)
  /** The phone's one line for the names and classification it folds away (round eighty-five; B3): the family and where it is native, else the count of names. */
  const namesMore = $derived.by(() => {
    const where = d.distribution.native.length ? d.distribution.native.slice(0, 1).map((r) => unitName(r.name))[0] + (d.distribution.native.length > 1 ? ` +${d.distribution.native.length - 1}` : '') : null;
    const parts = [d.name.family, where].filter(Boolean);
    if (parts.length) return parts.join(' · ');
    return common.length > 1 ? `${common.length - 1} more name${common.length === 2 ? '' : 's'}` : sheet.arch ? 'Group' : null;
  });
  // A Commons photograph with no thumbnail is not shown: its original would load (round sixty-two; outside review A35).
  const photos = $derived(d.photos.filter(showable));
  /**
   * A page without a GBIF key (round seventy-nine; `$core/no-gbif`): GBIF's records were not asked, so the map's points,
   * the marker, the habitat climate and the species of nearest climate are not checked, and each place says why.
   */
  const gbifless = $derived(noGbif(d));
  // Its records not checked: a page without a GBIF key that read no key Kew's synonymy gives it (round seventy-nine).
  const unchecked = $derived(recordsUnchecked(d));
  // Round 349 (D165): what the notes rule left out, under the records map; nothing where it left nothing out.
  const notesSaid = $derived(unchecked ? '' : notesLine(d.upstream['gbif.occurrences']?.detail));
  // Why, for this page (round eighty): what GBIF's backbone holds of Kew's names for it, where the build wrote it; else the
  // general reason. Said once, under the name (round eighty-two), and referred to after.
  const noSentence = $derived(uncheckedSentence(d));
  /** The plant forms' query: the species, and its GBIF key where it has one (none is filed for a page without). */
  const addQuery = $derived(`species=${encodeURIComponent(d.name.scientific)}${d.ids.gbif != null ? `&key=${d.ids.gbif}` : ''}`);
  /**
   * Round 115 (SPECIES 18 a): which photographs the lead and the strip show: all, those their source marks as observed
   * growing wild, or those it marks as in cultivation. "Wild" is what a source says (iNaturalist marks each photograph;
   * Commons and GBIF carry no mark), so a photograph with no mark is in neither count and stays under All (round thirty,
   * R2-12; rule 3). Round 252: those are counted too, with a pill of their own; the switch shows when two kinds have any.
   */
  let photoKind = $state<'all' | 'wild' | 'cult' | 'none'>('all');
  // Round 252 (the owner, 11 December 2026: Welwitschia mirabilis read 42 and 31 against 93): the photographs whose source
  // marks neither (GBIF's, Commons') are counted and have their own pill, so the groups add up to All (`markCounts`).
  const marks = $derived(markCounts(photos));
  const wildN = $derived(marks.wild), cultN = $derived(marks.cult), noneN = $derived(marks.none);
  const kindsN = $derived([wildN, cultN, noneN].filter((n) => n > 0).length);
  const kindPhotos = $derived(photoKind === 'wild' ? photos.filter((p) => p.captive === false) : photoKind === 'cult' ? photos.filter((p) => p.captive === true) : photoKind === 'none' ? photos.filter((p) => p.captive == null) : photos);
  const hero = $derived(heroOf(photos)); // round 159: the pills are the Photographs section's, and leave the lead as it is
  const heroSrc = $derived(hero ? shownAt(hero) : undefined);
  const heroOwn = $derived(hero ? ownSize(hero) : undefined);
  /** Round 164: the lead's sizes a desktop can take, asked at quality 80 once those copies are made (`LEAD_Q80`). */
  // Round 239: the 500 px candidate too, at quality 80 once the phone's are (the same path the phone's source asks).
  const heroBig = $derived(new Set(hero ? leadQ80(hero, LEAD_PHONE_Q80) : []));
  /** Round 186 (71.9): the lead's drawn width: the whole width on a phone, 320 px on an upright tablet, 460 px from 860 px
   *  (500 until round 221's fix; at a 1× screen the browser still takes the 500 px file, at 2× the 1,024 px one). */
  const HERO_SIZES = '(max-width: 700px) 100vw, (max-width: 859.98px) 320px, 460px';
  const heroCredit = $derived(hero ? creditParts(hero) : { lic: '', who: '', whoAlone: '', named: false, disagree: false });
  // Synonyms as names, not as the backbone's strings: authorship dropped, and a malformed entry ("? glabra Salm-Dyck") left out (round thirty-one, 3).
  // A name another species of the reference is accepted under is not listed among them: it is said apart, with the
  // record's author (round seventy-one; S-F3).
  const wasAuthors = $derived((data.namedElsewhere ?? []).find((x) => x.name.toLowerCase() === (data.was ?? '').toLowerCase())?.authors ?? []);
  const elsewhere = $derived(new Set((data.namedElsewhere ?? []).map((x) => x.name)));
  // Kew's synonyms with GBIF's (round 457): 14,294 pages listed none of the names Kew files under them, though the search led there by them.
  const allOlder = $derived([...new Set([...ownSynonyms(d.name), ...(d.name.kew?.synonyms ?? [])].map(canonicalSynonym).filter((x): x is string => !!x && x.replace(/×\s*/g, '') !== d.name.scientific.replace(/×\s*/g, '')))].filter((x) => !elsewhere.has(x))); // the page's own name, with Kew's sign or without, is no older name (round eighty-one, H)
  // Read from the dossier's structured fields when it has them, else from the sentences it was built with (round seventy-two; triage F13, A2).
  const older = $derived(olderNames(allOlder, d.name as never));
  const cited = $derived(citedNote(d.name as never, d.upstream));
  /** A hybrid of the list (round eighty-one, H): Kew's parents for it, and whether its links are Kew's entry's. */
  const hybrid = $derived(data.hybrid);
  // Its English names from Wikidata, with the item and the day, or why they were not checked (round eighty).
  const wdNames = $derived(namesSource(d as never, common)); // the names shown, so a line over none says so (round eighty-one, D4)
  const viaNote = $derived(rangeNote(d.distribution as never, d.name));
  const viaKind = $derived((d.distribution as { via?: { kind?: string } }).via?.kind ?? null);
  /** The `?was=` line's words, by whose record holds the name (round eighty-five; `was-words.ts`). */
  const wasParts = $derived(data.was ? wasLine({ was: data.was, heading: d.name.scientific, gbifName: d.name.gbif?.scientific ?? null, viaKind, gbifSynonyms: d.name.synonyms.map(canonicalSynonym).filter((x): x is string => !!x), kewSynonyms: d.name.kew?.synonyms ?? null, variety: !!data.wasVariety, ofOlder: !!data.wasOfOlder, below: !!data.wasBelow, gbifless, kewElsewhere: d.name.kew?.elsewhere ?? null, kewAcceptedElsewhere: d.name.kew?.acceptedElsewhere ?? null, kewHolder: data.wasKew?.holder ?? null, kewHolderUnchecked: !!data.wasKew?.unchecked, parts: d.infra }) : []);
  /** GBIF's own name, on a page Kew's name heads: said as GBIF's accepted name, not listed as a GBIF synonym (W1). */
  const gbifOwn = $derived(gbifNameLine(d.name.scientific, d.name.gbif, viaKind));
  // GBIF's accepted name for the key, on a page Kew's name heads, is said on its own line, not among GBIF's synonyms (W1).
  // Kew's synonyms first, and no slip of the accepted name among the two shown first (round 176; finding 67.10: `alsoCalledOrder`).
  // Round 381: none of them a part of the species, by Kew's hierarchy; its parts are said on their own line (`namesAndParts`).
  const ownParts = $derived(namesAndParts(gbifOwn && d.name.gbif ? older.older.filter((x) => plainWords(x) !== plainWords(d.name.gbif!.scientific)) : older.older, d.name.scientific, d.infra));
  const synonyms = $derived(alsoCalledOrder(ownParts.names, d.name.scientific, d.name.kew?.synonyms ?? []));
  const includes = $derived(partsShown(d.infra, d.name.scientific));
  /*
   * The head says what only this page has: with a climate, the title names it and the description is the page's own
   * figures with their sources; without one, the name alone and a line naming only what the page holds. Never the
   * uncredited Wikipedia lead (which a search engine already has from Wikipedia), and never "the cultivation it
   * suggests", which the sheet does not give (round sixty; self-review 14, the round forty-two review A5, product 6).
   */
  const climateOk = $derived(d.climate.status === 'ok');
  /**
   * Round eighty-seven, stage 2 (the integration): which of the habitat's derived sections the page shows, for the section
   * row. The hardiness while the page shows its daily extremes (as the section itself decides), the climate class with a
   * habitat climate of twelve months, At home where its rows can be worked out.
   */
  const extremesShown = $derived(d.climate.status === 'ok' && !!d.climate.extremes);
  /** Round 178 (finding 69.6): why a page with a habitat climate has no zone, in its own reason; null where it has its nights. */
  const zoneWhy = $derived(d.climate.status === 'ok' ? notDerived(d.climate as never, u) : null);
  /** Round 315: "How cold it gets" is drawn by the rule its load tells the lists (`coldSectionDrawn`), never by a second one. */
  const coldDrawn = $derived(coldSectionDrawn(d.climate));
  // Round 178 (finding 69.16): the quoted summary may speak of threat; a fixed line points to the record's sourced lines, judging neither.
  /** Round 276 (UX-4's 111): the page's Red List assessment, where the build's read took one (`$lib/server/redlist`). */
  const redListTaken = $derived(data.redList?.kind === 'taken' ? data.redList : null);
  const conserveSaid = $derived.by(() => {
    const xs = [...(redListTaken ? ["the IUCN Red List's assessment"] : []), ...(d.risk?.status === 'ok' ? (d.risk.assessed && !redListTaken ? ["the IUCN Red List's assessment", "Kew's prediction"] : ["Kew's prediction"]) : []), ...(d.cites && ['ok', 'none', 'undecided'].includes(d.cites.status) ? ['CITES'] : [])];
    return xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : (xs[0] ?? '');
  });
  const koppenShown = $derived(d.climate.status === 'ok' && d.climate.months.length === 12);
  /**
   * The IUCN Red List's and Species+'s ids for the risk and CITES lines (Wikidata P627 and P2040), from the page's own
   * Wikidata item as the links agent's fill read it (`elsewhere.wikidata`): only an item read for this page's item now, and
   * answered. Without them the lines link neither.
   */
  const wdValue = (p: string) => { const w = d.elsewhere?.wikidata; return w && !w.unanswered && w.item === d.ids.wikidata ? (w.ids.find((x) => x.p === p)?.v ?? null) : null; };
  /** A climate read from few records (round eighty-two; `$core/few-records`): marked on the figures and in the climate section, nothing removed. */
  const few = $derived(fewRecords(d.climate as { status: string; records?: number; cells?: number }));
  /** Round 395 (the owner's D229): the records, where they are too few for a zone and the page would else have shown one. */
  const fewN = $derived(extremesShown && d.climate.status === 'ok' ? tooFewForZone(d.climate.records) : null);
  /** A climate from records placed only to within 30 km (round 108; `$core/coarse`): marked on the strip, said in the Climate section. */
  const coarse = $derived(d.climate.status === 'ok' ? (d.climate.coarse ?? null) : null);
  // Round 269 (UX-5 4.1, points 1 and 4; amendments 5 to 7): the identity line under the names and the trust line under the
  // six, from the page's own record (src/lib/ui/ref/identity-words.ts, trust-words.ts), every word escaped there.
  // Kew's own words for where the plant grows (WCVP's geographic_area; round eighty-six, review D2), where a build gave them.
  const kewArea = $derived((d.distribution.kew as { area?: string } | undefined)?.area);
  const identity = $derived(data.range?.identity); // drawn by the page's server since round 405 (`rangeSaid`)
  const trust = $derived(d.climate.status === 'ok' ? trustHtml({
    records: d.climate.records,
    cells: d.climate.cells,
    wild: !!d.distribution.native.length && d.occurrences.rangeTested !== false && !cultigen && !data.food,
    few: !!few,
    coarse
  }) : null);
  // Round eighty-six (the plan's B16): a range Kew gives only as a level-2 region or a continent ("Mexico"), said as Kew's.
  const wide = $derived(wideRange(d.distribution as Parameters<typeof wideRange>[0]));
  // Round 178 (finding 69.2 c): a hybrid's records inside Kew's range may be planted; the page says so where it reads a climate.
  const hybridPlanted = $derived(/×/.test(d.name.scientific) && d.climate.status === 'ok' && !cultigen);
  /** Round 160: "Where it is from", for a page with no habitat climate: the native places, then Kew's words quoted. */
  const fromLine = $derived.by(() => {
    if (!d.distribution.native.length) return null;
    const lf = d.distribution.kew?.lifeform?.trim(), cl = d.distribution.kew?.climate?.trim();
    const parts: string[] = [];
    if (kewArea) parts.push(`“${kewArea}”`);
    if (lf) parts.push(`a “${lf}”${cl ? ` of “${cl}”` : ''}`);
    else if (cl) parts.push(`of “${cl}”`);
    const file = (d.name as { kew?: { file?: string } }).kew?.file;
    return { places: data.range?.places + asCultigen, kew: parts.join(', '), src: file ? `Kew, World Checklist of Vascular Plants, file of ${file}` : d.distribution.source };
  });
  /** Round 414: weather stations show this habitat's rain far too high (`$climate/rain-gauges`). */
  const rainHigh = $derived(isHigh(d.climate as { gauges?: string }));
  const headIn = $derived({ name: d.name, common: common[0] ?? null, climate: d.climate.status === 'ok' ? { status: 'ok', months: d.climate.months, records: d.climate.records, extremes: d.climate.extremes ?? null, annualRain: d.climate.annualRain ?? null, gauges: d.climate.gauges ?? null } : { status: unchecked ? 'unchecked' : d.climate.status }, native: d.distribution.native.length, photos: photos.length, summary: !!d.summary, kew: (d.distribution.kew as { lifeform?: string | null; climate?: string | null; area?: string | null } | undefined) ?? null, nativeNames: data.range?.places ? [data.range.places] : [], synonyms, records: d.distribution.native.length && d.occurrences?.rangeTested !== false ? d.occurrences.nOpenInRange + d.occurrences.nRestrictedInRange : undefined, cultigen: recordedOnly || planted }); // "in its range" only where a native range was tested (rule 3)
  // Round 114 (SPECIES 18 d): "Habitat in brief", and the title and description from the same figures.
  const headCommon = $derived(commonOf(headIn));
  const briefIn = $derived({ name: d.name.scientific, months: d.climate.status === 'ok' ? d.climate.months : null, annualRain: d.climate.status === 'ok' ? (d.climate.annualRain ?? null) : null, gauges: rainHigh ? 'high' : null, extremes: extremesShown && d.climate.status === 'ok' ? (d.climate.extremes ?? null) : null, hardiness: extremesShown ? (d.hardiness ?? null) : null, kewClimate: (d.distribution as { kew?: { climate?: string } }).kew?.climate ?? null, native: data.range?.brief, src: d.climate.status === 'ok' ? d.climate.src : null, spot: d.climate.status === 'ok' ? (d.climate.place ?? null) : null, landFraction: extremesShown && d.climate.status === 'ok' ? (d.climate.landFraction ?? null) : null, few, coarse, noZone: !!zoneWhy, tooFew: fewN, planted: !!data.food });
  // Round 115 (SPECIES 18 b): "What it is" in the header, and the chips.
  let whatOpen = $state(false);
  let namesOpen = $state(false);
  /**
   * Round 186 (the review hand-off's 71.13): a list of regions longer than ten shows ten and "N more"; Poa annua's 154
   * introduced regions were one block 686 px tall. The rest is in the HTML, shown without scripts and on paper.
   */
  const FOLD_AT = 10;
  let listsOpen = $state<Record<string, boolean>>({});
  let revOpen = $state(false);
  const zoneChip = $derived.by(() => {
    // Round 395 (the owner's D229): too few records for a zone, said in the zone's own place.
    if (fewN) return { label: null, value: tooFewWords(fewN, !!data.food), href: '#hardiness', words: undefined };
    // Round 376 (the reviewer's reply 92): no zone from a weather cell part sea, said under the name and why on its tap.
    if (extremesShown && d.climate.status === 'ok' && isPartSea(d.climate.landFraction)) return { label: HABITAT_ZONE, value: 'not given', href: '#hardiness', words: NO_ZONE_SEA };
    if (!extremesShown || !d.hardiness?.usda) return null;
    const c = d.climate.status === 'ok' ? d.climate : null, zone = usdaRead(d.hardiness.usda, c?.extremes?.lows).zone;
    // Round 374 (Design's reply 11): one zone, the shown place's; whose it is and the run of the typical places' on its tap and for a screen reader.
    return { label: HABITAT_ZONE, value: zone, href: '#hardiness', words: c?.extremes?.lows ? zoneWords(c.alike, zone, u, meanOfLows(c.extremes.lows)) : undefined };
  });
  const chipList = $derived.by(() => {
    const out: Array<{ k: string; label: string; value: string; href: string; term?: 'koppen' | 'cites' }> = [];
    if (koppenShown && d.koppen?.cls) out.push({ k: 'kop', label: 'Köppen', value: d.koppen.cls, href: '#climate-class', term: 'koppen' });
    // Round 178 (the review hand-off's 69): "Habitat zone 8a", a statement about a place; the RHS band, one night of a coarse
    // model, stays in "How cold it gets" with its year; a page with a climate and no zone says "not derived" and why.
    // Round 358: the zone stands on the identity line (`zoneChip`).
    if (!zoneChip && zoneWhy) out.push({ k: 'usda-none', label: 'USDA zone:', value: 'not derived', href: '#zone-why' });
    if (d.cites?.status === 'ok' && d.cites.appendix) out.push({ k: 'cites', label: 'CITES', value: `Appendix ${d.cites.appendix}`, href: '#conservation', term: 'cites' });
    // Round 276 (UX-4's 111): the Red List's mark beside CITES's, drawn as it is, for every category; linked to the record's line.
    if (redListTaken) out.push({ k: 'redlist', label: 'Red List', value: redListTaken.mark, href: '#risk-iucn' });
    // Round 156: the records are said on the line under the six answers, no longer as a chip.
    return out;
  });
  const brief = $derived(d.climate.status === 'ok' ? habitatBrief(briefIn, u) : null);
  /** Round 265 (item 3): the brief's first sentence and the rest, for a phone's "more". */
  const briefParts = $derived(brief ? firstSentence(brief.runs) : null);
  const title = $derived.by(() => { const w = d.climate.status === 'ok' ? titleWords({ hardiness: extremesShown && !!(d.hardiness?.usda || d.hardiness?.rhs), extremes: extremesShown }) : null; return w ? coldTitle(d.name.scientific, headCommon, w) : speciesTitle(headIn); });
  // Round 188 (the review hand-off's 73.3 and 73.7): every description says its sources: the cold and rain with NASA POWER and
  // CHELSA, Kew's own words with WCVP, the records with GBIF; a page with a climate and no cold nights its rain and months.
  const desc = $derived((d.climate.status === 'ok' ? (briefIn.extremes ? briefDescription(briefIn, u) : climateOnlyDescription(headIn, u)) : noClimateDescription(headIn)) ?? speciesDescription(headIn, u));
  /** The photograph's own words for a screen reader: the species and the credit (round sixty; a11y 12). */
  const heroAlt = $derived(hero ? `${d.name.scientific}${hero.place ? `, ${hero.place}` : ''}; ${photoAlt(hero)}` : '');
  /**
   * Round 188 (the review hand-off's 73.9): the structured data says what the page says, linked: the Taxon with its genus and
   * family as parents, its older names, every identifier the page holds (GBIF's key and Kew's IPNI number), the registers it
   * links as sameAs, the lead photograph's served file, and the meta description (its sources named); a BreadcrumbList for
   * the trail. Nothing is in it that the page does not show.
   */
  /** The preview's image (73.1, 73.5): the lead's large size at quality 80, the file the page shows above 640 px, not the original. */
  const shareImg = $derived(hero ? leadImgUrl(photoOf(hero, 'large')) : null);
  const shareSize = $derived(hero ? inatLargeSize(hero) : null);
  const jsonld = $derived.by(() => {
    const url = `https://cultifolio.com/species/${d.slug}`;
    const fam = d.name.family ? { '@type': 'Taxon', name: d.name.family, taxonRank: 'family', url: `https://cultifolio.com/family/${slugify(d.name.family)}` } : undefined;
    const gen = genusName && genusName !== d.name.scientific ? { '@type': 'Taxon', name: genusName, taxonRank: 'genus', ...(genusPage ? { url: `https://cultifolio.com/genus/${genusSlug}` } : {}), parentTaxon: fam } : undefined;
    const ids = [...(d.ids.gbif != null ? [{ '@type': 'PropertyValue', propertyID: 'GBIF', value: String(d.ids.gbif) }] : []), ...(d.ids.ipni ? [{ '@type': 'PropertyValue', propertyID: 'IPNI', value: d.ids.ipni }] : [])];
    const same = (['gbif', 'powo', 'ipni', 'wfo', 'wikidata'] as const).map((k) => (d.links as Record<string, string | undefined>)[k]).filter((x): x is string => !!x && /^https:\/\//.test(x));
    const alt = [...common, ...synonyms];
    const trail = [...(fam ? [{ name: d.name.family!, item: fam.url }] : []), ...(gen ? [{ name: genusName, item: gen.url }] : []), { name: d.name.scientific, item: url }];
    return JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Taxon',
          '@id': `${url}#taxon`,
          name: d.name.scientific,
          alternateName: alt.length ? alt : undefined,
          taxonRank: d.name.rank?.toLowerCase(),
          parentTaxon: gen ?? fam,
          identifier: ids.length ? ids : undefined,
          sameAs: same.length ? same : undefined,
          url,
          image: shareImg ?? undefined,
          description: desc
        },
        { '@type': 'BreadcrumbList', itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: t.item })) }
      ]
    });
  });
  // A range of more than a few regions stacks a dozen lines deep in one narrow cell of the fact grid beside a blank row; the cell, and the marker's beside it, take the whole row instead.
  // Every region the cell lists counts, the introduced and the reported with the native (round seventy-five): okra's three
  // native regions and some eighty introduced ran as one long narrow column beside the marker, the rest of the row empty.
  const longList = (n: number) => n > 4;
  const longRange = $derived(longList(d.distribution.native.length + d.distribution.introduced.length + (d.distribution.native.length ? 0 : (d.distribution.reported?.length ?? 0))));
  // The glossary's plain words in what the reader sees: "species page", not "dossier"; "across the range", not "envelope" (round fifty-eight; the accessibility review).
  /** Round 426: the records outside the range, or, on a page built before their count was kept, the spots they stand at. */
  const outside = $derived(outsideCount(d.occurrences));
  const evidence = $derived.by(() => {
    const o = d.occurrences;
    const up = d.upstream['gbif.occurrences']?.status;
    // Not asked, and why, before anything is read from the empty counts (round seventy-nine).
    if (unchecked) return { tone: 'warn', text: "No records, no map marker and no climate across the range: see the note at the top. The range is Kew's." }; // the reason once, under the name (round eighty-two; "not checked" said there alone, round eighty-four, A10)
    // A refusal said as one, a failure as "did not answer" (round sixty-two; the grower review's 2, rule 2).
    if (up === 'refused' || up === 'error') return { tone: 'warn', text: `The occurrence source ${notAnswered(up)} when this species page was built. Nothing here is derived from records, and this is not a statement that none exist.` };
    // A refused range is said before anything is read as an absence of one (round seventeen, 5).
    const rangeUp = d.upstream['wcvp.distribution']?.status;
    if (o.rangeTested === false && (rangeUp === 'refused' || rangeUp === 'error')) {
      // The range source did not answer: no marker and no envelope are made, and the records were tested against nothing (round eighteen, 9).
      const all = o.nOpenInRange + o.nRestrictedInRange;
      return { tone: 'warn', text: `The range source ${notAnswered(rangeUp)} when this species page was built, so none of the ${all} georeferenced record${all === 1 ? '' : 's'} was tested against a native range, and no map marker or climate across the range is derived without one. ${o.nOpenInRange ? `The map shows the ${o.nOpenInRange} openly licensed one${o.nOpenInRange === 1 ? '' : 's'}, garden and roadside records included.` : 'None carries a licence permitting republication, so the map shows no points.'} This is not a statement that they are in range.` };
    }
    if (d.distribution.verified === false || (!d.distribution.native.length && d.distribution.reported?.length)) {
      const all = o.nOpenInRange + o.nRestrictedInRange;
      return { tone: 'warn', text: `No verified native range for this name: WCVP has no entry with native status, and a checklist that only reports presence cannot tell a wild record from a garden one. The map shows ${o.nOpenInRange} openly licensed record${o.nOpenInRange === 1 ? '' : 's'}${all > o.nOpenInRange ? ` of ${all}` : ''} untested against any range; no map marker or climate is derived from them, and no sheet is built from them.` };
    }
    // Every record outside the range: said, with the count, since a range and records that disagree are the page's to say
    // (round seventy-one; S-F4: Ixora coccinea's 1,749 records and Ceropegia penduliflora's 49 read "none in range").
    if (!o.nOpenInRange && !o.nRestrictedInRange) return outsideOnly(o);
    const all = o.nOpenInRange + o.nRestrictedInRange;
    const where = o.rangeTested === false ? `not tested against the range (${wide ? wideRangeSaid(wide) : 'stated at country level only'})` : 'inside the native range';
    if (o.rangeTested === false) return { tone: 'muted', text: `${all} georeferenced record${all === 1 ? '' : 's'}, ${where}; no map marker or climate across the range is derived without a range to test them against. ${o.nOpenInRange ? `The map shows the ${o.nOpenInRange} openly licensed one${o.nOpenInRange === 1 ? '' : 's'}.` : 'None carries a licence permitting republication, so the map shows no points.'}` };
    // The marker rests on every in-range record; the envelope only on those placed well enough (within 10 km) to read a
    // grid cell at, and among those only on the ones in the land cells it reads (`climate.records`, since round
    // thirty-three); the ones placed well enough are the rest after the vague ones (round thirty-five, R1-7).
    const climRecs = d.climate.status === 'ok' ? d.climate.records : all;
    const placed = all - (o.nVague ?? 0);
    let t = climateOk && climRecs < all
      ? `The map marker rests on all ${count(all)} spots with a georeferenced record ${where}, each counted once; the climate across the range on the ${count(climRecs)} of them${climRecs < placed ? ` in the land cells it reads, of ${count(placed)}` : ''} placed ${coarse ? 'only ' : ''}to within ${coarse?.km ?? 10}\u00a0km`
      : `The map marker${climateOk ? ' and the climate across the range' : ''} rest${climateOk ? '' : 's'} on ${all === 1 ? 'the one spot' : `all ${count(all)} spots`} with a georeferenced record ${where}${all === 1 ? '' : ', each counted once'}`; // not "all 1 georeferenced record" (round eighty; the desktop review's 13); round 426: spots, since records at one are kept as one
    if (!o.nOpenInRange) t += `; none carries a licence permitting republication, so the map shows no points.`;
    else if (o.nRestrictedInRange) t += `; the map shows only the ${count(o.nOpenInRange)} openly licensed` + (o.restrictedShiftKm != null && o.restrictedShiftKm >= 1 ? `, which alone would put the marker ${o.restrictedShiftKm}\u00a0km away` : o.restrictedShiftKm != null ? ', which alone would put the marker in the same place' : '') + '.';
    else t += all === 1 ? ', openly licensed and shown on the map.' : ', all openly licensed and shown on the map.';
    // In one sentence, the range "stated" as the empty case (`outsideOnly`) says it (round eighty-six; the plan's A13: `outsideUnused`).
    if (outside.n) t += ` ${outsideUnused(outside.n, outside.of)}`; // no rule says why a record lies outside (round fifty-nine)
    // A count, not advice: "treat as indicative" told the reader what to do (round sixty; words 2).
    if (o.thin) t += ` Under a dozen spots behind the map${climateOk ? ' and the climate' : ''}.`;
    else if (climateOk && climRecs < 12) t += ` Under a dozen spots behind the climate.`;
    if (!climateOk) t += d.climate.status === 'pending' ? ' No climate across the range yet: the habitat climate is pending.' : d.climate.status === 'refused' ? ` No climate across the range: ${climDetail ? detailSentence(climDetail, '').replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase()) : 'the climate source did not answer'}.` : ' No climate across the range is derived for this species.';
    return { tone: 'ok', text: t };
  });
  // The collection lives in the browser; the page renders on the server. This island lights up after load.
  onMount(() => {
    site.load();
    collection.load();
  });
  $effect(() => rememberLooked({ name: d.name.scientific, ...(common[0] ? { common: common[0] } : {}), slug: d.slug })); // round 452: on this device alone
  /**
   * Paper opens the cultivation sheets and the table of figures (round eighty-four; W10, A11): closed, the four sheets a
   * grower prints for the greenhouse printed as four titles and half a blank page. Opened for the print and closed again
   * after it, so the screen is as it was; the print sheet (`::details-content`, below) opens them where the browser can
   * without a script.
   */
  onMount(() => {
    let opened: HTMLDetailsElement[] = [];
    let unmark = () => {};
    const before = () => {
      // Round 265: the phone's closed sections too, marked so their opening is not kept as the reader's choice.
      opened = [...document.querySelectorAll<HTMLDetailsElement>('article.species details.acc:not([open]), article.species details.byrule:not([open]), article.species details.figures:not([open]), article.species details.sfold:not([open])')];
      for (const x of opened) {
        if (x.classList.contains('sfold')) x.dataset.printing = '1';
        x.open = true;
      }
      // A map not drawn and a photograph not loaded on this device are left out of the print, with a line saying so and
      // where they are (round 208; the review hand-off's 78.6): a print waits for neither, and printed sea and empty
      // frames. Read once the folds are open.
      unmark();
      const art = document.querySelector<HTMLElement>('article.species');
      unmark = art ? markUnprinted(art, `${location.origin}${location.pathname}`) : () => {};
      // The gallery's photographs load when scrolled near, and a sheet printed from the top printed the first alone (round
      // eighty-five; outside review A's 16e): each is asked for now, and stays asked for.
      for (const im of document.querySelectorAll<HTMLImageElement>('article.species img[loading="lazy"]')) im.loading = 'eager';
    };
    const after = () => {
      for (const x of opened) x.open = false;
      // The toggles fire after this; the mark stays until they have.
      const marked = opened.filter((x) => x.dataset.printing);
      setTimeout(() => { for (const x of marked) delete x.dataset.printing; }, 500);
      opened = [];
      unmark();
      unmark = () => {};
    };
    addEventListener('beforeprint', before);
    addEventListener('afterprint', after);
    return () => {
      removeEventListener('beforeprint', before);
      removeEventListener('afterprint', after);
    };
  });
  // The section row names where the reader is: the last section heading that has passed under the sticky row.
  /** The dossier's works without GBIF occurrence downloads: datasets that name the species, not papers about it (the builder drops them at source now; the corpus on disk is filtered here until it is refilled). */
  /** Papers not yet asked for this reference (round seventy-eight): no Papers section or tab while nothing is asked (round eighty-two; the independent review's 23); the record of sources says it. */
  const litOff = $derived(literatureOff(d.upstream['openalex']));
  /** Round 133: papers read by the title rule (they carry their counts by decade); a page's older papers keep their own block. */
  const litNew = $derived(!!d.literatureCounts);
  const papers = $derived(d.literature.filter((p) => !isDatasetDoi(p.doi) && !/^Occurrence Download$/i.test(p.title)));
  let active = $state('');
  let tapped: { id: string; at: number } | null = null;
  /** The section the page was last sent to, by its address or a tab (round 407): marked while its heading stands in the window's upper third. */
  let landed = '';
  /** On a phone a section with nothing in it is one quiet line in its place: the line is where its chip and its address lead (round 455). */
  const QUIET: Record<string, string> = { 's-growers': 'growers-quiet', 's-cultivation': 'cultivation-quiet' };
  const sectionOf = (id: string) => Object.keys(QUIET).find((k) => QUIET[k] === id) ?? id;
  function placeOf(id: string): HTMLElement | null {
    const h = document.getElementById(id), q = QUIET[id] ? document.getElementById(QUIET[id]) : null;
    return q?.getClientRects().length && !h?.getClientRects().length ? q : h;
  }
  /** An address of a section shown as its quiet line: the browser found it not drawn, and stayed where it was. */
  function landQuiet() {
    const id = location.hash.slice(1), h = QUIET[id] ? placeOf(id) : null;
    if (!h || h.id === id) return;
    landed = h.id;
    h.scrollIntoView({ block: 'start' });
  }
  afterNavigate((nav) => { if (nav.type !== 'popstate' && !(nav.type === 'enter' && scrollY > 0)) landQuiet(); });
  /** A section tab: the heading scrolled to, the tab marked at once, and the address replaced rather than pushed, so six taps are not six Backs (round sixty; visitor 9, 19). */
  function goTab(e: MouseEvent, id: string) {
    const h = placeOf(id);
    if (!h || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    landed = h.id;
    active = sectionOf(id); // the quiet line stands for the section (round 422)
    tapped = { id: active, at: Date.now() };
    // By a key at once: keepFocusClear moved the focused heading into view a frame later, and the slow scroll ended there, low on the screen (round 455).
    h.scrollIntoView({ behavior: document.activeElement?.matches(':focus-visible') ? 'auto' : motion(), block: 'start' });
    replaceState(`#${id}`, page.state);
    // Round 219 (the review hand-off's 84.3): the keyboard's place and the screen reader's move to the section too. The
    // default is prevented (the address is replaced, not pushed), so the browser never moved its starting point, and the
    // next Tab went to the next link in this row. The section's heading takes focus without a second scroll.
    const head = h.matches('h1, h2, h3') ? h : (h.querySelector<HTMLElement>('h2, h3') ?? h);
    if (!head.hasAttribute('tabindex')) head.setAttribute('tabindex', '-1');
    head.focus({ preventScroll: true });
  }
  onMount(() => {
    // The stage-2 sections are each a <section> with its id, its heading inside it (round eighty-seven, stage 2).
    // Read again at each scroll (round 241, the owner's note of 8 December 2026): a section drawn after the page started,
    // From growers among them, was never in a list read once here, so the tab before it stayed marked through it.
    const headsNow = () => [...document.querySelectorAll<HTMLElement>('h2.sec[id], #hard-t, #growers-quiet, #cultivation-quiet, section#hardiness, section#at-home')].filter((h) => ['s-summary', 'at-home', 's-cultivation', 'hard-t', 'hardiness', 's-climate', 's-habitat', 's-ground', 's-photos', 's-photos-open', 's-research', 's-related', 's-growers', 's-published', 'growers-quiet', 'cultivation-quiet', 's-registers', 's-facts'].includes(h.id));
    const first = headsNow();
    if (!first.length) return;
    landed = location.hash.slice(1);
    // The line a heading counts as passed at: where a tab's jump puts it, the page's scroll padding (the top bar) and the
    // headings' scroll margin (this row), and a little more. At 110 px, a heading a tab or a #s-climate address put at
    // 176 to 181 px was not counted, and the tab before it stayed marked (round eighty-two; the independent review's 19).
    // Round 358: read at each pass, not once as the page starts, when the bar's and the row's heights are not yet measured:
    // an address that opened at The year left How cold marked.
    // theme.css's scroll padding, from the bar's own height: the padding is put to 0 while the search box is being typed in (round 455).
    const lineNow = () => (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 49) + 12 + (parseFloat(getComputedStyle(first[0]).scrollMarginTop) || 110) + 8;
    const onScroll = () => {
      const prev = active;
      // Round 395: as they stand on the page, not in the markup. On a wide page The year is drawn above How cold it gets
      // and stands after it in the markup, so the index marked The year all through How cold.
      const heads = headsNow().map((h) => ({ h, r: h.getBoundingClientRect() })).filter((x) => x.r.height > 0).sort((a, b) => a.r.top - b.r.top);
      const line = lineNow();
      let cur = '';
      // A heading that is not rendered measures 0,0 and must not count as passed; How cold's own heading stands over its section.
      // Round 405: on a wide page a section whose heading has left the window gives way to the next once that one starts in
      // the upper third: the index marked the one above it.
      // Round 407: the bar can be taller as the page lands than after (its type still to come), and the heading then stood
      // under the line for good: the section above was marked from the next scroll on.
      heads.forEach(({ h, r }, i) => { if (r.top <= line || (h.id === landed && r.top < innerHeight / 3) || (i && innerWidth >= 900 && heads[i - 1].r.top < 0 && r.top < innerHeight / 3)) cur = h.id === 'hard-t' ? 'hardiness' : sectionOf(h.id); }); // round 422: the quiet line stands for From growers
      // At the foot of the page the last sections' headings can never reach the line: the last one is marked there, and a
      // tab just tapped stays marked while its scroll settles (round sixty; visitor 9).
      if (heads.length && innerHeight + scrollY >= document.documentElement.scrollHeight - 2) cur = sectionOf(heads[heads.length - 1].h.id);
      if (tapped && Date.now() - tapped.at < 1200) cur = tapped.id;
      active = cur;
      if (cur === prev) return;
      // Keep the marked tab within the strip by scrolling the strip itself, never the page: scrollIntoView on a tab whose
      // strip is below the fold scrolled the page down to it on arrival, so a species page opened part-way down.
      // Round 241 (the owner's note of 8 December 2026, on a phone: the marked tab sat cut off at the strip's edge): the tab
      // is found by the section it names. It was found as `a.on`, read here before Svelte had moved the mark, so the strip
      // kept the tab before in view and the one just marked half out of it. It is now centred in the strip, so the tabs on
      // either side show too.
      const nav = document.querySelector<HTMLElement>('nav.tabs');
      const on = cur ? nav?.querySelector<HTMLElement>(`a[href="#${cur === 's-photos-open' ? 's-photos' : cur}"]`) : null;
      if (nav && on) {
        const a = on.getBoundingClientRect(), n = nav.getBoundingClientRect();
        nav.scrollLeft += a.left + a.width / 2 - (n.left + n.width / 2);
      } else if (nav && !cur) nav.scrollLeft = 0; // round 186 (71.13): back at the top with no section passed, the strip at its start
    };
    onScroll();
    const settled = requestAnimationFrame(onScroll);
    addEventListener('scroll', onScroll, { passive: true });
    // Round 432: and when the page has grown. A page come Back to was marked before its year panel was drawn, the section then
    // on the screen being one further down, and stayed so until the next scroll.
    const grown = new ResizeObserver(() => requestAnimationFrame(onScroll));
    grown.observe(document.body);
    return () => { cancelAnimationFrame(settled); grown.disconnect(); removeEventListener('scroll', onScroll); };
  });
  // Yours: by the name's slug, or by the reference key, so a suffixed homonym's page lists its own plants (round eighteen, 6).
  /**
   * The other GBIF keys this page's records come from (round seventy-three; K's `occurrences.keys`, optional in the schema):
   * each key, GBIF's name for it, how Kew's file holds it as this plant, the records it added, where they came from, and,
   * for a page merged into this one, its old address. None on a dossier built before.
   */
  type OtherKey = { key: number; name: string; kew: string; n: number; from: 'download' | 'api'; slug?: string; left?: KeyLeft; unplaced?: KeyUnplaced; hand?: boolean };
  const otherKeys = $derived(((d.occurrences as { keys?: OtherKey[] }).keys ?? []) as OtherKey[]);
  /** Round 192 (67.8): a key the hand list gives this page, matched by hand; said where the records show (rule 3). */
  const handKeys = $derived(otherKeys.filter((k) => k.hand));
  const otherKeySet = $derived(new Set(otherKeys.map((k) => k.key)));
  const otherSlugs = $derived(new Set(otherKeys.map((k) => k.slug).filter((s): s is string => !!s)));
  // Yours: by the name's slug, or by the reference key, so a suffixed homonym's page lists its own plants (round eighteen, 6);
  // and by any other key the page reads, or a merged page's old address, so a plant recorded under the old name is listed (round seventy-three).
  const joined = $derived(collection.ready ? collection.accessions.filter((a) => { const s = speciesSlug(a.taxonName); return s === d.slug || otherSlugs.has(s) || (a.taxonKey != null && (a.taxonKey === d.ids.gbif || otherKeySet.has(a.taxonKey))); }) : []);
  /** Notes and follow kept under a merged page's old address: shown here, under the old name (round seventy-three). */
  const oldTaxa = $derived(collection.ready ? otherKeys.filter((k) => k.slug).map((k) => ({ k, t: collection.taxon(k.slug!) })).filter((x) => x.t && (x.t.myNotes || x.t.followed)) : []);
  const fromWords = (f: OtherKey['from']) => (f === 'download' ? "GBIF's download" : "GBIF's search API on the day of the build");
  // A "cf." or "aff." plant is compared with this species, not one of it: listed apart, never among yours, and its
  // photographs are not this species' (round sixty-two; outside review A21).
  const isCompared = (a: { taxonName: string }) => { const q = parseName(a.taxonName).qualifier; return q === 'cf.' || q === 'aff.'; };
  const mine = $derived(joined.filter((a) => !isCompared(a)));
  /** Round 280 (the layout-shift audit, 10): the species this device grows, as this page last found them, a space between
   * each (`cultifolio.grows`); app.html reads it before the first paint and sets html[data-grows-this], so the "You grow"
   * chip's line is held on a phone, where it wraps under the trail. At most 500 kept; learned on each visit. */
  $effect(() => {
    if (!collection.ready || PAGE_IN_DEMO) return;
    const grows = mine.length > 0, slug = d.slug;
    try {
      const was = (localStorage.getItem('cultifolio.grows') ?? '').split(' ').filter(Boolean);
      const now = was.filter((x) => x !== slug);
      if (grows) now.unshift(slug);
      const next = now.slice(0, 500).join(' ');
      if (next !== was.join(' ')) { if (next) localStorage.setItem('cultifolio.grows', next); else localStorage.removeItem('cultifolio.grows'); }
    } catch { /* storage refused: the chip arrives as before */ }
  });
  const compared = $derived(joined.filter(isCompared));
  /** Your own photographs of this species, across every plant of it you own. */
  const myPhotos = $derived(mine.flatMap((a) => collection.photos(a.id).map((p) => ({ ...p, plant: a }))).sort((x, y) => y.d.localeCompare(x.d)));
  let lightbox = $state<number | null>(null);
  /** Round 381 (Design's reply 14, 4): a reference photograph opened in place. A plain press opens the sheet, whose code is
   *  asked for then; a middle or modified press, or a page with no script, follows the link to its source, as does a press
   *  whose code did not come. */
  let shot = $state.raw<{ Sheet: typeof import('$lib/ui/ref/PhotoSheet.svelte').default; photos: typeof photos; at: (typeof photos)[number]; back: HTMLElement } | null>(null);
  async function openPhoto(e: MouseEvent, at: (typeof photos)[number], among: typeof photos) {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const back = e.currentTarget as HTMLAnchorElement;
    try {
      const { default: Sheet } = await import('$lib/ui/ref/PhotoSheet.svelte');
      if (back.isConnected) shot = { Sheet, photos: among, at, back };
    } catch { location.assign(back.href); }
  }
  /** Round 440: the photograph a reader said is the wrong plant, for the form under the record. */
  let tell = $state.raw<{ src: string; id: string } | null>(null);
  /** Round 442: in the order of the sheet it was told of from, so the form's number is the sheet's ("6 of 46"). */
  let toldOf = $state.raw<typeof photos | null>(null);
  const formPhotos = $derived(toldOf ? [...toldOf, ...photos.filter((p) => !toldOf!.includes(p))] : photos);
  let heroFailed = $state(false);
  // Round 156: the strip of small photographs under the name left the page (the pill on the lead and the Photographs section
  // hold them), and with it its wait for the lead (round eighty-six; `afterLead`).
  let leadImg: HTMLImageElement | undefined = $state();
  // Every map of the row drawn (`maprow`, above), and every photograph of the page asked for, once the lead photograph
  // has come and the browser is idle (round eighty-six, the final review's U1; `idleAfterLead`): Chromium's print waits
  // for neither a map file nor a lazy photograph asked for in `beforeprint`, and a sheet printed from the top printed the
  // close-up as sea and the gallery as empty squares. Nearing the viewport still draws a map sooner, and `beforeprint`
  // is the last resort. The gallery shows six tiles at most until "Show all" (500 px each, a phone lead's size), and they
  // wait for the lead, the page's largest paint, as the strip does; the related species' tiles are iNaturalist's "small".
  $effect(() => {
    void worldMap;
    void regionMap;
    void hero; // a new page's maps and photographs wait for its own lead
    const row = maprow;
    if (!row) return;
    // Round 208 (the review hand-off's 78.6): on a wide screen only, and not when the reader asks to save data; a phone
    // draws a map and asks a photograph as it nears the screen, and a print says what it never reached (`markUnprinted`).
    if (!fetchesAtIdle()) return;
    return idleAfterLead(hero && !heroFailed ? leadImg : null, () => {
      drawAll(row);
      for (const im of document.querySelectorAll<HTMLImageElement>('article.species img[loading="lazy"]')) im.loading = 'eager';
    });
  });
  const myTaxon = $derived(collection.ready ? collection.taxon(d.slug) : undefined);
  let editingMy = $state(false);
  let myDraft = $state('');
  let myBase: string | null = null; // the stamp of the text the editor opened on (round fifty-nine)
  let myOpen = ''; // the text the editor opened on, so an unchanged draft leaves without a question
  const openMy = (text: string) => { myDraft = text; myOpen = text; myBase = collection.notesStamp('taxon', d.slug); editingMy = true; };
  // An open notes draft with changes is not lost to a related-species tile, a tab-bar tap or a reload without asking: the
  // plant page's guard (round sixty-two; outside review A13). The keyed layout then makes the next species' page afresh.
  const myDirty = () => editingMy && myDraft.trim() !== myOpen.trim();
  // Back to this page keeps the reader where they left it while its late parts are drawn (round 412). Round 432: and the year's
  // table and its two halves as they were left, each being part of the height above the place. A tab's older snapshot is the number alone.
  let yearKept = $state({ table: false, halves: false });
  export const snapshot = {
    capture: () => ({ y: Math.round(scrollY), ...yearKept }),
    restore: (was: number | { y: number; table: boolean; halves: boolean }) => {
      const { y, table, halves } = typeof was === 'number' ? { y: was, table: false, halves: false } : was;
      yearKept = { table, halves };
      holdScroll(y, table || halves);
    }
  };
  beforeNavigate(() => releaseScroll());
  beforeNavigate((nav) => {
    if (!myDirty() || nav.type === 'leave' || nav.willUnload) return;
    if (!confirm('Leave this page? What you typed here will be lost.')) nav.cancel();
  });
  function guardUnload(e: BeforeUnloadEvent) {
    if (myDirty()) e.preventDefault();
  }
  async function saveMy() {
    await collection.put('taxon', d.slug, { name: d.name.scientific, gbifKey: d.ids.gbif ?? null, myNotes: myDraft.trim() || null, myNotesBase: myBase });
    editingMy = false;
  }
  // The site once loaded; before that (and on the server) the hemisphere cookie, so a southern grower never sees northern months first.
  const readerLat = $derived(readerLatOf(data.hemiLat));
  const sheetIn = $derived({ readerLat, planted: !!data.food, outside: data.outside === 'spot', records: d.climate.status === 'ok' ? d.climate.records : null, landFraction: d.climate.status === 'ok' ? (d.climate.landFraction ?? null) : null, scientific: d.name.scientific, climateStatus: unchecked ? ('unchecked' as const) : d.climate.status, family: d.name.family, months: d.climate.status === 'ok' ? d.climate.months : null, p10: d.climate.status === 'ok' ? d.climate.p10 : null, p90: d.climate.status === 'ok' ? d.climate.p90 : null, annualP10: d.climate.status === 'ok' ? (d.climate.annualRain?.p10 ?? null) : null, annualP90: d.climate.status === 'ok' ? (d.climate.annualRain?.p90 ?? null) : null, annualP50: d.climate.status === 'ok' ? (d.climate.annualRain?.p50 ?? null) : null, gauges: rainHigh ? 'high' : null, extremes: d.climate.status === 'ok' ? (d.climate.extremes ?? null) : null, extremesStatus: d.climate.status === 'ok' ? d.climate.extremesStatus : null, extremesLapse: d.climate.status === 'ok' ? (d.climate.extremesLapse ?? null) : null, lat: habitatLatOf(d), units: u, kew: d.distribution.kew ?? null });
  const sheet = $derived(cultivationSheet(sheetIn));
  // Round 201 (the review hand-off's 81; decision 10): searches of the sites where growers write, chosen by rule from Kew's family and words and the native range.
  const writeSites = $derived(growersSites({ family: d.name.family, lifeform: d.distribution.kew?.lifeform, climate: d.distribution.kew?.climate, native: d.distribution.native }, d.name.scientific));
  /** An upstream that refused or failed. Only 'none' is ever rendered as an absence; these get their own line. */
  /** Not answered: refused, failed, or not asked (a skipped source). Only 'none' is ever rendered as an absence. */
  const refused = (k: string) => ['refused', 'error', 'skipped'].includes(d.upstream[k]?.status ?? '');
  // A source that refused or errored is named, each said as what it did; one merely skipped in the latest build (its
  // earlier answer carried over) only when the page has no photographs at all (round sixty-two; outside review A35).
  const photoGaps = $derived(photoSourceGaps(d.upstream, photos.length));
  /** One word for the photographs' state, the mark's and the section's (A16g): "not asked" where every source was skipped. */
  const photoWord = $derived(photoGaps?.allSkipped ? 'not asked' : 'not checked');
  /** "12 / 8–15": the median with the 10th–90th span across the envelope cells. */
  // A minus sign, not a hyphen, so a span of two frosts reads "−15–−1", not "-15--1" (round eighty-five; W12).
  const minus = (t: string) => t.replace(/^-/, '−');
  const cell = (med: number | undefined, lo: number | undefined, hi: number | undefined, digits = 0, conv: (x: number) => number = (x) => x) => (med == null ? '–' : lo == null || hi == null || (lo === med && hi === med) ? minus(fixed(conv(med), digits)) : `${minus(fixed(conv(med), digits))} / ${span(minus(fixed(conv(lo), digits)), minus(fixed(conv(hi), digits)))}`);
  /** Round 182 (68.32): a span with a negative end reads "−12 to 1", never "−12–1". */
  const span = (a: string, b: string) => (a.startsWith('−') || b.startsWith('−') ? `${a} to ${b}` : `${a}–${b}`);
  const tC = $derived((x: number) => (u === 'us' ? cToF(x) : x));
  const rMm = $derived((x: number) => (u === 'us' ? mmToIn(x) : x));
  /** A source's detail string as a sentence of its own: capitalised, with its article and a full stop (round sixty-one; visitor 16). */
  const sentence = (t: string | undefined, fallback: string) => detailSentence(t, fallback);
  /** The climate's reason as its source did: a dossier built before round sixty-two said a refusal as "did not answer". */
  const climDetail = $derived(climateDetail('detail' in d.climate ? d.climate.detail : undefined, d.upstream));
  /** Why the page has no habitat climate, as a sentence: the Climate section's own reason, said in the strip at the top too
   *  (round 103). Pending is not a refusal, and a refusal is not none (rule 2). */
  const rangeWords = (t: string) => (noWild ? t.replace(/\bin-range (records?|spots?)\b/g, '$1').replace(/\bof those in range\b/g, 'of them') : t);
  const extinctOnly = $derived(noWild && !cultigen && !!d.distribution.extinct?.length);
  const extinctIn = $derived((d.distribution.extinct ?? []).map((r) => unitName(r.name)).join(', '));
  const extinctWhy = $derived(extinctOnly ? `Kew's World Checklist records it as extinct in ${extinctIn} and lists no region where it is native, so there is no habitat to read.` : '');
  const climWhy = $derived(
    data.wildWhy ? data.wildWhy :
    extinctOnly && d.climate.status !== 'ok' && d.climate.status !== 'pending' ? extinctWhy
    : d.climate.status === 'pending' ? 'It has not been derived yet. This is not a refusal.'
    : d.climate.status === 'refused' ? sentence(climDetail, 'A source did not answer when this page was built')
    : d.climate.status !== 'ok' ? `None can be derived: ${noneWhy('detail' in d.climate ? d.climate.detail : undefined)}`
    : ''
  );
  /** The builder's reason as the end of a sentence: its full stop added, its first letter its own (a name stays a name). */
  function noneWhy(detail: string | undefined): string {
    const r = climateReason(detail)?.trim();
    return r ? sentence(r, '').replace(/^./, r[0]) : 'no in-range records to read one at.';
  }
  // Your location's latitude decides the hemisphere of the months, else the one chosen, else a space's with coordinates. With
  // none of them the months are the habitat's own and said so (round 380; the reviewer's reply 91), never the north's.
  /** The season card's sentence: the sheet's own reading of this year, in plain words (the row the In short list used to repeat). */
  const seasonRow = $derived(sheet.rows.find((r) => r.k === 'Its year') ?? null);
  /** Where the reader's hemisphere came from, for the season card. */
  // Where the months' hemisphere comes from (round 225; 84.13): before the site store has loaded only the cookie is known,
  // which a location or a choice may have written; after, the location, the grower's choice, or a space, in that order.
  const readerFrom = $derived(!site.loaded ? (readerLat == null ? null : ('cookie' as const)) : site.current ? ('site' as const) : site.hemi ? ('choice' as const) : readerLat == null ? null : ('places' as const));
  /** The chart's "Show in my months": six where the year can be moved and the reader is in the other hemisphere (round 106). */
  /** Round 299: the lens bus's count as this page started (again on a move to another species), for the year panel, whose
   *  code comes later (YearPanel's busFrom). */
  /** Round 299: the climate inside the year section, which is drawn only where its status is 'ok'; the late parts' props are
   *  read in closures (Late.svelte), where the template's narrowing does not reach. */
  const okClimate = () => d.climate as Extract<typeof d.climate, { status: 'ok' }>;
  const busFrom = $derived.by(() => { void d.key; return untrack(() => lensBus.n); });
  const myShift = $derived(myMonthsShift(sheet.year?.south ?? null, readerLat, !!sheet.year?.shiftable));
  const askSide = $derived(!!sheet.year && sideUnknown(sheet.year, readerLat));
  /** Round 409 (Design's reply 23): the habitat's own months where the reader last chose them, here, on another species or on Compare; the server's word until the device's is read. */
  const ownMonths = $derived(site.loaded ? site.months === 'habitat' && !site.held : data.ownMonths);
  // "rain rule, CHELSA": the source, and the rule that read it (the year strip's words until round 106, `Glance`).
  const seasonSrc = $derived((seasonRow?.plain?.rule ?? '').split(', ').pop() ?? '');
  const seasonHow = $derived.by(() => {
    const r = seasonRow?.plain?.rule ?? '';
    if (!r.includes(', ')) return '';
    const rule = r.slice(0, r.lastIndexOf(', '));
    return `How the ${rule} ${/rules$/.test(rule) ? 'read' : 'reads'} it`;
  });
  /** Four sentences of the quoted lead; the rest is a link, never a mid-sentence cut. */
  const excerpt = $derived(d.summary ? firstSentences(d.summary.text, 4) : null);
  // Round 115: the header's two sentences of the excerpt, the rest behind "more".
  const whatCut = $derived(cutSentences(excerpt?.text ?? '', 2));
  /** The summary's revision and the day it was read (decision 8; `summaryRevision`). */
  const summaryRev = $derived(summaryRevision(d.summary as never, d.upstream['wikipedia']));
  /** How an article under another title was reached (A9h; `summaryRoute`). */
  const sumRoute = $derived(d.summary ? summaryRoute(d.summary.title, d.name.scientific, !!summaryOlderName(d.summary.title, d.name), d.upstream['wikipedia']) : null);
  const genusRev = $derived(summaryRevision(data.genusRecord?.summary as never, null));
  const genusName = $derived(genusOf(d.name.scientific));
  /** Round 161 (the look hand-off's 55 b): the growers' chip at the end of the trail: live reports only, and the guide. */
  const gReports = $derived(data.growers?.cards?.length ?? 0);
  const gGuide = $derived(!!data.growers?.guide);
  /** Round 161 (the look hand-off's 55 d): the habitat's figures set beside three of the growers' tiles; none without a climate. */
  const growHabitat = $derived(d.climate.status === 'ok' ? { rain: rain(d.climate.annualRain?.p50 ?? d.climate.months.reduce((t, m) => t + m.precipMm, 0), u), high: rainHigh, fog: (d.climate.annualRain?.p50 ?? d.climate.months.reduce((t, m) => t + m.precipMm, 0)) < FOG_RAIN_MM, low: d.climate.extremes ? `${temp(d.climate.extremes.minAbs, u, 1)}${lowTail(d.climate.records, isPartSea(d.climate.landFraction), !!data.food)}` : null, years: d.climate.extremes?.years ?? null , read: ((l) => (l ? sourceLineText(l) : undefined))(sourceLineOf(sixPropsOf(d)?.src)) } : null);
  /** Round 160: the genus's species that hold a habitat climate, for the band on a page with none. */
  const genusClimate = $derived(data.genusClimate ? { name: genusName, n: data.genusClimate, href: '#s-related' } : null);
  const genusExcerpt = $derived(data.genusRecord?.summary ? firstSentences(data.genusRecord.summary.text, 3) : null);
  /**
   * A monotypic genus has one Wikipedia article for the genus and the species, and the two excerpts were the same
   * paragraph twice, one heading apart (round thirty-eight, R2-3). When the genus excerpt is the species excerpt or a
   * prefix of it (or the reverse), spacing and case aside, it is not shown: a rule over two quoted strings, not a word of prose.
   */
  const norm = (t: string | undefined) => (t ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
  const genusRepeats = $derived.by(() => {
    const g = norm(genusExcerpt?.text), sp = norm(excerpt?.text);
    return !!g && !!sp && (sp.startsWith(g) || g.startsWith(sp));
  });
  const genusSlug = $derived(slugify(genusName));
  /** Round 426: a genus of one species has no page of its own (its address moves straight back here), so its name is no link. */
  const genusPage = $derived((data.genusAt?.of ?? data.siblingCount ?? 0) > 1);
  /** A native region's browse page (round 184, 68.18), where TDWG's table names it; else the name stands unlinked. */
  const regionHref = (name: string) => { const s = (data as { regionSlugs?: Record<string, string> }).regionSlugs?.[name]; return s ? `/region/${s}` : null; };
  const sheetCards = $derived(CARD_ORDER.map((c) => ({ title: c, rows: sheet.rows.filter((r) => r.card === c) })).filter((c) => c.rows.length));
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // The numbers a grower reads first, each with the month it belongs to.
  /**
   * The grower's places beside this habitat's coldest nights: the first place with a floor set, its figure beside the
   * habitat's of the same kind, and the difference; or, with places but no floor, the way to set one (round fifty, 3). Only once the
   * collection is open, and only when the page has a floor to compare with.
   */
  const placeLine = $derived.by(() => {
    if (!collection.ready || !glance) return null;
    if (!glance.ex) return null; // the habitat's own extremes only: the archetype table's convention is never a floor (round sixty; self-review 3)
    const places = collection.locations;
    if (!places.length) return null;
    const withFloor = places.map((l) => ({ l, c: collection.conditions(l.id) })).find((x) => x.c.floorC != null);
    // Which place to name: the one this species grows in here, else the grower's first place, and said as such (round fifty-eight: it named whichever place came first).
    if (!withFloor) {
      const grown = mine.find((a) => a.status === 'growing' && a.locationId);
      const p = (grown && places.find((l) => l.id === grown.locationId)) ?? null;
      // Said only to a grower who grows this species in a space: "None of your spaces has a floor set" stood on every page
      // with a climate, for a reader of the reference who may have no space at all (round eighty-four; A13).
      return p ? { text: `Your ${p.name}, where you grow it, has no "coldest it gets" set. Set it to see it beside this habitat's.`, href: `/places/${p.id}` } : null;
    }
    // Round 359: the same sentence as the box at the top of the page and a plant's own page give, with the same figure of the
    // habitat's (`$core/beside`); until then this line set the space beside the cold floor, and the two said two differences.
    const said = coldBeside({ name: withFloor.l.name, yours: withFloor.c, habitat: besideHabitat({ ...okClimate(), planted }), units: u });
    return said ? { text: said.text, href: `/places/${withFloor.l.id}` } : null;
  });
  // What the distribution source said when no native region is listed: its own answer, never "did not answer" for an
  // answer (round fifty-nine; the round forty-one review, 2: an answer listing only introduced or extinct regions, or a
  // name WCVP holds twice, read as a refusal).
  const distWords = $derived.by(() => {
    const st = d.upstream['wcvp.distribution']?.status;
    if (st === 'none') return 'No published distribution for this name.';
    if (st === 'refused' || st === 'error' || !st) return `Not checked: the distribution source ${notAnswered(st)} when this page was built.`;
    // Kew holds no entry under this name and its older names lead to more than one: nothing taken (round sixty-nine; triage-68 M2, M8).
    if (st === 'ambiguous') return `Not taken: ${d.upstream['wcvp.distribution']?.detail ?? 'Kew has no entry under this name, and its older names lead to more than one entry'}.`;
    if (d.distribution.ambiguous) return `WCVP has more than one name spelt this way (${d.distribution.ambiguous}), so no native region is taken from it.`;
    const only = [extinctIn && `extinct in ${extinctIn}`, d.distribution.introduced.length && 'introduced elsewhere'].filter(Boolean).join(' and ');
    return only ? `WCVP lists no region where it is native. It records it as ${only}.` : 'WCVP lists no native region for this name.';
  });
  const glance = $derived.by(() => {
    if (d.climate.status !== 'ok') return null;
    const m = d.climate.months;
    const idx = (f: (x: (typeof m)[number]) => number, hi: boolean) => m.reduce((b, x, i) => ((hi ? f(x) > f(m[b]) : f(x) < f(m[b])) ? i : b), 0);
    const hot = idx((x) => x.tmax, true), cold = idx((x) => x.tmin, false), wet = idx((x) => x.precipMm, true), dry = idx((x) => x.precipMm, false);
    const rain = m.reduce((a, x) => a + x.precipMm, 0);
    const dlis = m.map((x) => x.dli).filter((x): x is number => x != null);
    const wetMonths = m.filter((x) => x.precipMm >= 25).length;
    return {
      hot: { v: m[hot].tmax, mo: months[hot], night: m[hot].tmin }, cold: { v: m[cold].tmin, mo: months[cold] },
      rain, wet: { v: m[wet].precipMm, mo: months[wet] }, dry: { v: m[dry].precipMm, mo: months[dry] }, wetMonths,
      dli: dlis.length ? { lo: Math.min(...dlis), hi: Math.max(...dlis) } : null,
      ex: d.climate.extremes ?? null
    };
  });
  /** The marker's sentence, said once: the build's text already begins "the map marker: " (round sixty). */
  /** Related tiles with a photograph first, the rest after in their order, never hidden: a related species with no photograph is still a result (round 106). */
  const thumbFirst = <T extends { thumb?: unknown }>(xs: T[]): T[] => [...xs.filter((x) => x.thumb), ...xs.filter((x) => !x.thumb)];
  /**
   * Round 117 (SPECIES 22): the species the reader grows, decided here in the browser from the open collection as the
   * lens decides it (`$lib/browse/lens`); nothing of it is sent. A similar-climate tile of one says "You grow this" and
   * comes first.
   */
  // Round 117 (SPECIES 22): the page's citation: the site, the name with its author, the build's day and fingerprint, the address.
  /** Round 252 (the owner, 11 December 2026: Welwitschia mirabilis's flowering was read after its build day): the day the
   *  page's figures last changed, where a fill wrote them after the build; the fingerprint is that day's. */
  const changedAfter = $derived(changedSince(d));
  const citeName = $derived(`${d.name.scientific}${d.name.authorship ? ` ${d.name.authorship}` : ''}`);
  const citeText = $derived(`Cultifolio. ${citeName}${citeName.endsWith('.') ? '' : '.'} Page built ${localDateOf(d.built) ?? d.built}${changedAfter ? `, changed ${changedAfter}` : ''}${d.changed?.h ? `, fingerprint ${d.changed.h}` : ''}. https://cultifolio.com/species/${d.slug}`);
  let citeCopied = $state(false);
  async function copyCite() { try { await navigator.clipboard.writeText(citeText); citeCopied = true; setTimeout(() => (citeCopied = false), 2000); } catch { /* the text is on the page to select */ } }
  const grownSlugs = $derived(new Set(collection.ready ? growing(collection.accessions).map(plantSlug) : []));
  /** An elevation in the reader's units, as the Ground card writes it. */
  const elev = (m: number) => (u === 'us' ? `${Math.round(m * 3.28084).toLocaleString('en-GB')}\u00a0ft` : `${m.toLocaleString('en-GB')}\u00a0m`);
  const groundM = $derived(d.climate.status === 'ok' ? elevationOf(d.climate.src.elevation) : null);
  const youFirst = <T extends { slug: string }>(xs: T[]): T[] => [...xs.filter((x) => grownSlugs.has(x.slug)), ...xs.filter((x) => !grownSlugs.has(x.slug))];
  // Round 426: the rule counts one record a spot, so the count is said in spots, with its thousands comma.
  const markerHow = (how: string) => (how.toLowerCase().startsWith('the map marker: ') ? how.charAt(0).toUpperCase() + how.slice(1) : `The map marker: ${how}`).replace(/\b(\d+) in-range records?\b/, (_, n: string) => `${count(+n)} in-range spot${n === '1' ? '' : 's'}`);
  // Round 265 (UX-3's round 109, item 4): each section's closed line on a phone, by its own rule (closed-lines.ts).
  const lineIn = $derived({
        quote: excerpt?.text ? cutSentences(excerpt?.text, 1).head || null : null,
        kew: d.distribution.kew ?? null,
        family: d.name.family ?? null,
        native: d.distribution.native.length === 1 && d.distribution.native[0].name === 'Norfolk Is.' && data.range?.places ? [data.range.places] : d.distribution.native.map((r) => unitName(r.name)),
        asCultigen,
        record:
          d.climate.status === 'ok' && d.climate.extremes
            ? { lowC: d.climate.extremes.minAbs, year: lowYear(d.climate.extremes.minAbs, d.climate.extremes.lows), frost: frostWording(d.climate.extremes, d.climate.landFraction), from: lowNoteOf({ ...d.climate, planted: !!data.food }) }
            : null,
        seasonLead: seasonRow?.plain?.closed ?? null,
        site: site.current ? (site.current.name ?? 'your location') : null,
        photos: photos.length,
        near: data.near.length,
        genus: genusName,
        siblings: data.siblingCount ?? 0,
        otherNames: synonyms.length,
        registers: Object.keys(d.links).length,
        works: d.literatureCounts?.total ?? papers.length,
        firstDecade: d.literatureCounts?.decades[0]?.[0] ?? null
      });
  /**
   * Round 426: a quotation of one sentence that stands whole on a phone has no more: the link says what it opens. Round 436: a longer one,
   * which the server cannot know to be cut at three lines or not, is measured where it is drawn, once for each width.
   */
  let quoteBox = $state<HTMLElement | null>(null), quoteCut = $state(true);
  $effect(() => {
    const box = quoteBox, text = lineIn.quote;
    if (!box || !text) return;
    let w = 0;
    const over = () => ((box.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0) > box.clientHeight + 4;
    const read = () => { if (!box.clientWidth) return; quoteCut = over(); void tick().then(() => { if (over()) quoteCut = true; }); }; // "credit" is the wider word
    const ro = new ResizeObserver(() => requestAnimationFrame(() => { if (box.clientWidth !== w) { w = box.clientWidth; read(); } }));
    ro.observe(box);
    void document.fonts?.ready.then(read);
    return () => ro.disconnect();
  });
  const quoteMore = $derived(whatCut.rest || (lineIn.quote?.length ?? 0) < (excerpt?.text.trim().length ?? 0) || (quoteCut && (lineIn.quote?.length ?? 0) > 100) ? 'more' : 'credit');
  const lines = $derived(closedLines(lineIn, (c) => temp(c, u, 1)));
  /** Round 270 (UX-5 4.3): the desktop index's one fact a row, from the closed lines' input. */
  const facts = $derived(indexFacts(lineIn, (c) => temp(c, u, 1)));
  /** Round 265 (item 6): reports and no guide, the row's line: the count and the settings they were grown in. */
  function growersLine(cards: Array<{ report: unknown }>): string | null {
    if (!cards.length) return null;
    const settings = [...new Set(cards.map((c) => settingWords(String((c.report as { setting?: string }).setting ?? ''))).filter(Boolean))];
    return `${guidesCounted(cards.length, lostAmong(cards.map((c) => c.report)))}${settings.length ? ` · ${settings.join(' · ')}` : ''}`;
  }
  // Round 265 (item 7): the record's card. The records in the facts' own words, the sources that answered as the record
  // lists them (RecordParts' "Where each figure comes from"), and whether the editor's desk takes a problem.
  const recordWords = $derived.by(() => {
    const o = d.occurrences, lab = o.rangeTested === false || recordedOnly || planted ? 'Spots' : 'Wild spots';
    if (o.nOpenInRange || o.nRestrictedInRange) return `${lab}: ${(o.nOpenInRange + o.nRestrictedInRange).toLocaleString('en-GB')} ${o.rangeTested === false ? 'georeferenced' : 'in range'}, ${o.nOpenInRange.toLocaleString('en-GB')} open`;
    if (unchecked) return `${lab}: not asked`;
    if (['refused', 'error'].includes(d.upstream['gbif.occurrences']?.status ?? '')) return `${lab}: not checked`;
    return `${lab}: none ${o.rangeTested === false ? 'georeferenced' : 'in range'}`;
  });
  const recordSources = $derived([...new Set(Object.entries(d.upstream).flatMap(([src, up]) => (registerRow(src, up, d as never).status === 'ok' ? [UPSTREAM_NAME[src] ?? src] : [])))]);
  let deskOpen = $state(false);
  onMount(() => { void import('$lib/growers/client').then(({ postingOpen }) => postingOpen()).then((o) => { deskOpen = o.open; }).catch(() => {}); }); // the desk unanswered: its link and form stay out, as when it is closed
  /** Round 265 (item 2): the reader's plants of this species growing now, for the compare row. */
  const growingN = $derived(collection.ready ? mine.filter((a) => a.status === 'growing').length : 0);
  /** Round 265 (item 10): whether every section is open, read from the folds as they stand (a toggle reaches the article
   * by capture: it does not bubble). */
  const foldsOf = () => [...document.querySelectorAll<HTMLDetailsElement>('article.species details.sfold')]; // one not drawn at this width too: it may be drawn later, when a reader's own note fills it
  // Round 358 (stage 1 of the first-visit rework): the control is two-way, Brief and Full, and kept on the device. Brief is
  // the page as each width folds it, with the sections this reader opened; Full is every section open. The first paint has
  // it from app.html's line (html[data-view]); the buttons read the same key.
  let full = $state(false);
  onMount(() => { full = fullView(localStorage); });
  function setView(to: boolean) {
    full = to;
    try { if (to) localStorage.setItem(VIEW_KEY, 'full'); else localStorage.removeItem(VIEW_KEY); } catch { /* a full store keeps nothing; the page still changes */ }
    if (to) document.documentElement.dataset.view = 'full'; else delete document.documentElement.dataset.view;
    const opened = openedSections(localStorage);
    for (const x of foldsOf()) {
      const open = to || startsOpen(foldsHere(!!x.dataset.row), x.dataset.fold ?? '', opened, false);
      if (x.open !== open) { x.dataset.byview = '1'; x.open = open; setTimeout(() => delete x.dataset.byview, 0); }
    }
  }
  /** The stance line, until "Got it"; the first paint has it from the same key (html[data-stance]). Its room closes at the
   *  reader's own tap and at nothing else. */
  let stance = $state(true);
  onMount(() => { if (document.documentElement.dataset.stance === 'seen') stance = false; });
  function gotIt() {
    stance = false;
    document.documentElement.dataset.stance = 'seen';
    try { localStorage.setItem('cultifolio.stanceSeen', '1'); } catch { /* it comes back on the next page */ }
    document.querySelector<HTMLElement>('#how-we-know .knowb, .hline .open')?.focus({ preventScroll: true });
  }
  const source = $derived(d.climate.status === 'ok' ? { occurrences: d.occurrences, climate: { records: d.climate.records, cells: d.climate.cells, coarse, elevationRange: d.climate.elevationRange, hemispheres: d.climate.hemispheres, place: d.climate.place, chosen: chosenOf(d), alike: alikeOf(d), spanned: !!d.climate.alike, inPart: d.climate.readInPart }, wild: !!d.distribution.native.length && d.occurrences.rangeTested !== false && !cultigen, planted: !!data.food, outside: data.outside } : null);
  /** Round 265 (item 8): Cultivation with no habitat climate and nothing else in it. */
  const cultQuiet = $derived(d.climate.status !== 'ok' && !sheet.arch && !gReports && !writeSites.length);
  /** FromGrowers' word on what it holds for this reader alone (round 270): their waiting report, or a plant of it. */
  let growHolds = $state(false);
  // Round 270: from 900 px, as on a phone, Cultivation and Literature with nothing in them are their quiet lines, so the
  // index goes to that line.
  // From growers is never its quiet line from 900 px (below): it holds the reader's own notes, their waiting report, the
  // genus's reports and the write button even with no guide or report (GitHub's gate of 456ae364: r141b, r161a, r172b, r257d).
  const ix = $derived({ cult: cultQuiet ? 'cultivation-quiet' : 's-cultivation', grow: 's-growers', lit: papers.length ? 's-research' : 'literature-quiet' });
</script>

{#snippet yearStrip()}
  <!-- Round 265 (board 22a): the year's closed row, the section's own monthly medians as a strip, in its months. -->
  {#if d.climate.status === 'ok' && d.climate.months.length === 12}<YearStrip months={d.climate.months} shift={myShift} words={`days, nights and rain by month, ${sheet.year && askSide ? `the habitat's own months, ${sheet.year.south ? 'southern' : 'northern'} hemisphere` : sheet.year?.shiftable ? 'your months' : "the habitat's own months"}`} />{/if}
{/snippet}
{#snippet recordCard()}
  <!-- Round 265 (UX-3's round 109, item 7): the record is never behind a click. The card under its heading on a phone, in
       the record's own words; the full record opens under it. -->
  <p class="rc1">Every figure on this page names its source and the day it was read.</p>
  <p class="small" id="record-card-records">{recordWords}{#if recordSources.length}. Read for this page: {recordSources.join(' · ')}{/if}.</p>
  <p class="small muted">Page built {localDateOf(d.built) ?? d.built}{changedAfter ? `, changed ${changedAfter}` : ''}</p>
  <p class="small"><a href="#cite-h" class="hit">Cite this page</a>{' · '}<a href="/api/dossier/{d.key}" class="hit">The page's data</a>{#if deskOpen}{' · '}<a href="#page-problem" class="hit">Report a problem</a>{/if}</p>
{/snippet}
{#snippet decadeBars()}
  <!-- Round 265 (UX-3's round 109, item 4): Literature's closed row, works by decade as bars; the section holds the counts. Two decades at
       least: one bar alone filled the row as a plain grey block. -->
  {@const dec = d.literatureCounts?.decades ?? []}
  {@const top = Math.max(1, ...dec.map(([, k]) => k))}
  <svg class="decbars" viewBox="0 0 {dec.length * 10} 24" preserveAspectRatio="none" aria-hidden="true">{#each dec as [y, k], i (y)}<rect x={i * 10 + 1} y={24 - Math.max(1, (k / top) * 24)} width="8" height={Math.max(1, (k / top) * 24)} />{/each}</svg>
{/snippet}
{#snippet more(k: string, n: number)}{#if n > FOLD_AT}{' '}<button type="button" class="linkish foldbtn" aria-expanded={!!listsOpen[k]} onclick={() => (listsOpen = { ...listsOpen, [k]: !listsOpen[k] })}>{listsOpen[k] ? 'fewer' : `${n - FOLD_AT} more`}</button>{/if}{/snippet}
{#snippet rel(c: (typeof data.near)[number])}
  <!-- Round 250 (compare from browse, REVIEW 77.10): each tile has Compare under it, which puts the species in the tray. -->
  <div class="relcell">
  <a class="reltile" href="/species/{c.slug}">
    <!-- Hidden on a failure heard before hydration too, and credited: the tile names its photograph's source, and the species
         page it opens names the author and licence (round sixty; visitor 4, rule 1, the round forty-two review G). -->
    <!-- Its credit is hidden with it: no credit stands under a photograph that did not load (round sixty-seven; triage-66 P7). -->
    <!-- The small size, as the front page's tiles load it (round seventy; triage-69 C5, S-C14). -->
    <!-- A photograph that did not load leaves its square saying so, as the species grid does, not a blank white tile (round eighty; the phone review's 9). -->
    {#if c.thumb}<span class="relim"><img src={imgUrl(photoAt(c.thumb, 'small'))} alt={c.name} loading="lazy" use:failedBeforeHydration={(im) => { im.style.visibility = 'hidden'; im.parentElement?.classList.add('failed'); const rc = im.closest('.reltile')?.querySelector<HTMLElement>('.rc'); if (rc) rc.style.visibility = 'hidden'; }} /></span>{:else}<span class="relim relph"><Placeholder name={c.name} family={c.family ?? ''} caption="no open photograph on file" /></span>{/if}<!-- no photograph: the catalogue's tinted initial, not a white card with no picture (round eighty-four; W11) -->
    <span class="rn"><SpeciesName name={c.name} /></span>
    <!-- An English name is set as written, a family in small capitals, as the front page's tiles set them (round eighty-six;
         the plan's A13: a common name was set in capitals, as a family is). -->
    <span class="rf" class:common={!!c.common}>{c.common ?? c.family ?? ''}</span>
    {#if grownSlugs.has(c.slug)}<span class="yougrow">You grow this</span>{/if}
    <!-- Round 186 (the review hand-off's 71.4): a similar habitat's tile prints its figures, as a search row does (rule 3: figures, no verdict). -->
    {#if d.climate.status === 'ok'}{#each tileLines(c, u) as l (l)}<span class="rfig">{l}</span>{/each}{/if}
    <!-- Round 160: on a page with no habitat climate, each relative says whether it holds one; no figure of theirs is shown here (rule 3). -->
    {#if d.climate.status !== 'ok'}<span class="rclim" class:has={c.climate === 'ok'}>{c.climate === 'ok' ? 'habitat climate' : 'no habitat climate'}</span>{/if}
    {#if c.thumb && tileCredit(c)}<span class="rc">{tileCredit(c)}</span>{/if}
  </a>
  <CompareButton slug={c.slug} name={c.name} small />
  </div>
{/snippet}

<svelte:head>
  <title>{brandTitle(title)}</title>
  <meta name="description" content={desc} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={desc} />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Cultifolio" />
  <meta property="og:url" content="https://cultifolio.com/species/{d.slug}" />
  <!-- A species with no photograph previews as the site's own card, not as no picture (round sixty; product 6, visitor 20). -->
  <meta property="og:image" content={shareImg ?? 'https://cultifolio.com/og.png'} />
  {#if shareImg && shareSize}<meta property="og:image:width" content={String(shareSize.width)} /><meta property="og:image:height" content={String(shareSize.height)} />{:else if !shareImg}<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />{/if}
  <meta property="og:image:alt" content={hero ? heroAlt : OG_ALT} />
  <meta name="twitter:card" content="summary_large_image" />
  {#if hero}
    <!-- The photograph is the largest paint on a phone and lives on a third party's host. Preloaded from the head, one size by
         surface (the 500 px file under 640 px, the 1024 px file above), so the handshake and the download start with the
         stylesheet, not when the parser reaches the image (round forty-two, 1). The hosts are preconnected for the rest. -->
    <link rel="preload" as="image" href={phoneImgUrl(photoOf(hero, 'medium'))} media="(max-width: 640px)" fetchpriority="high" />
    <link rel="preload" as="image" href={leadImgUrl(photoOf(hero, 'large'))} imagesrcset={imgSrcset(srcsetOf(heroSrc!, ['medium', 'large']), heroBig)} imagesizes={HERO_SIZES} media="(min-width: 641px)" fetchpriority="high" />
    {#each imgHosts([heroSrc]) as h (h)}<link rel="preconnect" href={h} />{/each}
  {/if}
  <link rel="canonical" href="https://cultifolio.com/species/{d.slug}" />
  <!-- A vernacular name is user-contributed upstream; a "<" in it must not end this script early. -->
  {@html `<script type="application/ld+json">${jsonld.replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<svelte:window onbeforeunload={guardUnload} />

<article class="species">
  {#if data.was && data.wasAcceptedBy?.length}
    <!-- A name another species of the reference is accepted under is that species' name here, never this species' (round
         seventy-one; S-F3: ?was=Annona%20muricata on Annona montana). -->
    <p class="notice" id="was-synonym"><b>{data.was}</b> is the name of another species of the reference, {#each data.wasAcceptedBy as o, i (o.slug)}{i ? ', ' : ''}<a href="/species/{o.slug}"><i>{o.name}</i></a>{/each}. This species' GBIF record lists it only as an older name{wasAuthors.length ? ` (${wasAuthors.map((a) => `${data.was} ${a}`).join(', ')})` : ''}, so it is not this species' name.</p>
  {:else if data.was && data.wasMerged && data.wasShared?.length}
    <!-- The old name of a page merged into this one, which other species of the reference hold too: its old address leads
         here, and the line names the others, each with the author under which its record holds the name (round eighty-three, A). -->
    <p class="notice" id="was-synonym"><b>{data.was}</b> is the name of a page merged into this one. It is also an older name of {#each data.wasShared as o, i (o.slug)}{i ? (i === data.wasShared.length - 1 ? ' and of ' : ', of ') : ''}<a href="/species/{o.slug}"><i>{o.name}</i></a>{o.authors?.length ? `, by another author (${o.authors.map((a) => `${data.was} ${a}`).join(' and ')})` : ', with no author in its record'}{/each}.</p>
  {:else if data.was && data.wasMerged}
    <!-- The old name of a page merged into this one by the owner's decision, which no other page holds: said as that, not as
         Kew's filing, which may hold no row of the name (Bisnaga hamatacantha; round eighty-three, M, on A's report). -->
    <p class="notice" id="was-synonym"><b>{data.was}</b> is the name of a page merged into this one.</p>
  {:else if data.was && data.wasShared?.length}
    <!-- A name other species of the reference hold too is no one species' name: the line names them, and never says the
         backbone accepts this species as it (round seventy; triage-69 F1, S-F1). -->
    <p class="notice" id="was-synonym"><b>{data.was}</b> is {data.wasVariety ? 'an older name of a variety of this species' : data.wasOfOlder ? 'a variety under an older name of this species' : 'an older name of this species'}, and the reference lists it under {data.wasShared.length === 1 ? 'another species' : `${data.wasShared.length} other species`} too, {#each data.wasShared as o, i (o.slug)}{i ? (i === data.wasShared.length - 1 ? ' and ' : ', ') : ''}<a href="/species/{o.slug}"><i>{o.name}</i></a>{/each}, so it names no one species here.</p>
  {:else if data.was}
    <!-- Whose verdict the name is, by the record that holds it: Kew's, GBIF's, or the reference's own filing; never "the
         GBIF backbone accepts this species as" a heading that is Kew's (round eighty-five; W1, P1, C1, A1; `was-words.ts`).
         GBIF's below-species answer is said from its cached answer, never from the link (round seventy-one; S-F8). -->
    <p class="notice" id="was-synonym"><b>{data.was}</b> {#each wasParts as p, i (i)}{#if p.href}<a href={p.href}>{#if p.i}<i>{p.t}</i>{:else}{p.t}{/if}</a>{:else if p.i}<i>{p.t}</i>{:else}{p.t}{/if}{/each}</p>
  {/if}
  <!-- Round 156 (the look hand-off's 50): the first screen. On a desktop the photograph at the left and, at the right, the
       trail, the name, its common names, its other names and the chips, then "Habitat in brief" and the actions; the six
       answers across the width under both. On a phone the photograph edge to edge, a third of the screen, then the name and
       the chips, the six as tiles, then "Habitat in brief" and the actions. The facts table, the records chip, the strip of
       small photographs and "More from here" left it: the facts are in "What it is", the records on the line under the six,
       the photographs behind the pill on the lead, the relatives in Related. -->
  <!-- Round 270 (UX-5 4.3): from 900 px two columns: at the left the photograph, the name card, the six, the compare row
       and an index of the sections; at the right the brief and the sections. Under 900 px one column, as before. -->
  {#snippet addOne()}<a class="btn pri" href="/plants/new?{addQuery}" onclick={(e) => addLeavesExample(e, `/plants/new?${addQuery}`)}><span class="addw"><span>{collection.ready && mine.length ? 'Add another' : 'Add to my plants'}</span></span></a>{/snippet}
  {#snippet sow(cls: string)}{@const to = `/propagation/new?${addQuery}${data.spore ? '&method=spore' : ''}`}<a class={cls} href={to} onclick={(e) => addLeavesExample(e, to)}>{data.spore ? 'Sow spores' : 'Sow seed'}</a><!-- leads out of the example first (round sixty-nine; triage-68 X7; S-C4) -->{/snippet}
  <!-- What the site is: at the top on a wide screen's first visit, at the head of Cultivation on a phone (round 450). -->
  {#snippet whatItIs(id: string)}<p>Cultifolio shows where a plant grows wild and what the weather does there, with a source for every figure, so you can decide how to grow it. Any growing advice here comes from growers and named sources, never generated. What growers did belongs in {#if data.growers}<a href="#s-growers" id={id} onclick={(e) => goTab(e, 's-growers')}>their own guides</a>{:else}<a href="/growers">their own guides</a>{/if}, each signed.</p>{/snippet}
  {#snippet verbs(sowFirst: boolean)}
    <span class="acts2">
      {#if sowFirst}{@render sow('btn')}{/if}
      <FollowButton slug={d.slug} name={d.name.scientific} gbifKey={d.ids.gbif} short={!sowFirst} />
      <CompareButton slug={d.slug} name={d.name.scientific} />
      {#if d.climate.status === 'ok'}<ShareCard input={{ units: u, name: d.name.scientific, family: d.name.family, origin: d.distribution.native.map((r) => unitName(r.name)), slug: d.slug, cells: d.climate.cells, areas: !!coarse, south: sheet.year?.south, records: d.climate.records, planted, landFraction: d.climate.landFraction ?? null, climate: { months: d.climate.months, p10: d.climate.p10, p90: d.climate.p90, cells: d.climate.cells, extremes: d.climate.extremes ?? null }, extremesStatus: d.climate.extremesStatus ?? null, extremesLapse: d.climate.extremesLapse ?? null, annualRain: d.climate.annualRain ?? null, gauges: d.climate.gauges ?? null }} />{/if}
    </span>
  {/snippet}
  <div class="spgrid">
  <div class="top" class:withhero={!!hero || !!leadMap}>
  {#if hero && heroFailed}
    <!-- The one placeholder, in the photograph's own box, so nothing below moves; the credit and its page stay (round sixty; visitor 12). -->
    <!-- No credit over a photograph that is not there (round sixty-seven; triage-66 P7, S-A incidental). -->
    <!-- Round 320 (the reviewer's reply 34): the loaded hero's structure, the box and the credit's lines under it, so a failure
         heard after the page was drawn moves nothing under it (52 px at 390 px). The credit keeps its words and so its wrap,
         hidden with its room kept and out of the accessibility tree, as the front page's since round 309. -->
    <div class="hero photo failed"><div class="phbox"><Placeholder name={d.name.scientific} family={d.name.family ?? ''} caption="photograph did not load" /><a class="cred" href={hero.page ?? hero.url} rel="noopener">The photograph's own page</a>{#if photos.length > 1}<a class="phpill" href="#{myPhotos.length ? 's-photos-open' : 's-photos'}">{photos.length} photographs ›</a>{/if}</div>
      <span class="credkept" aria-hidden="true">{#if heroCredit.lic}<span class="lic">{heroCredit.lic}{heroCredit.disagree ? '; the author\'s line names another licence' : ''}</span>{/if}<span class="by">{heroCredit.whoAlone}<span class="xtra">{markWords(hero) ? ` · ${markWords(hero)}` : ''}{#if hero.observedOn}{' · '}<span class="nobr">observed {hero.observedOn}</span>{/if}</span></span></span></div>
  {:else if hero}
    <!-- Its box is reserved (4 to 3 on a desktop, a third of the window's height on a phone), so nothing moves when it lands. -->
    <!-- Round 332: the photograph's own size declared as well, where the page holds it (the box decides the drawn size; the
         cold pass of round 318 listed it as an image with no size declared). -->
    <div class="hero photo" class:only={photos.length < 2} class:own={!!heroOwn}>
      <!-- One size by surface, not by pixel density (round thirty-five, R2-7; round forty-two, 1). -->
      <div class="phbox"><a class="phlink" href={hero.page ?? hero.url} rel="noopener" onclick={(e) => openPhoto(e, hero, [hero, ...photos.filter((p) => p !== hero)])}><picture><source media="(max-width: 640px)" srcset={phoneImgUrl(photoOf(hero, 'medium'))} /><img src={leadImgUrl(photoOf(hero, 'large'))} srcset={imgSrcset(srcsetOf(heroSrc!, ['medium', 'large']), heroBig)} sizes={HERO_SIZES} width={hero.width || undefined} height={hero.height || undefined} alt={heroAlt} style:max-width={heroOwn?.w} style:max-height={heroOwn?.h} loading="eager" fetchpriority="high" bind:this={leadImg} use:failedBeforeHydration={() => (heroFailed = true)} use:leadShape /></picture></a>{#if photos.length > 1}<a class="phpill" href="#{myPhotos.length ? 's-photos-open' : 's-photos'}">{photos.length} photographs ›</a>{/if}</div>
      <!-- Licence first, then the author's line, whether it was in cultivation, and the day observed, on one line (round
           sixty-two; outside review A12; round eighty-six, review W's W11); a licence the author's line contradicts is said. -->
      <a class="cred" href={hero.page ?? hero.url} rel="noopener">{#if heroCredit.lic}<span class="lic">{heroCredit.lic}{heroCredit.disagree ? '; the author\'s line names another licence' : ''}</span>{/if}<span class="by">{heroCredit.whoAlone}<span class="xtra">{markWords(hero) ? ` · ${markWords(hero)}` : ''}{#if hero.observedOn}{' · '}<span class="nobr">observed {hero.observedOn}</span>{/if}</span></span></a>
    </div>
  {:else if leadMap}
    <!-- Round 160 (the look hand-off's 54): no photograph, so the native range takes its place, 3 to 2, with a caption
         that says why. The letter in a box stays for tiles only. -->
    <div class="hero leadmap"><div class="lmbox">{@html leadMap}</div><p class="lmcap" id="leadmap-caption"><span class="long">No openly licensed photograph on file · the native range as Kew records it{#if d.occurrences.nOpenInRange}, with its {d.occurrences.nOpenInRange.toLocaleString('en-GB')} open record{d.occurrences.nOpenInRange === 1 ? '' : 's'}{/if}</span><span class="short">No openly licensed photograph on file · Kew's native range</span></p></div>
  {/if}
  <div class="idcard" class:nophoto={!hero}>
    <div class="who">
      <!-- The trail of the reference: the family, the genus, and where the species stands in the genus's row. -->
      <div class="crumbrow"><div class="viewsw" role="group" aria-label="How much of the page is open"><button type="button" class="vbrief" aria-pressed={!full} onclick={() => setView(false)}>Brief</button><button type="button" class="vfull" aria-pressed={full} onclick={() => setView(true)}>Full</button></div><p class="spcrumb plain"><span class="trail">{#if d.name.family}<a href="/family/{slugify(d.name.family)}">{d.name.family}</a>{' › '}{/if}{#if genusPage}<a href="/genus/{genusSlug}">{#if data.genusAt}<span class="cnt">{data.genusAt.of.toLocaleString('en-GB')} species here in{' '}</span>{/if}<i>{genusName}</i></a>{:else}<i>{genusName}</i>{/if}</span>{#if !collection.ready}<span class="yougrow1 hint" aria-hidden="true"><span>You grow 1</span>{' · '}<span class="accno">2026-0001</span>{' '}›</span>{/if}{#if collection.ready && mine.length}<!-- Round 186 (the review hand-off's 71.5): a species the reader grows says so on its first screen, drawn on the device once the collection opens, in a line that is there for every visitor. --><span class="yougrow1" id="you-grow"><a href="#s-cultivation">You grow {mine.length}</a>{#each mine.slice(0, 3) as a (a.id)}{' · '}<a class="accno" href={plantHref(a)} title={a.status !== 'growing' ? a.status : 'yours'}>{accNo(a)}</a>{/each}{#if mine.length > 3}<span class="more">{' '}+{mine.length - 3}</span>{/if}{' '}›</span>{/if}{#if gReports || gGuide}<a class="gchip hit" id="growers-chip" href="#s-growers">{#if gReports}<span class="gl">{gReports} {gReports === 1 ? "grower's guide" : "growers' guides"}</span><span class="gs">{gReports} guide{gReports === 1 ? '' : 's'}</span>{/if}{#if gReports && gGuide}{' · '}{/if}{#if gGuide}1 guide{/if} ›</a>{/if}</p></div>
      <h1 class="sci"><SpeciesName name={d.name.scientific} authorship={d.name.authorship} /></h1>
      <!-- Up to three common names, a middle dot between them; the rest a tap away (round 156). -->
      {#if common.length || d.name.status !== 'accepted'}<p class="vern">
        {#if common.length}{common.slice(0, 3).join(' · ')}{#if common.length > 3}{' '}<span class="restnames" id="names-rest" hidden={!namesOpen}>· {common.slice(3).join(' · ')}</span>{' '}<button type="button" class="linkish" aria-expanded={namesOpen} aria-controls="names-rest" onclick={() => (namesOpen = !namesOpen)}>{namesOpen ? 'fewer' : `${common.length - 3} more`}</button>{/if}{/if}
        {#if d.name.status === 'synonym' && d.name.acceptedName}· <span class="pill w">synonym of {d.name.acceptedName}</span>{:else if d.name.status !== 'accepted'}· <span class="pill">{d.name.status}</span>{/if}
      </p>{/if}
      <!-- Round 269 (UX-5 4.1, point 1; amendment 7): the identity line, Kew's life form and the native regions, from
           src/lib/ui/ref/identity-words.ts. -->
      <!-- Round 358 (Design, 4.2): the habitat zone ends the same line; it stood as a chip under it (round 178). -->
      {#if identity || zoneChip}<div class="idrow">{@html identity ?? ''}{#if zoneChip}{#if identity}{' · '}{/if}<span class="chip-usda" class:few={!zoneChip.label}>{#if zoneChip.label}<Term k="usda">{zoneChip.label}</Term>{' '}{/if}<a href={zoneChip.href} title={zoneChip.words}>{zoneChip.value}{#if zoneChip.words}<span class="vh">{zoneChip.words.startsWith(zoneChip.value) ? zoneChip.words.slice(zoneChip.value.length) : `: ${zoneChip.words}`}</span>{/if}</a></span>{/if}</div>{/if}
      <!-- Its other names, as the record holds them; the whole list under Names and registers (round eighty-seven). -->
      {#if (gbifOwn && d.name.gbif) || synonyms.length}<p class="also">Also called {#if gbifOwn && d.name.gbif}<i class="sciname">{d.name.gbif.scientific}</i> (GBIF's name){#if synonyms.length}{', '}{/if}{/if}{#each synonyms.slice(0, 2) as n, i (n)}{i ? ', ' : ''}<i class="sciname">{n}</i>{/each}{#if synonyms.length > 2}, and <a href="#s-registers">{synonyms.length - 2} more</a>{/if}.</p>{/if}
      <!-- Round 381: the parts Kew accepts within the species, never among its other names; all of them under Names and registers. -->
      {#if includes.shown.length}<p class="also" id="includes">Includes {#each includes.shown as n, i (n)}{i ? (i === includes.shown.length - 1 && !includes.more ? ' and ' : ', ') : ''}<i class="sciname">{n}</i>{/each}{#if includes.more}, and <a href="#s-registers">{includes.more} more</a>{/if}.</p>{/if}
      <!-- Round 115 (SPECIES 18 b): the page's classes as chips, each only where the page holds it (never "none"). Köppen
           leaves a phone's first screen (round 156); it stays in "Climate class and the Walter–Lieth diagram". -->
      {#if chipList.length}<p class="chips">{#each chipList as c (c.k)}<span class="chip chip-{c.k}">{#if c.term}<Term k={c.term}>{c.label}</Term>{:else}{c.label}{/if} <a href={c.href}>{c.value}</a></span>{/each}</p>{/if}
      {#if hybrid?.parents}<p class="small muted" id="hybrid-parents">A hybrid: <SpeciesName name={hybrid.parents} />, the parents Kew's World Checklist states for it (WCVP, RBG Kew).</p>{/if}
      <!-- Pills say a state that is not the usual one. -->
      {#if (d.climate.status === 'refused' && !unchecked) || (!photos.length && photoGaps)}
        <div class="pills">
          {#if !unchecked && d.climate.status === 'refused'}<NotChecked what="Climate" why={sentence(climDetail, 'A source did not answer when this page was built')} />{/if}
          {#if !photos.length && photoGaps}<NotChecked what={photoGaps.what} word={photoWord} why="{photoGaps.allUncredited ? `${photoGaps.names.join(' and ')} answered, but with no photograph credited under its licence` : photoGaps.clause} when this page was built." />{/if}
        </div>
      {/if}
    </div>
  </div>
  <!-- Round 379 (Design's reply 14, 3): on a phone the first quoted sentence stands under the names, held to three lines and
       cut, if at all, after a whole word with an ellipsis (Design's reply 15, 2), its source named there; "more" opens "What it is", where the
       whole quotation, its credit and its licence are. No quotation: nothing, and no room kept. -->
  {#if lineIn.quote}
    <div class="pquote" class:cut={lineIn.quote.length > 100} class:cut2={lineIn.quote.length > 170} id="first-quote"><div class="pqbox" bind:this={quoteBox}><p class="pqin"><span class="pqhold" data-t="…”" aria-hidden="true"><span class="pqroom" data-t="Wikipedia · {quoteMore}"></span></span>“{lineIn.quote}” <span class="pqroom" data-t="Wikipedia · {quoteMore}" aria-hidden="true"></span><span class="pqdots" data-t="…”" aria-hidden="true"><span class="pqroom" data-t="Wikipedia · {quoteMore}"></span></span></p></div><p class="pqsrc">Wikipedia · <a class="hit" href="#s-summary" onclick={(e) => goTab(e, 's-summary')}>{quoteMore}{' '}<span class="vh">of the quotation, in What it is</span></a></p></div>
  {/if}
  {#if glance || (!unchecked && d.climate.status !== 'refused')}
    <div class="sixw">
      {#if glance}
        <!-- Round 194: the six's figures by one reading of the record (`sixPropsOf`), as the front page draws its lead's. -->
        <HabitatLine {...sixPropsOf(d)!} trust={trust} {source} places={data.places} gauge={data.gauge} water={!!data.water} recordHref="#s-facts" back="/species/{d.slug}" year={sheet.year} {readerLat} units={u} fewHref="#few-records" href="#s-climate" coldHref={extremesShown ? '#hardiness' : '#s-climate'} besideHref="#set-beside" />
      {:else}
        <!-- No habitat climate: the band says the state and why, in the Climate section's words (round 103; rule 2). -->
        <HabitatLine months={[]} units={u} state={d.climate.status === 'pending' ? 'pending' : 'none'} why={climWhy} genus={genusClimate} />
      {/if}
    </div>
  {/if}
  <!-- Round 379 (Design's reply 14, 3): on a phone Add follows the six, and the other verbs stay with it on one line (reply 15, 3); wider, all stand in the lead. One of the two is drawn.
       Round 450 (the owner, 30 December 2026: the plant before the reader's own plants): a small outlined button, the others beside it, and Sow seed in Cultivation. -->
  <div class="topadd" id="top-add">{@render addOne()}{@render verbs(false)}</div>
  <!-- Round 358 (stage 1 of the first-visit rework, 4.3): what the site is, on a first visit, until "Got it". Under the
       six on a phone (Design's reply 2: the figures are what a first visit came for), under the name on a desktop. -->
  {#if stance}
    <div class="stance" id="stance">{@render whatItIs('stance-reports')}<button type="button" class="btn" onclick={gotIt}>Got it</button></div>
  {/if}
  {#if glance || (!unchecked && d.climate.status !== 'refused')}
    {#if glance}
      <!-- Round 265 (UX-3's round 109, item 2): one row under the units switch, every width, to Cultivation. Round 269 (UX-5 4.1,
           point 5): its own component, and on a phone before the brief (board 27). -->
      <div class="cmpw"><SetBeside climate={{ ...okClimate(), planted }} units={u} slug={d.slug} plants={mine} growing={growingN} flora={!!data.briefRows?.includes('ls-eflora-habitat')} plantsHref="/plants?q={encodeURIComponent(d.name.scientific)}" /></div>
    {/if}
  {/if}
  <!-- Round 270 (UX-5 4.3): the desktop's index of the sections, each row a link with its one fact at the right (indexFacts
       in closed-lines.ts). Not drawn under 900 px, where the sections' own rows are the navigation. -->
  <nav class="sindex" aria-label="Sections of this page">
    <a href="#s-summary" class:on={active === 's-summary'} onclick={(e) => goTab(e, 's-summary')}><span class="ixn">What it is</span>{#if facts.what}<span class="ixf">{facts.what}</span>{/if}</a>
    {#if d.climate.status === 'ok'}<a href="#s-climate" class:on={active === 's-climate'} onclick={(e) => goTab(e, 's-climate')}><span class="ixn">The year at the habitat</span></a>{/if}
    {#if coldDrawn}<a href="#hardiness" class:on={active === 'hardiness'} onclick={(e) => goTab(e, 'hardiness')}><span class="ixn">How cold it gets</span>{#if facts.cold}<span class="ixf">{facts.cold}</span>{/if}</a>{/if}
    <a href="#s-habitat" class:on={active === 's-habitat'} onclick={(e) => goTab(e, 's-habitat')}><span class="ixn">{recordedOnly ? 'Where it is recorded' : 'Where it grows wild'}</span>{#if facts.wild}<span class="ixf">{facts.wild}</span>{/if}</a>{#if data.ground}<a href="#s-ground" class:on={active === 's-ground'} onclick={(e) => goTab(e, 's-ground')}><span class="ixn">What it grows on</span>{#if data.ground.index}<span class="ixf">{data.ground.index}</span>{/if}</a>{/if}
    <a href="#{ix.cult}" class:on={active === 's-cultivation'} onclick={(e) => goTab(e, ix.cult)}><span class="ixn">Cultivation</span>{#if facts.growing}<span class="ixf">{facts.growing}</span>{/if}</a>
    {#if data.growers}<a href="#{ix.grow}" class:on={active === 's-growers'} onclick={(e) => goTab(e, ix.grow)}><span class="ixn">Growers' guides</span>{#if data.growers.cards?.length}<span class="ixf">{data.growers.cards.length}</span>{/if}</a>{/if}
    {#if data.published}<a href="#s-published" class:on={active === 's-published'} onclick={(e) => goTab(e, 's-published')}><span class="ixn">{data.published.name}</span><span class="ixf">{data.published.n || ''}</span></a>{/if}
    {#if photos.length}<a href="#s-photos" class:on={active === 's-photos' || active === 's-photos-open'} onclick={(e) => goTab(e, 's-photos')}><span class="ixn">{photos.length === 1 ? 'Photograph' : 'Photographs'}</span>{#if facts.photos}<span class="ixf">{facts.photos}</span>{/if}</a>{/if}
    {#if data.siblings.length || data.near.length || unchecked}<a href="#s-related" class:on={active === 's-related'} onclick={(e) => goTab(e, 's-related')}><span class="ixn">Related</span>{#if facts.related}<span class="ixf">{facts.related}</span>{/if}</a>{/if}
    <a href="#s-registers" class:on={active === 's-registers'} onclick={(e) => goTab(e, 's-registers')}><span class="ixn">Names &amp; registers</span>{#if facts.registers}<span class="ixf">{facts.registers}</span>{/if}</a>
    {#if papers.length || (refused('openalex') && !litOff)}<a href="#{ix.lit}" class:on={active === 's-research'} onclick={(e) => goTab(e, ix.lit)}><span class="ixn">Literature</span>{#if facts.literature}<span class="ixf">{facts.literature}</span>{/if}</a>{/if}
    <a href="#s-facts" class:on={active === 's-facts'} onclick={(e) => goTab(e, 's-facts')}><span class="ixn">The record</span></a>
  </nav>
  </div>
  <div class="rcol">
  <div class="lead">
    {#if d.key && data.growers}{@const gn = data.growers.cards?.length ?? 0}
      <!-- Round 358 (4.7): what growers have written of this plant, in one card before the verbs; the section is below. -->
      <!-- Round 379 (Design's reply 14, 3): with nothing written yet, one line on a phone. What is written comes with the page, so neither turns into the other as it opens. -->
      <div class="gcard" class:none={data.growers.cards !== null && !gn && !data.growers.guide} id="growers-card"><div><h2 class="gch">Growers' guides</h2><p>{#if data.growers.cards === null}The guides could not be loaded.{:else if gn}{`${guidesCounted(gn, lostAmong(data.growers.cards.map((c) => c.report)))}.`}{:else if data.growers.guide}A longer guide covers it.{:else if data.growers.relatives}{@const rel = data.growers.relatives}<span class="gwide">None to this plant yet.{' '}</span><span class="gslim">:{' '}</span><a href={rel.href} id="growers-card-genus">{`${rel.n} ${rel.n === 1 ? 'guide' : 'guides'} to other ${rel.genus} ›`}</a><span class="gslim">.{' '}</span>{:else}<span class="gwide">Guides are just opening. None to this plant yet.</span>{/if}</p>{#if data.growers.lines.length}<!-- Round 411: what the first three say, worked out by the server; it said only that they are signed and dated. --><ul class="gthree">{#each data.growers.lines as l (l.rid)}<li><a href="/guides/{l.rid}">{#if l.opening}<b>“{l.opening}”</b>{' '}{/if}<span class="gwho">{l.what}</span></a></li>{/each}</ul>{/if}</div>{#if gn || data.growers.guide}<a class="btn" href="#s-growers">Read {gn === 1 && !data.growers.guide ? 'it' : 'them'}</a>{:else if data.growers.cards !== null}<a class="btn" href="/guides/write?species={d.slug}">Write the first</a>{/if}</div>
    {/if}
    <!-- The one filled button, the reader's own plants beside it, and the other verbs as quiet links (round fifty, 3; round 156). -->
    <div class="acts">
      {@render addOne()}
      {@render verbs(true)}
      <!-- Round 280 (the layout-shift audit, 10): the plants compared with it come after the verbs, so their arrival moves none. -->
      {#if compared.length}
        <span class="vern mine compared" id="compared-plants">Compared with this species: {#each compared.slice(0, 3) as a (a.id)}<a class="accno" href={plantHref(a)} title={a.taxonName}>{accNo(a)}</a>{/each}{#if compared.length > 3}<span class="more">+{compared.length - 3}</span>{/if}</span>
      {/if}
    </div>
    <!-- Round 114 (SPECIES 18 d): the six answers read aloud, fixed sentences filled from the page's figures, each figure's
         source on the line under it, in the HTML the server sends. None on a page without a habitat climate. -->
    {#if !brief && fromLine}
      <!-- Round 160 (the look hand-off's 54): on a page with no habitat climate, where it is from, in fixed words filled by
           rule, Kew's own words quoted and never reworded, each part only where Kew gives it. Departs from round 18 d,
           which gave such a page no block; its title and description are as round 18 d left them. -->
      <section class="brief" aria-labelledby="from-h"><h2 id="from-h" class="brief-h">Where it is from</h2><p class="brieftext">Native to <b>{fromLine.places}</b>.{#if fromLine.kew}{' '}In Kew's words: {fromLine.kew}.{/if}</p><p class="briefsrc">{fromLine.src}</p></section>
    {/if}
    {#if brief}<section class="brief" aria-labelledby="brief-h"><h2 id="brief-h" class="brief-h">Habitat in brief</h2>{#snippet runsOf(rs: typeof brief.runs)}{#each rs as r, i (i)}{#if r.i}<i>{r.t}</i>{:else if r.b}<b>{r.t}</b>{:else}{r.t}{/if}{/each}{/snippet}{#if briefParts?.rest.length}<!-- Round 265 (item 3): under 700 px the first sentence, whole, then "more": a checkbox laid over its word, so the word is
         what a finger and the keyboard reach (no script, no flash). --><p class="brieftext">{@render runsOf(briefParts.first)}<span class="brest">{' '}{@render runsOf(briefParts.rest)}</span>{' '}<label class="briefml"><input type="checkbox" id="brief-more" class="briefmore" aria-label="Show the rest of the brief" /><span aria-hidden="true">more</span></label></p>{:else}<p class="brieftext">{@render runsOf(brief.runs)}</p>{/if}<p class="briefsrc">{brief.sources.join(' · ')}</p></section>{/if}
    {#if data.briefRows}<div id="flora-brief">{@html data.briefRows}</div>{/if}<!-- round 425 -->
    <!-- Round 276 (UX-4's 111): the Red List's line under the brief, its words the server's (`redListView`). -->
    {#if redListTaken}<p class="rlbrief" id="redlist-brief">{redListTaken.brief} <a href="#conservation">The record</a>{redListTaken.briefRest}</p>{/if}
  </div>
  {#if unchecked}
    <!-- Why GBIF's records were not asked, said once, under the name (round eighty-two; round eighty-four, P7; A10). -->
    <div class="notice" id="records-unchecked"><p><b>GBIF's records not asked.</b> {#if data.heldUnder?.length}GBIF files this species' names under {#each data.heldUnder as h, i}{i ? (i === data.heldUnder.length - 1 ? ' and ' : ', ') : ''}<a href="/species/{h.slug}"><i>{h.name}</i></a>{/each}, where its records are.{' '}{/if}So this page has no record map, no habitat climate and no cultivation sheet. The range is Kew's. Not a statement that none exist.</p><details class="why unchecked-why"><summary>Why</summary><div class="whybody">{noSentence} <a class="help" href="/about/how#no-gbif-key">How</a>.</div></details></div>
  {/if}

  <!-- "On this page", in the page's three acts (round 157, the look hand-off's 51); on a desktop it stays at the top of the
       window as the page scrolls and marks the section in view. -->
  <nav class="tabs" aria-label="Sections">
    <span class="otp" aria-hidden="true">On this page</span>
    <a href="#s-summary" class:on={active === 's-summary'} onclick={(e) => goTab(e, 's-summary')}>What it is</a>
    <span class="actsep" aria-hidden="true"></span>
    {#if coldDrawn}<a href="#hardiness" class:on={active === 'hardiness'} onclick={(e) => goTab(e, 'hardiness')}>How cold</a>{/if}
    {#if d.climate.status === 'ok'}<a href="#s-climate" class:on={active === 's-climate'} onclick={(e) => goTab(e, 's-climate')}>The year</a>{/if}
    <a href="#s-habitat" class:on={active === 's-habitat'} onclick={(e) => goTab(e, 's-habitat')}>Where it grows</a>{#if data.ground}<a href="#s-ground" class:on={active === 's-ground'} onclick={(e) => goTab(e, 's-ground')}>Grows on</a>{/if}
    <span class="actsep" aria-hidden="true"></span>
    <a href="#s-cultivation" class:on={active === 's-cultivation'} onclick={(e) => goTab(e, 's-cultivation')}>Cultivation</a>
    {#if data.growers}<a href="#s-growers" class:on={active === 's-growers'} onclick={(e) => goTab(e, 's-growers')}>Growers' guides{#if data.growers.cards?.length}{' '}<span class="tabn">{data.growers.cards.length}</span>{/if}</a>{/if}
    {#if data.published}<a href="#s-published" class:on={active === 's-published'} onclick={(e) => goTab(e, 's-published')}>{data.published.name}{#if data.published.n}{' '}<span class="tabn">{data.published.n}</span>{/if}</a>{/if}
    <span class="actsep" aria-hidden="true"></span>
    {#if photos.length}<a href="#s-photos" class:on={active === 's-photos' || active === 's-photos-open'} onclick={(e) => goTab(e, 's-photos')}>{photos.length === 1 ? 'Photograph' : 'Photographs'}</a>{/if}
    {#if data.siblings.length || data.near.length || unchecked}<a href="#s-related" class:on={active === 's-related'} onclick={(e) => goTab(e, 's-related')}>Related</a>{/if}
    <a href="#s-registers" class:on={active === 's-registers'} onclick={(e) => goTab(e, 's-registers')}>Names</a>
    {#if papers.length || (refused('openalex') && !litOff)}<a href="#s-research" class:on={active === 's-research'} onclick={(e) => goTab(e, 's-research')}>Literature</a>{/if}
    <a href="#s-facts" class:on={active === 's-facts'} onclick={(e) => goTab(e, 's-facts')}>The record</a>
  </nav>

  <!-- Act one, the plant: "What it is" (round 157, the look hand-off's 51). At the left the quotation and its credit, its
       revision, day and any redirect a tap away; at the right Family, Described by, Native to with Kew's file, the life form
       in Kew's words and the group, each only where held. -->
  <section class="whatsec sband b-plain" aria-labelledby="s-summary">
    <!-- Round 265 (item 10): one link for the whole page at once, under 700 px. Each section it opens or closes is kept as
         the reader's own choice (item 9). -->
    <Fold id="s-summary" line={lines.what} anchors={['summary-source', 'summary-conserve', 'group-chip', 'kew-cited', 's-genus']}>{#snippet heading()}What it is{/snippet}
    <div class="whatcols" class:nosum={!d.summary && !refused('wikipedia')}>
      {#if d.summary || refused('wikipedia')}<div class="whatq">
        {#if d.summary}<p class="whattext">{whatCut.head}{#if whatCut.rest}{' '}<span id="what-rest" hidden={!whatOpen}>{whatCut.rest}</span>{' '}<button type="button" class="linkish" aria-expanded={whatOpen} aria-controls="what-rest" onclick={() => (whatOpen = !whatOpen)}>{whatOpen ? 'less' : 'more'}</button>{/if}</p>
          <!-- Rule 4: the source's name, the licence's name and its link stay outside the fold; the revision, the day and any redirect inside. -->
          <p class="small muted" id="summary-source">Quoted from <a href={d.summary.url} rel="noopener">Wikipedia, "{d.summary.title}"</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener license">{d.summary.licence}</a>{#if d.summary.removed?.length}, {debrisWords(d.summary.removed)}{/if}{' · '}<button type="button" class="linkish" aria-expanded={revOpen} aria-controls="summary-rev" onclick={() => (revOpen = !revOpen)}>revision and day read</button><span id="summary-rev" hidden={!revOpen}>{' '}({summaryWhat(d.summary).replace(/^,\s*/, '')}{#if summaryRev.rev}{summaryWhat(d.summary) ? ', ' : ''}{#if summaryRev.href}<a href={summaryRev.href} rel="noopener">revision {summaryRev.rev}</a>{:else}revision {summaryRev.rev}{/if}{/if}{#if summaryRev.day}, read <span class="nobr">{summaryRev.day}</span>{/if}{#if summaryOlderName(d.summary.title, d.name)}; {summaryOlderName(d.summary.title, d.name)}{:else if sumRoute}; {#if sumRoute.route}{sumRoute.route}{:else}its title is not this plant's name, and the build quotes such an article only on a stated proof (<a class="help" href="/about/how#summary">which</a>){/if}{/if})</span>{#if excerpt?.more || d.summary.cut}{' · '}<a class="more hit" href={d.summary.url} rel="noopener">More on Wikipedia ›</a>{/if}</p>
          {#if conserveSaid}<p class="small muted" id="summary-conserve">On its conservation status, see <a href="#conservation">The record</a>: {conserveSaid}.</p>{/if}
        {:else if refused('wikipedia')}<div class="notice"><b>{d.upstream['wikipedia']?.status === 'skipped' ? 'Not asked.' : 'Not checked.'}</b> Wikipedia {notAnswered(d.upstream['wikipedia']?.status)} when this page was built. Not a statement that it has no article.</div>
        {/if}
      </div>{/if}
      <dl class="whatlist">
        {#if d.name.family}<div><dt>Family</dt><dd><a class="hit" href="/family/{slugify(d.name.family)}">{d.name.family}</a></dd></div>{/if}
        <div><dt>Described by</dt><dd>{d.name.authorship ?? (isAutonymName(d.name.scientific) ? 'no author of its own: an autonym, named by its species' : 'authorship not stated by the backbone')}</dd></div>
        <div><dt>Native to</dt><dd>{#if d.distribution.native.length}{#each d.distribution.native as r, i (r.name)}<span class="foldrest" hidden={i >= FOLD_AT && !listsOpen.native}>{i ? ', ' : ''}{#if regionHref(r.name)}<a class="hit" href={regionHref(r.name)}>{unitName(r.name)}</a>{:else}{unitName(r.name)}{/if}</span>{/each}{@render more('native', d.distribution.native.length)}{asCultigen}{#if (d.name as { kew?: { file?: string } }).kew?.file}<span class="src">{' · '}Kew's World Checklist, file of {(d.name as { kew?: { file?: string } }).kew?.file}</span>{:else}<span class="src">{' · '}{d.distribution.source}</span>{/if}{#if site.loaded && site.current && Object.keys(data.regionSlugs).length}{#await import('$lib/ui/ref/NativeHere.svelte') then { default: NativeHere }}<NativeHere lat={site.current.lat} lon={site.current.lon} slugs={Object.values(data.regionSlugs)} />{/await}{/if}{:else}<span class="src">{distWords}</span>{/if}</dd></div>
        <!-- Round 277 (UX-4's 112): the ecoregion holding most of its wild records' places, the row drawn by the server, and
             after it the list sources' rows of "What it is" (round 291). After Group since round 305 (the reviewer's reply
             11, part 1: Family, Described by, Native to, Life form, its traits, Group, Ecoregion, the lists' rows, Your plants).
             Drawn at the end of the Group line, with no whitespace of its own; the empty tag here keeps the whitespace
             the row's old place had, so a page with no ecoregion is the same in every byte as before the move. -->
        {@html ''}
        {#if d.distribution.kew?.lifeform || data.lifeRow}<div><dt>Life form</dt><dd>{#if d.distribution.kew?.lifeform}“{d.distribution.kew.lifeform}”<span class="src">{' · '}in Kew's words</span>{/if}{#if data.lifeRow}{@html data.lifeRow}{/if}</dd></div>{/if}{#if data.traitRows}{@html data.traitRows}{/if}
        {#if sheet.arch}<div><dt>Group</dt><dd><a class="grouped hit" id="group-chip" href="#s-cultivation">{groupLine(sheet.arch)}</a></dd></div>{/if}{@html data.ecoRow ?? ''}
        <!-- Round 265: the row stays when the record is read, and says what it holds; it was taken out for a reader with the
             plant, about 2.5 s after load under WebKit's load, and everything below it moved up 62 px (r257d's click met the
             section where the button had been). -->
        <div id="your-plants-row"><dt>Your plants</dt><dd>{#if collection.ready && mine.length}<a class="hit" href="/plants?q={encodeURIComponent(d.name.scientific)}">{mine.length === 1 ? 'One' : mine.length} in your record</a>{' · '}<a class="hit" href="/plants/new?{addQuery}" onclick={(e) => addLeavesExample(e, `/plants/new?${addQuery}`)}>Add another</a>{:else}<a class="hit" href="/plants/new?{addQuery}" onclick={(e) => addLeavesExample(e, `/plants/new?${addQuery}`)}>Add one</a>{/if}{#if data.siblings.length || data.near.length}{' · '}<a class="hit" href="#s-related">related species</a>{/if}</dd></div>
      </dl>
    </div>
    {#if cited}<p class="small muted" id="kew-cited">{cited}</p>{/if}
    <!-- Round 265 (UX-3's round 109, item 4): the loose block between sections, "About the genus", sits inside What it is. -->
  {#if data.genusRecord?.status === 'ok' && data.genusRecord.summary && !genusRepeats}
    <h2 class="sec" id="s-genus">About the genus · <i>{genusName}</i></h2>
    <div class="sumbody"><p>{genusExcerpt?.text}{#if genusExcerpt?.more}{' '}<a class="more hit" href={data.genusRecord.summary.url} rel="noopener">More on Wikipedia ›</a>{/if}</p></div>
    <p class="small muted">Quoted from <a href={data.genusRecord.summary.url} rel="noopener">Wikipedia, "{data.genusRecord.summary.title}"</a>{summaryWhat(data.genusRecord.summary)}{#if genusRev.rev}, {#if genusRev.href}<a href={genusRev.href} rel="noopener">revision {genusRev.rev}</a>{:else}revision {genusRev.rev}{/if}{/if}{#if genusRev.day}, read <span class="nobr">{genusRev.day}</span>{/if}, <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener license">{data.genusRecord.summary.licence}</a>{#if data.genusRecord.summary.removed?.length}, {debrisWords(data.genusRecord.summary.removed)}{/if}.</p>
  {:else if data.genusRecord && ['refused', 'error', 'skipped'].includes(data.genusRecord.status as string)}
    <!-- The build wrote 'refused' for a refusal and for an error alike, and the detail says which ("refused: …" or
         "error: …"); this said every one as "did not answer" (round sixty-seven; triage-66 P5, S-F10). -->
    {@const gst = (data.genusRecord.status as string) === 'error' || /^error\b/.test(data.genusRecord.detail ?? '') ? 'error' : (data.genusRecord.status as string) === 'skipped' ? 'skipped' : 'refused'}
    <h2 class="sec" id="s-genus">About the genus · <i>{genusName}</i></h2>
    <div class="notice"><b>{gst === 'skipped' ? 'Not asked.' : 'Not checked.'}</b> Wikipedia {notAnswered(gst)} for the genus when this page was built. Not a statement that it has no article.</div>
  {/if}
    </Fold>
  </section>



  {#if d.upstream['gbif.accepted']?.detail}
    <p class="small muted">This page was reached by a name the GBIF Backbone lists as a synonym: {d.upstream['gbif.accepted'].detail}.</p>
  {/if}

  <!-- Round 157 (the look hand-off's 51): the habitat's data first, then what growers have found, then the rest. Each act's
       label is not a heading; each section is an h2 on its own band. -->
  <section class="sband b-cool" id="s-act-habitat">
  <p class="actlab" aria-hidden="true">Its habitat</p>
  {#if d.climate.status === 'ok'}
    <!-- The habitat's hardiness, its two scales beside "neither is a tested hardiness of the plant"; the grower's own place
         against the cold floor under it (round fifty, 3; under the figures until round 106). -->
    {#if coldDrawn}<Fold id="s-cold" hid="hard-t" hclass="hsec" line={lines.cold} anchors={['hardiness', 'rhs-night', 'zone-why']}>{#snippet heading()}How cold it gets{/snippet}
        <Hardiness heading={false} food={!!data.food} outside={data.outside === 'spot'} alike={d.climate.alike ?? null} land={d.climate.landFraction ?? null} records={d.climate.records} hardiness={d.hardiness} {extremesShown} {zoneWhy} units={u} extremes={d.climate.extremes ?? null} cellElevation={d.climate.status === 'ok' ? (d.climate.src.elevation ?? null) : null} cellM={groundM} heights={d.climate.status === 'ok' ? d.climate.elevationRange : null} cells={d.climate.status === 'ok' ? d.climate.cells : null} snowDays={d.climate.status === 'ok' ? (d.climate.snowDays ?? null) : null} freezeThaw={d.climate.status === 'ok' ? (d.climate.freezeThaw ?? null) : null} />{#if data.coldLine}<div class="spotcold" data-units={u}>{@html data.coldLine}</div>{/if}
    </Fold>{/if}
    {#if placeLine}
      <a class="placeline" href={placeLine.href}>{placeLine.text}<span class="chev">›</span></a>
    {/if}
  {:else}
  <!-- Round 256 (the UX hand-off's 93.3): with no habitat climate the band holds why, under its label (it held the label and nothing, and the fold followed in a white block, like a section that failed to load). -->
  <!-- Round 160 (the look hand-off's 54): with no habitat climate, "How cold it gets" and "The year at the habitat" are not
       drawn; what this section said, in full, is the fold the band under the name opens. -->
  <!-- Open where a source refused: no band under the name says so for that state, and rule 2's statement is not folded away. -->
  <details class="figures" id="s-climate" open={d.climate.status === 'refused' && !unchecked}><summary>Why there is no habitat climate</summary>
  {#if unchecked}
    <div class="notice" id="no-gbif-climate">No habitat climate: it is read only from GBIF's records (<a href="#records-unchecked">see the note at the top</a>).</div>
  {:else if d.climate.status === 'pending'}
    <div class="cult"><div class="none">Pending: the habitat climate for this species has not been derived yet{d.climate.detail ? ` (${d.climate.detail})` : ''}. Not a statement that none exists.</div></div>
  {:else if d.climate.status === 'refused'}
    <!-- Said "not checked" once, by the mark under the name; here, why (round eighty-four; A10). -->
    <div class="notice" id="climate-refused"><b>No habitat climate shown.</b> {sentence(climDetail, 'An upstream source did not answer when this page was built')} This is not a statement that no climate exists.</div>
  {:else}
    <div class="cult"><div class="none">No habitat climate can be derived: {noneWhy(d.climate.detail)}{#if d.occurrences.nVague}{' '}{d.occurrences.nVague} of the {d.occurrences.nOpenInRange + (d.occurrences.nRestrictedInRange ?? 0)} {rangeWords('in-range records')} {d.occurrences.nVague === 1 ? 'is' : 'are'} placed only roughly (to worse than 10&nbsp;km, or with no stated accuracy), too roughly to read a climate at, though {d.occurrences.nVague === 1 ? 'it counts' : 'they count'} for the map and its marker (<a class="help" href="/about/how#records">which records count</a>).{/if}</div></div>
  {/if}
  </details>
  {/if}
  </section>
  {#if d.climate.status === 'ok'}
  <section class="sband b-plain yearsec">
  <!-- Round 158 (the look hand-off's 52): "The year at the habitat", its subtitle naming the source, its period and the
       count of cells; the units switch is in the panel's one toolbar. -->
  <Fold id="s-climate" line={lines.year} picture={yearStrip} anchors={['one-chart-fold', 'year-lines', 'climate-class-fold', 'climate-sub', 'coarse-records', 'few-records', 'food-note', 'year-hemi']}>{#snippet heading()}The year at the habitat{/snippet}
    <p class="secsub" id="climate-sub">The median of each month across the range, with the 10th to 90th percentile shaded. CHELSA V2.1, 1981–2010 · {d.climate.cells.toLocaleString('en-GB')} {coarse ? 'areas' : 'cells'}.</p>
    {#if coarse}<p class="notice small" id="coarse-records">{coarseSentence(coarse, d.climate.records, planted)} <a class="help" href="/about/how#coarse">The rule</a>.</p>{/if}<!-- round 108 -->
    {#if few}<p class="notice small" id="few-records">{fewRecordsSentence(few, kewArea, planted)} <a class="help" href="/about/how#few">The rule</a>.</p>{/if}{#if data.food}<p class="notice small" id="food-note">{data.food} <a class="help" href="/about/how#{data.outside ? 'range-words' : 'food'}">The rule</a>.</p>{/if}<!-- linked to its rule, as the other notices are (round eighty-six; review P's P11) -->
    <!-- Round 118 (SPECIES 19): the year panel, three charts and four thin rows on one month axis, Chart | Table, the halves. -->
    <Late name="YearPanel" props={() => ({ months: okClimate().months, p10: okClimate().p10, p90: okClimate().p90, lat: okClimate().at.lat, shift: myShift, ask: askSide, own: ownMonths, floorC: okClimate().extremes?.minP01 ?? null, yearLowC: meanOfLows(okClimate().extremes?.lows), alike: okClimate().alike ?? null, land: okClimate().landFraction ?? null, annualMm: okClimate().annualRain?.p50 ?? null, high: rainHigh, records: okClimate().records, planted, units: u, year: sheet.year ?? null, dossierKey: d.key, name: d.name.scientific, src: `CHELSA V2.1, 1981–2010; ${count(okClimate().cells)} ${coarse ? 'areas' : 'cells'}`, plants: mine, slug: d.slug, busFrom, table: yearKept.table, halvesOpen: yearKept.halves, keep: (o: Partial<typeof yearKept>) => { yearKept = { ...yearKept, ...o }; } })} />
    {#if glance && sheet.year}
      <!-- One line on whose months are shown (round 158). -->
      <p class="small muted yhemi" id="year-hemi">{#if !sheet.year.shiftable}The habitat's own months: it lies too near the equator, or its warmth changes too little, for them to be moved to your hemisphere.{:else if askSide}The habitat's own months ({sheet.year.south ? 'southern' : 'northern'} hemisphere){ownMonths ? ', as you last chose. "My months" above asks which hemisphere you grow in.' : '.'}{#if !ownMonths}{' '}<HemiChoice />{/if}{:else}{myShift && ownMonths ? `The habitat's own months (${sheet.year.south ? 'southern' : 'northern'} hemisphere), as you last chose. "My months" above moves the charts six months, into yours.` : myShift ? 'Your hemisphere is not the habitat\'s, so the charts are moved six months, into yours. "Its months" above shows the habitat\'s own, and "Show in my months" turned off does so in the folded chart.' : 'Your hemisphere is the habitat\'s, so its months are yours.'}{' '}{#if readerFrom === 'site'}Your hemisphere from your location.{:else if readerFrom === 'cookie'}Your hemisphere as this device keeps it.{:else if readerFrom === 'places'}Your hemisphere from your spaces.{:else}<HemiChoice />{/if}{/if}</p>
    {/if}
    <details class="figures" id="one-chart-fold">
      <summary>The year as one chart</summary>
    <Late name="Climograph" props={() => ({ name: d.name.scientific, south: sheet.year?.south ?? null, shift: myShift, ask: askSide, own: ownMonths, climate: { areas: !!coarse, months: okClimate().months, p10: okClimate().p10, p90: okClimate().p90, cells: okClimate().cells, extremes: okClimate().extremes ?? null, lowNote: lowNoteOf({ ...okClimate(), planted }), outside: data.outside === 'spot', rainNote: rainTail(rainHigh) } })} /><!-- named: round fifty-eight; the accessibility review; its calendar named, round sixty -->
    </details>
    {#if glance}
      <!-- The year's reading by the rain and temperature rules, and the months of rain, in a fold (round 158). -->
      <details class="figures yearlines" id="year-lines">
        <summary>How the rain and temperature rules read it</summary>
        {#if seasonRow?.plain?.lead}<p class="small">{seasonRow.plain.lead} <span class="src">{seasonSrc}</span>{#if seasonHow}{' '}<a class="help" href="/about/how#year">{seasonHow}</a>{/if}</p>{/if}
        <p class="small muted">{glance.wetMonths === 0 ? `No month of ${ruleRain(25, u)} or more` : `${glance.wetMonths} month${glance.wetMonths === 1 ? '' : 's'} of ${ruleRain(25, u)} or more`} in the median year, CHELSA.</p>
      </details>
    {/if}
    {#if koppenShown}
      <details class="figures" id="climate-class-fold">
        <summary>Climate class and the Walter–Lieth diagram</summary>
        <Late name="Koppen" props={() => ({ koppen: d.koppen, months: okClimate().months, cells: okClimate().cells, areas: !!coarse, src: srcWords(okClimate().src.normals), south: sheet.year?.south ?? null, units: u })} />
      </details>
    {/if}
    <!-- "Figures by month" is the year panel's Table since round 118 (SPECIES 19). -->
    {#if d.climate.hemispheres}
      {@const hs = d.climate.hemispheres}
      {@const other = hs.used === 'north' ? hs.south : hs.north}
      {@const eq = hs.equatorial ?? Math.max(0, d.climate.cells - (hs.used === 'north' ? hs.north : hs.south))}
      <!-- One string: a block's boundary comment ate the space before "and", and the page printed "northand" (round thirty-seven, R2-2). The boundary is "at least 10°", as the split counts it (>= 10). -->
      {@const remain = `the ${hs.used === 'north' ? hs.north : hs.south} at least 10° ${hs.used}${eq ? ` and the ${eq} within 10° of the equator, which stay in either way` : ''}`}
      <p class="notice small" id="hemispheres">Records on both sides of the equator: the {other} {other === 1 ? 'cell' : 'cells'} at least 10° {hs.used === 'north' ? 'south' : 'north'} of it {other === 1 ? 'has' : 'have'} seasons six months apart and {other === 1 ? 'is' : 'are'} left out, not combined into a year no place has. These figures are across the {d.climate.cells} cells that remain: {remain}.</p>
    {/if}
    {#if d.climate.extremesLapse}
      <!-- Round eighty, A: extremes whose correction for elevation is beyond a lapse rate's reach, or whose nights and the habitat's months disagree, are not used (round eighty-four: `lapseCause`). -->
      <!-- Round eighty-four (D1, S1, A3, B2): the cause that applied, in its own words, from the same rule the parser sets
           them aside by; the reader's units throughout. -->
      <p class="notice small" id="lapsecell"><b>No cold floor read.</b> The daily extremes were set aside: {lapseSetAside({ months: d.climate.months, extremes: d.climate.extremesLapse }, u) ?? 'they did not pass the checks a cold floor is read through'}. The coldest month's mean nightly low is shown in its place, and is not a floor. What the weather cell gave over {d.climate.extremesLapse.years} years{d.climate.extremesLapse.lapseAppliedM ? ', after its correction for elevation' : ''}: lowest night {temp(d.climate.extremesLapse.minAbs, u, 1)}, 1-in-100 night {temp(d.climate.extremesLapse.minP01, u, 1)}. <a class="help" href="/about/how#set-aside">How the checks work</a>.</p><!-- to the checks' own rules, not the floor's (round eighty-six; review P's P11) -->
    {/if}
    {#if readsAsSea(d.climate.months)}<p class="notice small" id="sea-air"><b>Reads like sea air.</b> {seaAirWords(u === 'us')}</p>{/if}
    {#if d.climate.extremesSea && d.climate.landFraction != null}
      <p class="notice small" id="seacell">The daily extremes were read at a NASA POWER cell that is {Math.round(d.climate.landFraction * 100)}% land. Neither the typical spot nor the next candidates (the cells whose coldest month's mean nightly low is within 2&nbsp;°C of the median across cells) are in a POWER cell that is mostly land. The rule takes a cold floor only from a cell that is mostly land, so none is taken for this species. Nor is the coldest month's mean nightly low taken as one: it is a mean of a month's lows, not its coldest night. What that cell gave over {d.climate.extremesSea.years} years: absolute minimum {temp(d.climate.extremesSea.minAbs, u, 1)}, 1st-percentile night {temp(d.climate.extremesSea.minP01, u, 1)}, 1-in-100 hot day {temp(d.climate.extremesSea.maxP99, u, 1)}. <a class="help" href="/about/how#extremes">The rule</a>.</p><!-- the chart's name for the hot day, and the rule linked (round eighty-six; W9, P11) -->
    {/if}
    <!-- "a typical spot in the range" and "across the range", the glossary's words (round fifty-eight; the accessibility review). -->
    <details class="why">
      <summary>How this section is made</summary>
      <div class="whybody">
      {#if coarse}Each figure is the median across the {count(d.climate.cells)} areas of the {count(d.climate.records)} {data.food ? '' : 'wild '}spots placed only to within {coarse.km}&nbsp;km, each area the mean of the land <Term k="cell">cells</Term> around it, with the <Term k="range">10th–90th percentile span</Term> across those areas under it where it differs. No cold floor or other daily extreme is derived from such spots. The typical area, near {d.climate.at.lat}, {d.climate.at.lon}, is the one whose coldest month is nearest the median.
      {:else}Each figure is the median across the {count(d.climate.cells)} grid <Term k="cell">cells</Term> {#if d.climate.seaCells}on land that hold in-range records ({count(d.climate.records)} {data.food ? '' : 'wild '}spots in those cells; {d.climate.seaCells} more {d.climate.seaCells === 1 ? 'cell holds' : 'cells hold'} records but no land by the elevation layer, so those records sit at sea and the {d.climate.seaCells === 1 ? 'cell is' : 'cells are'} left out){:else}holding the {count(d.climate.records)} {data.food ? '' : 'wild '}spots{/if}, with the <Term k="range">10th–90th percentile span</Term> across those cells under it where it differs. A dash is a month one or more of those cells has no figure for in the grid (a variable CHELSA does not carry there), so no median is taken rather than one over fewer cells. Extremes and elevation were read at <Term k="typicalSpot">{data.outside === 'spot' ? "a spot outside Kew's words for the range" : 'a typical spot in the range'}</Term>, {d.occurrences.pointsRounded ? 'rounded to 0.1°' : `cell ${d.climate.cell}`} ({d.climate.at.lat}, {d.climate.at.lon}).{@const spot = chosenOf(d)}{#if spot}{' '}{chosenWords(spot)}{/if}{#if d.climate.readInPart}{' '}{IN_PART}{:else if d.occurrences.part === 'sample'}{' '}{ONE_IN_FORTY}{/if}{/if}
      {#if d.climate.extremes}Over {d.climate.extremes.years} years there: absolute minimum {temp(d.climate.extremes.minAbs, u, 1)}{lowTail(d.climate.records, isPartSea(d.climate.landFraction), !!data.food)}, 1st-percentile night {temp(d.climate.extremes.minP01, u, 1)}{lowTail(null, isPartSea(d.climate.landFraction))}, 99th-percentile day {temp(d.climate.extremes.maxP99, u, 1)}.{/if}{#if u === 'us'}{' '}Shown in Fahrenheit and inches. The sources measure in °C and mm.{/if}
      Each small chart under the year is scaled to this species, from its lowest figure to its highest (10th to 90th percentile included), and never tighter than {SPAN_WORDS}. The two ends of its scale are printed at its right edge. {airErrorWords(d.climate.months.every((m) => m.cloudPct != null))} <a class="help" href="/about/how#air-error">Where that is from</a>
      Normals: {srcWords(d.climate.src.normals)}. Across the range: {srcWords(rangeWords(d.climate.src.envelope))}.{#if d.climate.src.extremes}{' '}Extremes: {srcWords(d.climate.src.extremes)}.{/if}{#if d.climate.src.elevation}{' '}Elevation: {srcWords(d.climate.src.elevation, u)}.{/if}
      </div>
    </details>
  </Fold>
  </section>
  {/if}
  {#snippet evidenceBody()}

    <summary>Evidence used, and what was left out</summary>
  <div class="factgrid" id="evidence-grid">
    <!-- Round 117 (SPECIES 22): the ground, as the Ground answer gives it, with what is not read yet (rule 2). -->
    {#if d.climate.status === 'ok'}<div class="wide" id="ground"><b>Ground</b>{#if groundM != null}{elev(groundM)}, the elevation of the typical cell<span class="small muted">{' · '}ETOPO 2022, the cell's mean</span>{:else}Not in this page's record{/if}<span class="small muted">{' · '}{#if d.climate.status === 'ok' && d.climate.elevationRange}the range across the cells is above{:else}the range across the cells: not in the reference yet{/if}</span></div>{/if}
    <div class:wide={longRange}><b>Native</b>{#if d.distribution.native.length}{d.distribution.native.map((r) => unitName(r.name)).join(', ')}{#if cultigen}{asCultigen}<span class="small muted" id="cultigen-note">{' · '}Kew's World Checklist lists it only as a cultigen (its words below): the region is where the crop comes from, not a wild range</span>{/if}{#if d.distribution.verified === false}<span class="small muted">{' · '}stated native by a national checklist, not by WCVP: unverified</span>{/if}{:else if d.distribution.reported?.length}<span class="muted">Not verified.</span><span class="small muted">{' '}Reported present (native status not stated): {d.distribution.reported.map((r) => unitName(r.name)).join(', ')}</span>{:else}{distWords}{/if}{#if d.distribution.introduced.length}<span class="small muted">{' · '}introduced: {#if d.distribution.introduced.length > FOLD_AT}{d.distribution.introduced.length} regions, <a href="#introduced">listed above</a>{:else}{d.distribution.introduced.map((r) => unitName(r.name)).join(', ')}{/if}</span>{/if}{#if d.distribution.native.length || d.distribution.introduced.length || d.distribution.reported?.length}<span class="small muted" id="units-note">{' · '}{UNITS_NOTE} (<a class="help" href="/about/how#regions">how</a>).</span>{/if}</div>
    {#if d.centroid}<div class:wide={longRange}><b>Map marker</b>{d.centroid.lat}, {d.centroid.lon}<span class="small muted">{' · '}in the densest population, {count(d.centroid.n)} spot{d.centroid.n === 1 ? '' : 's'} ({Math.round(d.centroid.share * 100)}% of {noWild ? 'them' : 'those in range'})</span></div>{/if}
    <!-- A range Kew files under another of the species' names says which (round sixty-eight). -->
    {#if d.distribution.doubtful?.length}<div class:wide={longList(d.distribution.doubtful.length)}><b>Doubtfully present in</b>{d.distribution.doubtful.map((r) => unitName(r.name)).join(', ')}<span class="small muted">{' · '}recorded by WCVP as doubtfully present: not part of the range records are tested against</span></div>{/if}
    {#if d.distribution.kew?.lifeform || d.distribution.kew?.climate}<div class="wide"><b>Kew's description</b>{[d.distribution.kew.lifeform, d.distribution.kew.climate].filter(Boolean).map((t) => `“${t}”`).join(' · ')}<span class="small muted">{' · '}quoted from WCVP, RBG Kew (CC BY 3.0); not derived here</span></div>{/if}
    <div class="wide"><b>Evidence used</b>{evidence.text}{#if d.occurrences.nVague}{' '}{count(d.occurrences.nVague)} {rangeWords(d.occurrences.nVague === 1 ? 'in-range spot is' : 'in-range spots are')} placed only roughly (to worse than 10&nbsp;km, or with no stated accuracy) and stay{d.occurrences.nVague === 1 ? 's' : ''} on the map but out of the climate (<a class="help" href="/about/how#records">which records count</a>).{/if}</div>
    {#if d.distribution.native.length && !d.distribution.boxes.length}<div><b>Range source</b>{d.distribution.source}: {wide ? `${wideRangeSaid(wide)}, so records are not tested against it` : 'country level only, so records are not tested against it'}.</div>{/if}
    <!-- The other GBIF keys the records come from, each named with its Kew reading and its source (round seventy-three; K). -->
    {#if otherKeys.length}<div class="wide" id="other-keys"><b>Other GBIF keys</b>{#each otherKeys as k (k.key)}<span class="otherkey">Records also from GBIF's key <a href="https://www.gbif.org/species/{k.key}" rel="noopener">{k.key}</a> ({k.name}): {readerWords(k.kew)}; {k.n.toLocaleString('en-US')} record{k.n === 1 ? '' : 's'}, from {fromWords(k.from)}{#if k.unplaced}; {unplacedWords(k.unplaced)}{/if}{#if k.left}; <span class="keyleft">{leftWords(k.left)}</span>{/if}.</span>{/each}</div>{/if}
  </div>
  {/snippet}
  <section class="sband b-green">
  <Fold id="s-habitat" line={lines.wild} anchors={['evidence-fold', 'extinct', 'introduced', 'kew-area', 'range-caption', 'ecoregions']}>{#snippet heading()}{recordedOnly ? 'Where it is recorded' : 'Where it grows wild'}{/snippet}
  {#if d.distribution.native.length}<p class="secsub">Native to {data.range?.places}{asCultigen}, as Kew&rsquo;s World Checklist records it.{#if d.distribution.native.length > 1 && d.distribution.native.some((r) => r.name === 'Norfolk Is.')}{' '}Norfolk Is., for Kew, takes in Lord Howe Island.{/if}{#if d.occurrences.nOpenInRange}{' '}Dots are the openly licensed records inside that range.{/if}</p>{/if}
  <!-- Round 277 (UX-4's 112): the ecoregions, drawn by the server (`ecoregionHtml`, every word escaped there), so the page's
       script carries neither their words nor their markup. -->
  {@html data.ecoHtml ?? ''}
  <!-- Round 159 (the look hand-off's 53): the records' map larger at the left with one line under it; at the right the small
       world map, the range in Kew's words and a short list (Kew's climate, the elevation across the cells as a strip, the
       densest part, the flowering); the evidence, how the regions are named and how the section is made in folds. -->
  <div class="maprow wgcols" bind:this={maprow}>
    <div class="wgleft">
      <div class="mapbox">{@html regionMap}<div class="mapcap" id="records-caption">{unchecked ? 'No records drawn: see the note at the top.' : d.occurrences.nOpenInRange ? (d.occurrences.rangeTested === false ? 'Openly licensed records, not tested against the stated range, framed on where they fall.' : 'Openly licensed records inside the range, framed on where they fall.') : ['refused', 'error'].includes(d.upstream['gbif.occurrences']?.status ?? '') ? `No records drawn: the occurrence source ${notAnswered(d.upstream['gbif.occurrences']?.status)} when this page was built.` : d.occurrences.rangeTested === false ? 'No openly licensed georeferenced record to show; records were not tested against the stated range.' : 'No openly licensed record to show inside the range.'}{#if notesSaid}{' '}<span id="notes-left-out">{notesSaid}</span>{/if}</div></div>
    </div>
    <div class="wgright">
      <div class="mapbox">{@html worldMap}<div class="mapcap" id="range-caption">{rangeCaption(d.distribution as never, d.upstream['wcvp.distribution']?.status)}{#if d.centroid}. The marker is where the records are densest{#if d.climate.status === 'ok'}. The climate comes from all the well-placed records, not from this spot{/if}{/if}.</div></div>
    </div>
  </div>
  <!-- Round 168 (the owner's word, "a little more symmetrical"): the two maps side by side, their cards ending level; the
       records' line under both; the short list across the width in columns; the flowering under it. Until round 168 the list and the
       flowering ran on under the small map and left a screen of empty space under the large one. -->
  {#if handKeys.length}<p class="wgline" id="hand-key-line">{#each handKeys as k, i (k.key)}{i ? ' ' : ''}The records and photographs are read under GBIF's key <a href="https://www.gbif.org/species/{k.key}" rel="noopener">{k.key}</a> ({k.name}), matched to this page by hand, not by the rule, on <a href="/about/corrections#hand-keys">the hand list</a>.{/each}</p>{/if}
  {#if d.occurrences.nOpenInRange && d.climate.status === 'ok'}<p class="wgline" id="records-line">{d.occurrences.nOpenInRange.toLocaleString('en-GB')} open record{d.occurrences.nOpenInRange === 1 ? '' : 's'} shown of {(d.occurrences.nOpenInRange + (d.occurrences.nRestrictedInRange ?? 0)).toLocaleString('en-GB')} in range, one counted at each spot · {restsOn({ climate: d.climate, occurrences: d.occurrences }, d.occurrences.nOpenInRange + (d.occurrences.nRestrictedInRange ?? 0))}</p>{/if}
  {#if d.occurrences.pointsRounded && roundedSeen(d)}<p class="wgline" id="points-rounded">{roundedWords(d.occurrences.pointsRounded, d.cites)} Its figures are worked out from the exact records, as GBIF publishes them. <a href="/about/how#cites-points">Why</a></p>{/if}
      <div class="wglist">
    {#if kewArea}<div class="wide" id="kew-area"><b>Range in Kew's words</b>“{kewArea}”<span class="small muted">{' · '}quoted from WCVP, RBG Kew (CC BY 3.0); not derived here</span></div>{/if}
    {#if hybridPlanted}<div class="wide" id="hybrid-planted"><b>A hybrid</b>Some of the records inside Kew's range may be of planted plants, and the habitat's figures are read from every record there.<span class="small muted">{' · '}<a href="/about/how#hybrid-planted">why</a></span></div>{/if}
    {#if viaNote}<div class="wide" id="range-via"><b>Range source</b>{viaNote.text}{#if data.viaPage}{' '}(<a href="/species/{data.viaPage.slug}"><i>{data.viaPage.name}</i></a>, a page of its own here){/if}{#if viaNote.clause}<span class="small muted">{' · '}{viaNote.clause}</span>{/if}</div>{/if}
    {#if d.distribution.ambiguous}<div class="wide"><b>Name not resolved</b>{d.distribution.ambiguous}<span class="small muted">{' · '}WCVP lists this name more than once and authorship did not decide, so no range is attached and nothing is derived from records</span></div>{/if}
        {#if d.distribution.kew?.climate}<div class="wide"><b>Kew&rsquo;s climate</b>&ldquo;{d.distribution.kew.climate}&rdquo;<span class="small muted">{' · '}in Kew&rsquo;s words, WCVP, RBG Kew (CC BY 3.0)</span></div>{/if}
        {#if d.climate.status === 'ok' && d.climate.elevationRange}
          {@const er = d.climate.elevationRange}
          {@const top = Math.max(100, Math.ceil((er.p90 * 1.12) / (er.p90 > 2000 ? 1000 : er.p90 > 500 ? 500 : 100)) * (er.p90 > 2000 ? 1000 : er.p90 > 500 ? 500 : 100))}
          <div class="wide" id="elevation-strip"><b>Elevation across the range</b>
            <div class="estrip" aria-hidden="true"><span class="ebar" style="left: {(Math.max(0, er.p10) / top) * 100}%; width: {((er.p90 - Math.max(0, er.p10)) / top) * 100}%"></span><span class="emed" style="left: {(Math.max(0, er.p50) / top) * 100}%"></span></div>
            <!-- Round 395: one line of words, lowest first. Spread to the bar's ends, the median's label stood under the bar's right end on a phone. --><span class="elabs"><span>10th percentile {elev(er.p10)}</span> · <span>median {elev(er.p50)}</span> · <span>90th percentile {elev(er.p90)}</span></span>
            <span class="small muted">{' · '}ETOPO 2022, across {er.cells.toLocaleString('en-GB')} cells, on a scale from 0 to {elev(top)}</span></div>
        {/if}
        {#if d.centroid}<div class="wide"><b>Densest part</b>{d.centroid.lat}, {d.centroid.lon}<span class="small muted">{' · '}the map's marker, {count(d.centroid.n)} spot{d.centroid.n === 1 ? '' : 's'} ({Math.round(d.centroid.share * 100)}% of {noWild ? 'them' : 'those in range'})</span></div>{/if}
        {#if extinctIn}<div class="wide" id="extinct"><b>Extinct in</b>{extinctIn}<span class="small muted">{' · '}WCVP, RBG Kew. No records are tested against {d.distribution.extinct?.length === 1 ? 'this region' : 'these regions'}</span></div>{/if}
        {#if d.distribution.introduced.length}<div class="wide" id="introduced"><b>Introduced in</b>{d.distribution.introduced.slice(0, FOLD_AT).map((r) => unitName(r.name)).join(', ')}{#if d.distribution.introduced.length > FOLD_AT}<span class="foldrest" hidden={!listsOpen.introduced}>, {d.distribution.introduced.slice(FOLD_AT).map((r) => unitName(r.name)).join(', ')}</span>{/if}{@render more('introduced', d.distribution.introduced.length)}<span class="small muted">{' · '}WCVP, RBG Kew</span></div>{/if}{#if data.wildRows}{@html data.wildRows}{/if}
      </div>
      <!-- When wild plants were seen in flower, by month (round eighty-seven, stage 2; the links agent's section). -->
      <!-- Round 432: none on a plant that bears spores (round 436: or cones), where a count of none in flower would be read as a finding. -->
      {#if !data.noFlowers}<div class="wgflower"><Flowering dossier={d} {readerLat} published={data.flowerRows ?? ''} /></div>{/if}
  {#if unchecked && data.heldUnder?.length}
    <!-- A page that reads no key because GBIF files its names under other pages of the reference (round eighty): those pages, linked. -->
    <p class="small muted" id="kew-held-under">GBIF's records under this species' names are on {#each data.heldUnder as h, i}{i ? (i === data.heldUnder.length - 1 ? ' and ' : ', ') : ''}<a href="/species/{h.slug}"><i>{h.name}</i></a>{/each}'s page{data.heldUnder.length === 1 ? '' : 's'}, where GBIF's backbone files them. <a class="help" href="/about/how#no-gbif-key">How</a>.</p>
  {/if}
  {#if gbifless && !unchecked && d.occurrences.keys?.length}
    <!-- A page without a GBIF key whose records come from the keys Kew's synonymy gives it (round seventy-nine). -->
    <p class="small muted" id="kew-keys-records">{kewKeysSentence(d.occurrences.keys)} <a class="help" href="/about/how#no-gbif-key">How</a>.</p>
  {/if}
  <!-- Open (a fixed attribute, set once: a live one shut the fold again after a reader opened it) where it says a source was not asked or did not answer, or that no record counts: rule 2's statements are not folded away. -->
  {#if unchecked || ['refused', 'error'].includes(d.upstream['gbif.occurrences']?.status ?? '') || !(d.occurrences.nOpenInRange || d.occurrences.nRestrictedInRange)}
  <details class="figures" id="evidence-fold" open>{@render evidenceBody()}</details>
  {:else}
  <details class="figures" id="evidence-fold">{@render evidenceBody()}</details>
  {/if}
  <!-- Round 182 (68.33 (9)): the fold "How regions are named" repeated, from a lower-case start, the note the evidence
       fold above already gives beside the regions (#units-note); it is gone. -->
  {#if d.centroid}
    <details class="why">
      <summary>How this section is made</summary>
      <div class="whybody">{rangeWords(markerHow(d.centroid.how))}. Records outside the native range, living specimens and records marked introduced are not used. <a class="help" href="/about/how#records">Which records count</a>.</div>
    </details>
  {/if}
  </Fold>
  </section>{#if data.ground}
  <!-- Round 305 (the reviewer's reply 11, part 6): "What it grows on", after "Where it grows wild" and before "Cultivation",
       only where lists.ts gives it lines: a photograph not marked cultivated at its head (beside the lines from 900 px,
       above them on a phone), then the lines in lists.ts's order. No lines, no section and no row in the index. The
       other four spots (life, cold, names, asked) are each one {#if} on the line of what comes before them, so an empty
       one adds not even a space to the page. -->
  <section class="sband b-plain">
  <Fold id="s-ground" line={data.ground.closed}>{#snippet heading()}What it grows on{/snippet}
    <div class="ground" class:withphoto={data.ground.photo}>{@html data.ground.html}</div>
  </Fold>
  </section>
  {/if}
  <section class="sband b-sunk" id="s-act-growing">
  <p class="actlab" aria-hidden="true">Growing it</p>
  <!-- Round 265 (item 8): with no habitat climate there is nothing to compare; on a phone the section is one quiet line
       when it holds nothing else, and otherwise a row that says so. Desktop is as it was. -->
  {#if cultQuiet}<p class="quietline" id="cultivation-quiet">Growing it · no habitat climate to compare · {@render sow('')}</p>{/if}
  <div class="cfold" class:quiet={cultQuiet}>
  <Fold row id="s-cultivation" line={d.climate.status === 'ok' ? lines.growing : 'No habitat climate to compare'}>{#snippet heading()}Cultivation{/snippet}
  <!-- Round 210 (the review hand-off's 80, mocks 4a and 4b): four comparisons, the habitat's figures beside the reader's
       site and spaces; the rule-read cards fold under one line below them. -->
  <div class="onphone what2">{@render whatItIs('cult-reports')}</div>
  <p class="secsub">The habitat&rsquo;s figures beside where you grow it: your location, or one of your spaces. Two sets of figures, side by side.</p>
  <div class="note-slot" data-key={d.key}>
    {#if sheet.arch}
      <!-- The group, as the table lists it and Kew describes the species; no figure: the groups' indoor conventions were
           removed in round eighty-one (the owner's decision on review D2). -->
      <p class="small archline">Grouped as {aLabel(sheet.arch.arch.lab)}, {sheet.arch.why}.</p>
    {/if}
    {#if d.climate.status === 'ok'}
      <!-- The panels read the reader's site and spaces on the device, so they come after the page is drawn, in their room. -->
      {#await import('$lib/ui/ref/GrowingPanels.svelte')}
        <div class="gp-wait" aria-hidden="true"></div>
      {:then { default: GrowingPanels }}
        <GrowingPanels months={d.climate.months} lat={d.climate.at.lat} floorC={d.climate.extremes?.minP01 ?? null} yearLowC={meanOfLows(d.climate.extremes?.lows)} alike={d.climate.alike ?? null} land={d.climate.landFraction ?? null} annualMm={d.climate.annualRain?.p50 ?? null} high={rainHigh} records={d.climate.records} {planted} units={u} plants={mine} slug={d.slug} />
      {/await}
    {/if}
    {#if sheetCards.length}
      <!-- The four rule-read cards, folded under one line below the panels (round 210; 80). Nothing in them is removed. Inside,
           title only (round sixty; visitor 2), the first card open (round 106; the first hand-off's round 4). -->
      <details class="byrule" id="year-by-rule">
        <summary><span class="t">The habitat&rsquo;s year, read by rule</span> <span class="byrule-k">{sheetCards.map((c) => c.title).join(' · ')}</span></summary>
        {#each sheetCards as c, i (c.title)}
          <details class="cult acc" open={i === 0}>
            <summary>
              <span class="t">{c.title}</span>
              <span class="pm" aria-hidden="true"><span class="pmw">open</span></span>
            </summary>
            <div class="body sheet">
              {#each c.rows as r}
                {#if c.rows.length > 1}<div class="rowk" role="heading" aria-level="3">{r.k}</div>{/if}
                <p>{r.s}</p>
              {/each}
            </div>
          </details>
        {/each}
      </details>
    {/if}
    {#if !sheetCards.length}
      <div class="cult"><div class="none">{#if d.climate.status === 'refused'}No sheet: there is no habitat climate to read one from (<a href="#s-climate">see Climate</a>).{:else if unchecked}No sheet: it is read from the habitat climate, which this page does not have (<a href="#records-unchecked">see the note at the top</a>).{:else if d.climate.status === 'pending'}Pending: the habitat climate has not been derived yet.{:else}Nothing derived: no habitat climate for this species.{/if}</div></div>
    {/if}
    {#if sheetCards.length || sheet.arch}
      <!-- One account of the method per section, closed: the grey "by rule" lines under every block are gone (round sixty; visitor 2). -->
      <p class="onphone cultgrow" id="cult-sow">{@render sow('btn')}</p>
      {#if gReports}<p class="cultgrow" id="cultivation-growers"><a href="#s-growers" class="hit">{gReports} {gReports === 1 ? "grower's guide" : "growers' guides"} on what they do ›</a></p>{/if}
      <details class="why howmade">
        <summary>How this section is made</summary>
        <div class="whybody">
          {#if d.climate.status === 'ok'}<p class="whyline"><b>The four comparisons.</b> Each puts the habitat&rsquo;s figures (CHELSA V2.1, 1981–2010, across the cells it is recorded in) beside your own. Your location&rsquo;s come from the same grid, from the 0.05° cell it falls in. A space&rsquo;s come from the figures set on it, or on the nearest space above it. They are the year panel&rsquo;s &ldquo;Compare with&rdquo;, in the same words. Two figures, side by side: nothing here says what the plant needs or does. Your location and your spaces are kept on this device. Only the one-degree square around your location is asked of this site.</p>{/if}
          <p class="whyline">Under &ldquo;The habitat&rsquo;s year, read by rule&rdquo;, each card states this species' habitat figures with their sources, and what two fixed rules make of them. Nothing there says what the plant does, wants or tolerates. <a class="help" href="/about/how#year">The rules</a> · <a class="help" href="/glossary">the terms</a>.</p>
          {#each sheetCards as c (c.title)}{#each c.rows as r}<p class="whyline"><b>{c.rows.length > 1 ? r.k : c.title}.</b> {r.why}</p>{/each}{/each}
          {#if sheet.arch}<p class="whyline"><b>Group.</b> {sheet.arch.why.charAt(0).toUpperCase() + sheet.arch.why.slice(1)}. {sheet.arch.tier === 'kew' ? 'No listing of ours stands for this species, so the group is the one Kew\'s words name.' : "A group is taken from the list only where Kew's description of the species agrees with it."} A group gives no figure and no advice. The cold floor is the habitat's alone.</p>{/if}
        </div>
      </details>
    {/if}
    {#if writeSites.length}
      <!-- Round 201: links only, outside From growers; each a search of that site, so what it holds is not checked here. -->
      <p class="small writesites" id="where-growers-write"><b>Where growers write about this species:</b> {#each writeSites as w, i (w.id)}{#if i}{' · '}{/if}<a href={w.url} rel="noopener" data-site={w.id}>search {w.who}</a>{/each}. These are searches of other sites for this name. What they show is theirs, and this page takes nothing from the searches (<a class="help" href="/about/how#where-growers-write">which sites, and why</a>).</p>
    {/if}
  </div>
  </Fold>
  </div>
  </section>
  <section class="sband b-warm">
  <!-- Round 462 (the reviewer's replies 156 and 157): said once, straight above the growers' guides and the published ones, which follow each other. -->
  {#if data.growers || data.published}<p class="small muted" id="growing-from">Any growing advice here comes from growers and named sources, never generated.</p>{/if}
  {#if d.key && data.growers}
    <!-- Round 265 (UX-3's round 109, item 6): on a phone, a guide's card shows open under the row; reports alone are a row with
         their count and settings; neither is one quiet line in the section's place. Desktop is as it was. -->
    {@const gc = data.growers.cards ?? []}
    <!-- Round 270: quiet only when the section holds nothing for this reader: no guide, no report read (and the reports
         were read: "could not be loaded" is not "none"), none on the genus, and nothing of the reader's own (FromGrowers'
         holds: their waiting report, a plant of it). Since round 265 a phone hid all of that under the line. -->
    {@const quiet = !data.growers.guide && !gc.length && data.growers.cards !== null && !(data.growers.relatives?.n) && !growHolds}
    {#if quiet}<p class="quietline" id="growers-quiet">Growers' guides · none yet · <a href="/guides/write?species={d.slug}">Write the first</a></p>{/if}
    <div class="gfold" class:quiet>
      <Fold row id="s-growers" line={data.growers.guide ? null : gc.length ? growersLine(gc) : 'none yet'}>{#snippet heading()}Growers' guides{/snippet}
        <FromGrowers heading={false} cards={data.growers.cards} guide={data.growers.guide} speciesKey={d.key} speciesName={d.name.scientific} gbifKey={d.ids.gbif ?? null} slug={d.slug} temp={(c) => temp(c, u, 1)} tallies={data.growers.tallies ?? {}} habitat={growHabitat} relatives={data.growers.relatives ?? null} bind:holds={growHolds} />
      </Fold>
      {#if data.growers.guide}{@const g = data.growers.guide}
        <div class="gopen" id="growers-guide-open">
          <p class="gcov">{g.covers?.rank === 'genus' ? `A guide to the genus ${g.covers.name}` : g.covers?.rank === 'family' ? `A guide to the family ${g.covers.name}` : 'A guide to this species'}</p>
          <p class="gtitle"><a href="/guides/{g.name}">{g.title}</a></p>
          <p class="small muted">By {g.by} · {g.updated ?? g.written}</p>
          {#if g.opening}<p class="gopening">{g.opening}</p>{/if}
          <p class="small"><a href="/guides/{g.name}" class="hit">Read the guide ›</a></p>
          <p class="small muted gcount">{gc.length ? `${gc.length} guide${gc.length === 1 ? '' : 's'} posted by growers, in the section` : 'None posted by a grower yet'}</p>
        </div>
      {/if}
    </div>
  {/if}
  {#if data.published?.line}
    <Fold row id="s-published" line={data.published.line}>{#snippet heading()}Published guides{/snippet}
      {@html data.published.html}
    </Fold>
  {:else if data.published}
    {@html data.published.html}
  {/if}
  <!-- Round 161 (the look hand-off's 55 g): the reader's own notes, one dashed row under both kinds of guide, unlike a
       report's card on purpose: one is private, the other published. Kept on the device, in no count. -->
  <div class="mynotes" id="your-notes">
    {#if editingMy}
      <div class="cult">
        <div class="sum"><b>Your own notes</b> <span class="hint">only you see these, on this device. They show on every plant of this species you own</span></div>
        <div class="fields"><textarea id="my-notes" rows="4" bind:value={myDraft}></textarea><div class="end"><button class="btn" onclick={() => (editingMy = false)}>Cancel</button><button class="btn pri" onclick={saveMy}>Save</button></div></div>
      </div>
    {:else if myTaxon?.myNotes}
      <div class="cult">
        <div class="sum"><b>Your own notes</b> <span class="hint">only you see these, on this device. They show on every plant of this species you own</span></div>
        <div class="body">{myTaxon.myNotes}</div><div class="foot"><button class="linkish" onclick={() => openMy(myTaxon?.myNotes ?? '')}>Edit</button></div>
        <!-- Round 265: it reads only the device's notes and draws nothing before they are read, so it loads once they can be
             (its script left the page's first download). -->
        {#if collection.ready}{#await import('$lib/ui/ReplacedNotes.svelte') then { default: ReplacedNotes }}<ReplacedNotes kind="taxon" id={d.slug} />{/await}{/if}
      </div>
    {:else if collection.ready && !oldTaxa.some((x) => x.t?.myNotes)}
      <p class="small muted notesline"><b>Your own notes</b> · only you see these, on this device · none yet. <button class="linkish" onclick={() => openMy('')}>Write a note</button></p>
    {:else if !collection.ready}
      <!-- The line's room, unseen and out of the accessibility tree, while the collection opens (round seventy-nine): the
           line arrived above the cultivation cards and moved them about 34 px, and a press on "Seasons" whose mouse down and
           up landed either side of the move was lost (the owner's WebKit run, r69p P5). Most pages have no notes of the
           grower's, so the line takes this room; notes of theirs replace it, and an old name's notes give it back. -->
      <p class="small muted notesline hold" aria-hidden="true" inert><b>Your own notes</b> · only you see these, on this device · none yet. <button class="linkish" type="button" tabindex="-1">Write a note</button></p>
    {/if}
    {#each oldTaxa as { k, t: old } (k.key)}
      <!-- What the grower kept under a page merged into this one, under its old name (round seventy-three). -->
      <div class="cult oldtaxon" id="old-taxon-{k.slug}">
        <div class="sum">Under the old name <i>{k.name}</i> <span class="hint">yours alone, on this device; kept under that name's address, /species/{k.slug}</span></div>
        {#if old?.myNotes}<div class="body">{old.myNotes}</div>{/if}
        {#if old?.followed}<p class="small muted">You follow it under that name.</p>{/if}
      </div>
    {/each}
  </div>
  </section>
  <section class="sband b-sunk" id="s-act-more">
  <p class="actlab" aria-hidden="true">More on this species</p>
  {#if myPhotos.length}
    <h2 class="sec" id="s-photos">Your photographs</h2>
    <!-- Each named by the plant, the day and the caption; the image inside is then decorative (round fifty-eight; the accessibility review). -->
    <div class="myph">
      {#each myPhotos.slice(0, 12) as ph, i (ph.id)}
        <button class="ph" type="button" onclick={() => (lightbox = i)} title="{accNo(ph.plant)} · {ph.d}" aria-label="{accNo(ph.plant)}: {photoLabel(ph)}">
          <PhotoImg id={ph.id} alt="" loading="lazy" />
          <span class="pd">{accNo(ph.plant)}</span>
        </button>
      {/each}
    </div>
    {#if myPhotos.length > 12}<p class="faint small">Showing the newest 12 of {myPhotos.length}. The rest are on each plant's page.</p>{/if}
  {/if}
  {#if photos.length}
    <!-- One photograph or many, its credit and the day it was read are said here (round eighty-six; outside review B's 1:
         Pseudolithos migiurtinus's one photograph had no read day on the page). -->
    <Fold row id="s-photos" hid={myPhotos.length ? 's-photos-open' : 's-photos'} anchors={['s-photos', 's-photos-open']} line={lines.photos}>{#snippet heading()}{myPhotos.length ? 'Open photographs' : photos.length > 1 ? 'Photographs' : 'Photograph'}{/snippet}
    <p class="secsub" id="photos-sub">Openly licensed, each with its credit.{#if marksLine(photos)}{' '}{marksLine(photos)}{/if}</p>
    {#if kindsN > 1}
      <!-- Round 159 (the look hand-off's 53): All, In the wild, In cultivation, as their sources mark them (round 115). -->
      <div class="phkind" role="group" aria-label="Which photographs the section shows">
        <button type="button" aria-pressed={photoKind === 'all'} onclick={() => (photoKind = 'all')}>All · {photos.length}</button>
        {#if wildN}<button type="button" aria-pressed={photoKind === 'wild'} onclick={() => (photoKind = 'wild')}>{UNMARKED_WORDS.row} · {wildN}</button>{/if}
        {#if cultN}<button type="button" aria-pressed={photoKind === 'cult'} onclick={() => (photoKind = 'cult')}>{CULTIVATED_WORDS.row} · {cultN}</button>{/if}
        {#if noneN}<button type="button" aria-pressed={photoKind === 'none'} onclick={() => (photoKind = 'none')}>{NONE_WORDS.row} · {noneN}</button>{/if}
      </div>
    {/if}
    <Photos {photos} name={d.name.scientific} strip lead upstream={d.upstream} kind={photoKind} onphoto={openPhoto} />
    </Fold>
  {:else}
    <!-- Why there is no photograph, here and not as the page's hero (round sixty; visitor 12). -->
    <h2 class="sec" id={myPhotos.length ? 's-photos-open' : 's-photos'}>{myPhotos.length ? 'Open photographs' : 'Photographs'}</h2>
    {#if photoGaps}
      <!-- The state is the mark's word under the name ("Photographs not checked" or "not asked"); here, what follows, with no
           second word for the same state (round eighty-five; outside review A's 16g: "not checked" there, "not read" here). -->
      <div class="notice"><b>No photograph shown.</b> {photoGaps.allUncredited ? `${photoGaps.names.join(' and ')} answered, but every photograph they gave lacked an author to credit under its licence, so none is shown` : `${photoGaps.clause} when this page was built`}{#if d.upstream['gbif.media']?.status === 'none' && !photoGaps.names.includes('GBIF media')}. GBIF's observation records with coordinates have none{/if}. Not a statement that none exist.</div>
    {:else}
      <p class="small muted">No openly licensed photograph on file. If you grow this plant, add your own photograph to your record.</p>
    {/if}
  {/if}
  {#if photoGaps && photos.length}
    <p class="small muted">Photographs: {photoGaps.clause} when this page was built. What is shown came from the sources that answered.</p>
  {/if}
  {#if shot}<shot.Sheet photos={shot.photos} at={shot.at} name={d.name.scientific} back={shot.back} ontell={deskOpen ? (p) => { toldOf = shot!.photos; tell = { src: p.src, id: p.id }; } : undefined} onclose={() => (shot = null)} />{/if}
  {#if lightbox != null && myPhotos.length}
    <!-- Round 208: asked when a photograph of your own is opened, not in the page's first download. -->
    {#await import('$lib/ui/Lightbox.svelte') then { default: Lightbox }}
      <Lightbox photos={myPhotos} bind:index={lightbox} acc={myPhotos[lightbox]?.plant.id ?? null} onclose={() => (lightbox = null)} />
    {/await}
  {/if}
  </section>
  <section class="sband b-plain">
  {#if data.siblings.length || data.near.length || unchecked}
    <Fold row id="s-related" line={lines.related}>{#snippet heading()}Related{/snippet}
    {#if unchecked}
      <!-- No habitat climate, so no nearest one: said, with why (round seventy-nine), in the glossary's word for a state
           that follows from a source not asked, never "None" where a reader scans for a figure (round eighty-five; W13, S9). -->
      <p class="relhead" id="near-not-checked"><b>Similar habitat climate</b> <span class="small muted">Not compared: this page has no habitat climate, as GBIF's records were not asked (<a href="#records-unchecked">see the note at the top</a>).</span></p>
    {/if}
    {#if data.near.length}
      <p class="relhead"><b>Similar habitat climate</b> <span class="small muted">{data.near.length === 1 ? 'The nearest' : `The ${data.near.length} nearest`} by mean daily high, mean nightly low and rain, month by month. <a class="help" href="/about/how#related">How</a>.</span></p>
      <div class="relstrip">
        {#each youFirst(thumbFirst(data.near)) as c (c.key)}{@render rel(c)}{/each}
      </div>
      <RelRead cards={data.near} id="near-read" climate={d.climate.status === 'ok'} />
    {/if}
    {#if data.siblings.length}
      <p class="relhead"><b>Other <i>{genusName}</i></b> <span class="small muted">{data.siblingCount} in the reference</span></p>
      <div class="relstrip">
        {#each thumbFirst(data.siblings) as c (c.key)}{@render rel(c)}{/each}
        {#if data.siblingCount > 12}<a class="reltile more" href="/genus/{genusSlug}"><span>all {data.siblingCount + 1} ›</span></a>{/if}
      </div>
      <RelRead cards={data.siblings} id="siblings-read" climate={d.climate.status === 'ok'} />
    {/if}
    </Fold>
  {/if}
  </section>
  <section class="sband b-plain">
  <Fold row id="s-registers" line={lines.registers}>{#snippet heading()}Names &amp; registers{/snippet}
  <!-- Round 117 (SPECIES 22): the same content in columns on a wide screen, each block whole. -->
  <div class="namecols">
  {#if gbifOwn}
    <p class="small muted names" id="gbif-own-name"><b>GBIF's name</b> {#each gbifOwn as p, i (i)}{#if p.i}<i>{p.t}</i>{:else}{p.t}{/if}{/each} <span class="faint">(GBIF Backbone; WCVP, RBG Kew)</span></p>
  {/if}
  {#if synonyms.length}
    <p class="small muted names"><b>Also known as</b> {synonyms.slice(0, 5).join('; ')}{synonyms.length > 5 ? ` and ${synonyms.length - 5} more` : ''}{synonyms.slice(0, 5).join('; ').endsWith('.') && synonyms.length <= 5 ? '' : '.'} <span class="faint">({gbifless ? 'WCVP, RBG Kew' : d.name.kew?.synonyms?.length ? 'WCVP, RBG Kew, and GBIF Backbone' : 'GBIF Backbone'})</span></p>
  {/if}
  <!-- Round 381: the species' parts by Kew's hierarchy, and the species' own name repeated, which GBIF holds and Kew does not accept (the reviewer's reply 97). -->
  {#if d.infra?.of.length}
    <p class="small muted names" id="kew-parts"><b>Includes</b> {#each d.infra.of as x, i (x.row)}<span class="foldrest" hidden={i >= FOLD_AT && !listsOpen.parts}>{i ? '; ' : ''}{partShort(x.name, d.name.scientific)}</span>{/each}{@render more('parts', d.infra.of.length)} <span class="faint">(WCVP, RBG Kew{d.infra.file ? `, file of ${d.infra.file}` : ''})</span></p>
  {/if}
  {#if ownParts.typical.length}
    <p class="small muted names" id="typical-part"><b>Also in GBIF's Backbone</b> {ownParts.typical.join('; ')}, the species' own name repeated at a lower rank.{#if d.infra || d.elsewhere?.published}{' '}Kew's checklist {ownParts.typical.length > 1 ? 'accepts none of them' : 'does not accept it'}.{/if}</p>
  {/if}
  <!-- WFO's reading of the name, beside Kew's (round eighty-seven, stage 2; the sources agent), after "Also known as". -->
  <div class="srclines"><NameAgreement agreement={d.nameAgreement} /></div>
  <!-- Where the English names came from, under the names and not under the heading: the first screen is the plant's (round
       eighty-four; W12, P7, A10: "Wikidata's item Q1280651 gives “Cactus” … which the search finds" was the second thing a
       phone reader met). -->
  {#if wdNames && 'item' in wdNames && wdNames.hidden}<p class="small muted names" id="names-source"><b>Found by search as</b> {wdNames.hidden.map((n) => `“${n}”`).join(', ')}, from Wikidata's <a href="https://www.wikidata.org/wiki/{wdNames.item}" rel="noopener">item {wdNames.item}</a>{#if wdNames.day}, read {wdNames.day}{/if} (CC0): a search for it finds this page. It is not among the English names under the heading, which are chosen by rule.</p>{:else if wdNames && 'item' in wdNames}<p class="small muted names" id="names-source"><b>English names</b> as Wikidata spells them, <a href="https://www.wikidata.org/wiki/{wdNames.item}" rel="noopener">item {wdNames.item}</a>{#if wdNames.day}, read {wdNames.day}{/if} (CC0), not corrected here.</p>{:else if wdNames}<p class="small muted names" id="names-source"><b>English names</b> {wdNames.word}: {wdNames.unchecked.replace(/\.$/, '')}.</p>{/if}{#if data.namesRow}{@html data.namesRow}{/if}
  {#if older.kewAccepts.length}
    <p class="small muted names" id="kew-accepts"><b>Kew accepts as species of their own</b> {older.kewAccepts.join('; ')}: older names in GBIF's record of this species that Kew's World Checklist accepts as other species. <span class="faint">(WCVP, RBG Kew{(d.name as { kew?: { file?: string } }).kew?.file ? `, file of ${(d.name as { kew?: { file?: string } }).kew?.file}` : ''})</span></p>
  {/if}
  {#if data.namedElsewhere?.length}
    <!-- A name spelt as another species of the reference, which GBIF's record of this one holds as an older name: said as
         that, and an author named only where the record names one (round eighty-four; A6a: Cylindropuntia fosbergii's
         line said "Under another author" of a name whose record names none; A7: in a grower's words). -->
    <p class="small muted names" id="named-elsewhere"><b>Same spelling, another plant</b> {#each data.namedElsewhere as o, i (o.name)}{i ? ' ' : ''}{#if o.authors.length}GBIF's record of this species lists {o.authors.map((a) => `${o.name} ${a}`).join(' and ')} as an older name. The reference's <a href="/species/{o.slug}"><i>{o.name}</i></a> is another plant, named by another author.{:else}GBIF's record of this species lists {o.name}, with no author given, as an older name. The reference's <a href="/species/{o.slug}"><i>{o.name}</i></a> is another plant.{/if}{/each} <span class="faint">(GBIF Backbone)</span></p>
  {/if}
  <div class="links">
    {#if registersNotChecked(d.upstream)}<NotChecked inline what="Registers" why={registersNotChecked(d.upstream) ?? ''} />{/if}
    {#each Object.entries(d.links) as [k, url]}
      <a class="hit" href={url} rel="noopener">{k === 'gbif' ? 'GBIF' : k === 'powo' ? 'POWO' : k === 'ipni' ? 'IPNI' : k === 'wfo' ? 'WFO' : k === 'wikidata' ? 'Wikidata' : k === 'wikipedia' ? 'Wikipedia' : k === 'inat' ? 'iNaturalist' : k.toUpperCase()}</a>
    {/each}
    {#if hybrid?.kewLinked}<span class="faint small" id="hybrid-links">POWO and IPNI by the numbers of Kew's entry for this hybrid</span>{/if}
  </div>
  <!-- Where the name was published and the other registers the page's Wikidata item names, the chromosome counts, and a
       hybrid's parents (round eighty-seven, stage 2; the links and sources agents' sections). -->
  <Elsewhere dossier={d} redListLinked={!!redListTaken} head={data.elsewhereHead} />
  <div class="srclines"><ChromosomeLine chromosomes={d.chromosomes} /></div>
  {#if d.parents}<Parents parents={d.parents} pages={data.parentPages} units={u} />{/if}
  </div>
  </Fold>
  </section>
  <!-- Round 186 (the review hand-off's 71.13): no band with nothing in it; a page with no papers drew an empty one, 88 px. -->
  {#if !papers.length && !litOff}
    <!-- Round 265 (item 8): on a phone, no work is one quiet line in Literature's place, in the record's words. -->
    {@const oa = d.upstream['openalex']}
    <p class="quietline" id="literature-quiet">Literature · {refused('openalex') ? `${oa?.status === 'skipped' ? 'not asked' : 'not checked'}: OpenAlex ${notAnswered(oa?.status)} when this page was built` : `OpenAlex lists no paper with this name in its title${askedDay(oa) ? `, asked ${askedDay(oa)}` : ''}`}</p>
  {/if}
  {#if (refused('openalex') && !papers.length && !litOff) || papers.length}
  <section class="sband b-sunk" class:litquiet={!papers.length}>
  <Fold row id="s-research" line={papers.length ? lines.literature : `Not checked: OpenAlex ${notAnswered(d.upstream['openalex']?.status)}`} picture={litNew && papers.length && (d.literatureCounts?.decades.length ?? 0) > 1 ? decadeBars : undefined}>{#snippet heading()}{litNew && papers.length ? 'Literature' : 'Papers naming this species'}{/snippet}
  {#if refused('openalex') && !papers.length && !litOff}
    <!-- Literature off (round seventy-eight, the owner's decision 2) has no section: nothing is asked, and the record of
         sources says so, "not asked" with why (round eighty-two; the independent review's 23). A source that did not answer is said here. -->
    <div class="notice"><b>{d.upstream['openalex']?.status === 'skipped' ? 'Not asked.' : 'Not checked.'}</b> OpenAlex {notAnswered(d.upstream['openalex']?.status)} when this page was built. Not a statement that no paper has this name in its title.</div>
  {/if}
  {#if papers.length && !litNew}
    <p class="small muted" style="margin: 0 0 8px">Works whose title or abstract names <i>{d.name.scientific}</i>, most cited first, from OpenAlex (CC0). A mention, not a cultivation source: nothing on this page is taken from them.</p>
    {#each allPapers ? papers : papers.slice(0, 3) as p}
      <div class="paper"><a href={p.url} rel="noopener">{p.title}</a><div class="meta">{p.authors?.join(', ')}{p.year ? ` (${p.year})` : ''}{p.venue ? ` · ${p.venue}` : ''}</div></div>
    {/each}
    {#if papers.length > 3 && !allPapers}<button class="btn small" type="button" onclick={() => (allPapers = true)}>All {papers.length} papers</button>{/if}
  {/if}

  {#if litNew && papers.length}
    <!-- Literature (round 133; SPECIES 23): after Names, the works whose title names the species, with a DOI. -->
    <Literature name={d.name.scientific} papers={papers} counts={d.literatureCounts!} at={askedDay(d.upstream['openalex'])} heading={false} />
  {/if}
  </Fold>
  </section>
  {/if}
  <section class="sband b-plain">
  <!-- The facts that led the page until round fifty, and the sentence about derivation: here, where someone checking the page looks. -->
  <Fold id="s-facts" opener="Open the full record" card={recordCard} anchors={['conservation', 'cite-h', 'cite-text', 'page-problem', 'problem-open', 'provenance']}>{#snippet heading()}The record{/snippet}
  <div class="facts">
    <!-- Round 157 (the look hand-off's 51): Family, Described by and Native to are said once, in "What it is". -->
    <!-- "Wild" only of records the rule tested against a native range (round sixty; words 20). -->
    <div class="fact"><div class="lab">{d.occurrences.rangeTested === false || recordedOnly || planted ? 'Spots' : 'Wild spots'}</div><div class="v">{#if d.occurrences.nOpenInRange || d.occurrences.nRestrictedInRange}{count(d.occurrences.nOpenInRange + d.occurrences.nRestrictedInRange)} {d.occurrences.rangeTested === false ? 'georeferenced' : 'in range'}<span class="small muted">{' · '}{count(d.occurrences.nOpenInRange)} open, one record kept at each{d.occurrences.rangeTested === false ? ' · range not tested' : ''}</span>{:else if unchecked || ['refused', 'error'].includes(d.upstream['gbif.occurrences']?.status ?? '')}{#if unchecked}<span class="muted">not asked</span><span class="small muted">{' · '}<a href="#records-unchecked">see the note at the top</a></span>{:else}<span class="muted">not checked</span>{/if}{:else if d.occurrences.rangeTested === false}<span class="muted">no georeferenced records · range not tested</span>{:else}<span class="muted">none in range{outside.n ? ` · ${outside.n.toLocaleString('en-GB')} ${outside.of === 'spot' ? 'spots ' : ''}outside it` : ''}</span>{/if}</div></div>{#if data.grown}<div class="fact" id="grown-count"><div class="lab">In cultivation</div><div class="v">{data.grown[0]}{' '}<span class="small muted">{data.grown[1]}</span></div></div>{/if}
  </div>
  <!-- Kew's predicted extinction risk and the CITES status, in a short block of their own under the facts (round
       eighty-seven, stage 2; the sources agent's lines), each linking IUCN's or Species+'s page by the ids the page's own
       Wikidata item gives. -->
  <div class="srclines conserve" id="conservation"><RiskLine risk={d.risk} iucnId={wdValue('P627')} redList={data.redList ?? null} html={data.redListHtml} /><CitesLine cites={d.cites} speciesPlusId={wdValue('P2040')} /></div>
  <p class="small muted derived">Every figure here is derived from public data by a stated rule and names its source. Nothing about this species is written for its page by a person or by AI, apart from the marked, credited quotations{data.published?.n ? ' and the rows of published guides' : ''}. <a class="help" href="/about/how#written">How&nbsp;→</a></p>
  <!-- Round 117 (SPECIES 22): the record in a reader's three parts, over "Where this page came from". -->
  <RecordParts {d} />
  <!-- Round 117 (SPECIES 22): how to cite this page, with its build's day and its fingerprint, and its data's address. -->
  <section class="cite" aria-labelledby="cite-h">
    <h2 class="sec" id="cite-h">Cite this page</h2>
    <p class="citetext" id="cite-text">{citeText}</p>
    <p class="small"><button type="button" class="linkish" onclick={copyCite}>{citeCopied ? 'Copied' : 'Copy'}</button> · <a class="hit" href="/api/dossier/{d.key}">The page's data (JSON)</a></p>
    <!-- Round 265: "Report a problem" is loaded only once the desk is known to be open (it drew nothing before then, and its
         script left the page's first download to keep it under its ceiling). -->
    {#if deskOpen}{#await import('$lib/ui/ref/PageProblem.svelte') then { default: PageProblem }}<PageProblem slug={d.slug} name={d.name.scientific} {tell} photos={formPhotos.flatMap((p, i) => (p.src === 'user' ? [] : [{ src: p.src, id: p.id, credit: p.attribution, thumb: p.thumb, n: i + 1 }]))} />{/await}{/if}
  </section>
  <Provenance dossier={d} datasets={data.datasets} grinUnder={data.grinUnder} />{#if data.askedHtml}<details class="asked" id="lists-asked"><summary>Lists asked for this page</summary>{@html data.askedHtml}</details>{/if}
  </Fold>
  </section>
  </div>
  </div>
</article>

<style>
  /* Round 374: the zone's run, for a screen reader; a reader who presses the zone finds it in "How cold it gets". */
  .chip-usda { position: relative; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  /* Round 305: DATA-1's spots, each drawn only where lists.ts gives markup; with none, nothing here applies. */
  .spotcold { margin: 8px 0 0; }
  .asked { margin-top: 14px; font-size: var(--fs-sm); }
  .asked > summary { cursor: pointer; }
  .ground.withphoto { display: grid; gap: 12px; }
  @media (min-width: 900px) { .ground.withphoto { grid-template-columns: 240px minmax(0, 1fr); align-items: start; } }
  /* The photograph's box is set here, never by the image, so nothing moves as it arrives. */
  .ground :global(.gphoto) { margin: 0; width: 240px; max-width: 100%; }
  .ground :global(.gphoto img) { display: block; width: 100%; height: auto; aspect-ratio: 4 / 3; object-fit: cover; background: var(--sunk); border-radius: var(--r-card); }
  .ground :global(.gphoto figcaption) { font-size: var(--fs-xs); color: var(--ink3); margin-top: 4px; }
  /* A placeholder height only: the shorthand gave the unrendered sections a 480px width too, which on a phone narrower
     than that was a horizontal scroll until they rendered (round forty-nine, 2; round twenty-seven, 4). */
  /* One centred run of text: the sentence and its link were two flex columns, the link's words stacked, so the placeholder's
     text is one span and the flex box centres that (round fifty, 3). */
  .myph { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 8px; margin-top: 10px; }
  .myph .ph { position: relative; display: block; padding: 0; border: 0; background: var(--sunk); border-radius: var(--r-card); overflow: hidden; aspect-ratio: 1; cursor: zoom-in; }
  .myph .ph :global(img) { width: 100%; height: 100%; object-fit: cover; display: block; }
  .myph .pd { position: absolute; left: 7px; bottom: 6px; font-family: var(--mono); font-size: var(--fs-xs); color: #fff; background: rgba(8, 20, 16, 0.6); padding: 2px 6px; border-radius: var(--r-sm); }
  .species { max-width: var(--maxw); }
  /* Round 156 (the look hand-off's 50): the first screen. A phone: the photograph, the name card, the six, then the brief
     and the actions. A desktop: the photograph at the left over two rows, the name card and then the brief and actions at
     the right, the six across the width under both. */
  .top { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-areas: 'hero' 'card' 'six' 'stance' 'cmp'; margin-top: 18px; }
  .top > .stance { grid-area: stance; }
  .top > .hero { grid-area: hero; min-width: 0; }
  /* The reviewer's reply 7: the name's words stay on one line wherever they fit, and the author drops to its own line
     first ("Copiapoa" over "humilis (Phil.) Hutchison" before). One box, moved whole to the next line; inside it the
     words still wrap when the name is wider than the line. */
  .idcard h1.sci :global(.bin) { display: inline-block; max-width: 100%; }
  .top > .idcard { grid-area: card; min-width: 0; }
  .top > .sixw { grid-area: six; min-width: 0; margin: 18px 0 0; }
  /* Round 186 (the review hand-off's 71.9): the two columns from 701 px, the photograph 320 px wide to 859 px. Between the
     phone's cap and the desktop's columns an upright tablet opened on one photograph 540 to 580 px tall, the name under it. */
  @media (min-width: 701px) and (max-width: 859.98px) {
    .top { grid-template-areas: 'card' 'six' 'stance' 'cmp'; margin-top: 20px; }
    .top.withhero { grid-template-columns: minmax(0, 320px) minmax(0, 1fr); grid-template-areas: 'hero card' 'six six' 'stance stance' 'cmp cmp'; grid-template-rows: auto auto auto auto; column-gap: 28px; align-items: start; }
    .top > .sixw { margin-top: 22px; }
  }
  /* Round 221, fixed after merge6's gate f: the photograph 460 px and the gap 40 (were 500 and 48), so the name card's
     column is 580 px at 1280 (was 532). At 532 the verbs under the brief ("Add to wanted" since round 221; "On your wanted
     list ✓" with "See the list ›" once on) took a second line, and in WebKit the name with its author a second line too,
     and the six ended at 933 px of a 1280 × 900 window (r156b 1). */
  @media (min-width: 860px) {
    .top { grid-template-areas: 'card' 'six' 'stance' 'cmp'; margin-top: 26px; }
    .top.withhero { grid-template-columns: minmax(0, 460px) minmax(0, 1fr); grid-template-areas: 'hero card' 'six six' 'stance stance' 'cmp cmp'; grid-template-rows: auto auto auto auto; column-gap: 40px; align-items: start; }
    .top > .sixw { margin-top: 20px; } /* Round 269: 30 px until the identity line took a line of the name card */
  }
  /* The photograph: 4 to 3 and covering its box, a 10 px corner, the count of photographs on it, its credit on one line. */
  .hero.photo { margin: 0; background: none; } /* failed or not: round 320 draws both with the box and the credit's room */
  .phbox { position: relative; aspect-ratio: 4 / 3; background: var(--sunk); border-radius: var(--r-card); overflow: hidden; }
  .phlink { display: block; width: 100%; height: 100%; }
  .phlink:focus-visible { outline: 3px solid var(--accent); outline-offset: -3px; border-radius: inherit; } /* round 426: the box cuts off a ring drawn outside it */
  .hero.photo picture { display: block; width: 100%; height: 100%; }
  .hero.photo img { display: block; width: 100%; height: 100%; max-height: none; object-fit: cover; }
  .phpill { position: absolute; right: 12px; bottom: 12px; display: inline-flex; align-items: center; min-height: 32px; padding: 0 14px; border-radius: 999px; background: rgba(255, 255, 255, 0.94); color: #1b1d1c; font-size: var(--fs-sm); font-weight: 600; text-decoration: none; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25); }
  .phpill:hover { text-decoration: underline; color: #1b1d1c; }
  /* Round 241 (REVIEW-2's 88.3): the pill stays 32 px to the eye, and its hit area is 44 px, as the cards' labels are (REVIEW 71). */
  .phpill::after { content: ''; position: absolute; inset: -6px 0; }
  .hero.photo:not(.failed) .cred, .hero.photo.failed .credkept { position: static; max-width: none; padding: 0; background: none; border-radius: 0; display: block; margin: 8px 0 0; color: var(--ink3); font-size: var(--fs-xs); line-height: 1.45; text-decoration: none; overflow-wrap: anywhere; }
  /* Round 336 (found by round 319's photograph guard, r241b 3 on a phone): under a coarse pointer the loaded credit's
     44 px tap area (theme.css, `.hero .cred::after`, absolute) is placed against the whole hero, the credit being static,
     and it took every tap on the photograph's pill. The photograph's box is drawn above it: the photograph and the pill
     take their own taps, and the credit's area answers where the box is not, its own line. The credit itself is not
     moved (made relative, theme.css's overlay offsets moved it and r76p 4 measured it cut). */
  .hero.photo:not(.failed) .phbox { z-index: 1; }
  .hero.photo:not(.failed) .cred:hover { color: var(--ink2); text-decoration: underline; }
  .hero.photo:not(.failed) .cred .lic::after, .hero.photo.failed .credkept .lic::after { content: ' · '; }
  .hero.photo.failed .credkept { visibility: hidden; }
  .hero.failed .cred { position: absolute; left: 8px; top: 6px; right: auto; }
  .hero.failed :global(.ph) { position: absolute; inset: 0; height: auto; }
  /* Round 160: the native range in the photograph's place, 3 to 2, its caption under it. */
  /* How far a band reaches past the column where the page fills the window: round 396: the page's own margin and no more: 100vw holds a window's scrollbar too, and the page slid 8 px. */
  @media (max-width: 899.98px) { .species { --bleed: max(-1 * max(16px, env(safe-area-inset-left, 0px)), 50% - 50vw); } }
  .leadmap { margin: 0; }
  .lmbox { aspect-ratio: 3 / 2; border-radius: var(--r-card); overflow: hidden; background: var(--map-sea); }
  .lmbox :global(.mapwrap), .lmbox :global(svg.map) { display: block; width: 100%; height: 100%; }
  .leadmap .lmcap { margin: 8px 0 0; font-size: var(--fs-xs); color: var(--ink3); line-height: 1.45; }
  .leadmap .short { display: none; }
  @media (max-width: 700px) {
    .leadmap { margin: 0 var(--bleed); }
    .lmbox { border-radius: 0; aspect-ratio: auto; height: 200px; }
    .leadmap .lmcap { padding: 0 16px; }
    .leadmap .long { display: none; }
    .leadmap .short { display: inline; }
  }
  /* Round 161: the growers' chip at the right end of the trail. */
  /* Round 280: the line holds the height of the you-grow chip (30 px) from the first paint, and Add the width of its longer words. */
  .spcrumb { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 0; min-height: 30px; }
  .addw { display: inline-grid; }
  .addw > span, .addw::before { grid-area: 1 / 1; }
  .addw::before { content: 'Add to my plants'; visibility: hidden; }
  .gchip { margin-left: auto; display: inline-flex; align-items: center; min-height: 30px; padding: 0 12px; border-radius: 999px; background: var(--tint-warm); color: var(--ink) !important; font-size: var(--fs-sm); font-weight: 600; text-decoration: none !important; box-shadow: 0 0 0 1px var(--rule); }
  .gchip .gs { display: none; }
  .yougrow1 { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0 4px; margin-left: 12px; min-height: 30px; padding: 0 12px; border-radius: 999px; background: var(--band-sunk); color: var(--ink); font-size: var(--fs-sm); font-weight: 600; }
  .yougrow1 a { color: var(--ink); }
  /* Round 280: the chip's room held from the first paint where this device last found it grows this species. */
  .yougrow1.hint { visibility: hidden; }
  :global(html:not([data-grows-this])) .yougrow1.hint { display: none; }
  .yougrow1 .accno { font-weight: 400; font-variant-numeric: tabular-nums; }
  @media (max-width: 700px) { .gchip .gl { display: none; } .gchip .gs { display: inline; } }
  /* Round 269 (UX-5 4.2; the retry-pass of r67v V1): on a phone the trail is one line whatever lands in it. The "You grow"
     chip, drawn once the collection opens, wrapped it to two lines at 390 px and moved the actions 34 px; now the family and
     genus give way first (cut with an ellipsis, still a link), then the chip's numbers, and the line keeps its height. */
  @media (max-width: 700px) {
    /* Round 369: two lines' height from the first, so the line does not shift by 4 px as "You grow" lands and makes it one
       (r269b 1 on 09db0824: ".spcrumb 439 -> 443"); the Brief and Full switch beside it is taller still. */
    .spcrumb { flex-wrap: nowrap; min-height: 2.6em; }
    .spcrumb .trail { flex: 0 10 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .spcrumb .yougrow1 { flex: 0 1 auto; min-width: 0; flex-wrap: nowrap; overflow: hidden; white-space: nowrap; }
    .spcrumb .gchip { flex: none; }
    /* Round 396: beside a chip the trail is its names alone; with the count too it ran to three lines at 360 px. */
    .spcrumb:has(.gchip, #you-grow) .cnt, :global(html[data-grows-this]) .spcrumb .cnt { display: none; }
    /* Round 364 (Design's reply 4): beside the Brief and Full switch the trail was cut ("Dracaena › 96 of …"). It runs to a
       second line within the height the switch already gives the row, so nothing under it moves. Where the "You grow" chip
       shares the line it stays one line, as round 269 has it. */
    :global(html:not([data-grows-this])) .spcrumb:not(:has(#you-grow)) .trail { white-space: normal; line-height: 1.3; }
  }
  #growing-from { margin: 0; }
  .cultgrow { margin: 12px 0 0; font-size: var(--fs-md); }
  .writesites { margin: 12px 0 0; color: var(--ink2); }
  /* The name card. */
  .spcrumb { margin: 0; font-size: var(--fs-md); line-height: 1.4; color: var(--ink3); }
  .spcrumb a { color: var(--ink3); text-decoration: none; }
  .spcrumb a:hover { color: var(--link); text-decoration: underline; }
  .idcard h1.sci { margin: 6px 0 8px; font-size: var(--fs-name); line-height: 1.08; }
  .idcard .vern { margin: 0 0 4px; font-size: var(--fs-lg); line-height: 1.4; color: var(--ink); font-weight: 600; } /* round 358 (Design, 4.2): the everyday names in the heavier type */
  .idcard .vern button, .idcard .vern .pill { font-weight: 400; }
  .also { margin: 0; font-size: var(--fs-md); color: var(--ink3); }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 0; }
  .chip { display: inline-flex; align-items: center; gap: 5px; min-height: 34px; padding: 0 14px; border: 1px solid var(--rule); border-radius: 999px; background: var(--card-bg); font-size: var(--fs-sm); color: var(--ink2); }
  .idcard .pills { margin-top: 10px; }
  /* The brief and the actions, under the name card on a desktop and under the six on a phone. */
  .brief { margin: 18px 0 0; padding-top: 18px; border-top: 1px solid var(--rule); }
  .brieftext { max-width: 66ch; font-size: var(--fs-base); line-height: 1.6; }
  .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 22px; margin: 18px 0 0; min-width: 0; }
  .acts :global(.btn) { white-space: normal; max-width: 100%; }
  .acts .btn.pri, .topadd .btn.pri { min-height: 46px; padding: 0 22px; border-radius: var(--r-ctl); font-size: var(--fs-md); }
  .acts .mine { margin: 0; display: inline-flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; font-size: var(--fs-md); }
  .acts2 { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0 22px; }
  .onphone { display: none; }
  /* Round 270: the brief and the verbs follow the compare row under 900 px (they stood beside the photograph from 701 px). */
  .rcol > .lead .brief { margin-top: 18px; }
  .sindex { display: none; }
  /* Round 270 (UX-5 4.3): from 900 px two columns in the page's frame. The left, 400 px: the photograph, the name card,
     the six three by two, the trust line, the compare row and the index. The right: "What it is" first, then the brief
     and the verbs, the year, how cold it gets, where it grows wild, and the rest (CSS order; the reading order under 900
     px is the board's for a phone). */
  @media (min-width: 900px) {
    /* The reviewer's reply 7: the name card heads the right column, so the six's place rests on the photograph's block
       alone, the same on every page. CSS placement only, the markup and its order (what a screen reader hears) as they
       were: .top gives way (display: contents), the photograph, the six, the compare row and the index float left in a
       400 px column, each under the last, and the name card and the sections stand 448 px in. A float never starts above
       a box before it in the source, so the six start under the photograph, whatever the name's height; the index's
       containing block is the whole grid, so it stays in the window down the page. */
    .spgrid { display: flow-root; }
    .spgrid > .top, .spgrid > .top.withhero { display: contents; }
    .top > .hero, .top > .sixw, .top > .sindex { float: left; clear: left; width: 400px; }
    .top > .cmpw, .top > .stance { margin-left: 448px; } /* round 358 (Design's screen 03): the comparison heads the right column, under the name */
    .spgrid > .top > .hero { margin-top: 26px; } /* above .hero.photo:not(.failed)'s margin: 0 */
    .top > .idcard { margin: 26px 0 0 448px; }
    .top > .sixw { margin-top: 18px; }
    .top :global(dl.six) { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
    /* The reviewer's reply 6 (choice 2): in the 400 px column the six take the phone's tile, the label, the figure, one
       short line and the source by its name; the longer line and the notes stay where the phone has them (the panels,
       the line under the tiles). HabitatLine's own rules for a phone, here from the page, so the front page's six keep
       theirs. */
    .top :global(.hline) { padding: 12px 0 10px; }
    .top :global(dl.six .card) { padding: 10px 8px 8px; }
    /* A figure on one line in every face: a fallback face 2 to 8% wider than Source Sans broke "2–35 DLI" before its
       unit until the web font came, and the compare row rose 35 px (GitHub's WebKit, r270b 4). The widest a habitat gives
       ("57–100 %") is 108 px in Source Sans and 117 in the widest fallback, inside the card's 126. */
    .top :global(dl.six .fig) { white-space: nowrap; }
    .top :global(dl.six .fig) { margin: 4px 0 2px; }
    .top :global(dl.six .fig small), .top :global(dl.six .what) { font-size: var(--fs-xs); }
    .top :global(dl.six .long), .top :global(dl.six .nm), .top :global(.hline .htap > span) { display: none; }
    .top :global(dl.six .short), .top :global(.hline .nmline) { display: inline; }
    .top :global(dl.six .src) { padding-top: 4px; }
    /* And the photograph (or the map in its place) 260 px tall, not 300, so the six's second row ends on a 1,280 x 900
       first screen: with the phone's tile it ended 38 px below it. 260 and no lower (the reviewer's reply 6). */
    .top .phbox, .top .lmbox { aspect-ratio: auto; height: 260px; }
    /* theme.css's .hero hides overflow; the photograph's and the map's own boxes clip them, so the block need not, and the
       credit's first letter, set at the column's half-pixel edge, is no longer shaved. */
    .top > .hero.photo, .top > .hero.leadmap { overflow: visible; }
    .top .idcard h1.sci { font-size: 2.25rem; }
    .rcol .actlab { display: none; }
    .rcol { display: flex; flex-direction: column; min-width: 0; margin: 14px 0 0 448px; }
    .rcol > * { order: 3; }
    .rcol > .lead { order: 0; }
    .rcol > .whatsec { order: 1; }
    .rcol > .yearsec { order: 2; }
    .rcol > .lead .brief { margin-top: 22px; padding-top: 0; border-top: 0; }
    .top :global(section.hline::before) { inset: 0 -16px; border-radius: var(--r-card); } /* its band a card in the column, not the window's width */
    .rcol .sband::before { inset: 0 -24px; border-radius: var(--r-card); }
    @media (max-width: 1160px) { .rcol .sband::before { inset: 0 -16px; } } /* round 396: the page's margin is 16 px until its column is whole */
    nav.tabs { display: none; }
    .relstrip { grid-auto-columns: minmax(132px, 168px); }
    .sindex { grid-area: index; display: flex; flex-direction: column; margin: 22px 0 0; border-top: 1px solid var(--rule); font-size: var(--fs-md); }
    .sindex a { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; min-height: 40px; padding: 9px 2px 9px 10px; border-bottom: 1px solid var(--rule); color: var(--ink); text-decoration: none; }
    .sindex a:hover .ixn { text-decoration: underline; }
    .sindex a.on .ixn { font-weight: 600; }
    .sindex a.on { box-shadow: inset 3px 0 0 var(--accent); }
    .sindex .ixf { color: var(--ink3); font-size: var(--fs-sm); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; max-width: 55%; }
    .sindex a[href='#hardiness'] .ixf { max-width: none; } /* round 404: "from 3 records, reads warm" is not cut */
  }
  /* "Your plants" can be one line before the collection opens ("Add one · related species") and two after ("One in
     your record · Add another · ..."), and the brief and the verbs stand under it. Two lines' room from the first paint
     (r280a 2 at 1,280 px moved "Add one" 23 px). */
  @media (min-width: 900px) {
    .rcol #your-plants-row dd { min-height: 2lh; }
  }
  /* "What it is" from 900 px: the short list under the quotation, in two columns (the reviewer's reply 7: beside a real
     quotation it left about 190 px empty, Chrysosplenium alternifolium at 1,280 px). */
  @media (min-width: 900px) {
    .rcol .whatcols { grid-template-columns: minmax(0, 1fr); }
    .rcol .whatcols .whatlist { columns: 2 12rem; column-gap: 32px; }
  }
  /* The six's panel links (each panel's summary, one a card) are for a reader with no script: HabitatLine hides them once
     the page is ready, so a reader with one saw them, 216 px of them, until then, and everything under the six rose
     when they went (r270b 4: the compare row 1,093 -> 877 px, now on the first screen). Hidden from the first frame
     where script runs; a reader without it keeps them. From 900 px, this round's layout. */
  @media (min-width: 900px) and (scripting: enabled) {
    .top :global(.sixpanel > summary) { display: none; }
  }
  /* The index stays in the window as the page scrolls (it is about 450 px, and fits any desktop window from 600 px tall):
     a float whose containing block is the whole grid (.top gives way from 900 px). The column above it scrolls with the
     page (UX-5 4.3's last point). CSS alone (r214e). */
  @media (min-width: 900px) and (min-height: 600px) {
    .sindex { position: sticky; top: 72px; }
  }
  /* A phone: the photograph edge to edge, a third of the window's height (never under 200 px or over 300), the credit
     under it; Köppen leaves the first screen. */
  @media (max-width: 700px) {
    .top { margin-top: 0; grid-template-areas: 'hero' 'card' 'quote' 'six' 'add' 'stance' 'cmp'; }
    .hero.photo:not(.failed), .hero.failed { margin: 0 var(--bleed); }
    /* Round 358 (Design's screen 04): 200 px, so the first figures come sooner; 30.8% of the screen's height until then. */
    .phbox { aspect-ratio: auto; height: 200px; border-radius: 0; }
    .hero.photo:not(.failed) .cred, .hero.photo.failed .credkept { padding: 0 16px; margin-top: 6px; }
    .phpill { right: 10px; bottom: 10px; }
    .idcard { margin-top: 8px; } /* round 269: 12 px, and the name's 4 px under it, until the identity line */
    .idcard h1.sci { margin: 2px 0 2px; }
    /* Round 383: the author on a line of its own. After a name of a certain length it stood beside it in the fallback face and under it in
       the web font, so the page below moved by a line as the font came (GitHub's WebKit, r379b 6). */
    .idcard h1.sci :global(.auth) { display: block; line-height: 1.35; }
    .idcard .vern { font-size: var(--fs-md); }
    .chips { margin-top: 6px; gap: 6px; }
    .chip { min-height: 30px; padding: 0 10px; }
    .chip-kop { display: none; }
    .also { display: none; }
    .top > .sixw { margin-top: 6px; }
  }
  /* Round 269: on the narrowest phones (320 px) the identity line takes two lines; the name card's gaps give 6 px more back so
     the six's first row still begins above the tab bar at 320 × 568 (r85e 1). */
  @media (max-width: 360px) {
    .idcard { margin-top: 6px; }
    .idcard h1.sci { margin: 0 0 2px; }
    .chips { margin-top: 4px; }
  }
  /* "On this page": the acts set apart by a thin rule. */
  nav.tabs .otp { color: var(--ink3); font-size: var(--fs-sm); display: inline-flex; align-items: center; margin-right: 6px; white-space: nowrap; flex: none; }
  nav.tabs .actsep { flex: none; align-self: center; width: 1px; height: 18px; margin: 0 6px; background: var(--rule); }
  nav.tabs .tabn { display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; margin-left: 4px; padding: 0 6px; border-radius: 999px; background: var(--tint-warm); color: var(--ink); font-size: var(--fs-xs); }
  @media (max-width: 700px) { nav.tabs .otp { display: none; } }
  /* Round 358 (stage 1 of the first-visit rework): under 700 px the sections' links are a row of chips that stays under the
     top bar while the page scrolls, over the rows (round 265 had taken the link row out). An open section's heading stands
     under them (--chips-h, Fold.svelte). */
  @media (max-width: 700px) {
    .species { --chips-h: 56px; }
    nav.tabs { position: sticky; top: var(--bar-h, 53px); z-index: 6; display: flex; flex-wrap: nowrap; gap: 8px; height: 56px; box-sizing: border-box; align-items: center; margin: 12px var(--bleed) 0; padding: 0 16px; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: none; background: var(--bg); border: solid var(--rule); border-width: 1px 0; }
    nav.tabs::-webkit-scrollbar { display: none; }
    nav.tabs a { flex: none; display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; border: 1px solid var(--rule); border-radius: 999px; background: var(--card-bg); color: var(--ink); text-decoration: none; font-size: var(--fs-sm); white-space: nowrap; }
    nav.tabs a.on { background: var(--ink); color: var(--bg); border-color: var(--ink); }
    nav.tabs .actsep { display: none; }
  }
  /* Round 157 (the look hand-off's 51): each section on its band, the band the window's width and the content held to the
     page's; a section's title a real h2 at the section size; an act's label in small capitals above its first title. */
  .sband { position: relative; isolation: isolate; padding: var(--pad-section) 0; }
  .sband::before { content: ''; position: absolute; inset: 0 var(--bleed, calc(50% - 50vw)); background: var(--bandc, transparent); z-index: -1; }
  .b-plain { --bandc: var(--band-plain); }
  .b-sunk { --bandc: var(--band-sunk); }
  .b-cool { --bandc: var(--band-cool); }
  .b-green { --bandc: var(--band-green); }
  .b-warm { --bandc: var(--band-warm); }
  .sband.b-plain + .sband.b-plain { padding-top: 0; }
  .sband:empty { display: none; }
  /* Round 265 (UX-3's round 109): under 700 px each band holds one row, its own padding inside it; the band's 30 px
     each way was 660 px down a page of rows. */
  @media (max-width: 700px) { .sband { padding: 6px 0; } .actlab { margin-top: 6px; } }
  .species :global(h2.sec), .species :global(h2.hsec) { margin: 32px 0 8px; font-family: var(--serif); font-size: var(--fs-2xl); font-weight: 400; line-height: 1.2; letter-spacing: 0; text-transform: none; color: var(--ink); }
  .sband > :global(h2.sec:first-child), .actlab + :global(h2.sec), .sband > :global(:first-child > h2.sec:first-child) { margin-top: 0; }
  /* Round 265: a folding section's heading is in its summary; the fold takes the heading's place in the band's spacing. */
  .species :global(.sfold > summary > h2.sec), .species :global(.sfold > summary > h2.hsec) { margin: 0 0 8px; }
  .species :global(.sfold) { margin-top: 32px; }
  .sband > :global(.sfold:first-child), .actlab + :global(.sfold), .sband > :global(:first-child > .sfold:first-child) { margin-top: 0; }
  @media (max-width: 700px) {
    .species :global(.sfold > summary > h2.sec), .species :global(.sfold > summary > h2.hsec) { margin: 0; }
    .species :global(.sfold:not([open])) { margin-top: 0; }
  }
  .actlab { margin: 0 0 6px; font-size: var(--fs-xs); font-weight: 600; color: var(--ink3); }
  /* What it is: the quotation at the left, the short list at the right. */
  .whatcols { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px 48px; }
  /* Round 186 (71.14 c): with no summary the facts stand in two columns across the width, not one beside nothing. */
  @media (min-width: 860px) { .whatcols { grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr); } .whatcols.nosum { grid-template-columns: minmax(0, 1fr); } .whatcols.nosum .whatlist { columns: 2 18rem; column-gap: 48px; } .whatcols.nosum .whatlist > div { break-inside: avoid; } }
  .whattext { margin: 0 0 8px; font-size: var(--fs-base); line-height: 1.6; color: var(--ink); max-width: 66ch; }
  .whatlist { margin: 0; }
  /* Round 277: global within the list, for the server-drawn row (#eco-row) as for the page's own. */
  .whatlist > :global(div) { padding: 8px 0; border-top: 1px solid var(--rule); break-inside: avoid; } /* round 270: an item whole in one column ("Native to" ran across two) */
  .whatlist > :global(div:last-child) { border-bottom: 1px solid var(--rule); }
  .whatlist :global(dt) { font-size: var(--fs-sm); color: var(--ink3); }
  .whatlist :global(dd) { margin: 2px 0 0; font-size: var(--fs-md); overflow-wrap: anywhere; }
  .whatlist .src { color: var(--ink3); font-size: var(--fs-sm); display: inline-block; } /* round 271 (the reviewer's reply 8): a credit that does not fit goes to its own line whole ("Kew's World" / "Checklist, file of …" was split) */
  /* The page's trail, its other names and its facts (round eighty-seven; the owner's look). */
  /* A whole number of px high (round eighty-seven, the owner's predeploy): at the body's 1.55 the trail was 18.6 px, and
     the genus in the serif, whose ascent and descent sit otherwise on the baseline, made its line 19.6, so the photograph's
     box under it started at a fraction of a pixel, and Firefox, which measures a box's corners in single precision, read
     its 150 px as 150.0000076. The line is 1.25rem (20 px, 40 at 200%), and the genus's own line box adds nothing to it. */
  .spcrumb i { font-family: var(--serif); line-height: 0; }
  /* Round 159: Where it grows wild in two columns. */
  .wgcols { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px 28px; align-items: start; margin: 8px 0 12px; }
  /* Round 168: from 900 px the two maps' cards end level (each card stretched to the row). */
  @media (min-width: 900px) {
    .wgcols { grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); align-items: stretch; }
    .wgleft, .wgright { display: flex; flex-direction: column; }
    .wgleft :global(.mapbox), .wgright :global(.mapbox) { flex: 1; }
  }
  .wgleft :global(.mapbox), .wgright :global(.mapbox) { background: var(--card-bg); border: 0; border-radius: var(--r-card); box-shadow: var(--card-sh); overflow: hidden; }
  .wgline { margin: 8px 0 0; font-size: var(--fs-sm); color: var(--ink3); }
  .wglist { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0 28px; margin: 4px 0 0; }
  @media (min-width: 700px) { .wglist { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .wglist > div { padding: 10px 0; border-top: 1px solid var(--rule); overflow-wrap: anywhere; }
  .wgflower { margin-top: 8px; }
  .wglist .small { font-size: var(--fs-sm); }
  .wglist b { display: block; font-size: var(--fs-sm); font-weight: 400; color: var(--ink3); }
  .estrip { position: relative; height: 10px; margin: 8px 0 6px; border-radius: 999px; background: var(--rule); }
  .estrip .ebar { position: absolute; top: 0; bottom: 0; border-radius: 999px; background: var(--m-ground); opacity: 0.55; }
  .estrip .emed { position: absolute; top: -4px; bottom: -4px; width: 3px; margin-left: -1px; background: var(--m-ground); border-radius: 2px; }
  .elabs { font-size: var(--fs-sm); color: var(--ink2); }
  .elabs > span { white-space: nowrap; }
  /* Round 277: the ecoregions' line, server markup (src/lib/ui/ref/ecoregion-words.ts). */
  :global(.eco) { margin: 6px 0 10px; }
  :global(.eco .ecolead), :global(.eco .ecosrc) { margin: 0; font-size: var(--fs-sm); line-height: 1.5; color: var(--ink2); font-variant-numeric: var(--figs); overflow-wrap: anywhere; }
  :global(.eco .ecosrc) { color: var(--mut); }
  :global(.eco .ecomore) { display: inline; }
  :global(.eco .ecomore summary) { display: inline; cursor: pointer; text-decoration: underline; text-underline-offset: 2px; }
  :global(.eco .ecomore summary::-webkit-details-marker) { display: none; }
  :global(.eco .ecomore summary::marker) { content: ''; }
  :global(.eco a.tw) { color: inherit; text-decoration: underline dotted; text-decoration-thickness: 1px; text-underline-offset: 3px; }
  .secsub { margin: -2px 0 16px; font-size: var(--fs-md); color: var(--ink3); max-width: 78ch; }
  .yhemi { margin: 10px 0 0; }
  .yearlines p { margin: 4px 0 8px; }
  .yearlines .src { color: var(--mut); margin-left: 4px; }
  /* Round 114 (SPECIES 18 d, option B): the paragraph in body text and the main text colour, its figures one step heavier,
     its sources on one small line; its label in the six answers' small capitals. */
  @media (min-width: 900px) { .namecols { columns: 2 18rem; column-gap: 44px; } .namecols > :global(*) { break-inside: avoid; } }
  /* Round 159: the registers' links as buttons. */
  .namecols .links { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0 14px; }
  .namecols .links > a { display: inline-flex; align-items: center; min-height: 36px; padding: 0 14px; border: 1px solid var(--rule); border-radius: var(--r-ctl); background: var(--card-bg); color: var(--link); font-size: var(--fs-md); font-weight: 600; text-decoration: none; }
  .namecols .links > a:hover { border-color: var(--link); }
  .cite { margin: 24px 0 0; }
  .citetext { margin: 4px 0; font-size: var(--fs-md); user-select: all; overflow-wrap: anywhere; }
  .yougrow { display: block; font-size: var(--fs-xs); font-weight: 600; color: var(--accent); }
  /* Round 115: "What it is" in the secondary colour, under the page's own figures; the chips, small and ruled. */
  .chip a { font-weight: 600; color: var(--ink); }
  .brief-h { margin: 0 0 3px; font-size: var(--fs-xs); color: var(--ink3); font-weight: 700; font-family: var(--ui); }
  .brieftext b { font-weight: 600; }
  .briefsrc { margin: 3px 0 0; font-size: var(--fs-xs); color: var(--mut); }
  /* Round 276: the Red List's line under the brief. */
  .rlbrief { margin: 8px 0 0; font-size: var(--fs-sm); line-height: 1.45; color: var(--ink2); font-variant-numeric: var(--figs); }
  .acts2 :global(.btn) { background: none; border: 0; box-shadow: none; padding: 6px 0; min-height: var(--tap); min-width: max(40px, var(--tap)); justify-content: center; color: var(--accent); font-weight: 600; font-size: var(--fs-md); }
  .acts2 :global(.btn:hover) { text-decoration: underline; }
  /* Round 379 (Design's reply 14, 5): one bar, in a grey, whichever is the colder; it was red where yours was. */
  .placeline { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin: 10px 0 0; padding: 9px 0 9px 12px; background: none; border-left: 2px solid var(--ink3); border-radius: 0; color: var(--ink); font-size: var(--fs-md); text-decoration: none; }
  .placeline .chev { color: var(--ink3); font-weight: 700; }
  .facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0; margin: 12px 0 0; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--rule); overflow: hidden; }
  .fact { padding: 8px 16px 8px 0; min-width: 0; }
  .fact:last-child { border-right: 0; }
  .fact .lab { font-size: var(--fs-sm); color: var(--mut); font-weight: 400; }
  .fact .v { font-size: var(--fs-base); margin-top: 4px; overflow-wrap: anywhere; }
  @media (max-width: 640px) { .fact { border-right: 0; border-bottom: 1px solid var(--rule); } .fact:last-child { border-bottom: 0; } }
  .relhead { margin: 12px 0 6px; font-size: var(--fs-md); }
  .rfig { display: block; margin-top: 2px; font-size: var(--fs-xs); line-height: 1.35; color: var(--ink2); font-variant-numeric: tabular-nums; }
  :global(html:not([data-ready])) .foldrest[hidden] { display: inline !important; }
  :global(html:not([data-ready])) .foldbtn { display: none; }
  .relstrip { display: grid; grid-auto-flow: column; grid-auto-columns: 132px; gap: 10px; overflow-x: auto; padding: 2px 2px 10px; scroll-snap-type: x proximity; }
  .relcell { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; scroll-snap-align: start; } /* round 250: the tile and its Compare */
  .relcell > .reltile { align-self: stretch; }
  /* Round 260 (the UX hand-off's 94.2): Compare at the card's foot, so a strip's are level whatever the text above runs to;
     and from 1100 px the cards share the row's width (six ended at 844 px of 1,080), never narrower than 132 px, so a
     longer strip still scrolls. On a phone the strip is as it was: the half-shown card is its cue. */
  .relcell > :global(:last-child) { margin-top: auto; }
  @media (min-width: 1100px) { .relstrip { grid-auto-columns: minmax(132px, 1fr); } }
  @media (pointer: coarse) { .relcell { gap: 12px; } } /* round 250: Compare's tap area clear of the tile */
  .reltile { display: block; overflow: hidden; color: inherit; scroll-snap-align: start; }
  .reltile:hover { text-decoration: none; color: inherit; }
  .reltile:hover .rn { text-decoration: underline; text-underline-offset: 2px; }
  .reltile img { width: 100%; aspect-ratio: 1; object-fit: cover; display: block; background: var(--sunk); border-radius: var(--r-card); } /* round 190 (76.16): a photograph 80 px or larger at 10 px corners */
  .relim { display: block; position: relative; background: var(--sunk); }
  .relph { aspect-ratio: 1; }
  .relim:global(.failed)::after { content: 'did not load'; position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-family: var(--ui); font-size: var(--fs-xs); color: var(--ink3); }
  .reltile .rn { display: block; padding: 7px 0 0; font-family: var(--ui); font-style: normal; font-size: var(--fs-md); line-height: 1.25; font-weight: 400; }
  .reltile .rf.common { text-transform: none; letter-spacing: 0; font-weight: 500; font-size: var(--fs-sm); color: var(--ink2); }
  .reltile .rf { display: block; padding: 3px 0 9px; font-size: var(--fs-xs); letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink3); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* Whole, on as many lines as it takes: one line cut the licence at 200% text (round sixty-seven, triage-66 N13), and two
     cut the author (round seventy-six; rule 4). The strip's tiles share one grid row, so each takes the tallest one's height. */
  .reltile .rc { display: block; padding: 0 0 8px; margin-top: -5px; font-size: var(--fs-xs); color: var(--ink3); overflow-wrap: anywhere; }
  .reltile .rclim { display: block; margin: -4px 0 8px; font-size: var(--fs-xs); color: var(--ink3); }
  .reltile .rclim.has { color: var(--m-rain); font-weight: 600; }
  .reltile.more { display: flex; align-items: center; justify-content: center; font-weight: 600; color: var(--accent); }
  .muted { color: var(--ink3); }
  .factgrid .wide { grid-column: 1 / -1; }
  /* The cells share their line, each as wide as the line leaves it: as grid columns a "Native" with no marker cell beside it
     sat in one of five columns with a blank and a broken border after it (round eighty; the desktop review's 13). */
  .factgrid { display: flex; flex-wrap: wrap; }
  .factgrid > div { flex: 1 1 180px; min-width: 0; }
  .factgrid > .wide { flex-basis: 100%; }
  @media (max-width: 640px) { .factgrid > div { flex-basis: 100%; } }
  .sheet { white-space: normal; }
  .mine { margin-top: 8px; white-space: normal; overflow-wrap: anywhere; line-height: 1.9; } /* six numbers on a phone wrap rather than widen the page (round seventeen, 11) */
  .sumbody .more { font-family: var(--ui); font-size: var(--fs-md); white-space: nowrap; }
  /* The quoted summary as a quotation: a rule of ink at its left, its credit under it (round eighty-seven). */
  .sumbody { border-left: 2px solid var(--ink); padding-left: 14px; }
  .sumbody p { margin: 0; font-size: 1rem; }
  .notesline { margin: 0; }
  .mynotes { margin: 22px 0 0; padding: 12px 16px; border: 1.5px dashed var(--edge, var(--rule)); border-radius: var(--r-card); }
  .mynotes .cult { margin: 0; }
  .mynotes .body { display: -webkit-box; -webkit-line-clamp: 4; line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
  .notesline.hold { visibility: hidden; }
  .figures { margin: 10px 0 0; }
  .figures summary { cursor: pointer; font-size: var(--fs-md); color: var(--ink2); font-weight: 600; padding: 6px 0; }
  .figures summary:hover { color: var(--accent); }
  .mine .accno { margin-right: 2px; }
  .fields { display: grid; gap: 8px; padding: 10px 0 14px; }
  .fields textarea { width: 100%; font: inherit; font-size: 0.9375rem; font-family: var(--ui); line-height: 1.55; padding: 9px 12px; border: 1px solid var(--rule); border-radius: var(--r); background: var(--card); color: var(--ink); min-height: 96px; }
  .end { display: flex; justify-content: flex-end; gap: 8px; }
  .acc { margin: 8px 0 0; }
  .acc > summary { list-style: none; cursor: pointer; display: grid; grid-template-columns: minmax(0, 1fr) 24px; gap: 14px; align-items: center; padding: 10px 0; font-family: var(--ui); }
  .acc > summary::-webkit-details-marker { display: none; }
  .acc > summary .t { font-weight: 600; font-size: var(--fs-base); color: var(--ink); }
  .acc > summary .pm { display: inline-flex; align-items: center; gap: 4px; justify-content: flex-end; }
  .acc > summary .pm::after { content: '+'; font-family: var(--ui); font-size: var(--fs-xl); color: var(--ink3); }
  .acc[open] > summary .pm::after { content: '–'; }
  .acc > summary .pmw { display: none; font-size: var(--fs-xs); letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink3); font-weight: 700; }
  .acc[open] > summary .pmw { display: none; }
  .derived { margin: 10px 0 0; }
  .acc > summary:hover .t { color: var(--accent); }
  .acc > summary:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; border-radius: var(--r); }
  .acc .body { border-top: 1px solid var(--rule); }
  @media (max-width: 640px) { .acc > summary { grid-template-columns: minmax(0, 1fr) 64px; } .acc > summary .pm { grid-column: 2; grid-row: 1; } .acc:not([open]) > summary .pmw { display: inline; } }
  .sheet .rowk { font-size: var(--fs-sm); letter-spacing: 0.06em; text-transform: uppercase; color: var(--mut); font-weight: 600; margin: 14px 0 4px; font-family: var(--ui); }
  .sheet .rowk:first-child { margin-top: 0; }
  .sheet p { margin: 0 0 6px; }
  .phkind { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 0; }
  .phkind button { min-height: var(--tap); padding: 0 12px; border: 1px solid var(--rule); border-radius: 999px; background: none; color: var(--ink2); font: inherit; font-size: var(--fs-sm); cursor: pointer; }
  .phkind button[aria-pressed='true'] { border-color: var(--ink); color: var(--ink); font-weight: 600; }
  .names { margin: 0 0 8px; }
  .archline { margin: 0 0 10px; color: var(--ink2); }
  /* Round 210 (80): the rule-read cards under one line below the panels; the panels' room while they load. */
  .byrule { margin: 6px 0 0; border-top: 1px solid var(--rule); }
  .byrule > summary { list-style: none; cursor: pointer; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 14px; padding: 12px 0; min-height: 44px; box-sizing: border-box; font-family: var(--ui); }
  .byrule > summary::-webkit-details-marker { display: none; }
  .byrule > summary .t { font-weight: 600; color: var(--ink); }
  .byrule-k { font-size: var(--fs-xs); color: var(--ink3); font-weight: 700; }
  .byrule-k::after { content: ' +'; }
  .byrule[open] > summary .byrule-k::after { content: ' –'; }
  .byrule > summary:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; border-radius: var(--r); }
  .gp-wait { min-height: 620px; }
  @media (max-width: 700px) { .gp-wait { min-height: 1400px; } }
  .howmade { margin: 10px 0 0; }
  .howmade .whyline { margin: 0 0 6px; font-family: var(--ui); }
  .howmade .whyline b { color: var(--ink2); }
  /* At 320 px and 200% text the actions wrap rather than widen the page (round sixty; a11y 5). */
  .idcard .who, .idcard h1 { min-width: 0; overflow-wrap: anywhere; }
  .placeline { overflow-wrap: anywhere; }
  /* Anchors land under the top bar and the pinned section row, not beneath them (round sixty; visitor 5). The page's
     own scroll padding already clears the top bar (theme.css, `--bar-h` and 12 px), so the margin clears the section row:
     with the bar counted twice a heading landed 80 px under the row (round eighty-two; the independent review's 19). */
  .species :global(h2.sec), .species :global(h2.hsec) { scroll-margin-top: 64px; } /* round 265: the headings are drawn by Fold */
  /* 44 px under a finger: the section row, the register links and the photograph strip (round sixty; a11y 6). */
  @media (pointer: coarse) {
    /* Round 186 (the review hand-off's 71.10 and 71.11): each half of a chip 44 px tall under a finger, the chip itself as
       tall, the value at least 24 px wide; the trail's family and genus take 44 px as an invisible margin. */
    .chip { min-height: var(--tap); }
    .chip > a, .chip-usda > a { position: relative; display: inline-block; min-width: 24px; text-align: center; }
    .chip > a::after, .chip-usda > a::after, .spcrumb .trail a::after, .yougrow1 a::after { content: ''; position: absolute; left: 50%; top: 50%; width: max(calc(100% + 4px), var(--tap)); height: var(--tap); transform: translate(-50%, -50%); }
    .spcrumb .trail a, .yougrow1 a { position: relative; } /* the plant numbers in "You grow" too (r81u 5) */
    .yougrow1 a { z-index: 1; } /* round 249: where the line wraps, the growers' chip's area (.hit) reaches up to these; the plant number keeps its own (r81u 5) */
    nav.tabs a { min-height: var(--tap); min-width: var(--tap); justify-content: center; } /* "Names" was 43 px wide (round 247) */
    .links a { min-height: var(--tap); display: inline-flex; align-items: center; }
  }

  .otherkey { display: block; }
  /* The stage-2 lines (round eighty-seven): each its own paragraph, styled by its component; a long reference wraps. */
  .srclines { margin: 0 0 8px; overflow-wrap: anywhere; }
  .conserve { margin-top: 12px; }
  /* The stage-2 sections are reached by the section row as the page's own headings are (round eighty-seven). */
  /* Round 241 (the owner's note of 8 December 2026): From growers' heading is drawn by its own component, which the page's
     `h2.sec` rule does not reach; at its own 108 px a tap landed it 44 px under the others, past the line the strip marks a
     section at, so Cultivation stayed marked through it. */
  :global(section#hardiness), :global(section#climate-class), :global(h2#s-growers) { scroll-margin-top: 64px; }
  .nobr { white-space: nowrap; }
  /* An upright lead whole in its box (round eighty-five; A9g, A16c; \`lead-shape.ts\`), on the placeholder's ground: the
     blurred fill of itself behind it is gone with the look (round eighty-seven; DESIGN-87, no blurred photograph). */
  .hero.photo:global(.tall) img { object-fit: contain; }
  /* Round 454: a picture from a paper, whole and no larger than it is, in the middle of its box: a cut could take the
     figure's letter or its scale bar (Design's reply 40). */
  .hero.photo.own picture { display: grid; grid-template: 100% / 100%; place-items: center; }
  .hero.photo.own img { grid-area: 1 / 1; object-fit: contain; } /* the picture's <source> is a grid item too */
  #records-unchecked p { margin: 0; }
  #records-unchecked .unchecked-why { margin: 2px 0 -6px; }
  /* Paper (round eighty-four; W10, A11): the page's figures and sheets, not the screen's controls. The actions, the unit
     switch, the section row, the photograph strip, the notes line and the grower's own place line are for the screen; the
     cultivation sheets and the figures by month print open, by the script above and, where the browser has it, by the
     sheet alone; a closed "How this section is made" is a title with nothing under it on paper, and is left off. */
  /* A map not drawn and a photograph not loaded on this device, as a print begins: left out, and a line in their place
     with the page's address (round 208; $lib/ui/ref/print-gaps). The line is never on the screen. */
  :global(article.species p.unprinted) { display: none; }
  @media print {
    :global(article.species [data-unprinted]) { display: none !important; }
    :global(article.species p.unprinted) { display: block; margin: 6px 0; font-size: 0.85rem; font-style: italic; }
    /* A photograph that did not load prints nothing, nor its screen-only link: page 1 printed the green "did not load"
       box with "The photograph's own page" over it, under the name card (round eighty-six; review W's W14). */
    .hero.photo.failed { display: none !important; }
    .top.withhero:has(> .hero.photo.failed) { display: block; }
    .acts, nav.tabs, .notesline, .placeline, :global(.useg), .acc > summary .pm, .pmore { display: none !important; }
    /* At home's hours are the screen's choice; the sheet prints the row for the hours chosen (round eighty-seven, stage 2). */
    /* The table whole on the sheet, not cut at a scroll box's edge (W5, A16e); the phone's folded lines as a wide screen shows them. */
    /* The related strips wrap on paper rather than run off the sheet's edge. */
    .relstrip { grid-auto-flow: row; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); overflow: visible; }
    .restnames, .foldrest { display: inline !important; }
    .foldbtn { display: none; }
    details.why:not([open]), details.howmade:not([open]) { display: none; }
    .acc > summary { padding: 10px 14px 4px; }
    .acc .body { border-top: 0; }
    /* Round 186 (the review hand-off's 71.15): the photograph about 300 px wide beside the name, its credit under it, at
       any paper width; A4's 794 px drew it across the page, about 60% of page one. */
    .spgrid, .rcol { display: block !important; }
    .sindex { display: none !important; }
    .top.withhero, .spgrid > .top.withhero { display: grid; grid-template-columns: 300px minmax(0, 1fr); grid-template-areas: 'hero card' 'six six' 'stance stance' 'cmp cmp'; grid-template-rows: auto auto auto auto; column-gap: 24px; align-items: start; }
    .hero.photo:not(.failed) { margin: 0; }
    .phbox { aspect-ratio: 4 / 3; height: auto; border-radius: var(--r-card); }
    .phpill { display: none; }
  }
  @supports selector(::details-content) {
    @media print {
      details.acc::details-content, details.figures::details-content { content-visibility: visible; display: block; }
    }
  }
  /* From growers' quiet line is a phone's alone (round 265). From 900 px the section stays a row, closed with "no guide or
     report yet", since it holds the reader's own notes, their waiting report, the genus's reports and the write button
     (round 270's first build hid them under the line: GitHub's gate, r141b 1, r161a 3, r172b 4, r257d). */
  @media (max-width: 700px) { .gfold.quiet { display: none; } }
  @media (min-width: 900px) { #growers-quiet { display: none; } }
  #growers-quiet, #cultivation-quiet, #s-climate { scroll-margin-top: calc(var(--chips-h, 0px) + 12px); } /* round 422: under the row of sections, as a fold's own row lands; without it the line stood beneath the bars and the private note below it led */
  /* Round 265: Literature's closed row, works by decade. */
  .decbars { display: block; width: 100%; height: 24px; fill: currentColor; opacity: 0.45; }
  /* Round 265 (item 6): the guide's card under a closed row, and the quiet line, on a phone; round 270, from 900 px too,
     where these sections are rows (UX-5 4.3). */
  .quietline, .gopen { display: none; }
  @media (max-width: 700px), (min-width: 900px) {
    .quietline { display: block; margin: 0; padding: 12px 0; color: var(--ink2); font-size: var(--fs-sm); }
    .cfold.quiet, .litquiet { display: none; }
    /* Round 269 (board 27): the guide card, a card with the green rule at its left, its kind in small capitals. */
    .gopen { display: block; border: 1px solid var(--line); border-left: 3px solid var(--accent); border-radius: var(--r-card); background: var(--card-bg); padding: 12px 14px; margin-top: 8px; }
    :global(.gfold > details.sfold[open] ~ .gopen) { display: none; }
    .gopen p { margin: 0 0 6px; }
    .gcov { font-family: var(--ui); font-size: var(--fs-xs); font-weight: 600; color: var(--accent); }
    .gtitle { font-family: var(--serif); font-size: var(--fs-lg); font-weight: 400; }
  }
  /* Round 265 (item 7): the record's card. */
  .rc1 { margin: 0 0 6px; font-weight: 600; }
  .species :global(.fcard p) { margin: 0 0 6px; }
  /* Round 269 (UX-5 4.1): the box that sets a space beside the habitat (SetBeside.svelte) under the units, before the brief on a phone. */
  .top > .cmpw { grid-area: cmp; min-width: 0; }
  /* Round 269 (UX-5 4.1): the identity line, small and on one line where it fits, so the six stay on the first screen. */
  .idrow { margin: 2px 0 0; font-size: var(--fs-sm); line-height: 1.4; color: var(--ink2); }
  .idrow :global(.ident) { display: inline; margin: 0; }
  .idrow .chip-usda:not(.few) { white-space: nowrap; }
  .idrow .chip-usda a { font-weight: 600; color: var(--ink); }
  /* Round 265 (item 3): the brief's "more", under 700 px only. */
  .briefmore { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
  .briefml { display: none; }
  @media (max-width: 700px) {
    .brest { display: none; }
    .briefml { position: relative; display: inline-flex; align-items: center; justify-content: center; min-height: 44px; min-width: 44px; color: var(--link, var(--ink)); text-decoration: underline; cursor: pointer; }
    .brieftext:has(.briefmore:checked) .brest { display: inline; }
    .brieftext:has(.briefmore:checked) .briefml { display: none; }
    .briefml:has(.briefmore:focus-visible) { outline: 2px solid var(--focus, currentColor); outline-offset: 2px; }
  }
  /* Round 265 (item 10). */
  .crumbrow { display: flex; flex-direction: row-reverse; justify-content: space-between; align-items: center; gap: 8px 14px; }
  .crumbrow .spcrumb { min-width: 0; flex: 1 1 auto; margin: 0; }
  .viewsw { flex: none; display: inline-flex; border: 1px solid var(--ink); border-radius: var(--r-ctl); overflow: hidden; }
  .viewsw button { all: unset; box-sizing: border-box; cursor: pointer; min-width: 52px; min-height: 44px; padding: 0 12px; text-align: center; font-size: var(--fs-sm); color: var(--ink); background: var(--card-bg); }
  .viewsw button:focus-visible { outline: 2px solid var(--accent); outline-offset: -3px; }
  /* Which is on, from the first paint: the device's own word (html[data-view]), not the script's start. */
  :global(html:not([data-view='full'])) .viewsw .vbrief, :global(html[data-view='full']) .viewsw .vfull { background: var(--ink); color: var(--bg); font-weight: 600; }
  @media (scripting: none) { .viewsw, .stance button { display: none; } }
  .stance { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; margin-top: 14px; padding: 12px 14px; border-radius: var(--r-card); background: var(--sunk); font-size: var(--fs-md); line-height: 1.45; }
  .stance p { margin: 0; flex: 1 1 18rem; min-width: 0; }
  :global(html[data-stance='seen']) .stance { display: none; }
  .gcard { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px; margin: 14px 0; padding: 12px 16px; border: 1px solid var(--rule); border-radius: var(--r-card); background: var(--card-bg); }
  .gcard > div { flex: 1 1 14rem; min-width: 0; }
  /* Round 437 (Design's reply 34): the button stands under the reports at every width, so each credit has the card's whole line. */
  .gcard > div:has(.gthree) { flex-basis: 100%; }
  .gch { margin: 0 0 2px; font-size: var(--fs-lg); font-weight: 600; }
  .gcard p { margin: 0; font-size: var(--fs-md); color: var(--ink2); }
  .gthree { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 6px; font-size: var(--fs-sm); overflow-wrap: anywhere; }
  /* Round 431: each line is the way to its own report, a finger's height on a phone. */
  .gthree a { display: block; color: var(--ink); text-decoration: none; }
  .gthree b { display: block; font-size: var(--fs-md); font-weight: 400; line-height: 1.3; }
  .gthree a b, .gthree a .gwho:only-child { text-decoration: underline; text-decoration-color: var(--rule); text-underline-offset: 3px; }
  .gthree a:hover b, .gthree a:hover .gwho:only-child { text-decoration-color: currentColor; }
  @media (max-width: 700px), (pointer: coarse) { .gthree { gap: 0; } .gthree a { min-height: 44px; padding: 4px 0; box-sizing: border-box; align-content: center; } }
  .gwho { display: block; line-height: 1.3; color: var(--ink2); }
  /* Round 379 (Design's reply 14, 3): the phone's own order. The quoted sentence is three lines at most: the cut's ellipsis
     (`.pqdots`) is laid over the third line's end only where the sentence is taller than three, by its own height, so no
     script measures it; `.pqroom` keeps the source's room at the sentence's end. Design's reply 15: a sentence that fills three
     lines (`.cut`, by its length; a wide phone's by `.cut2`) wraps round a float as wide as the ellipsis and the source, on the third line, so the last word
     drawn is a whole one. */
  .pquote, .topadd, .gslim { display: none; }
  @media (max-width: 700px) {
    .pquote { --l: 1.4em; display: block; grid-area: quote; position: relative; min-width: 0; margin-top: 6px; font-size: var(--fs-md); line-height: var(--l); }
    .pqbox { max-height: calc(3 * var(--l)); overflow: hidden; }
    .pqin { position: relative; margin: 0; overflow-wrap: break-word; }
    .pqin [data-t]::before { content: attr(data-t); }
    .pqroom { visibility: hidden; font-size: var(--fs-sm); line-height: 1; white-space: nowrap; }
    .pqdots { position: absolute; right: 0; top: max(calc(2 * var(--l)), calc(2 * var(--l) + (3.5 * var(--l) - 100%) * 1000)); height: var(--l); padding-left: 1em; background: linear-gradient(to right, transparent, var(--bg) 0.9em); white-space: nowrap; }
    .pqdots .pqroom, .pqhold .pqroom { margin-left: 0.4em; }
    .pqhold { display: none; }
    .pqsrc { position: absolute; right: 0; bottom: 0; margin: 0; font-size: var(--fs-sm); line-height: calc(var(--fs-md) * 1.4); color: var(--ink3); white-space: nowrap; }
    .pquote + .sixw { margin-top: 2px; }
  }
  @media (max-width: 480px) {
    .cut .pqin::before { content: ''; float: right; width: 0; height: calc(2 * var(--l)); }
    .cut .pqhold { display: block; float: right; clear: right; visibility: hidden; height: var(--l); padding-left: 0.3em; white-space: nowrap; }
    .cut .pqin > .pqroom { display: none; }
    .cut .pqdots { padding-left: 0; background: none; }
  }
  @media (min-width: 480.02px) and (max-width: 700px) {
    .cut2 .pqin::before { content: ''; float: right; width: 0; height: calc(2 * var(--l)); }
    .cut2 .pqhold { display: block; float: right; clear: right; visibility: hidden; height: var(--l); padding-left: 0.3em; white-space: nowrap; }
    .cut2 .pqin > .pqroom { display: none; }
    .cut2 .pqdots { padding-left: 0; background: none; }
  }
  @media (max-width: 700px) {
    /* Round 450: what a reader does with the plant on two small rows, Add with the other verbs and then "Set it beside where you
       grow" closed (SetBeside.svelte); what the site is stands in Cultivation, and "none yet" is said by its own section. */
    .topadd { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 8px; grid-area: add; margin-top: 10px; }
    .topadd .btn.pri { min-height: 44px; padding: 0 14px; border: 1px solid var(--field-edge); background: var(--card-bg); color: var(--accent); border-radius: 999px; font-size: var(--fs-md); white-space: nowrap; }
    .top > .stance, .gcard.none:not(:has(#growers-card-genus)) { display: none; }
    .onphone { display: block; }
    .what2 { font-size: var(--fs-md); line-height: 1.45; color: var(--ink2); }
    .what2 :global(p) { margin: 0 0 8px; }
    .lead .acts > :global(.btn.pri), .lead .acts > .acts2, .lead .acts:not(:has(.compared)) { display: none; }
    .topadd .acts2 { display: flex; flex: 1 1 auto; justify-content: space-evenly; gap: 0 6px; }
    /* One row in any face: a second one moved the page by 41 px as the web font came (round 383). In rem, so that a reader's larger text wraps. */
    .topadd { container: topadd / inline-size; }
    @container topadd (min-width: 17rem) {
      .acts2:not(:has([role='status'])) { flex-wrap: nowrap; }
      .acts2:not(:has([role='status'])) :global(.btn) { white-space: nowrap; }
    }
    .topadd :global(.cardw) { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    /* One line where only relatives have reports (round 379; round 450: with none at all, the section below says so). */
    .gcard.none:has(#growers-card-genus) { display: block; }
    .gcard.none { margin: 16px 0 6px; padding: 0; border: 0; background: none; font-size: var(--fs-sm); line-height: 1.45; }
    .gcard.none > div, .gcard.none .gch, .gcard.none p { display: inline; margin: 0; font-family: var(--ui); font-size: inherit; }
    .gcard.none .gwide { display: none; }
    .gcard.none .gslim { display: inline; }
    .gcard.none .btn { all: unset; position: relative; cursor: pointer; color: var(--link, var(--accent)); text-decoration: underline; text-underline-offset: 2px; }
    .gcard.none .btn::after { content: ''; position: absolute; left: 0; right: 0; top: 50%; height: var(--tap); transform: translateY(-50%); }
    .gcard.none .btn:focus-visible { outline: 2px solid var(--focus, currentColor); outline-offset: 2px; }
  }
  @media print { .viewsw, .stance, .pquote, .topadd { display: none !important; } }
</style>
