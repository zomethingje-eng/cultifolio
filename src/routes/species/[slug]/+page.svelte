<script lang="ts">
  import { imgUrl, imgSrcset, imgHosts } from '$core/img';
  import FromGrowers from '$lib/growers/FromGrowers.svelte';
  import PageProblem from '$lib/ui/ref/PageProblem.svelte'; // round 145: report a problem with this page
  import { ownSynonyms, isAutonymName } from '$core/shown-names';
  import ReplacedNotes from '$lib/ui/ReplacedNotes.svelte';
  import { aLabel } from '$core/arch';
  import { myMonthsShift } from '$climate/my-months';
  import UnitSwitch from '$lib/ui/ref/UnitSwitch.svelte';
  import HabitatLine from '$lib/ui/ref/HabitatLine.svelte';
  import Term from '$lib/ui/ref/Term.svelte';
  import Placeholder from '$lib/ui/Placeholder.svelte';
  import { replaceState, beforeNavigate } from '$app/navigation';
  import { page } from '$app/state';
  import { motion } from '$lib/ui/focus';
  import { failedBeforeHydration } from '$lib/ui/ref/failed';
  import { leadShape } from '$lib/ui/ref/lead-shape';
  import { afterLead, idleAfterLead } from '$lib/ui/ref/after-lead';
  import { summaryRevision, summaryRoute, summaryWhat } from '$lib/ui/ref/credit-days';
  import { AS_CULTIGEN, cultigenOf } from '$core/cultigen';
  import { habitatBrief, briefDescription, titleWords } from '$lib/ui/ref/brief';
  import { firstSentences as cutSentences } from '$lib/ui/ref/sentences';
  import { growing, plantSlug } from '$lib/browse/lens';
  import { localDateOf } from '$core/dates';
  import { elevationOf } from '$lib/ui/ref/six-answers';
  import { usdaOfShown } from '$dossier/hardiness';
  import { commonOf, speciesTitle, speciesDescription, tileCredit, detailSentence, creditParts, groupLine, OG_ALT, shownAttribution } from '$lib/ui/ref/head';
  import { plantHref } from '$lib/db/links';
  import NotChecked from '$lib/ui/NotChecked.svelte';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import { accNo, sowNo } from '$lib/db/types';
  import Photos from '$lib/ui/Photos.svelte';
  import PhotoImg from '$lib/ui/PhotoImg.svelte';
  import Lightbox from '$lib/ui/Lightbox.svelte';
  import { photoLabel } from '$lib/ui/photo-label';
  import Provenance from '$lib/ui/Provenance.svelte';
  import RecordParts from '$lib/ui/ref/RecordParts.svelte';
  import YearPanel from '$lib/ui/ref/YearPanel.svelte';
  import Literature from '$lib/ui/ref/Literature.svelte';
  import Climograph from '$lib/ui/Climograph.svelte';
  import FollowButton from '$lib/ui/FollowButton.svelte';
  import CompareButton from '$lib/ui/CompareButton.svelte';
  import ShareCard from '$lib/ui/ShareCard.svelte';
  import { isDatasetDoi, literatureOff } from '$dossier/sources/openalex';
  import { photoAt, photoOf, srcsetOf, shownAt } from '$dossier/photo-size';
  import { heroOf, spreadByObserver } from '$dossier/dedupe';
  import { showable, photoSourceGaps } from '$lib/ui/ref/photos';
  import { notAnswered, climateDetail, registersNotChecked, namesSource } from '$lib/ui/ref/upstream';
  import { noGbif, recordsUnchecked, kewKeysSentence, uncheckedSentence, leftWords, type KeyLeft } from '$core/no-gbif';
  import { climateReason, outsideOnly, outsideUnused, wideRange, wideRangeSaid } from '$dossier/range-via';
  import { citedNote, rangeNote, olderNames, summaryOlderName } from '$lib/ui/ref/notes';
  import { wasLine, gbifNameLine, plainWords } from '$lib/ui/ref/was-words';
  import { firstSentences, clip } from '$core/text';
  import { setCrumb } from '$lib/ui/crumb.svelte';
  import { cultivationSheet, CARD_ORDER } from '$core/sheet';
  import { lapseSetAside } from '$core/lapse';
  import { collection } from '$lib/db/collection.svelte';
  import { addLeavesExample } from '$lib/ui/grow/example.svelte'; // in the example, an add leads out of it first (round sixty-seven; triage-66 V1)
  import { slugify, genusOf, speciesSlug, canonicalSynonym, parseName } from '$core/names';
  import { unitName } from '$core/regions';
  import { onMount } from 'svelte';
  import { units } from '$lib/ui/units.svelte';
  import { site } from '$lib/ui/site.svelte';
  import { readerLat as readerLatOf } from '$lib/ui/ref/reader-lat.svelte';
  import { temp, deltaT, rain, tempUnit, rainUnit, cToF, mmToIn, fixed, ruleRain } from '$core/units';
  import { worldSvg, regionSvg, type LabelAt } from '$lib/map/still';
  import { drawNear, drawAll, keepForOffline } from '$lib/map/near';
  import { fewRecords, fewRecordsSentence } from '$core/few-records';
  import { coarseSentence } from '$core/coarse';
  import { rangeCaption, UNITS_NOTE } from '$lib/ui/ref/range-words';
  import { readerWords, describedBy } from '$lib/ui/ref/words';
  // Round eighty-seven, stage 2: each agent's section, mounted where the owner's look puts it (the integration).
  import Hardiness from '$lib/ui/ref/Hardiness.svelte';
  import Koppen from '$lib/ui/ref/Koppen.svelte';
  import Flowering from '$lib/ui/ref/Flowering.svelte';
  import Elsewhere from '$lib/ui/ref/Elsewhere.svelte';
  import Parents from '$lib/ui/ref/Parents.svelte';
  import RiskLine from '$lib/ui/ref/RiskLine.svelte';
  import CitesLine from '$lib/ui/ref/CitesLine.svelte';
  import ChromosomeLine from '$lib/ui/ref/ChromosomeLine.svelte';
  import NameAgreement from '$lib/ui/ref/NameAgreement.svelte';
  let { data } = $props();
  let allPapers = $state(false);
  const u = $derived(units.current);
  const d = $derived(data.d);
  /** Kew's words where it lists the plant only as a cultigen (round eighty-six; review D's D1): the region is never said as native alone. */
  const cultigen = $derived(cultigenOf((d.distribution as { kew?: { area?: string } }).kew?.area));
  const asCultigen = $derived(cultigen ? AS_CULTIGEN : '');
  // The two maps, drawn here from the page's own data (round seventy-seven): the load carried them drawn, beside the
  // range and the points they are drawn from, so each was in the page twice, once in the markup and once in its data.
  // Each map tied to its caption, the caption its description for a screen reader (round eighty-four; B8).
  // Both maps are drawn when they near the viewport (`defer`, $lib/map/near; round eighty-six, outside review B's 4): their
  // files are no longer fetched while a phone is still fetching the lead photograph, three screens above them.
  const worldMap = $derived(describedBy(worldSvg(d.distribution.boxes, d.centroid, cultigen ? `Region of origin of ${d.name.scientific}, a cultigen` : `Native range of ${d.name.scientific}`, true), 'range-caption'));
  // The close-up names the page's own native regions where they fall in its frame, with a scale bar and a light graticule (round eighty-two; the independent review's 12).
  // The page's own HTML carries it drawn, and its data only a mark in its place (round eighty-three; $lib/server/drawn):
  // the mark is what the browser's copy holds, and Svelte keeps the server's markup for it. A move inside the app carries
  // the records' places, and the map is drawn from them here.
  // Where the close-up may write its regions' names (round eighty-six; review P's P1): a table the page's script does not
  // carry, loaded when a move inside the app draws a close-up here; until then, and if it cannot be loaded (offline before
  // it was ever loaded), the map is drawn without the names, which are listed beside it.
  let labelAt: LabelAt | undefined = $state();
  $effect(() => {
    if (data.points && !labelAt) import('$lib/map/region-labels').then((m) => (labelAt = m.LABEL_AT), () => { /* drawn without the names */ });
  });
  const regionMap = $derived(data.points ? describedBy(regionSvg(d.distribution.boxes, data.points, d.centroid, `Openly licensed records of ${d.name.scientific}`, d.distribution.native.filter((r) => r.box).map((r) => ({ name: unitName(r.name), box: r.box! })), true, labelAt), 'records-caption') : (data.regionMark ?? ''));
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
  // Why, for this page (round eighty): what GBIF's backbone holds of Kew's names for it, where the build wrote it; else the
  // general reason. Said once, under the name (round eighty-two), and referred to after.
  const noSentence = $derived(uncheckedSentence(d));
  /** The plant forms' query: the species, and its GBIF key where it has one (none is filed for a page without). */
  const addQuery = $derived(`species=${encodeURIComponent(d.name.scientific)}${d.ids.gbif != null ? `&key=${d.ids.gbif}` : ''}`);
  /**
   * Round 115 (SPECIES 18 a): which photographs the lead and the strip show: all, those their source marks as observed
   * growing wild, or those it marks as in cultivation. "Wild" is what a source says (iNaturalist marks each photograph;
   * Commons and GBIF carry no mark), so a photograph with no mark is in neither count and stays under All (round thirty,
   * R2-12; rule 3). The switch shows only when both counts are above zero.
   */
  let photoKind = $state<'all' | 'wild' | 'cult'>('all');
  const wildN = $derived(photos.filter((p) => p.captive === false).length);
  const cultN = $derived(photos.filter((p) => p.captive === true).length);
  const kindPhotos = $derived(photoKind === 'wild' ? photos.filter((p) => p.captive === false) : photoKind === 'cult' ? photos.filter((p) => p.captive === true) : photos);
  const hero = $derived(heroOf(kindPhotos.length ? kindPhotos : photos));
  const heroSrc = $derived(hero ? shownAt(hero) : undefined);
  const heroCredit = $derived(hero ? creditParts(hero) : { lic: '', who: '', whoAlone: '', named: false, disagree: false });
  // Synonyms as names, not as the backbone's strings: authorship dropped, and a malformed entry ("? glabra Salm-Dyck") left out (round thirty-one, 3).
  // A name another species of the reference is accepted under is not listed among them: it is said apart, with the
  // record's author (round seventy-one; S-F3).
  const wasAuthors = $derived((data.namedElsewhere ?? []).find((x) => x.name.toLowerCase() === (data.was ?? '').toLowerCase())?.authors ?? []);
  const elsewhere = $derived(new Set((data.namedElsewhere ?? []).map((x) => x.name)));
  const allOlder = $derived([...new Set(ownSynonyms(d.name).map(canonicalSynonym).filter((x): x is string => !!x && x.replace(/×\s*/g, '') !== d.name.scientific.replace(/×\s*/g, '')))].filter((x) => !elsewhere.has(x))); // the page's own name, with Kew's sign or without, is no older name (round eighty-one, H)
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
  const wasParts = $derived(data.was ? wasLine({ was: data.was, heading: d.name.scientific, gbifName: d.name.gbif?.scientific ?? null, viaKind, gbifSynonyms: d.name.synonyms.map(canonicalSynonym).filter((x): x is string => !!x), kewSynonyms: d.name.kew?.synonyms ?? null, variety: !!data.wasVariety, ofOlder: !!data.wasOfOlder, below: !!data.wasBelow, gbifless, kewElsewhere: d.name.kew?.elsewhere ?? null, kewAcceptedElsewhere: d.name.kew?.acceptedElsewhere ?? null, kewHolder: data.wasKew?.holder ?? null, kewHolderUnchecked: !!data.wasKew?.unchecked }) : []);
  /** GBIF's own name, on a page Kew's name heads: said as GBIF's accepted name, not listed as a GBIF synonym (W1). */
  const gbifOwn = $derived(gbifNameLine(d.name.scientific, d.name.gbif, viaKind));
  // GBIF's accepted name for the key, on a page Kew's name heads, is said on its own line, not among GBIF's synonyms (W1).
  const synonyms = $derived(gbifOwn && d.name.gbif ? older.older.filter((x) => plainWords(x) !== plainWords(d.name.gbif!.scientific)) : older.older);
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
  const koppenShown = $derived(d.climate.status === 'ok' && d.climate.months.length === 12);
  /**
   * The IUCN Red List's and Species+'s ids for the risk and CITES lines (Wikidata P627 and P2040), from the page's own
   * Wikidata item as the links agent's fill read it (`elsewhere.wikidata`): only an item read for this page's item now, and
   * answered. Without them the lines link neither.
   */
  const wdValue = (p: string) => { const w = d.elsewhere?.wikidata; return w && !w.unanswered && w.item === d.ids.wikidata ? (w.ids.find((x) => x.p === p)?.v ?? null) : null; };
  /** A climate read from few records (round eighty-two; `$core/few-records`): marked on the figures and in the climate section, nothing removed. */
  const few = $derived(fewRecords(d.climate as { status: string; records?: number; cells?: number }));
  /** A climate from records placed only to within 30 km (round 108; `$core/coarse`): marked on the strip, said in the Climate section. */
  const coarse = $derived(d.climate.status === 'ok' ? (d.climate.coarse ?? null) : null);
  // Round eighty-six (the plan's B16): a range Kew gives only as a level-2 region or a continent ("Mexico"), said as Kew's.
  const wide = $derived(wideRange(d.distribution as Parameters<typeof wideRange>[0]));
  // Kew's own words for where the plant grows (WCVP's geographic_area; round eighty-six, review D2), where a build gave them.
  const kewArea = $derived((d.distribution.kew as { area?: string } | undefined)?.area);
  const headIn = $derived({ name: d.name, common: common[0] ?? null, climate: d.climate.status === 'ok' ? { status: 'ok', months: d.climate.months, records: d.climate.records, extremes: d.climate.extremes ?? null, annualRain: d.climate.annualRain ?? null } : { status: unchecked ? 'unchecked' : d.climate.status }, native: d.distribution.native.length, photos: photos.length, summary: !!d.summary });
  // Round 114 (SPECIES 18 d): "Habitat in brief", and the title and description from the same figures.
  const headCommon = $derived(commonOf(headIn));
  const briefIn = $derived({ name: d.name.scientific, months: d.climate.status === 'ok' ? d.climate.months : null, annualRain: d.climate.status === 'ok' ? (d.climate.annualRain ?? null) : null, extremes: extremesShown && d.climate.status === 'ok' ? (d.climate.extremes ?? null) : null, hardiness: extremesShown ? (d.hardiness ?? null) : null, kewClimate: (d.distribution as { kew?: { climate?: string } }).kew?.climate ?? null, native: d.distribution.native.map((r) => unitName(r.name)), src: d.climate.status === 'ok' ? d.climate.src : null });
  // Round 115 (SPECIES 18 b): "What it is" in the header, and the chips.
  let whatOpen = $state(false);
  const chipList = $derived.by(() => {
    const out: Array<{ k: string; label: string; value: string; href: string; term?: 'koppen' | 'usda' | 'rhs' | 'cites' }> = [];
    if (koppenShown && d.koppen?.cls) out.push({ k: 'kop', label: 'Köppen', value: d.koppen.cls, href: '#climate-class', term: 'koppen' });
    if (extremesShown && d.hardiness?.usda) out.push({ k: 'usda', label: 'USDA zone', value: usdaOfShown(d.hardiness.usda.meanC).zone, href: '#hardiness', term: 'usda' });
    if (extremesShown && d.hardiness?.rhs) out.push({ k: 'rhs', label: 'RHS', value: d.hardiness.rhs.band, href: '#hardiness', term: 'rhs' });
    if (d.cites?.status === 'ok' && d.cites.appendix) out.push({ k: 'cites', label: 'CITES', value: `Appendix ${d.cites.appendix}`, href: '#conservation', term: 'cites' });
    if (d.climate.status === 'ok') out.push({ k: 'rec', label: 'Records', value: `${d.climate.records.toLocaleString('en-GB')} in ${d.climate.cells.toLocaleString('en-GB')} ${coarse ? 'areas' : 'cells'}`, href: '#s-climate' });
    return out;
  });
  const brief = $derived(d.climate.status === 'ok' ? habitatBrief(briefIn, u) : null);
  const title = $derived.by(() => { const w = d.climate.status === 'ok' ? titleWords({ hardiness: extremesShown && !!(d.hardiness?.usda || d.hardiness?.rhs), extremes: extremesShown }) : null; return w ? `${d.name.scientific}${headCommon ? ` (${headCommon})` : ''}: ${w}` : speciesTitle(headIn); });
  const desc = $derived((d.climate.status === 'ok' ? briefDescription(briefIn, u) : null) ?? speciesDescription(headIn, u));
  /** The photograph's own words for a screen reader: the species and the credit (round sixty; a11y 12). */
  const heroAlt = $derived(hero ? `${d.name.scientific}${hero.place ? `, ${hero.place}` : ''}; photograph ${shownAttribution(hero)}` : '');
  const jsonld = $derived(
    JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Taxon',
      name: d.name.scientific,
      alternateName: common,
      taxonRank: d.name.rank?.toLowerCase(),
      parentTaxon: d.name.family ? { '@type': 'Taxon', name: d.name.family, taxonRank: 'family' } : undefined,
      // The page's own identifiers: GBIF's key, or for a page without one (round seventy-nine) Kew's IPNI number.
      identifier: d.ids.gbif != null ? [{ '@type': 'PropertyValue', propertyID: 'GBIF', value: String(d.ids.gbif) }] : d.ids.ipni ? [{ '@type': 'PropertyValue', propertyID: 'IPNI', value: d.ids.ipni }] : undefined,
      url: `https://cultifolio.com/species/${d.slug}`,
      image: heroSrc ? imgUrl(heroSrc) : heroSrc,
      // Round 114 (SPECIES 18 d): the paragraph as plain text, without its source line.
      description: brief?.text
    })
  );
  // A range of more than a few regions stacks a dozen lines deep in one narrow cell of the fact grid beside a blank row; the cell, and the marker's beside it, take the whole row instead.
  // Every region the cell lists counts, the introduced and the reported with the native (round seventy-five): okra's three
  // native regions and some eighty introduced ran as one long narrow column beside the marker, the rest of the row empty.
  const longList = (n: number) => n > 4;
  const longRange = $derived(longList(d.distribution.native.length + d.distribution.introduced.length + (d.distribution.native.length ? 0 : (d.distribution.reported?.length ?? 0))));
  // The glossary's plain words in what the reader sees: "species page", not "dossier"; "across the range", not "envelope" (round fifty-eight; the accessibility review).
  const evidence = $derived.by(() => {
    const o = d.occurrences;
    const up = d.upstream['gbif.occurrences']?.status;
    // Not asked, and why, before anything is read from the empty counts (round seventy-nine).
    if (unchecked) return { tone: 'warn', text: "No records, no map marker and no climate across the range: see under the name. The range is Kew's." }; // the reason once, under the name (round eighty-two; "not checked" said there alone, round eighty-four, A10)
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
    if (!o.nOpenInRange && !o.nRestrictedInRange) return outsideOnly(o.nOutsideRange);
    const all = o.nOpenInRange + o.nRestrictedInRange;
    const where = o.rangeTested === false ? `not tested against the range (${wide ? wideRangeSaid(wide) : 'stated at country level only'})` : 'inside the native range';
    if (o.rangeTested === false) return { tone: 'muted', text: `${all} georeferenced record${all === 1 ? '' : 's'}, ${where}; no map marker or climate across the range is derived without a range to test them against. ${o.nOpenInRange ? `The map shows the ${o.nOpenInRange} openly licensed one${o.nOpenInRange === 1 ? '' : 's'}.` : 'None carries a licence permitting republication, so the map shows no points.'}` };
    // The marker rests on every in-range record; the envelope only on those placed well enough (within 10 km) to read a
    // grid cell at, and among those only on the ones in the land cells it reads (`climate.records`, since round
    // thirty-three); the ones placed well enough are the rest after the vague ones (round thirty-five, R1-7).
    const climRecs = d.climate.status === 'ok' ? d.climate.records : all;
    const placed = all - (o.nVague ?? 0);
    let t = climateOk && climRecs < all
      ? `The map marker rests on all ${all} georeferenced records ${where}; the climate across the range on the ${climRecs} of them${climRecs < placed ? ` in the land cells it reads, of ${placed}` : ''} placed to within 10 km`
      : `The map marker${climateOk ? ' and the climate across the range' : ''} rest${climateOk ? '' : 's'} on ${all === 1 ? 'the one' : `all ${all}`} georeferenced record${all === 1 ? '' : 's'} ${where}`; // not "all 1 georeferenced record" (round eighty; the desktop review's 13)
    if (!o.nOpenInRange) t += `; none carries a licence permitting republication, so the map shows no points.`;
    else if (o.nRestrictedInRange) t += `; the map shows only the ${o.nOpenInRange} openly licensed one${o.nOpenInRange === 1 ? '' : 's'}` + (o.restrictedShiftKm != null && o.restrictedShiftKm >= 1 ? `, which alone would put the marker ${o.restrictedShiftKm} km away` : o.restrictedShiftKm != null ? ', which alone would put the marker in the same place' : '') + '.';
    else t += all === 1 ? ', openly licensed and shown on the map.' : ', all openly licensed and shown on the map.';
    // In one sentence, the range "stated" as the empty case (`outsideOnly`) says it (round eighty-six; the plan's A13: `outsideUnused`).
    if (o.nOutsideRange) t += ` ${outsideUnused(o.nOutsideRange)}`; // no rule says why a record lies outside (round fifty-nine)
    // A count, not advice: "treat as indicative" told the reader what to do (round sixty; words 2).
    if (o.thin) t += ` Under a dozen records behind the map${climateOk ? ' and the climate' : ''}.`;
    else if (climateOk && climRecs < 12) t += ` Under a dozen records behind the climate.`;
    if (!climateOk) t += d.climate.status === 'pending' ? ' No climate across the range yet: the habitat climate is pending.' : d.climate.status === 'refused' ? ` No climate across the range: ${climDetail ? detailSentence(climDetail, '').replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase()) : 'the climate source did not answer'}.` : ' No climate across the range is derived for this species.';
    return { tone: 'ok', text: t };
  });
  $effect(() => {
    setCrumb([{ label: 'Species', href: '/' }, { label: d.name.scientific }]);
    return () => setCrumb([]);
  });
  // The collection lives in the browser; the page renders on the server. This island lights up after load.
  onMount(() => {
    site.load();
    collection.load();
  });
  /**
   * Paper opens the cultivation sheets and the table of figures (round eighty-four; W10, A11): closed, the four sheets a
   * grower prints for the greenhouse printed as four titles and half a blank page. Opened for the print and closed again
   * after it, so the screen is as it was; the print sheet (`::details-content`, below) opens them where the browser can
   * without a script.
   */
  onMount(() => {
    let opened: HTMLDetailsElement[] = [];
    const before = () => {
      opened = [...document.querySelectorAll<HTMLDetailsElement>('article.species details.acc:not([open]), article.species details.figures:not([open])')];
      for (const x of opened) x.open = true;
      // The gallery's photographs load when scrolled near, and a sheet printed from the top printed the first alone (round
      // eighty-five; outside review A's 16e): each is asked for now, and stays asked for.
      for (const im of document.querySelectorAll<HTMLImageElement>('article.species img[loading="lazy"]')) im.loading = 'eager';
      stripGo = true; // the strip's thumbnails too, if the lead has not come yet (round eighty-six)
    };
    const after = () => {
      for (const x of opened) x.open = false;
      opened = [];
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
  /** A section tab: the heading scrolled to, the tab marked at once, and the address replaced rather than pushed, so six taps are not six Backs (round sixty; visitor 9, 19). */
  function goTab(e: MouseEvent, id: string) {
    const h = document.getElementById(id);
    if (!h || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    tapped = { id, at: Date.now() };
    active = id;
    h.scrollIntoView({ behavior: motion(), block: 'start' });
    replaceState(`#${id}`, page.state);
  }
  onMount(() => {
    // The stage-2 sections are each a <section> with its id, its heading inside it (round eighty-seven, stage 2).
    const heads = [...document.querySelectorAll<HTMLElement>('h2.sec[id], section#hardiness, section#at-home')].filter((h) => ['s-summary', 'at-home', 's-cultivation', 'hardiness', 's-climate', 's-habitat', 's-photos', 's-photos-open', 's-research', 's-related', 's-growers', 's-registers'].includes(h.id));
    if (!heads.length) return;
    // The line a heading counts as passed at: where a tab's jump puts it, the page's scroll padding (the top bar) and the
    // headings' scroll margin (this row), and a little more. At 110 px, a heading a tab or a #s-climate address put at
    // 176 to 181 px was not counted, and the tab before it stayed marked (round eighty-two; the independent review's 19).
    const line = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(heads[0]).scrollMarginTop) || 110) + 8;
    const onScroll = () => {
      const prev = active;
      let cur = '';
      for (const h of heads) {
        const r = h.getBoundingClientRect();
        if (r.height > 0 && r.top <= line) cur = h.id; // a heading that is not rendered measures 0,0 and must not count as passed
      }
      // At the foot of the page the last sections' headings can never reach the line: the last one is marked there, and a
      // tab just tapped stays marked while its scroll settles (round sixty; visitor 9).
      const rendered = heads.filter((h) => h.getBoundingClientRect().height > 0);
      if (rendered.length && innerHeight + scrollY >= document.documentElement.scrollHeight - 2) cur = rendered[rendered.length - 1].id;
      if (tapped && Date.now() - tapped.at < 1200) cur = tapped.id;
      active = cur;
      if (cur === prev) return;
      // Keep the marked tab within the strip by scrolling the strip itself, never the page: scrollIntoView on a tab whose
      // strip is below the fold scrolled the page down to it on arrival, so a species page opened part-way down.
      const nav = document.querySelector<HTMLElement>('nav.tabs');
      const on = nav?.querySelector<HTMLElement>('a.on');
      if (nav && on) {
        const a = on.getBoundingClientRect(), n = nav.getBoundingClientRect();
        if (a.left < n.left) nav.scrollLeft += a.left - n.left;
        else if (a.right > n.right) nav.scrollLeft += a.right - n.right;
      }
    };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  });
  // Yours: by the name's slug, or by the reference key, so a suffixed homonym's page lists its own plants (round eighteen, 6).
  /**
   * The other GBIF keys this page's records come from (round seventy-three; K's `occurrences.keys`, optional in the schema):
   * each key, GBIF's name for it, how Kew's file holds it as this plant, the records it added, where they came from, and,
   * for a page merged into this one, its old address. None on a dossier built before.
   */
  type OtherKey = { key: number; name: string; kew: string; n: number; from: 'download' | 'api'; slug?: string; left?: KeyLeft };
  const otherKeys = $derived(((d.occurrences as { keys?: OtherKey[] }).keys ?? []) as OtherKey[]);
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
  const compared = $derived(joined.filter(isCompared));
  /** Your own photographs of this species, across every plant of it you own. */
  /** Up to six photographs other than the one at the top, for the strip under the card. */
  // Five, and a sixth tile for them all (round 115; SPECIES 18 a), of the kind the switch shows.
  const stripPhotos = $derived(spreadByObserver(kindPhotos.filter((p) => p !== hero && p.thumb), 5).slice(0, 5)); // from as many observers as there are (round eighty-four; W2)
  const myPhotos = $derived(mine.flatMap((a) => collection.photos(a.id).map((p) => ({ ...p, plant: a }))).sort((x, y) => y.d.localeCompare(x.d)));
  let lightbox = $state<number | null>(null);
  let heroFailed = $state(false);
  // The strip's thumbnails are asked for once the lead photograph has loaded or failed, or 2.5 s after the page could start
  // waiting, whichever is first (round eighty-six; `afterLead`): asked for with it, they shared the line with it on a phone
  // and its paint came 1.2 s later. Their squares are kept meanwhile; a page with no script loads them as it always did.
  let leadImg: HTMLImageElement | undefined = $state();
  let stripGo = $state(false);
  $effect(() => {
    void stripPhotos; // a new page's strip waits for its own lead
    stripGo = false;
    return afterLead(hero && !heroFailed ? leadImg : null, () => (stripGo = true));
  });
  // Every map of the row drawn (`maprow`, above), and every photograph of the page asked for, once the lead photograph
  // has come and the browser is idle (round eighty-six, the final review's U1; `idleAfterLead`): Chromium's print waits
  // for neither a map file nor a lazy photograph asked for in `beforeprint`, and a sheet printed from the top printed the
  // close-up as sea and the gallery as empty squares. Nearing the viewport still draws a map sooner, and `beforeprint`
  // is the last resort. The gallery shows six tiles at most until "Show all" (500 px each, a phone lead's size), and they
  // wait for the lead, the page's largest paint, as the strip does; the related species' tiles are iNaturalist's "small".
  $effect(() => {
    void worldMap;
    void regionMap;
    void stripPhotos; // a new page's maps and photographs wait for its own lead
    const row = maprow;
    if (!row) return;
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
  const sheetIn = $derived({ readerLat, scientific: d.name.scientific, climateStatus: unchecked ? ('unchecked' as const) : d.climate.status, family: d.name.family, months: d.climate.status === 'ok' ? d.climate.months : null, p10: d.climate.status === 'ok' ? d.climate.p10 : null, p90: d.climate.status === 'ok' ? d.climate.p90 : null, annualP10: d.climate.status === 'ok' ? (d.climate.annualRain?.p10 ?? null) : null, annualP90: d.climate.status === 'ok' ? (d.climate.annualRain?.p90 ?? null) : null, annualP50: d.climate.status === 'ok' ? (d.climate.annualRain?.p50 ?? null) : null, extremes: d.climate.status === 'ok' ? (d.climate.extremes ?? null) : null, extremesStatus: d.climate.status === 'ok' ? d.climate.extremesStatus : null, extremesLapse: d.climate.status === 'ok' ? (d.climate.extremesLapse ?? null) : null, lat: d.centroid?.lat ?? (d.climate.status === 'ok' ? d.climate.at.lat : null), units: u, kew: d.distribution.kew ?? null });
  const sheet = $derived(cultivationSheet(sheetIn));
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
  const cell = (med: number | undefined, lo: number | undefined, hi: number | undefined, digits = 0, conv: (x: number) => number = (x) => x) => (med == null ? '–' : lo == null || hi == null || (lo === med && hi === med) ? minus(fixed(conv(med), digits)) : `${minus(fixed(conv(med), digits))} / ${minus(fixed(conv(lo), digits))}–${minus(fixed(conv(hi), digits))}`);
  const tC = $derived((x: number) => (u === 'us' ? cToF(x) : x));
  const rMm = $derived((x: number) => (u === 'us' ? mmToIn(x) : x));
  /** A source's detail string as a sentence of its own: capitalised, with its article and a full stop (round sixty-one; visitor 16). */
  const sentence = (t: string | undefined, fallback: string) => detailSentence(t, fallback);
  /** The climate's reason as its source did: a dossier built before round sixty-two said a refusal as "did not answer". */
  const climDetail = $derived(climateDetail('detail' in d.climate ? d.climate.detail : undefined, d.upstream));
  /** Why the page has no habitat climate, as a sentence: the Climate section's own reason, said in the strip at the top too
   *  (round 103). Pending is not a refusal, and a refusal is not none (rule 2). */
  const climWhy = $derived(
    d.climate.status === 'pending' ? 'It has not been derived yet; this is not a refusal.'
    : d.climate.status === 'refused' ? sentence(climDetail, 'A source did not answer when this page was built')
    : d.climate.status !== 'ok' ? `None can be derived: ${noneWhy('detail' in d.climate ? d.climate.detail : undefined)}`
    : ''
  );
  /** The builder's reason as the end of a sentence: its full stop added, its first letter its own (a name stays a name). */
  function noneWhy(detail: string | undefined): string {
    const r = climateReason(detail)?.trim();
    return r ? sentence(r, '').replace(/^./, r[0]) : 'no in-range records to read one at.';
  }
  /** The grower's hemisphere, from the first place with coordinates, else north. Only the months in the note depend on it. */
  // Your site's latitude decides the hemisphere of the months; a place with coordinates stands in when no site is set.
  /** The season card's sentence: the sheet's own reading of this year, in plain words (the row the In short list used to repeat). */
  const seasonRow = $derived(sheet.rows.find((r) => r.k === 'Its year') ?? null);
  /** Where the reader's hemisphere came from, for the season card. */
  const readerFrom = $derived(readerLat == null ? null : site.current || !site.loaded ? ('site' as const) : ('places' as const));
  /** The chart's "Show in my months": six where the year can be moved and the reader is in the other hemisphere (round 106). */
  const myShift = $derived(myMonthsShift(sheet.year?.south ?? null, readerLat, !!sheet.year?.shiftable));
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
  const sheetCards = $derived(CARD_ORDER.map((c) => ({ title: c, rows: sheet.rows.filter((r) => r.card === c) })).filter((c) => c.rows.length));
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // The numbers a grower reads first, each with the month it belongs to.
  /**
   * The grower's places against this habitat's cold floor: the first place with a floor set, its floor beside the
   * habitat's, and the difference; or, with places but no floor, the way to set one (round fifty, 3). Only once the
   * collection is open, and only when the page has a floor to compare with.
   */
  const placeLine = $derived.by(() => {
    if (!collection.ready || !glance) return null;
    // The habitat's cold floor only: the archetype table's convention is never a floor (round sixty; self-review 3).
    const floorC = glance.ex ? glance.ex.minP01 : null;
    if (floorC == null) return null;
    const places = collection.locations;
    if (!places.length) return null;
    const withFloor = places.map((l) => ({ l, c: collection.conditions(l.id) })).find((x) => x.c.floorC != null);
    // Which place to name: the one this species grows in here, else the grower's first place, and said as such (round fifty-eight: it named whichever place came first).
    if (!withFloor) {
      const grown = mine.find((a) => a.status === 'growing' && a.locationId);
      const p = (grown && places.find((l) => l.id === grown.locationId)) ?? null;
      const whose = "this habitat's cold floor";
      // Said only to a grower who grows this species in a space: "None of your spaces has a floor set" stood on every page
      // with a climate, for a reader of the reference who may have no space at all (round eighty-four; A13).
      return p ? { text: `Your ${p.name}, where you grow it, has no floor set. Set one to see how it compares with ${whose}.`, href: `/places/${p.id}`, under: false } : null;
    }
    const diff = withFloor.c.floorC! - floorC;
    // A difference in the reader's degrees, never through temp() (which adds 32 for °F: a 2 °C gap read as 35.6 °F), and
    // the figure itself, not "about the same" (round fifty-nine): the same only when it shows as nothing.
    const gap = deltaT(Math.abs(diff), u, 1);
    const by = Number(gap.split(' ')[0]) === 0 ? 'the same as' : `${gap} ${diff < 0 ? 'under' : 'over'}`;
    const ref = `this habitat's cold floor, ${temp(floorC, u, 1)} (one night in a hundred colder, NASA POWER)`;
    return { text: `Your ${withFloor.l.name}: ${withFloor.c.floorHeld ? 'held at' : 'floor'} ${temp(withFloor.c.floorC!, u, 1)}, ${by} ${ref}.`, href: `/places/${withFloor.l.id}`, under: diff < 0 && Number(gap.split(' ')[0]) !== 0 };
  });
  // What the distribution source said when no native region is listed: its own answer, never "did not answer" for an
  // answer (round fifty-nine; the round forty-one review, 2: an answer listing only introduced or extinct regions, or a
  // name WCVP holds twice, read as a refusal).
  const distWords = $derived.by(() => {
    const st = d.upstream['wcvp.distribution']?.status;
    if (st === 'none') return 'No published distribution for this name.';
    if (st === 'refused' || st === 'error' || !st) return `Not checked: the distribution source ${notAnswered(st)} when this page was built.`;
    // Kew holds no entry under this name and its older names lead to more than one: nothing taken (round sixty-nine; triage-68 M2, M8).
    if (st === 'ambiguous') return `Not taken: ${d.upstream['wcvp.distribution']?.detail ?? 'Kew holds no entry under this name, and its older names lead to more than one entry'}.`;
    if (d.distribution.ambiguous) return `WCVP holds more than one name spelt this way (${d.distribution.ambiguous}); no native region is read from it.`;
    return d.distribution.introduced.length || d.distribution.extinct?.length ? 'WCVP lists no region where it is native; the regions it does list are named here.' : 'WCVP lists no native region for this name.';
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
  const citeText = $derived(`Cultifolio. ${d.name.scientific}${d.name.authorship ? ` ${d.name.authorship}` : ''}. Page built ${localDateOf(d.built) ?? d.built}${d.changed?.h ? `, fingerprint ${d.changed.h}` : ''}. https://cultifolio.com/species/${d.slug}`);
  let citeCopied = $state(false);
  async function copyCite() { try { await navigator.clipboard.writeText(citeText); citeCopied = true; setTimeout(() => (citeCopied = false), 2000); } catch { /* the text is on the page to select */ } }
  const grownSlugs = $derived(new Set(collection.ready ? growing(collection.accessions).map(plantSlug) : []));
  const groundM = $derived(d.climate.status === 'ok' ? elevationOf(d.climate.src.elevation) : null);
  const youFirst = <T extends { slug: string }>(xs: T[]): T[] => [...xs.filter((x) => grownSlugs.has(x.slug)), ...xs.filter((x) => !grownSlugs.has(x.slug))];
  const markerHow = (how: string) => (how.toLowerCase().startsWith('the map marker: ') ? how.charAt(0).toUpperCase() + how.slice(1) : `The map marker: ${how}`);
</script>

{#snippet rel(c: (typeof data.near)[number])}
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
    {#if c.thumb && tileCredit(c)}<span class="rc">{tileCredit(c)}</span>{/if}
  </a>
{/snippet}

<svelte:head>
  <title>{title} · Cultifolio</title>
  <meta name="description" content={desc} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={desc} />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Cultifolio" />
  <meta property="og:url" content="https://cultifolio.com/species/{d.slug}" />
  <!-- A species with no photograph previews as the site's own card, not as no picture (round sixty; product 6, visitor 20). -->
  <meta property="og:image" content={hero && heroSrc ? imgUrl(heroSrc) : 'https://cultifolio.com/og.png'} />
  <meta property="og:image:alt" content={hero ? heroAlt : OG_ALT} />
  <meta name="twitter:card" content="summary_large_image" />
  {#if hero}
    <!-- The photograph is the largest paint on a phone and lives on a third party's host. Preloaded from the head, one size by
         surface (the 500 px file under 640 px, the 1024 px file above), so the handshake and the download start with the
         stylesheet, not when the parser reaches the image (round forty-two, 1). The hosts are preconnected for the rest. -->
    <link rel="preload" as="image" href={imgUrl(photoOf(hero, 'medium'))} media="(max-width: 640px)" fetchpriority="high" />
    <link rel="preload" as="image" href={imgUrl(photoOf(hero, 'large'))} imagesrcset={imgSrcset(srcsetOf(heroSrc!, ['medium', 'large']))} imagesizes="480px" media="(min-width: 641px)" fetchpriority="high" />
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
    <p class="notice" id="was-synonym"><b>{data.was}</b> is the name of another species of the reference, {#each data.wasAcceptedBy as o, i (o.slug)}{i ? ', ' : ''}<a href="/species/{o.slug}"><i>{o.name}</i></a>{/each}; this species' GBIF record holds it only as an older name{wasAuthors.length ? ` (${wasAuthors.map((a) => `${data.was} ${a}`).join(', ')})` : ''}, so it is not this species' name.</p>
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
    <p class="notice" id="was-synonym"><b>{data.was}</b> is {data.wasVariety ? 'an older name of a variety of this species' : data.wasOfOlder ? 'a variety under an older name of this species' : 'an older name of this species'}, and the reference holds it for {data.wasShared.length === 1 ? 'another species' : `${data.wasShared.length} other species`} too, {#each data.wasShared as o, i (o.slug)}{i ? (i === data.wasShared.length - 1 ? ' and ' : ', ') : ''}<a href="/species/{o.slug}"><i>{o.name}</i></a>{/each}, so it names no one species here.</p>
  {:else if data.was}
    <!-- Whose verdict the name is, by the record that holds it: Kew's, GBIF's, or the reference's own filing; never "the
         GBIF backbone accepts this species as" a heading that is Kew's (round eighty-five; W1, P1, C1, A1; `was-words.ts`).
         GBIF's below-species answer is said from its cached answer, never from the link (round seventy-one; S-F8). -->
    <p class="notice" id="was-synonym"><b>{data.was}</b> {#each wasParts as p, i (i)}{#if p.href}<a href={p.href}>{#if p.i}<i>{p.t}</i>{:else}{p.t}{/if}</a>{:else if p.i}<i>{p.t}</i>{:else}{p.t}{/if}{/each}</p>
  {/if}
  <!-- The trail of the reference (round eighty-seven; the owner's look): the family, the genus, and where the species stands
       in the genus's row of the catalogue. Each a link to its row of the catalogue. -->
  <p class="spcrumb plain">{#if d.name.family}<a href="/?by=family&open={slugify(d.name.family)}">{d.name.family}</a>{' › '}{/if}<a href="/?by=genus&open={genusSlug}"><i>{genusName}</i></a>{#if data.genusAt && data.genusAt.of > 1}{' › '}{data.genusAt.n} of {data.genusAt.of}{/if}</p>
  <div class="top" class:withhero={!!hero}>
  {#if hero && heroFailed}
    <!-- The one placeholder, in the photograph's own box, so nothing below moves; the credit and its page stay (round sixty; visitor 12). -->
    <!-- No credit over a photograph that is not there: the author's line and licence laid over the placeholder read as the
         credit of what was shown. The way to the photograph stays (round sixty-seven; triage-66 P7, S-A incidental). -->
    <div class="hero photo failed"><Placeholder name={d.name.scientific} family={d.name.family ?? ''} caption="photograph did not load" /><a class="cred" href={hero.page ?? hero.url} rel="noopener">The photograph's own page</a></div>
  {:else if hero}
    <!-- The box is a fixed 150 px band on a phone, so the page lays out once and does not shift down when the photograph lands (round forty-two, 1). -->
    <div class="hero photo" class:only={photos.length < 2}>
      <!-- One size by surface, not by pixel density (round thirty-five, R2-7): under 640 px the 500 px file fills a 150 px band cropped to cover,
           and a phone's density promoted it to the 1024 px one, three times the bytes for a crop that showed a third of it (round forty-two, 1). -->
      <a href={hero.page ?? hero.url} rel="noopener"><picture><source media="(max-width: 640px)" srcset={imgUrl(photoOf(hero, 'medium'))} /><img src={imgUrl(photoOf(hero, 'large'))} srcset={imgSrcset(srcsetOf(heroSrc!, ['medium', 'large']))} sizes="480px" alt={heroAlt} loading="eager" fetchpriority="high" bind:this={leadImg} use:failedBeforeHydration={() => (heroFailed = true)} use:leadShape /></picture></a>
      <!-- Licence first, then the author's line: on a phone the two are two lines, so a long author name never cuts the
           licence to an ellipsis (round sixty-two; outside review A12); a licence the author's line contradicts is said. -->
      <a class="cred" href={hero.page ?? hero.url} rel="noopener">{#if heroCredit.lic}<span class="lic">{heroCredit.lic}{heroCredit.disagree ? '; the author\'s line names another licence' : ''}</span>{/if}<span class="by">{heroCredit.whoAlone}<span class="xtra">{hero.captive === true ? ' · in cultivation' : hero.captive === false ? ' · observed growing wild' : ''}{#if hero.observedOn}{' · '}<span class="nobr">observed {hero.observedOn}</span>{/if}<!-- the observation's day, named apart from the credits' "as read" day (round eighty-six; review W's W11) --></span></span></a>
    </div>
  {/if}
  {#if hero && (data.siblingCount || data.near.length)}
    <!-- More from here, beside the name on a desktop (round eighty-seven; the owner's look): the genus's row and the species
         nearest in habitat climate, each a link to what the page already lists. -->
    <nav class="morehere plain" aria-label="More from here">
      <p class="sechead">More from here</p>
      {#if data.siblingCount}<a href="/?by=genus&open={genusSlug}">All {data.siblingCount + 1} <i>{genusName}</i></a>{/if}
      {#if data.near.length}<a href="#s-related">Species of a similar habitat climate</a>{/if}
    </nav>
  {/if}
  <!-- No photograph: no grey box of text where one would be; the card takes the width, with the one placeholder as a small
       thumbnail, and the sentence saying why is under Photographs, where rule 2 needs it (round sixty; visitor 12). -->
  <div class="idcard" class:nophoto={!hero}>
    {#if !hero}<div class="phthumb" aria-hidden="true"><Placeholder name={d.name.scientific} family={d.name.family ?? ''} /></div>{/if}
    <div class="who">
      <h1 class="sci"><SpeciesName name={d.name.scientific} authorship={d.name.authorship} /></h1>
      <!-- One line under the name: common names, then family, native range and the group; the facts grid they came from is at the foot of the page now (round fifty, 3). -->
      <p class="vern">
        {#if common.length}{common[0]}{#if common.length > 1}<span class="restnames">; {common.slice(1).join('; ')}</span>{/if}{/if}<!-- semicolons, so a name that is itself a comma list stays whole (round sixty-two; outside review A33) -->
        {#if d.name.status === 'synonym' && d.name.acceptedName}· <span class="pill w">synonym of {d.name.acceptedName}</span>{:else if d.name.status !== 'accepted'}· <span class="pill">{d.name.status}</span>{/if}
      </p>
      <!-- The group is the archetype table's listing of the genus, said as that, never as what the plant is (round
           seventy-one; S-F7: Euphorbia peplus, a weedy annual, read "· cactus or succulent"). -->
      <p class="vern meta">{[d.name.family, d.distribution.native.length ? d.distribution.native.slice(0, 2).map((r) => unitName(r.name)).join(', ') + (d.distribution.native.length > 2 ? ` +${d.distribution.native.length - 2}` : '') + asCultigen : null].filter(Boolean).join(' · ')}{#if sheet.arch}{' · '}<a class="grouped" id="group-chip" href="#s-cultivation">{groupLine(sheet.arch)}</a>{/if}</p>
      <!-- Its other names, as the record holds them: GBIF's name for it where Kew's heads the page, then the older names;
           the whole list under Names and registers (round eighty-seven; the owner's look). -->
      {#if (gbifOwn && d.name.gbif) || synonyms.length}<p class="also">Also called {#if gbifOwn && d.name.gbif}<i class="sciname">{d.name.gbif.scientific}</i> (GBIF's name){#if synonyms.length}, {/if}{/if}{#each synonyms.slice(0, 2) as n, i (n)}{i ? ', ' : ''}<i class="sciname">{n}</i>{/each}{#if synonyms.length > 2}, and <a href="#s-registers">{synonyms.length - 2} more</a>{/if}.</p>{/if}
      <!-- Round 115 (SPECIES 18 b): the page's classes as chips, each only where the page holds it (never "none"), each
           with its glossary tip and a way to its section. -->
      {#if chipList.length}<p class="chips">{#each chipList as c (c.k)}<span class="chip">{#if c.term}<Term k={c.term}>{c.label}</Term>{:else}{c.label}{/if} <a href={c.href}>{c.value}</a></span>{/each}</p>{/if}
      <!-- The facts a reader looks for first, as a table (round eighty-seven): the family, where it is native by Kew's file,
           the group the list files its genus under, and the reader's own plants of it. A phone folds them into one line. -->
      <table class="spfacts">
        <tbody>
          {#if d.name.family}<tr><th scope="row">Family</th><td><a href="/?by=family&open={slugify(d.name.family)}">{d.name.family}</a></td></tr>{/if}
          <tr><th scope="row">Native to</th><td>{#if d.distribution.native.length}{d.distribution.native.map((r) => unitName(r.name)).join(', ')}{asCultigen}{#if (d.name as { kew?: { file?: string } }).kew?.file}<span class="src">{' · '}Kew's World Checklist, file of {(d.name as { kew?: { file?: string } }).kew?.file}</span>{:else}<span class="src">{' · '}{d.distribution.source}</span>{/if}{:else}<span class="src">{distWords}</span>{/if}</td></tr>
          {#if sheet.arch}<tr><th scope="row">Group</th><td><a class="grouped" href="#s-cultivation">{groupLine(sheet.arch)}</a></td></tr>{/if}
          <tr><th scope="row">Your plants</th><td>{#if collection.ready && mine.length}{mine.length} in your record{:else}<a href="/plants/new?{addQuery}" onclick={(e) => addLeavesExample(e, `/plants/new?${addQuery}`)}>Add one</a>{/if}{#if data.siblings.length || data.near.length}{' · '}<a href="#s-related">related species</a>{/if}</td></tr>
        </tbody>
      </table>
      <!-- On a phone the optional names and the classification fold into one line that opens (round eighty-five; outside
           review B's 3, P3): the habitat's figures come before them, on the first screen of a 320 by 568 phone. The same
           facts as the two lines above, which a wider screen shows as they are. -->
      {#if namesMore}<details class="pmore"><summary><span class="pm1">{namesMore}</span><span class="pm2" aria-hidden="true">more</span></summary>{#if common.length > 1}<p class="pline"><b>Also called</b> {common.slice(1).join('; ')}</p>{/if}{#if d.name.family}<p class="pline"><b>Family</b> {d.name.family}</p>{/if}{#if d.distribution.native.length}<p class="pline"><b>Native to</b> {d.distribution.native.map((r) => unitName(r.name)).join(', ')}{asCultigen}</p>{/if}{#if sheet.arch}<p class="pline"><a class="grouped help" href="#s-cultivation">{groupLine(sheet.arch)}</a></p>{/if}</details>{/if}
      {#if cited}<p class="small muted" id="kew-cited">{cited}</p>{/if}
      {#if hybrid?.parents}<p class="small muted" id="hybrid-parents">A hybrid: <SpeciesName name={hybrid.parents} />, the parents Kew's World Checklist states for it (WCVP, RBG Kew).</p>{/if}
      <!-- Round 114 (SPECIES 18 d): the six answers read aloud, fixed sentences filled from the page's figures, each figure's
           source on the line under it, in the HTML the server sends. None on a page without a habitat climate. -->
      {#if brief}<section class="brief" aria-labelledby="brief-h"><h2 id="brief-h" class="brief-h">Habitat in brief</h2><p class="brieftext">{#each brief.runs as r, i (i)}{#if r.i}<i>{r.t}</i>{:else if r.b}<b>{r.t}</b>{:else}{r.t}{/if}{/each}</p><p class="briefsrc">{brief.sources.join(' · ')}</p></section>{/if}
      <!-- Round 115 (SPECIES 18 b): "What it is", the quotation's first two sentences (cut at a sentence's end, rule 4), with
           its credit; "more" opens the whole quotation in place. Quoted, never reworded. -->
      {#if d.summary}<section class="what" aria-labelledby="s-summary"><h2 class="brief-h" id="s-summary">What it is</h2><p class="whattext">{whatCut.head}{#if whatCut.rest}{' '}<span id="what-rest" hidden={!whatOpen}>{whatCut.rest}</span>{' '}<button type="button" class="linkish" aria-expanded={whatOpen} aria-controls="what-rest" onclick={() => (whatOpen = !whatOpen)}>{whatOpen ? 'less' : 'more'}</button>{/if}{#if excerpt?.more || d.summary.cut}{' '}<a class="more" href={d.summary.url} rel="noopener">More on Wikipedia ›</a>{/if}</p>
        <p class="small muted" id="summary-source">Quoted from <a href={d.summary.url} rel="noopener">Wikipedia, "{d.summary.title}"</a>{summaryWhat(d.summary)}{#if summaryRev.rev}, {#if summaryRev.href}<a href={summaryRev.href} rel="noopener">revision {summaryRev.rev}</a>{:else}revision {summaryRev.rev}{/if}{/if}{#if summaryRev.day}, read <span class="nobr">{summaryRev.day}</span>{/if}, <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener license">{d.summary.licence}</a>{#if summaryOlderName(d.summary.title, d.name)}; {summaryOlderName(d.summary.title, d.name)}{:else if sumRoute}; {#if sumRoute.route}{sumRoute.route}{:else}its title is not this plant's name, and the build quotes such an article only on a stated proof (<a class="help" href="/about/how#summary">which</a>){/if}{/if}.</p>
      </section>{:else if refused('wikipedia')}<section class="what" aria-labelledby="s-summary"><h2 class="brief-h" id="s-summary">What it is</h2><div class="notice"><b>{d.upstream['wikipedia']?.status === 'skipped' ? 'Not asked.' : 'Not checked.'}</b> Wikipedia {notAnswered(d.upstream['wikipedia']?.status)} when this page was built. Not a statement that it has no article.</div></section>{/if}
      <!-- Pills say a state that is not the usual one; what is known is shown, not announced. Counts and groupings are plain text (improvements, 7). -->
      {#if (d.climate.status === 'refused' && !unchecked) || (!photos.length && photoGaps)}
        <div class="pills">
          <!-- A refusal keeps its one mark here, its reason on a tap; no climate and pending are said in the strip below, with why (round 103). -->{#if !unchecked && d.climate.status === 'refused'}<NotChecked what="Climate" why={sentence(climDetail, 'A source did not answer when this page was built')} />{/if}
          {#if !photos.length && photoGaps}<NotChecked what={photoGaps.what} word={photoWord} why="{photoGaps.allUncredited ? `${photoGaps.names.join(' and ')} answered, but with no photograph credited under its licence` : photoGaps.clause} when this page was built." />{/if}
        </div>
      {/if}
    </div>
    <!-- One primary action, the grower's own numbers beside it, and the other four verbs as a quieter row: five equal buttons were a bar nobody could read (round fifty, 3). -->
    <div class="acts">
      <a class="btn pri" href="/plants/new?{addQuery}" onclick={(e) => addLeavesExample(e, `/plants/new?${addQuery}`)}>Add one to my plants</a>
      {#if mine.length}
        <span class="vern mine">{#each mine.slice(0, 3) as a (a.id)}<a class="accno" href={plantHref(a)} title={a.status !== 'growing' ? a.status : 'yours'}>{accNo(a)}</a>{/each}{#if mine.length > 3}<span class="more">+{mine.length - 3}</span>{/if}</span>
      {/if}
      {#if compared.length}
        <span class="vern mine compared" id="compared-plants">Compared with this species: {#each compared.slice(0, 3) as a (a.id)}<a class="accno" href={plantHref(a)} title={a.taxonName}>{accNo(a)}</a>{/each}{#if compared.length > 3}<span class="more">+{compared.length - 3}</span>{/if}</span>
      {/if}
    </div>
    {#if glance}
      <!-- The habitat in four figures on the first screen (round eighty-four on a phone, the owner's decision 3; at every width
           since round 103), in the card after the one primary action and before the secondary ones (round eighty-five;
           outside review B's 3, P3). -->
      <HabitatLine months={d.climate.status === 'ok' ? d.climate.months : []} p10={d.climate.status === 'ok' ? d.climate.p10 : null} p90={d.climate.status === 'ok' ? d.climate.p90 : null} elevation={d.climate.status === 'ok' ? (d.climate.src.elevation ?? null) : null} elevationRange={d.climate.status === 'ok' ? (d.climate.elevationRange ?? null) : null} extremes={glance.ex} annualRain={d.climate.status === 'ok' ? (d.climate.annualRain ?? null) : null} year={sheet.year} {readerLat} units={u} {few} fewHref="#few-records" {coarse} records={d.climate.status === 'ok' ? d.climate.records : null} cells={d.climate.status === 'ok' ? d.climate.cells : null} />
    {:else if !unchecked && d.climate.status !== 'refused'}
      <!-- No habitat climate: the strip says the state and why, in the Climate section's words (round 103; rule 2), where
           the top of the page had only a pill. A page whose records were not asked says so once, under the name. -->
      <HabitatLine months={[]} units={u} state={d.climate.status === 'pending' ? 'pending' : 'none'} why={climWhy} />
    {/if}
    <div class="acts acts2">
      <a class="btn" href="/propagation/new?{addQuery}" onclick={(e) => addLeavesExample(e, `/propagation/new?${addQuery}`)}>Sow seed</a><!-- leads out of the example first (round sixty-nine; triage-68 X7; S-C4) -->
      <FollowButton slug={d.slug} name={d.name.scientific} gbifKey={d.ids.gbif} />
      <CompareButton slug={d.slug} name={d.name.scientific} />
      {#if d.climate.status === 'ok'}<ShareCard input={{ units: u, name: d.name.scientific, family: d.name.family, origin: d.distribution.native.map((r) => r.name), slug: d.slug, cells: d.climate.cells, areas: !!coarse, south: sheet.year?.south, climate: { months: d.climate.months, p10: d.climate.p10, p90: d.climate.p90, cells: d.climate.cells, extremes: d.climate.extremes ?? null }, extremesStatus: d.climate.extremesStatus ?? null, extremesLapse: d.climate.extremesLapse ?? null, annualRain: d.climate.annualRain ?? null }} />{/if}
    </div>
  </div>
  </div>
  {#if unchecked}
    <!-- Why GBIF's records were not asked, said once, under the name; the sections that would have been made from them
         refer to it (round eighty-two; the independent review's 10: the same sentence five times on Echeveria alpina). -->
    <!-- Its first screen is the plant's (round eighty-four; P7): what the page lacks, in one line, and GBIF's page for the
         names where it files them; the backbone's full reading behind "Why". The one place a phone reader is told "not
         checked" on such a page: every section after points here (A10). -->
    <div class="notice" id="records-unchecked"><p><b>GBIF's records not asked.</b> {#if data.heldUnder?.length}GBIF files this species' names under {#each data.heldUnder as h, i}{i ? (i === data.heldUnder.length - 1 ? ' and ' : ', ') : ''}<a href="/species/{h.slug}"><i>{h.name}</i></a>{/each}, where its records are.{' '}{/if}So this page has no record map, no habitat climate and no cultivation sheet; the range is Kew's. Not a statement that none exist.</p><details class="why unchecked-why"><summary>Why</summary><div class="whybody">{noSentence} <a class="help" href="/about/how#no-gbif-key">How</a>.</div></details></div>
  {/if}

  {#if stripPhotos.length}
    <!-- A few of the photographs under the name card, on a phone too: the grid was three and a half thousand pixels down (round fifty-eight; the first-impression review). Each opens its credit and licence in the Photographs section. -->
    <a class="thumbstrip" href="#{myPhotos.length ? 's-photos-open' : 's-photos'}" aria-label="{photos.length} photograph{photos.length === 1 ? '' : 's'} of {d.name.scientific}, with their credits">
      <!-- A photograph that fails keeps its square, empty, and loses its credit: removed, it moved "At a glance" up by 28 to
           51 px (a layout shift of 0.17 on a phone), and a failure before hydration drew the broken-image glyph (round
           sixty-seven; triage-66 P7, R45-8). -->
      <!-- The small size for a 72-pixel box, as every other small tile loads (round seventy; triage-69 C5, S-C14): the 500-pixel Commons tile was loaded. -->
      <!-- Each thumbnail's address is given once the lead photograph has come (`stripGo`, round eighty-six); until then its
           square is kept, empty. With no script the address never comes, so each is also written in a <noscript>, which a
           browser running scripts does not read. -->
      <!-- Asked for at once when the address comes, not lazily (round eighty-seven, the owner's predeploy): the wait for the
           lead is the strip's own, and a lazy image waits again on the browser's own rule. With the lead never answered, so
           that the page's load event never fires, Safari's engine asked for none of the six in the 5.5 s after the page was
           ready, though they were on the first screen and the 2.5 s wait had passed; Chromium asked for all six, and a
           lead that failed (the load event fired) let Safari's ask too. The <noscript> copy, with no wait of its own, stays lazy. -->
      {#each stripPhotos as p (p.src + p.id)}<span class="tb"><img src={stripGo ? imgUrl(photoAt(p.thumb, 'small')) : undefined} alt="{d.name.scientific}, photograph {shownAttribution(p)}" title={shownAttribution(p)} loading="eager" width="72" height="72" use:failedBeforeHydration={(im) => { im.style.visibility = 'hidden'; im.removeAttribute('title'); }} /><noscript><img src={imgUrl(photoAt(p.thumb, 'small'))} alt="{d.name.scientific}, photograph {shownAttribution(p)}" title={shownAttribution(p)} loading="lazy" width="72" height="72" /></noscript></span>{/each}
      <span class="more">{photos.length} photograph{photos.length === 1 ? '' : 's'} ›</span>
    </a>
  {/if}
  {#if wildN && cultN}
    <!-- Round 115 (SPECIES 18 a): the lead and the strip by kind, as their sources mark them. -->
    <div class="phkind" role="group" aria-label="Which photographs the lead and the strip show">
      <button type="button" aria-pressed={photoKind === 'all'} onclick={() => { photoKind = 'all'; heroFailed = false; }}>All · {photos.length}</button>
      <button type="button" aria-pressed={photoKind === 'wild'} onclick={() => { photoKind = 'wild'; heroFailed = false; }}>In the wild · {wildN}</button>
      <button type="button" aria-pressed={photoKind === 'cult'} onclick={() => { photoKind = 'cult'; heroFailed = false; }}>In cultivation · {cultN}</button>
    </div>
  {/if}
  <!-- The section menu under the card, where a phone reader still is (round fifty-eight); it stays pinned as the page scrolls. -->
  <nav class="tabs" aria-label="Sections">
    <span class="otp" aria-hidden="true">On this page:</span>
    <!-- In the grower's order (round 106; the first hand-off's round 4): what it is, can I grow it, how to keep it, and
         why to believe it. "At home" is the table where the page has one, else the cultivation cards it heads. -->
    {#if d.summary || refused('wikipedia')}<a href="#s-summary" class:on={active === 's-summary'} onclick={(e) => goTab(e, 's-summary')}>What it is</a>{/if}
    <!-- Round 129: "At home, aim for" is in the year panel's lens; the tab takes the reader to the cultivation cards. -->
    <a href="#s-cultivation" class:on={active === 's-cultivation'} onclick={(e) => goTab(e, 's-cultivation')}>At home</a>
    {#if extremesShown}<a href="#hardiness" class:on={active === 'hardiness'} onclick={(e) => goTab(e, 'hardiness')}>How cold</a>{/if}
    <a href="#s-climate" class:on={active === 's-climate'} onclick={(e) => goTab(e, 's-climate')}>Climate</a>
    <a href="#s-habitat" class:on={active === 's-habitat'} onclick={(e) => goTab(e, 's-habitat')}>Where it grows</a>
    <a href="#s-photos" class:on={active === 's-photos' || active === 's-photos-open'} onclick={(e) => goTab(e, 's-photos')}>{photos.length === 1 ? 'Photograph' : 'Photographs'}</a>
    {#if !litNew && (papers.length || (refused('openalex') && !litOff))}<a href="#s-research" class:on={active === 's-research'} onclick={(e) => goTab(e, 's-research')}>Papers</a>{/if}
    {#if data.siblings.length || data.near.length || unchecked}<a href="#s-related" class:on={active === 's-related'} onclick={(e) => goTab(e, 's-related')}>Related</a>{/if}
    <!-- Round 141 (GROWERS 36): growers' reports, after the habitat's sections and Related. -->
    {#if data.growers}<a href="#s-growers" class:on={active === 's-growers'} onclick={(e) => goTab(e, 's-growers')}>From growers</a>{/if}
    <a href="#s-registers" class:on={active === 's-registers'} onclick={(e) => goTab(e, 's-registers')}>Names</a>
    {#if litNew && papers.length}<a href="#s-research" class:on={active === 's-research'} onclick={(e) => goTab(e, 's-research')}>Literature</a>{/if}
  </nav>

  <!-- Round 106 (the first hand-off's round 4): the page in the grower's order. What it is (the quoted summary, moved up
       from under the figures); at home (the table, then the cultivation cards under it); the habitat's hardiness; its
       climate in one chart with the rest folded under it; where it grows; the photographs; related species; the names;
       the record. The "At a glance" cards and the year strip are gone: "Habitat in short" carries the four figures, the
       chart's "Show in my months" the year in the reader's months, and every other figure they gave is in a fold or a
       "How" (tests/e2e/r106c-figures.spec.ts holds every figure and source the page gave before). -->
  <!-- "What it is" is in the header since round 115 (SPECIES 18 b), under "Habitat in brief". -->

  {#if data.genusRecord?.status === 'ok' && data.genusRecord.summary && !genusRepeats}
    <h2 class="sec" id="s-genus">About the genus · <i>{genusName}</i></h2>
    <div class="sumbody"><p>{genusExcerpt?.text}{#if genusExcerpt?.more}{' '}<a class="more" href={data.genusRecord.summary.url} rel="noopener">More on Wikipedia ›</a>{/if}</p></div>
    <p class="small muted">Quoted from <a href={data.genusRecord.summary.url} rel="noopener">Wikipedia, "{data.genusRecord.summary.title}"</a>{summaryWhat(data.genusRecord.summary)}{#if genusRev.rev}, {#if genusRev.href}<a href={genusRev.href} rel="noopener">revision {genusRev.rev}</a>{:else}revision {genusRev.rev}{/if}{/if}{#if genusRev.day}, read <span class="nobr">{genusRev.day}</span>{/if}, <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener license">{data.genusRecord.summary.licence}</a>.</p>
  {:else if data.genusRecord && ['refused', 'error', 'skipped'].includes(data.genusRecord.status as string)}
    <!-- The build wrote 'refused' for a refusal and for an error alike, and the detail says which ("refused: …" or
         "error: …"); this said every one as "did not answer" (round sixty-seven; triage-66 P5, S-F10). -->
    {@const gst = (data.genusRecord.status as string) === 'error' || /^error\b/.test(data.genusRecord.detail ?? '') ? 'error' : (data.genusRecord.status as string) === 'skipped' ? 'skipped' : 'refused'}
    <h2 class="sec" id="s-genus">About the genus · <i>{genusName}</i></h2>
    <div class="notice"><b>{gst === 'skipped' ? 'Not asked.' : 'Not checked.'}</b> Wikipedia {notAnswered(gst)} for the genus when this page was built. Not a statement that it has no article.</div>
  {/if}


  {#if d.upstream['gbif.accepted']?.detail}
    <p class="small muted">This page was reached by a name the GBIF Backbone holds as a synonym: {d.upstream['gbif.accepted'].detail}.</p>
  {/if}

  <h2 class="sec" id="s-cultivation">Cultivation</h2>
  <div class="note-slot" data-key={d.key}>
    {#if editingMy}
      <div class="cult">
        <div class="sum">Your notes <span class="hint">yours alone, on this device; shown on every plant of this species you own</span></div>
        <div class="fields"><textarea id="my-notes" rows="4" bind:value={myDraft}></textarea><div class="end"><button class="btn" onclick={() => (editingMy = false)}>Cancel</button><button class="btn pri" onclick={saveMy}>Save</button></div></div>
      </div>
    {:else if myTaxon?.myNotes}
      <div class="cult">
        <div class="sum">Your notes <span class="hint">yours alone, on this device; shown on every plant of this species you own</span></div>
        <div class="body">{myTaxon.myNotes}</div><div class="foot"><button class="linkish" onclick={() => openMy(myTaxon?.myNotes ?? '')}>Edit</button></div>
        <ReplacedNotes kind="taxon" id={d.slug} />
      </div>
    {:else if collection.ready && !oldTaxa.some((x) => x.t?.myNotes)}
      <p class="small muted notesline">Your notes: none yet. <button class="linkish" onclick={() => openMy('')}>Write what you know</button> · yours alone, on this device.</p>
    {:else if !collection.ready}
      <!-- The line's room, unseen and out of the accessibility tree, while the collection opens (round seventy-nine): the
           line arrived above the cultivation cards and moved them about 34 px, and a press on "Seasons" whose mouse down and
           up landed either side of the move was lost (the owner's WebKit run, r69p P5). Most pages have no notes of the
           grower's, so the line takes this room; notes of theirs replace it, and an old name's notes give it back. -->
      <p class="small muted notesline hold" aria-hidden="true" inert>Your notes: none yet. <button class="linkish" type="button" tabindex="-1">Write what you know</button> · yours alone, on this device.</p>
    {/if}
    {#each oldTaxa as { k, t: old } (k.key)}
      <!-- What the grower kept under a page merged into this one, under its old name (round seventy-three). -->
      <div class="cult oldtaxon" id="old-taxon-{k.slug}">
        <div class="sum">Under the old name <i>{k.name}</i> <span class="hint">yours alone, on this device; kept under that name's address, /species/{k.slug}</span></div>
        {#if old?.myNotes}<div class="body">{old.myNotes}</div>{/if}
        {#if old?.followed}<p class="small muted">You follow it under that name.</p>{/if}
      </div>
    {/each}
    {#if sheet.arch}
      <!-- The group, as the table lists it and Kew describes the species; no figure: the groups' indoor conventions were
           removed in round eighty-one (the owner's decision on review D2). -->
      <p class="small archline">Grouped as {aLabel(sheet.arch.arch.lab)}, {sheet.arch.why}.</p>
    {/if}
    <!-- Title only, as before (round sixty; visitor 2), but the first card open: a row of closed titles read as empty
         (round 106; the first hand-off's round 4). -->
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
    {#if !sheetCards.length}
      <div class="cult"><div class="none">{#if d.climate.status === 'refused'}No sheet: there is no habitat climate to read one from (<a href="#s-climate">see Climate</a>).{:else if unchecked}No sheet: it is read from the habitat climate, which this page does not have (<a href="#records-unchecked">see under the name</a>).{:else if d.climate.status === 'pending'}Pending: the habitat climate has not been derived yet.{:else}Nothing derived: no habitat climate for this species.{/if}</div></div>
    {/if}
    {#if sheetCards.length || sheet.arch}
      <!-- One account of the method per section, closed: the grey "by rule" lines under every block are gone (round sixty; visitor 2). -->
      <details class="why howmade">
        <summary>How this section is made</summary>
        <div class="whybody">
          <p class="whyline">Each card states this species' habitat figures with their sources, and what two fixed rules read from them; nothing here says what the plant does, wants or tolerates. <a class="help" href="/about/how#year">The rules</a> · <a class="help" href="/about/how#glossary">the terms</a>.</p>
          {#each sheetCards as c (c.title)}{#each c.rows as r}<p class="whyline"><b>{c.rows.length > 1 ? r.k : c.title}.</b> {r.why}</p>{/each}{/each}
          {#if sheet.arch}<p class="whyline"><b>Group.</b> {sheet.arch.why.charAt(0).toUpperCase() + sheet.arch.why.slice(1)}. A group is taken only where Kew's description of the species agrees with the list. The list gives no figure and no advice; the cold floor is the habitat's alone.</p>{/if}
        </div>
      </details>
    {/if}
  </div>

  {#if d.climate.status === 'ok'}
    <!-- The habitat's hardiness, its two scales beside "neither is a tested hardiness of the plant"; the grower's own place
         against the cold floor under it (round fifty, 3; under the figures until round 106). -->
    <Hardiness hardiness={d.hardiness} {extremesShown} units={u} extremes={d.climate.extremes ?? null} snowDays={d.climate.status === 'ok' ? (d.climate.snowDays ?? null) : null} freezeThaw={d.climate.status === 'ok' ? (d.climate.freezeThaw ?? null) : null} />
    {#if placeLine}
      <a class="placeline" class:warn={placeLine.under} href={placeLine.href}>{placeLine.text}<span class="chev">›</span></a>
    {/if}
  {/if}

  <!-- The long sections below the sheet: laid out with the page, since `content-visibility` with a 480 px placeholder made
       the page report twice its height and the scrollbar jump as it shrank (round fifty-eight; it came in round forty, R2-6). -->
  <div class="deep">
  <h2 class="sec" id="s-climate">Climate across the habitat</h2>
  {#if d.climate.status === 'ok'}
    <!-- The °C | °F switch, in the glance row's head until round 106. -->
    <div class="climhead"><UnitSwitch /></div>
    {#if coarse}<p class="notice small" id="coarse-records">{coarseSentence(coarse, d.climate.records)} <a class="help" href="/about/how#coarse">The rule</a>.</p>{/if}<!-- round 108 -->
    {#if few}<p class="notice small" id="few-records">{fewRecordsSentence(few, kewArea)} <a class="help" href="/about/how#few">The rule</a>.</p>{/if}<!-- linked to its rule, as the other notices are (round eighty-six; review P's P11) -->
    <!-- Round 118 (SPECIES 19): the year panel, three charts and four thin rows on one month axis, Chart | Table, the halves. -->
    <YearPanel months={d.climate.months} p10={d.climate.p10} p90={d.climate.p90} lat={d.climate.at.lat} shift={myShift} floorC={d.climate.extremes?.minP01 ?? null} units={u} year={sheet.year ?? null} dossierKey={d.key} name={d.name.scientific} src={`CHELSA V2.1, 1981–2010; ${d.climate.cells} ${coarse ? 'areas' : 'cells'}`} plants={mine} slug={d.slug} />
    <details class="figures" id="one-chart-fold">
      <summary>The year as one chart</summary>
    <Climograph name={d.name.scientific} south={sheet.year?.south ?? null} shift={myShift} climate={{ areas: !!coarse, months: d.climate.months, p10: d.climate.p10, p90: d.climate.p90, cells: d.climate.cells, extremes: d.climate.extremes ?? null }} /><!-- named: round fifty-eight; the accessibility review; its calendar named, round sixty -->
    </details>
    {#if glance}
      <!-- The year's reading in words, and the months of rain, under the chart (the year strip's lines until round 106). -->
      <div class="yearlines" id="year-lines">
        {#if seasonRow?.plain?.lead}<p class="small">{seasonRow.plain.lead} <span class="src">{seasonSrc}</span>{#if seasonHow}{' '}<a class="help" href="/about/how#year">{seasonHow}</a>{/if}</p>{/if}
        <p class="small muted">{glance.wetMonths === 0 ? `No month of ${ruleRain(25, u)} or more` : `${glance.wetMonths} month${glance.wetMonths === 1 ? '' : 's'} of ${ruleRain(25, u)} or more`} in the median year, CHELSA.</p>
        {#if sheet.year}<p class="small muted" id="year-hemi">{#if !sheet.year.shiftable}The habitat's own months: it lies too near the equator, or its warmth changes too little, for them to be moved to your hemisphere.{:else}{myShift ? 'Your hemisphere is not the habitat\'s: "Show in my months" moves the chart by six months.' : 'Your hemisphere is the habitat\'s, so its months are yours.'}{' '}{#if readerFrom === 'site'}Your hemisphere from your site.{:else if readerFrom === 'places'}Your hemisphere from your spaces.{:else}Northern hemisphere unless you <a href="/settings#site">set your site</a>.{/if}{/if}</p>{/if}
      </div>
    {/if}
    {#if koppenShown}
      <details class="figures" id="climate-class-fold">
        <summary>Climate class and the Walter–Lieth diagram</summary>
        <Koppen koppen={d.koppen} months={d.climate.months} cells={d.climate.cells} areas={!!coarse} src={d.climate.src.normals} />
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
    {#if d.climate.extremesSea && d.climate.landFraction != null}
      <p class="notice small" id="seacell">The daily extremes were read at a NASA POWER cell that is {Math.round(d.climate.landFraction * 100)}% land: neither it nor the next candidates whose coldest month's mean nightly low is within 2 °C of the median across cells sit in a POWER cell that is mostly land, and the rule reads a cold floor only from a cell that is mostly land, so none is read for this species. Nor is the coldest month's mean nightly low taken as one: it is a mean of a month's lows, not its coldest night. What that cell gave over {d.climate.extremesSea.years} years: absolute minimum {temp(d.climate.extremesSea.minAbs, u, 1)}, 1st-percentile night {temp(d.climate.extremesSea.minP01, u, 1)}, 1-in-100 hot day {temp(d.climate.extremesSea.maxP99, u, 1)}. <a class="help" href="/about/how#extremes">The rule</a>.</p><!-- the chart's name for the hot day, and the rule linked (round eighty-six; W9, P11) -->
    {/if}
    <!-- "a typical spot in the range" and "across the range", the glossary's words (round fifty-eight; the accessibility review). -->
    <details class="why">
      <summary>How this section is made</summary>
      <div class="whybody">
      {#if coarse}Each figure is the median across the {d.climate.cells} areas of the {d.climate.records} in-range records placed only to within {coarse.km} km, each area the mean of the land <Term k="cell">cells</Term> around it, with the <Term k="range">10th–90th percentile span</Term> across those areas after the slash where it differs. No cold floor or other daily extreme is derived from such records. The typical area, near {d.climate.at.lat}, {d.climate.at.lon}, is the one whose coldest month is nearest the median.
      {:else}Each figure is the median across the {d.climate.cells} grid <Term k="cell">cells</Term> {#if d.climate.seaCells}on land that hold in-range records ({d.climate.records} records in those cells; {d.climate.seaCells} more {d.climate.seaCells === 1 ? 'cell holds' : 'cells hold'} records but no land by the elevation layer, so those records sit at sea and the {d.climate.seaCells === 1 ? 'cell is' : 'cells are'} left out){:else}holding the {d.climate.records} in-range records{/if}, with the <Term k="range">10th–90th percentile span</Term> across those cells after the slash where it differs. A dash is a month one or more of those cells has no figure for in the grid (a variable CHELSA does not carry there), so no median is taken rather than one over fewer cells. Extremes and elevation were read at <Term k="typicalSpot">a typical spot in the range</Term>, cell {d.climate.cell} ({d.climate.at.lat}, {d.climate.at.lon}).{/if}
      {#if d.climate.extremes}Over {d.climate.extremes.years} years there: absolute minimum {temp(d.climate.extremes.minAbs, u, 1)}, 1st-percentile night {temp(d.climate.extremes.minP01, u, 1)}, 99th-percentile day {temp(d.climate.extremes.maxP99, u, 1)}.{/if}{#if u === 'us'}{' '}Shown in Fahrenheit and inches; the sources measure in °C and mm.{/if}
      Normals: {d.climate.src.normals}. Across the range: {d.climate.src.envelope}.{#if d.climate.src.extremes}{' '}Extremes: {d.climate.src.extremes}.{/if}{#if d.climate.src.elevation}{' '}Elevation: {d.climate.src.elevation}.{/if}
      </div>
    </details>
  {:else if unchecked}
    <div class="notice" id="no-gbif-climate">No habitat climate: it is read only from GBIF's records (<a href="#records-unchecked">see under the name</a>).</div>
  {:else if d.climate.status === 'pending'}
    <div class="cult"><div class="none">Pending: the habitat climate for this species has not been derived yet{d.climate.detail ? ` (${d.climate.detail})` : ''}. Not a statement that none exists.</div></div>
  {:else if d.climate.status === 'refused'}
    <!-- Said "not checked" once, by the mark under the name; here, why (round eighty-four; A10). -->
    <div class="notice" id="climate-refused"><b>No habitat climate shown.</b> {sentence(climDetail, 'An upstream source did not answer when this page was built')} This is not a statement that no climate exists.</div>
  {:else}
    <div class="cult"><div class="none">No habitat climate can be derived: {sentence(climateReason(d.climate.detail), 'no in-range records to read one at')}{#if d.occurrences.nVague}{' '}{d.occurrences.nVague} of the {d.occurrences.nOpenInRange + (d.occurrences.nRestrictedInRange ?? 0)} in-range records {d.occurrences.nVague === 1 ? 'is' : 'are'} placed only roughly (to worse than 10 km, or with no stated accuracy), too roughly to read a climate at, though {d.occurrences.nVague === 1 ? 'it counts' : 'they count'} for the map and its marker (<a class="help" href="/about/how#records">which records count</a>).{/if}</div></div>
  {/if}

  <h2 class="sec" id="s-habitat">Where it grows wild</h2>
  <div class="maprow" bind:this={maprow}>
    <div class="mapbox">{@html worldMap}<div class="mapcap" id="range-caption">{rangeCaption(d.distribution as never, d.upstream['wcvp.distribution']?.status)}{#if d.centroid}. The marker is where the records are densest{#if d.climate.status === 'ok'}; the climate comes from all the well-placed records, not from this spot{/if}{/if}.</div></div>
    <div class="mapbox">{@html regionMap}<div class="mapcap" id="records-caption">{unchecked ? 'No records drawn: see under the name.' : d.occurrences.nOpenInRange ? (d.occurrences.rangeTested === false ? 'Openly licensed records, not tested against the stated range, framed on where they fall.' : 'Openly licensed records inside the range, framed on where they fall.') : ['refused', 'error'].includes(d.upstream['gbif.occurrences']?.status ?? '') ? `No records drawn: the occurrence source ${notAnswered(d.upstream['gbif.occurrences']?.status)} when this page was built.` : d.occurrences.rangeTested === false ? 'No openly licensed georeferenced record to show; records were not tested against the stated range.' : 'No openly licensed record to show inside the range.'}</div></div>
  </div>
  {#if unchecked && data.heldUnder?.length}
    <!-- A page that reads no key because GBIF files its names under other pages of the reference (round eighty): those pages, linked. -->
    <p class="small muted" id="kew-held-under">GBIF's records under this species' names are on {#each data.heldUnder as h, i}{i ? (i === data.heldUnder.length - 1 ? ' and ' : ', ') : ''}<a href="/species/{h.slug}"><i>{h.name}</i></a>{/each}'s page{data.heldUnder.length === 1 ? '' : 's'}, where GBIF's backbone files them. <a class="help" href="/about/how#no-gbif-key">How</a>.</p>
  {/if}
  {#if gbifless && !unchecked && d.occurrences.keys?.length}
    <!-- A page without a GBIF key whose records come from the keys Kew's synonymy gives it (round seventy-nine). -->
    <p class="small muted" id="kew-keys-records">{kewKeysSentence(d.occurrences.keys)} <a class="help" href="/about/how#no-gbif-key">How</a>.</p>
  {/if}
  <div class="factgrid">
    <!-- Round 117 (SPECIES 22): the ground, as the Ground answer gives it, with what is not read yet (rule 2). -->
    {#if d.climate.status === 'ok'}<div class="wide" id="ground"><b>Ground</b>{#if groundM != null}{groundM.toLocaleString('en-GB')} m, the elevation of the typical cell<span class="small muted">{' · '}ETOPO 2022, the cell's mean</span>{:else}Not in this page's record{/if}<span class="small muted">{' · '}the range across the cells, and the soil's pH and texture: not read yet</span></div>{/if}
    <div class:wide={longRange}><b>Native</b>{#if d.distribution.native.length}{d.distribution.native.map((r) => unitName(r.name)).join(', ')}{#if cultigen}{asCultigen}<span class="small muted" id="cultigen-note">{' · '}Kew's World Checklist lists it only as a cultigen (its words below): the region is where the crop comes from, not a wild range</span>{/if}{#if d.distribution.verified === false}<span class="small muted">{' · '}stated native by a national checklist, not by WCVP: unverified</span>{/if}{:else if d.distribution.reported?.length}<span class="muted">Not verified.</span><span class="small muted">{' '}Reported present (native status not stated): {d.distribution.reported.map((r) => r.name).join(', ')}</span>{:else}{distWords}{/if}{#if d.distribution.introduced.length}<span class="small muted">{' · '}introduced: {d.distribution.introduced.map((r) => r.name).join(', ')}</span>{/if}{#if d.distribution.native.length || d.distribution.introduced.length || d.distribution.reported?.length}<span class="small muted" id="units-note">{' · '}{UNITS_NOTE} (<a class="help" href="/about/how#regions">how</a>).</span>{/if}</div>
    {#if d.centroid}<div class:wide={longRange}><b>Map marker</b>{d.centroid.lat}, {d.centroid.lon}<span class="small muted">{' · '}in the densest population, {d.centroid.n} records ({Math.round(d.centroid.share * 100)}% of those in range)</span></div>{/if}
    <!-- A range Kew files under another of the species' names says which (round sixty-eight). -->
    {#if viaNote}<div class="wide" id="range-via"><b>Range source</b>{viaNote.text}{#if data.viaPage}{' '}(<a href="/species/{data.viaPage.slug}"><i>{data.viaPage.name}</i></a>, a page of its own here){/if}{#if viaNote.clause}<span class="small muted">{' · '}{viaNote.clause}</span>{/if}</div>{/if}
    {#if d.distribution.doubtful?.length}<div class:wide={longList(d.distribution.doubtful.length)}><b>Doubtfully present in</b>{d.distribution.doubtful.map((r) => r.name).join(', ')}<span class="small muted">{' · '}recorded by WCVP as doubtfully present: not part of the range records are tested against</span></div>{/if}
    {#if d.distribution.extinct?.length}<div class:wide={longList(d.distribution.extinct.length)}><b>Extinct in</b>{d.distribution.extinct.map((r) => r.name).join(', ')}<span class="small muted">{' · '}recorded as extinct by WCVP: history, not habitat; no records are tested against these regions</span></div>{/if}
    {#if kewArea}<div class="wide" id="kew-area"><b>Range in Kew's words</b>“{kewArea}”<span class="small muted">{' · '}quoted from WCVP, RBG Kew (CC BY 4.0); not derived here</span></div>{/if}
    {#if d.distribution.kew?.lifeform || d.distribution.kew?.climate}<div class="wide"><b>Kew's description</b>{[d.distribution.kew.lifeform, d.distribution.kew.climate].filter(Boolean).map((t) => `“${t}”`).join(' · ')}<span class="small muted">{' · '}quoted from WCVP, RBG Kew (CC BY 4.0); not derived here</span></div>{/if}
    {#if d.distribution.ambiguous}<div class="wide"><b>Name not resolved</b>{d.distribution.ambiguous}<span class="small muted">{' · '}WCVP lists this name more than once and authorship did not decide, so no range is attached and nothing is derived from records</span></div>{/if}
    <div class="wide"><b>Evidence used</b>{evidence.text}{#if d.occurrences.nVague}{' '}{d.occurrences.nVague} in-range record{d.occurrences.nVague === 1 ? ' is' : 's are'} placed only roughly (to worse than 10 km, or with no stated accuracy) and stay{d.occurrences.nVague === 1 ? 's' : ''} on the map but out of the climate (<a class="help" href="/about/how#records">which records count</a>).{/if}</div>
    {#if d.distribution.native.length && !d.distribution.boxes.length}<div><b>Range source</b>{d.distribution.source}: {wide ? `${wideRangeSaid(wide)}, so records are not tested against it` : 'country level only, so records are not tested against it'}.</div>{/if}
    <!-- The other GBIF keys the records come from, each named with its Kew reading and its source (round seventy-three; K). -->
    {#if otherKeys.length}<div class="wide" id="other-keys"><b>Other GBIF keys</b>{#each otherKeys as k (k.key)}<span class="otherkey">Records also from GBIF's key <a href="https://www.gbif.org/species/{k.key}" rel="noopener">{k.key}</a> ({k.name}): {readerWords(k.kew)}; {k.n.toLocaleString('en-US')} record{k.n === 1 ? '' : 's'}, from {fromWords(k.from)}{#if k.left}; <span class="keyleft">{leftWords(k.left)}</span>{/if}.</span>{/each}</div>{/if}
  </div>
  <!-- When wild plants were seen in flower, by month (round eighty-seven, stage 2; the links agent's section). -->
  <Flowering dossier={d} />
  {#if d.centroid}
    <details class="why">
      <summary>How this section is made</summary>
      <div class="whybody">{markerHow(d.centroid.how)}. Records outside the native range, living specimens and records marked introduced are not used; <a class="help" href="/about/how#records">which records count</a>.</div>
    </details>
  {/if}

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
    {#if myPhotos.length > 12}<p class="faint small">Showing the newest 12 of {myPhotos.length}; the rest are on each plant's page.</p>{/if}
  {/if}
  {#if photos.length}
    <!-- One photograph or many, its credit and the day it was read are said here (round eighty-six; outside review B's 1:
         Pseudolithos migiurtinus's one photograph had no read day on the page). -->
    <h2 class="sec" id={myPhotos.length ? 's-photos-open' : 's-photos'}>{myPhotos.length ? 'Open photographs' : photos.length > 1 ? 'Photographs' : 'Photograph'}</h2>
    <Photos {photos} name={d.name.scientific} strip lead upstream={d.upstream} />
  {:else}
    <!-- Why there is no photograph, here and not as the page's hero (round sixty; visitor 12). -->
    <h2 class="sec" id={myPhotos.length ? 's-photos-open' : 's-photos'}>{myPhotos.length ? 'Open photographs' : 'Photographs'}</h2>
    {#if photoGaps}
      <!-- The state is the mark's word under the name ("Photographs not checked" or "not asked"); here, what follows, with no
           second word for the same state (round eighty-five; outside review A's 16g: "not checked" there, "not read" here). -->
      <div class="notice"><b>No photograph shown.</b> {photoGaps.allUncredited ? `${photoGaps.names.join(' and ')} answered, but every photograph they gave lacked an author to credit under its licence, so none is shown` : `${photoGaps.clause} when this page was built`}{#if d.upstream['gbif.media']?.status === 'none' && !photoGaps.names.includes('GBIF media')}; GBIF's observation records with coordinates hold none{/if}. Not a statement that none exist.</div>
    {:else}
      <p class="small muted">No openly licensed photograph on file. If you grow this plant, add your own photograph to your record.</p>
    {/if}
  {/if}
  {#if photoGaps && photos.length}
    <p class="small muted">Photographs: {photoGaps.clause} when this page was built; what is shown came from the sources that answered.</p>
  {/if}
  {#if lightbox != null && myPhotos.length}
    <Lightbox photos={myPhotos} bind:index={lightbox} acc={myPhotos[lightbox]?.plant.id ?? null} onclose={() => (lightbox = null)} />
  {/if}

  {#if refused('openalex') && !papers.length && !litOff}
    <!-- Literature off (round seventy-eight, the owner's decision 2) has no section: nothing is asked, and the record of
         sources says so, "not asked" with why (round eighty-two; the independent review's 23). A source that did not answer is said here. -->
    <h2 class="sec" id="s-research">Papers naming this species</h2>
    <div class="notice"><b>{d.upstream['openalex']?.status === 'skipped' ? 'Not asked.' : 'Not checked.'}</b> OpenAlex {notAnswered(d.upstream['openalex']?.status)} when this page was built. Not a statement that no paper names this species.</div>
  {/if}
  {#if papers.length && !litNew}
    <h2 class="sec" id="s-research">Papers naming this species</h2>
    <p class="small muted" style="margin: 0 0 8px">Works whose title or abstract names <i>{d.name.scientific}</i>, most cited first, from OpenAlex (CC0). A mention, not a cultivation source: nothing on this page is drawn from them.</p>
    {#each allPapers ? papers : papers.slice(0, 3) as p}
      <div class="paper"><a href={p.url} rel="noopener">{p.title}</a><div class="meta">{p.authors?.join(', ')}{p.year ? ` (${p.year})` : ''}{p.venue ? ` · ${p.venue}` : ''}</div></div>
    {/each}
    {#if papers.length > 3 && !allPapers}<button class="btn small" type="button" onclick={() => (allPapers = true)}>All {papers.length} papers</button>{/if}
  {/if}

  {#if data.siblings.length || data.near.length || unchecked}
    <h2 class="sec" id="s-related">Related</h2>
    {#if unchecked}
      <!-- No habitat climate, so no nearest one: said, with why (round seventy-nine), in the glossary's word for a state
           that follows from a source not asked, never "None" where a reader scans for a figure (round eighty-five; W13, S9). -->
      <p class="relhead" id="near-not-checked"><b>Similar habitat climate</b> <span class="small muted">Not compared: this page has no habitat climate, as GBIF's records were not asked (<a href="#records-unchecked">see under the name</a>).</span></p>
    {/if}
    {#if data.near.length}
      <p class="relhead"><b>Similar habitat climate</b> <span class="small muted">{data.near.length === 1 ? 'The nearest' : `The ${data.near.length} nearest`} by mean daily high, mean nightly low and rain, month by month. <a class="help" href="/about/how#related">How</a>.</span></p>
      <div class="relstrip">
        {#each youFirst(thumbFirst(data.near)) as c (c.key)}{@render rel(c)}{/each}
      </div>
    {/if}
    {#if data.siblings.length}
      <p class="relhead"><b>Other <i>{genusName}</i></b> <span class="small muted">{data.siblingCount} in the reference</span></p>
      <div class="relstrip">
        {#each thumbFirst(data.siblings) as c (c.key)}{@render rel(c)}{/each}
        {#if data.siblingCount > 12}<a class="reltile more" href="/?by=genus&open={genusSlug}"><span>all {data.siblingCount + 1} ›</span></a>{/if}
      </div>
    {/if}
  {/if}

  {#if d.key && data.growers}<FromGrowers cards={data.growers.cards} guide={data.growers.guide} speciesKey={d.key} speciesName={d.name.scientific} slug={d.slug} temp={(c) => temp(c, u, 1)} tallies={data.growers.tallies ?? {}} />{/if}

  <h2 class="sec" id="s-registers">Names &amp; registers</h2>
  <!-- Round 117 (SPECIES 22): the same content in columns on a wide screen, each block whole. -->
  <div class="namecols">
  {#if gbifOwn}
    <p class="small muted names" id="gbif-own-name"><b>GBIF's name</b> {#each gbifOwn as p, i (i)}{#if p.i}<i>{p.t}</i>{:else}{p.t}{/if}{/each} <span class="faint">(GBIF Backbone; WCVP, RBG Kew)</span></p>
  {/if}
  {#if synonyms.length}
    <p class="small muted names"><b>Also known as</b> {synonyms.slice(0, 5).join('; ')}{synonyms.length > 5 ? ` and ${synonyms.length - 5} more` : ''}{synonyms.slice(0, 5).join('; ').endsWith('.') && synonyms.length <= 5 ? '' : '.'} <span class="faint">({gbifless ? 'WCVP, RBG Kew' : 'GBIF Backbone'})</span></p>
  {/if}
  <!-- WFO's reading of the name, beside Kew's (round eighty-seven, stage 2; the sources agent), after "Also known as". -->
  <div class="srclines"><NameAgreement agreement={d.nameAgreement} /></div>
  <!-- Where the English names came from, under the names and not under the heading: the first screen is the plant's (round
       eighty-four; W12, P7, A10: "Wikidata's item Q1280651 gives “Cactus” … which the search finds" was the second thing a
       phone reader met). -->
  {#if wdNames && 'item' in wdNames && wdNames.hidden}<p class="small muted names" id="names-source"><b>Found by search as</b> {wdNames.hidden.map((n) => `“${n}”`).join(', ')}, from Wikidata's <a href="https://www.wikidata.org/wiki/{wdNames.item}" rel="noopener">item {wdNames.item}</a>{#if wdNames.day}, read {wdNames.day}{/if} (CC0): a search for it finds this page. It is not among the English names under the heading, which are chosen by rule.</p>{:else if wdNames && 'item' in wdNames}<p class="small muted names" id="names-source"><b>English names</b> as Wikidata spells them, <a href="https://www.wikidata.org/wiki/{wdNames.item}" rel="noopener">item {wdNames.item}</a>{#if wdNames.day}, read {wdNames.day}{/if} (CC0), not corrected here.</p>{:else if wdNames}<p class="small muted names" id="names-source"><b>English names</b> {wdNames.word}: {wdNames.unchecked.replace(/\.$/, '')}.</p>{/if}
  {#if older.kewAccepts.length}
    <p class="small muted names" id="kew-accepts"><b>Kew accepts as species of their own</b> {older.kewAccepts.join('; ')}: older names in GBIF's record of this species that Kew's World Checklist accepts as other species. <span class="faint">(WCVP, RBG Kew{(d.name as { kew?: { file?: string } }).kew?.file ? `, file of ${(d.name as { kew?: { file?: string } }).kew?.file}` : ''})</span></p>
  {/if}
  {#if data.namedElsewhere?.length}
    <!-- A name spelt as another species of the reference, which GBIF's record of this one holds as an older name: said as
         that, and an author named only where the record names one (round eighty-four; A6a: Cylindropuntia fosbergii's
         line said "Under another author" of a name whose record names none; A7: in a grower's words). -->
    <p class="small muted names" id="named-elsewhere"><b>Same spelling, another plant</b> {#each data.namedElsewhere as o, i (o.name)}{i ? ' ' : ''}{#if o.authors.length}GBIF's record of this species holds {o.authors.map((a) => `${o.name} ${a}`).join(' and ')} as an older name. The reference's <a href="/species/{o.slug}"><i>{o.name}</i></a> is another plant, named by another author.{:else}GBIF's record of this species holds {o.name}, with no author given, as an older name. The reference's <a href="/species/{o.slug}"><i>{o.name}</i></a> is another plant.{/if}{/each} <span class="faint">(GBIF Backbone)</span></p>
  {/if}
  <div class="links">
    {#if registersNotChecked(d.upstream)}<NotChecked inline what="Registers" why={registersNotChecked(d.upstream) ?? ''} />{/if}
    {#each Object.entries(d.links) as [k, url]}
      <a href={url} rel="noopener">{k === 'gbif' ? 'GBIF' : k === 'powo' ? 'POWO' : k === 'ipni' ? 'IPNI' : k === 'wfo' ? 'WFO' : k === 'wikidata' ? 'Wikidata' : k === 'wikipedia' ? 'Wikipedia' : k === 'inat' ? 'iNaturalist' : k.toUpperCase()}</a>
    {/each}
    {#if hybrid?.kewLinked}<span class="faint small" id="hybrid-links">POWO and IPNI by the numbers of Kew's entry for this hybrid</span>{/if}
  </div>
  <!-- Where the name was published and the other registers the page's Wikidata item names, the chromosome counts, and a
       hybrid's parents (round eighty-seven, stage 2; the links and sources agents' sections). -->
  <Elsewhere dossier={d} />
  <div class="srclines"><ChromosomeLine chromosomes={d.chromosomes} /></div>
  {#if d.parents}<Parents parents={d.parents} pages={data.parentPages} units={u} />{/if}
  </div>

  </div>
  {#if litNew && papers.length}
    <!-- Literature (round 133; SPECIES 23): after Names, the works whose title names the species, with a DOI. -->
    <Literature name={d.name.scientific} papers={papers} counts={d.literatureCounts!} at={d.upstream['openalex']?.at} />
  {/if}
  <!-- The facts that led the page until round fifty, and the sentence about derivation: here, where someone checking the page looks. -->
  <h2 class="sec" id="s-facts">The record</h2>
  <div class="facts">
    <div class="fact"><div class="lab">Family</div><div class="v">{d.name.family ?? 'not stated by the backbone'}</div></div>
    <div class="fact"><div class="lab">Described by</div><div class="v">{d.name.authorship ?? (isAutonymName(d.name.scientific) ? 'no author of its own: an autonym, named by its species' : 'authorship not stated by the backbone')}</div></div>
    <div class="fact"><div class="lab">Native to</div><div class="v">{#if d.distribution.native.length}{d.distribution.native.slice(0, 3).map((r) => unitName(r.name)).join(', ')}{d.distribution.native.length > 3 ? ` +${d.distribution.native.length - 3}` : ''}{asCultigen}{:else}<span class="muted">not verified</span>{/if}</div></div>
    <!-- "Wild" only of records the rule tested against a native range (round sixty; words 20). -->
    <div class="fact"><div class="lab">{d.occurrences.rangeTested === false || !d.distribution.native.length || cultigen ? 'Records' : 'Wild records'}</div><div class="v">{#if d.occurrences.nOpenInRange || d.occurrences.nRestrictedInRange}{d.occurrences.nOpenInRange + d.occurrences.nRestrictedInRange} {d.occurrences.rangeTested === false ? 'georeferenced' : 'in range'}<span class="small muted">{' · '}{d.occurrences.nOpenInRange} open{d.occurrences.rangeTested === false ? ' · range not tested' : ''}</span>{:else if unchecked || ['refused', 'error'].includes(d.upstream['gbif.occurrences']?.status ?? '')}{#if unchecked}<span class="muted">not asked</span><span class="small muted">{' · '}<a href="#records-unchecked">see under the name</a></span>{:else}<span class="muted">not checked</span>{/if}{:else if d.occurrences.rangeTested === false}<span class="muted">no georeferenced records · range not tested</span>{:else}<span class="muted">none in range{d.occurrences.nOutsideRange ? ` · ${d.occurrences.nOutsideRange} outside it` : ''}</span>{/if}</div></div>
  </div>
  <!-- Kew's predicted extinction risk and the CITES status, in a short block of their own under the facts (round
       eighty-seven, stage 2; the sources agent's lines), each linking IUCN's or Species+'s page by the ids the page's own
       Wikidata item gives. -->
  <div class="srclines conserve" id="conservation"><RiskLine risk={d.risk} iucnId={wdValue('P627')} /><CitesLine cites={d.cites} speciesPlusId={wdValue('P2040')} /></div>
  <p class="small muted derived">Every figure here is derived from public data by a stated rule and names its source; nothing about this species is written for its page by a person or by AI, apart from the marked, credited quotations. <a class="help" href="/about/how#written">How&nbsp;→</a></p>
  <!-- Round 117 (SPECIES 22): the record in a reader's three parts, over "Where this page came from". -->
  <RecordParts {d} />
  <!-- Round 117 (SPECIES 22): how to cite this page, with its build's day and its fingerprint, and its data's address. -->
  <section class="cite" aria-labelledby="cite-h">
    <h2 class="sec" id="cite-h">Cite this page</h2>
    <p class="citetext" id="cite-text">{citeText}</p>
    <p class="small"><button type="button" class="linkish" onclick={copyCite}>{citeCopied ? 'Copied' : 'Copy'}</button> · <a href="/api/dossier/{d.key}">The page's data (JSON)</a></p>
    <PageProblem slug={d.slug} name={d.name.scientific} />
  </section>
  <Provenance dossier={d} datasets={data.datasets} />
</article>

<style>
  /* A placeholder height only: the shorthand gave the unrendered sections a 480px width too, which on a phone narrower
     than that was a horizontal scroll until they rendered (round forty-nine, 2; round twenty-seven, 4). */
  /* One centred run of text: the sentence and its link were two flex columns, the link's words stacked, so the placeholder's
     text is one span and the flex box centres that (round fifty, 3). */
  .myph { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 8px; margin-top: 10px; }
  .myph .ph { position: relative; display: block; padding: 0; border: 0; background: var(--sunk); border-radius: 2px; overflow: hidden; aspect-ratio: 1; cursor: zoom-in; }
  .myph .ph :global(img) { width: 100%; height: 100%; object-fit: cover; display: block; }
  .myph .pd { position: absolute; left: 7px; bottom: 6px; font-family: var(--mono); font-size: var(--fs-xs); color: #fff; background: rgba(8, 20, 16, 0.6); padding: 2px 6px; border-radius: var(--r-sm); }
  .species { max-width: var(--maxw); }
  /* The page's trail, its other names and its facts (round eighty-seven; the owner's look). */
  /* A whole number of px high (round eighty-seven, the owner's predeploy): at the body's 1.55 the trail was 18.6 px, and
     the genus in the serif, whose ascent and descent sit otherwise on the baseline, made its line 19.6, so the photograph's
     box under it started at a fraction of a pixel, and Firefox, which measures a box's corners in single precision, read
     its 150 px as 150.0000076. The line is 1.25rem (20 px, 40 at 200%), and the genus's own line box adds nothing to it. */
  .spcrumb { margin: 16px 0 0; font-size: var(--fs-sm); line-height: 1.25rem; color: var(--mut); }
  .spcrumb a { color: var(--link); }
  .spcrumb i { font-family: var(--serif); line-height: 0; }
  .also { margin: 8px 0 0; color: var(--ink2); }
  .spfacts { margin-top: 14px; border-collapse: collapse; width: 100%; font-size: var(--fs-base); }
  .spfacts tr { border-top: 1px solid var(--rule); }
  .spfacts tr:first-child { border-top-color: var(--ink); }
  .spfacts tr:last-child { border-bottom: 1px solid var(--rule); }
  .spfacts th { text-align: left; font-weight: 400; color: var(--mut); width: 130px; padding: 7px 12px 7px 0; vertical-align: top; }
  .spfacts td { padding: 7px 0; }
  .spfacts .src { color: var(--mut); }
  .idcard .vern.meta { display: none; }
  .morehere { margin-top: 20px; font-size: var(--fs-md); display: flex; flex-direction: column; }
  .morehere .sechead { margin: 0 0 6px; }
  .morehere a { border-top: 1px solid var(--rule); padding: 7px 0; }
  .morehere a:last-child { border-bottom: 1px solid var(--rule); }
  .morehere i { font-family: var(--serif); }
  @media (max-width: 859px) { .morehere { display: none; } }
  nav.tabs .otp { color: var(--mut); font-size: var(--fs-md); display: inline-flex; align-items: center; }
  /* On a phone the facts are the one folded line, and the other names under it (round eighty-five, B3): the first screen
     keeps the name, the one action and the habitat's figures. */
  @media (max-width: 640px) { .spfacts, .also, nav.tabs .otp { display: none; } .spcrumb { margin-top: 12px; } }
  .hero { margin-top: 14px; }
  .climhead { display: flex; justify-content: flex-end; margin: 0 0 4px; }
  .yearlines { margin: 8px 0 0; }
  .yearlines p { margin: 4px 0 0; }
  .yearlines .src { color: var(--mut); margin-left: 4px; }
  /* Round 114 (SPECIES 18 d, option B): the paragraph in body text and the main text colour, its figures one step heavier,
     its sources on one small line; its label in the six answers' small capitals. */
  .brief { margin: 12px 0 2px; }
  @media (min-width: 900px) { .namecols { columns: 3 16rem; column-gap: 28px; } .namecols > :global(*) { break-inside: avoid; } }
  .cite { margin: 24px 0 0; }
  .citetext { margin: 4px 0; font-size: var(--fs-md); user-select: all; overflow-wrap: anywhere; }
  .yougrow { display: block; font-size: var(--fs-xs); font-weight: 600; color: var(--accent); }
  /* Round 115: "What it is" in the secondary colour, under the page's own figures; the chips, small and ruled. */
  .what { margin: 10px 0 2px; }
  .whattext { margin: 0; font-size: var(--fs-base); line-height: 1.5; color: var(--ink2); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 0; }
  .chip { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border: 1px solid var(--rule); border-radius: 999px; font-size: var(--fs-sm); color: var(--ink2); }
  .chip a { font-weight: 600; color: var(--ink); }
  .brief-h { margin: 0 0 3px; font-size: var(--fs-xs); letter-spacing: 0.1em; text-transform: uppercase; color: var(--ink3); font-weight: 700; font-family: var(--ui); }
  .brieftext { margin: 0; font-size: var(--fs-base); line-height: 1.5; color: var(--ink); }
  .brieftext b { font-weight: 600; }
  .briefsrc { margin: 3px 0 0; font-size: var(--fs-xs); color: var(--mut); }
  .idcard .meta { margin-top: 3px; font-size: var(--fs-md); color: var(--ink3); }
  .idcard .acts { margin-top: 12px; }
  .idcard .acts .mine { margin: 0; display: inline-flex; gap: 6px; align-items: center; }
  .idcard .acts2 { margin-top: 0; gap: 0 14px; }
  .idcard .mine { display: inline-flex; flex-wrap: wrap; gap: 6px; align-items: center; } /* chips with a gap, no separators to strand (round fifty-two, 6) */
  .idcard .acts2 :global(.btn) { background: none; border: 0; box-shadow: none; padding: 6px 0; min-height: var(--tap); min-width: max(40px, var(--tap)); justify-content: center; color: var(--accent); font-weight: 600; font-size: var(--fs-md); }
  .idcard .acts2 :global(.btn:hover) { text-decoration: underline; }
  .placeline { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin: 10px 0 0; padding: 9px 0 9px 12px; background: none; border-left: 2px solid var(--accent); border-radius: 0; color: var(--ink); font-size: var(--fs-md); text-decoration: none; }
  .placeline.warn { border-left-color: var(--bad); background: none; }
  .placeline .chev { color: var(--accent); font-weight: 700; }
  .facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0; margin: 12px 0 0; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--rule); overflow: hidden; }
  .fact { padding: 8px 16px 8px 0; min-width: 0; }
  .fact:last-child { border-right: 0; }
  .fact .lab { font-size: var(--fs-sm); color: var(--mut); font-weight: 400; }
  .fact .v { font-size: var(--fs-base); margin-top: 4px; overflow-wrap: anywhere; }
  @media (max-width: 640px) { .fact { border-right: 0; border-bottom: 1px solid var(--rule); } .fact:last-child { border-bottom: 0; } }
  .relhead { margin: 12px 0 6px; font-size: var(--fs-md); }
  .relstrip { display: grid; grid-auto-flow: column; grid-auto-columns: 132px; gap: 10px; overflow-x: auto; padding: 2px 2px 10px; scroll-snap-type: x proximity; }
  .reltile { display: block; overflow: hidden; color: inherit; scroll-snap-align: start; }
  .reltile:hover { text-decoration: none; color: inherit; }
  .reltile:hover .rn { text-decoration: underline; text-underline-offset: 2px; }
  .reltile img { width: 100%; aspect-ratio: 1; object-fit: cover; display: block; background: var(--sunk); border-radius: 2px; }
  .relim { display: block; position: relative; background: var(--sunk); }
  .relph { aspect-ratio: 1; }
  .relim:global(.failed)::after { content: 'did not load'; position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-family: var(--ui); font-size: var(--fs-xs); color: var(--ink3); }
  .reltile .rn { display: block; padding: 7px 0 0; font-family: var(--ui); font-style: normal; font-size: var(--fs-md); line-height: 1.25; font-weight: 400; }
  .reltile .rf.common { text-transform: none; letter-spacing: 0; font-weight: 500; font-size: var(--fs-sm); color: var(--ink2); }
  .reltile .rf { display: block; padding: 3px 0 9px; font-size: var(--fs-xs); letter-spacing: 0.06em; text-transform: uppercase; color: var(--ink3); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* Whole, on as many lines as it takes: one line cut the licence at 200% text (round sixty-seven, triage-66 N13), and two
     cut the author (round seventy-six; rule 4). The strip's tiles share one grid row, so each takes the tallest one's height. */
  .reltile .rc { display: block; padding: 0 0 8px; margin-top: -5px; font-size: var(--fs-xs); color: var(--ink3); overflow-wrap: anywhere; }
  .reltile.more { display: flex; align-items: center; justify-content: center; font-weight: 600; color: var(--accent); }
  @media (min-width: 860px) {
    /* The first screen answers: the name, its facts and the actions, the photograph beside them on the right with its
       credit under it, and what else the reference holds near it (round eighty-seven; the owner's look). */
    .top.withhero { display: grid; grid-template-columns: minmax(0, 1fr) 340px; grid-template-areas: 'card hero' 'card more'; grid-template-rows: auto 1fr; gap: 0 40px; align-items: start; margin-top: 10px; }
    .top.withhero .hero { grid-area: hero; margin: 0; }
    .top.withhero .idcard { grid-area: card; margin: 0; flex-direction: column; gap: 14px; }
    .top.withhero .morehere { grid-area: more; }
    .top.withhero .idcard .who { flex: 0 0 auto; }
  }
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
  .notesline { margin: 2px 0 12px; }
  .notesline.hold { visibility: hidden; }
  .figures { margin: 10px 0 0; }
  .figures summary { cursor: pointer; font-size: var(--fs-md); color: var(--ink2); font-weight: 600; padding: 6px 0; }
  .figures summary:hover { color: var(--accent); }
  .mine .accno { margin-right: 2px; }
  .fields { display: grid; gap: 8px; padding: 10px 0 14px; }
  .fields textarea { width: 100%; font: inherit; font-size: 0.9375rem; font-family: var(--ui); line-height: 1.55; padding: 9px 12px; border: 1px solid var(--rule); border-radius: var(--r); background: var(--card); color: var(--ink); min-height: 96px; }
  .end { display: flex; justify-content: flex-end; gap: 8px; }
  .linkish { background: none; border: 0; padding: 0; color: var(--accent); cursor: pointer; font: inherit; }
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
  .thumbstrip { display: flex; align-items: center; gap: 6px; margin: 10px 0 0; overflow-x: auto; text-decoration: none; color: var(--ink2); scrollbar-width: none; }
  .thumbstrip .tb { width: 72px; height: 72px; border-radius: 2px; flex: none; background: var(--sunk); overflow: hidden; }
  .thumbstrip img { display: block; width: 72px; height: 72px; object-fit: cover; border-radius: 2px; flex: none; background: var(--sunk); }
  /* A thumbnail not yet given its address takes no room of its own: its square (.tb, 72 by 72) is the room (round eighty-six). */
  .thumbstrip img:not([src]) { display: none; }
  /* The sixth tile: the count of every photograph, a square like the five (round 115). */
  .thumbstrip .more { flex: none; display: flex; align-items: center; justify-content: center; text-align: center; width: 72px; height: 72px; box-sizing: border-box; padding: 4px; border: 1px solid var(--rule); border-radius: 2px; font-size: var(--fs-sm); line-height: 1.2; }
  .phkind { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 0; }
  .phkind button { min-height: var(--tap); padding: 0 12px; border: 1px solid var(--rule); border-radius: 999px; background: none; color: var(--ink2); font: inherit; font-size: var(--fs-sm); cursor: pointer; }
  .phkind button[aria-pressed='true'] { border-color: var(--ink); color: var(--ink); font-weight: 600; }
  .names { margin: 0 0 8px; }
  .archline { margin: 0 0 10px; color: var(--ink2); }
  .howmade { margin: 10px 0 0; }
  .howmade .whyline { margin: 0 0 6px; font-family: var(--ui); }
  .howmade .whyline b { color: var(--ink2); }
  /* No photograph: the card takes the width, the placeholder a small square beside the name (round sixty; visitor 12). */
  .idcard.nophoto { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 0 14px; align-items: start; margin-top: 14px; }
  .idcard.nophoto > :not(.phthumb) { grid-column: 2; min-width: 0; }
  .idcard.nophoto .phthumb { grid-row: 1 / span 3; width: 64px; height: 64px; border-radius: var(--r); overflow: hidden; }
  @media (max-width: 420px) { .idcard.nophoto { grid-template-columns: 48px minmax(0, 1fr); } .idcard.nophoto .phthumb { width: 48px; height: 48px; } }
  .hero.failed { position: relative; min-height: 150px; border-radius: var(--r); overflow: hidden; }
  .hero.failed .cred { position: absolute; left: 8px; top: 6px; right: auto; } /* at the top, clear of the name card (round sixty-one; visitor 2) */
  /* The placeholder fills the photograph's box: the theme's 200 px placeholder sat in the top of the desktop's 300 px frame
     with an empty band under it (round eighty-one; the desktop review's 9). */
  .hero.failed :global(.ph) { position: absolute; inset: 0; height: auto; }
  /* Where the name card lies over the band's foot (every width under the desktop's two columns), the placeholder's words
     sit in the part it leaves clear: on a tablet "photograph did not load" was half under the card (round eighty-five; P9). */
  @media (max-width: 859px) { .hero.failed :global(.ph) { padding-bottom: 56px; } }
  /* At 320 px and 200% text the actions wrap rather than widen the page (round sixty; a11y 5). */
  .idcard .acts { flex-wrap: wrap; min-width: 0; }
  .idcard .acts :global(.btn) { white-space: normal; max-width: 100%; }
  .idcard .who, .idcard h1 { min-width: 0; overflow-wrap: anywhere; }
  .placeline { overflow-wrap: anywhere; }
  /* Anchors land under the top bar and the pinned section row, not beneath them (round sixty; visitor 5). The page's
     own scroll padding already clears the top bar (theme.css, `--bar-h` and 12 px), so the margin clears the section row:
     with the bar counted twice a heading landed 80 px under the row (round eighty-two; the independent review's 19). */
  h2.sec { scroll-margin-top: 64px; }
  /* 44 px under a finger: the section row, the register links and the photograph strip (round sixty; a11y 6). */
  @media (pointer: coarse) {
    nav.tabs a { min-height: var(--tap); }
    .links a { min-height: var(--tap); display: inline-flex; align-items: center; }
    .thumbstrip { min-height: var(--tap); }
  }

  /* The failed-photograph line takes the photograph's own box on a phone, not a 200px one of its own: the page below did not move when it failed (round forty-nine, 3; S2). */
  /* On a phone the band is 150 px, or as tall as its credit needs: the photograph is laid over the band and the credit is
     in its flow, so a credit of several lines (a long name, 200% text) makes the band taller instead of being cut by its
     edge, and its foot margin keeps it clear of the name card's 44 px over the band (round seventy-six; rule 4). */
  /* The photograph in its box, its credit under it as a caption, licence first (round eighty-seven: the credit laid over
     the photograph, white on a dark band, is a caption now; the box keeps its height, so nothing moves when it lands). */
  /* Room under the caption: the name's italic rises past its line box, and its first line met the credit's foot. */
  .hero.photo:not(.failed) { background: transparent; overflow: visible; border-radius: 0; margin-bottom: 12px; }
  .hero.photo:not(.failed) > a:first-child { display: block; position: relative; height: 300px; background: var(--sunk); border-radius: 2px; overflow: hidden; }
  .hero.photo picture { display: block; height: 100%; }
  .hero.photo img { width: 100%; height: 100%; max-height: none; object-fit: cover; }
  .hero.photo:not(.failed) .cred { position: static; display: block; margin: 6px 0 0; padding: 0; background: none; color: var(--mut); font-size: 0.75rem; letter-spacing: 0; line-height: 1.45; max-width: none; border-radius: 0; text-decoration: none; }
  .hero.photo:not(.failed) .cred:hover { color: var(--ink2); text-decoration: underline; }
  .hero.photo:not(.failed) .cred .lic::after { content: ', '; }
  @media (max-width: 640px) {
    .hero { margin-top: 0; }
    .hero.photo.failed { height: 150px; }
    .hero.photo:not(.failed) > a:first-child { height: 150px; }
    /* Two lines on a phone, the licence first and whole (round sixty-two; outside review A12). */
    .hero.photo:not(.failed) .cred { display: flex; flex-direction: column; }
    .hero.photo:not(.failed) .cred .lic::after { content: none; }
  }
  .otherkey { display: block; }
  /* The stage-2 lines (round eighty-seven): each its own paragraph, styled by its component; a long reference wraps. */
  .srclines { margin: 0 0 8px; overflow-wrap: anywhere; }
  .conserve { margin-top: 12px; }
  /* The stage-2 sections are reached by the section row as the page's own headings are (round eighty-seven). */
  :global(section#hardiness), :global(section#climate-class) { scroll-margin-top: 64px; }
  /* The phone's one line for the names and classification (round eighty-five; B3, P3): a disclosure a finger can open. */
  .pmore { display: none; }
  @media (max-width: 640px) {
    .restnames, .idcard .vern.meta { display: none; }
    .pmore { display: block; margin: 0; font-size: var(--fs-md); color: var(--ink2); }
    .pmore > summary { list-style: none; cursor: pointer; display: flex; align-items: center; gap: 10px; min-height: var(--tap); }
    .pmore > summary::-webkit-details-marker { display: none; }
    .pmore .pm1 { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ink3); }
    .pmore .pm2 { flex: none; font-size: var(--fs-xs); letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent); font-weight: 700; }
    .pmore[open] .pm2 { display: none; }
    .pmore .pline { margin: 0 0 6px; overflow-wrap: anywhere; }
    .pmore .pline b { font-size: var(--fs-xs); letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink3); margin-right: 4px; }
    .idcard .vern:first-of-type { margin-top: 3px; }
    .idcard { row-gap: 8px; }
    /* The photograph's band on a phone holds the licence and the author only; the day and whether it was cultivated are
       in the Photographs section's credits (the band was three lines at 320 px; round eighty-five, B3, W12). */
    .hero:not(.only) .cred .xtra { display: none; }
  }
  /* A short phone (an iPhone SE's 568 or 667 px): a shallower band, so the name, the one action and the habitat's figures
     are on the first screen (round eighty-five; outside review B's 3: 320 by 568, 320 by 700, 375 by 667). */
  /* A short phone (an iPhone SE's 568 or 667 px): the trail is the top bar's, and the credit lies over the photograph's
     foot as it did before round eighty-seven, so the name, the one action and the habitat's figures are on the first
     screen (round eighty-five; outside review B's 3: 320 by 568, 320 by 700, 375 by 667). */
  @media (max-width: 640px) and (max-height: 740px) {
    .hero.photo:not(.failed) > a:first-child { height: 96px; }
    .hero.photo.failed { height: 96px; min-height: 96px; }
  }
  /* At the browser's own text size only (30em is 480 px at 16 px text, 960 at 32): at 200% text the credit is too many lines
     to lie over the photograph, and stays its caption, whole (r76p strip 4). */
  @media (max-width: 640px) and (max-height: 740px) and (min-height: 30em) {
    .spcrumb { display: none; }
    /* The photograph fills the box and the credit lies in its flow at the foot, so a credit of many lines (200% text, a long
       name) makes the box taller rather than running out of it (round seventy-six's rule 4, kept). */
    .hero.photo:not(.failed) { position: relative; margin: 8px 0 10px; min-height: 96px; display: flex; flex-direction: column; justify-content: flex-end; }
    .hero.photo:not(.failed) > a:first-child { position: absolute; inset: 0; height: auto; }
    .hero.photo:not(.failed) .cred { position: relative; top: auto; right: auto; z-index: 1; align-self: flex-start; max-width: calc(100% - 16px); margin: 6px 8px; padding: 3px 8px; background: rgba(8, 10, 9, 0.66); color: #fff; border-radius: 3px; line-height: 1.45; } /* the face's own height (1.424 em): at 1.3 each line overflowed its box by 2 px */
    .hero.photo:not(.failed) .cred:hover { color: #fff; }
  }
  @media (max-width: 640px) {
    .idcard .acts { margin-top: 0; }
  }
  .nobr { white-space: nowrap; }
  /* An upright lead whole in its box (round eighty-five; A9g, A16c; \`lead-shape.ts\`), on the placeholder's ground: the
     blurred fill of itself behind it is gone with the look (round eighty-seven; DESIGN-87, no blurred photograph). */
  .hero.photo:global(.tall) img { object-fit: contain; }
  #records-unchecked p { margin: 0; }
  #records-unchecked .unchecked-why { margin: 2px 0 -6px; }
  /* Paper (round eighty-four; W10, A11): the page's figures and sheets, not the screen's controls. The actions, the unit
     switch, the section row, the photograph strip, the notes line and the grower's own place line are for the screen; the
     cultivation sheets and the figures by month print open, by the script above and, where the browser has it, by the
     sheet alone; a closed "How this section is made" is a title with nothing under it on paper, and is left off. */
  @media print {
    /* A photograph that did not load prints nothing, nor its screen-only link: page 1 printed the green "did not load"
       box with "The photograph's own page" over it, under the name card (round eighty-six; review W's W14). */
    .hero.photo.failed { display: none !important; }
    .top.withhero:has(> .hero.photo.failed) { display: block; }
    .idcard .acts, nav.tabs, .thumbstrip, .notesline, .placeline, :global(.useg), .acc > summary .pm, .pmore { display: none !important; }
    /* At home's hours are the screen's choice; the sheet prints the row for the hours chosen (round eighty-seven, stage 2). */
    /* The table whole on the sheet, not cut at a scroll box's edge (W5, A16e); the phone's folded lines as a wide screen shows them. */
    /* The related strips wrap on paper rather than run off the sheet's edge. */
    .relstrip { grid-auto-flow: row; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); overflow: visible; }
    .restnames { display: inline !important; }
    .idcard .vern.meta { display: block !important; }
    details.why:not([open]), details.howmade:not([open]) { display: none; }
    .acc > summary { padding: 10px 14px 4px; }
    .acc .body { border-top: 0; }
  }
  @supports selector(::details-content) {
    @media print {
      details.acc::details-content, details.figures::details-content { content-visibility: visible; display: block; }
    }
  }
</style>
