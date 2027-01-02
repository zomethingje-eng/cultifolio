<script lang="ts">
  import SiteHead from '$lib/ui/SiteHead.svelte';
  import { onMount } from 'svelte';
  import { SPAN_WORDS } from '$climate/small-scale';
  import { CHELSA_ERROR, CHELSA_ERROR_URL, SEA_AIR } from '$climate/chelsa-error';
  import PageHead from '$lib/ui/PageHead.svelte';
  import { ALLOWED, NEVER } from '$lib/growers/report-lists';
  import { PHOTO_LONG_EDGE } from '$lib/growers/photo';
  import { GROWER_POSTS_PER_DAY, NEW_GROWERS_PER_ADDRESS, GROWER_HELPFUL_PER_DAY, GROWER_FLAGS_PER_DAY, GROWER_REPORTS_MAX, NEW_GROWER_WAITING, WAITING_MAX, FRONT_FROM } from '$lib/growers/limits';
  import { SETTINGS } from '$lib/growers/report-terms';
  import { KEW_DAY } from '$lib/browse/kew-day';
  import AboutNav from '../AboutNav.svelte';
  import { COUNTS_ON, liveCounts, countText, type Counts } from '$lib/ui/about-counts';
  import { revealHash, printOpens } from '$lib/ui/about-fold';
  import { SECOND_SINCE, dayInWords } from '$lib/ui/second-since';
  import DeskOpen from '$lib/ui/DeskOpen.svelte';
  import Coverage from '$lib/ui/Coverage.svelte';
  import { NOTES_FILE_SHA256, NOTES_FILE_RECORDS, NOTES_FILE_DAY, NOTES_DOWNLOADS } from '$lib/dossier/notes-left-out';
  // The counts of the reference the site serves now, read once the page runs; until then, and offline, those of a named day.
  let live = $state<Counts | null>(null);
  onMount(() => {
    void liveCounts().then((c) => (live = c));
    // A link to a rule inside a folded list (#regions, #set-aside) opens the lists around it; print opens every one, and
    // closes again those the reader had closed (round eighty-five: every list of rules is folded under its summary).
    const a = revealHash(), b = printOpens();
    return () => { a(); b(); };
  });
  const shown = $derived(live ?? COUNTS_ON);
  const held = $derived(live ? 'now holds' : `held, on ${COUNTS_ON.on},`);
</script>

<SiteHead title="How it is made" path="/about/how" description="Where every figure on a species page comes from, how the habitat climate and the map marker are worked out, and what the site asks, keeps and sends." />

<PageHead title="How it is made" kick="About" places={false} sub="Every figure on a species page has a source and a method; this page is the method. A number that cannot be derived is left out and said to be missing, never filled in." />

<!-- The about pages' one row of links (round eighty-seven): the owner's page, the method, the formats, the data, the changes. -->
<AboutNav at="how" />

<article class="prose">
  <section class="brief" aria-labelledby="brief-h">
    <h2 id="brief-h">In brief</h2>
    <ul>
      <li>Every figure on a species page names its source. Each page is built ahead of time from public data (GBIF, Kew's WCVP, RESOLVE Ecoregions 2017, Ultramafic soils of the Americas, EGDI 1:1M surface lithology of Europe, USGS State Geologic Map Compilation, SoilTemp, CHELSA, ETOPO, NASA POWER, Natural Earth, iNaturalist, Wikimedia Commons, Wikidata, Wikipedia, Kew's extinction risk predictions). The rest is from CITES Appendices, IUCN Red List of Threatened Species, ChromoDB, WFO Plant List, GRIN Taxonomy, OpenAlex and Biodiversity Heritage Library. Its lists also come from Taseski et al. 2019, Howard et al. 2019, Rosbakh et al. 2023, Flora e Funga do Brasil, GloNAF, e-Flora of South Africa and EIVE.</li>
      <li>Nothing about a species is written for its page by a person or by AI, apart from credited quotations and the rows of <a href="#published-guides">published guides</a> (<a href="#written">who wrote the templates</a>).</li>
      <li>A source that did not answer is said as "not checked", and one the build or this site did not ask as "not asked", each with why; never as "none".</li>
      <li>Your own plants are kept in this browser. They leave it only through sync, encrypted with a key only you hold, or a backup you download. A name you type or import may be looked up in the catalogue, as <a href="/about/privacy">the privacy section</a> says.</li>
      <li>No accounts, no analytics, no third-party scripts but <a href="/about/privacy#edge-check">Cloudflare's check</a>; the code is open.</li>
      <li id="language">In English, with botanical names throughout; figures in US units where your browser asks for American English, in metric units elsewhere, and in either if you choose it in <a href="/settings#units">Settings</a>.</li>
      <li>A page shows what its sources said on the day it was built; its record of its sources gives that day.</li>
      <li>Each section below opens with what a grower needs. The rules behind it are one tap away, under "The rules in full".</li>
    </ul>
    <p class="counts" id="counts">The reference {held} <b>{countText(shown.species)}</b> species pages in <b>{countText(shown.genera)}</b> genera, and <b>{countText(shown.withClimate)}</b> of those pages have a habitat climate.</p>
  </section>
  <!-- Round 260 (the UX hand-off's 94.4): the contents, out of the brief so it can stay beside the text from 1100 px up;
       under that each section ends with a link back to it. A row of links spaced by a gap, no "·" to strand (94.3). -->
  <nav class="toc linkrow" id="contents" aria-label="On this page">
    <a href="#sources">Sources</a>
    <a href="#list">Which species</a>
    <a href="#search">Search</a>
    <a href="#written">Who writes</a>
    <a href="#refusal">Refusals</a>
    <a href="#records">Records</a>
    <a href="#marker">Map marker</a>
    <a href="#climate">Climate</a>
    <a href="#extremes">Extremes</a>
    <a href="#year">Seasons</a>
    <a href="#floor">Cold floor</a>
    <a href="#archetypes">Plant groups</a>
    <a href="#notes">The figures at the top</a>
    <a href="#at-home">At home</a>
    <a href="#related">Similar climate</a>
    <a href="#corpus">How it is stored</a>
    <a href="#collection">Your collection</a>
    <a href="#browse-own">Browse, with your collection</a>
    <a href="/about/privacy">Privacy</a>
    <a href="#glossary">Glossary</a>
    <a href="#source">Source code</a>
  </nav>

  <!-- ─────────────────────────── Sources ─────────────────────────── -->
  <section aria-labelledby="sources">
  <h2 id="sources">What comes from where</h2>
  <p class="sum">Every figure on a species page comes from a public source, named where it appears, with its licence. The table says which source gives what. The rules below it say how each source's record is matched to the right plant.</p>
  <div class="tablewrap" role="region" aria-label="The sources" tabindex="-1">
  <table class="src">
    <thead><tr><th scope="col">Source</th><th scope="col">What it gives a page</th><th scope="col">Licence</th></tr></thead>
    <tbody>
      <tr><th scope="row">GBIF Backbone Taxonomy</th><td>The name's key, its older names (synonyms), family and order, and English names.</td><td><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></td></tr>
      <tr><th scope="row">GBIF occurrence records</th><td>Wild records for the map, the marker and the habitat climate; and records of cultivated plants, counted once to make the species list; and preserved type specimens, for <a href="#type-specimen">the type line</a>.</td><td>Per record: <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a>; CC BY-NC records are used but never published. Type specimens: <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a> and <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a> records only.</td></tr>
      <tr><th scope="row">World Checklist of Vascular Plants (WCVP), RBG Kew</th><td>The accepted name and author, the native range, Kew's one-line description, Kew's own words for the range, quoted, where the name was published, and a hybrid's parents.</td><td><a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a></td></tr>
      <tr><th scope="row">RESOLVE Ecoregions 2017</th><td>The ecoregions and biomes the page's wild records fall in, counted by place.</td><td><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></td></tr>
      <tr><th scope="row">Ultramafic soils of the Americas (Dryad)</th><td>Whether a page's records with exact coordinates lie on mapped ultramafic rock, inside the 96 regions of the Americas the map covers (<a href="/about/data#lists">the data page</a>).</td><td><a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a></td></tr>
      <tr><th scope="row">EGDI 1:1M surface lithology of Europe</th><td>The mapped rock under a page's places inside the map's cover in Europe; <a href="/about/data#lists">the data page</a> lists the regions it covers.</td><td><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></td></tr>
      <tr><th scope="row">USGS State Geologic Map Compilation</th><td>The mapped rock under a page's places in the lower 48 states of the United States.</td><td><a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a></td></tr>
      <tr><th scope="row">SoilTemp (Lembrechts et al. 2022)</th><td>The soil’s minimum temperature of the coldest month, 0 to 5 cm deep, at the habitat climate’s cells: a model fitted to soil loggers, not a measurement at those places.</td><td><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></td></tr>
      <tr><th scope="row">Taseski et al. 2019 (growth forms)</th><td>The growth form, where it is a climber, an epiphyte, a hemiepiphyte, a parasite, a mycoheterotroph or an aquatic, under Kew's life form.</td><td>No restrictions beyond citation of <a href="https://doi.org/10.1002/ecy.2614">the data paper</a></td></tr>
      <tr><th scope="row">Howard et al. 2019 (storage organs)</th><td>The storage organ of a monocot: bulb, corm, rhizome or tuber.</td><td><a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a></td></tr>
      <tr><th scope="row">Rosbakh et al. 2023 (seed dormancy)</th><td>The seed dormancy class, in the four classes of the data.</td><td><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></td></tr>
      <tr><th scope="row">Flora e Funga do Brasil</th><td>For a plant the list gives as native to Brazil, the substrate it grows on and its vegetation types there, in English by a fixed table (<a href="/about/data#lists">the data page</a>).</td><td><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></td></tr>
      <tr><th scope="row">e-Flora of South Africa (SANBI)</th><td>For a plant Kew gives as native to South Africa, where it grows, and when it flowers where fewer than ten flowering observations are counted: one published work's own words, with that work's citation (<a href="#eflora">the rule</a>).</td><td><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, and only texts whose own citation is marked so</td></tr>
      <tr><th scope="row">GloNAF 2.02 (Global Naturalized Alien Flora)</th><td>Where a plant is naturalised outside its native range, and where GloNAF reports it as invasive, by Kew's areas, or by continent where there are more than ten (<a href="/about/data#lists">the data page</a>).</td><td><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></td></tr>
      <tr><th scope="row">EIVE 1.0 (Ecological Indicator Values for Europe)</th><td>Indicator values for moisture, nitrogen, soil reaction, light and temperature, on a plant Kew gives as native in Europe: where it is found in Europe's vegetation, not what it needs.</td><td><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></td></tr>
      <tr><th scope="row">CHELSA V2.1</th><td>Monthly climate normals, 1981–2010, with cloud cover by month and a year's snow cover days and frost change frequency.</td><td><a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a></td></tr>
      <tr><th scope="row">ETOPO 2022 (NOAA)</th><td>Elevation, and which grid cells are land.</td><td>Public domain</td></tr>
      <tr><th scope="row">NASA POWER</th><td>Daily temperatures, for the extremes and the cold floor.</td><td>Public domain</td></tr>
      <tr><th scope="row">Natural Earth</th><td>Coastlines for the maps, the states and provinces the regions' shapes are made from, and the minor islands too small to draw.</td><td>Public domain</td></tr>
      <tr><th scope="row">iNaturalist</th><td>Photographs, the taxon a page links, the counts of plants observed in cultivation that the species list and "Popular genera" were made from, and the counts of plants not marked cultivated observed in flower, by month.</td><td>Per photograph: <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA</a></td></tr>
      <tr><th scope="row">Wikimedia Commons</th><td>Photographs where the others have too few.</td><td>Per file: <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>, public domain, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA</a></td></tr>
      <tr><th scope="row">Wikidata</th><td>Identifiers in other databases, linked under "Elsewhere", the Wikipedia article's title, the list of botanic gardens, and English names for a page with no GBIF key.</td><td><a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a></td></tr>
      <tr><th scope="row">Wikipedia</th><td>The quoted summary.</td><td><a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></td></tr>
      <tr><th scope="row">Kew's extinction risk predictions (Bachman et al. 2024)</th><td>A model's probability that the species is threatened, with its 95% interval and the model's confidence: a prediction, not an assessment.</td><td><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></td></tr>
      <tr><th scope="row">CITES Appendices</th><td>Whether the plant is listed in Appendix I, II or III, and by which listing, read from the Appendices themselves.</td><td>The Convention's text, transcribed by hand and linked; nothing of Species+ is used</td></tr>
      <tr><th scope="row">IUCN Red List of Threatened Species</th><td>The global category, the year of its assessment and the link to it (<a href="#red-list">below</a>).</td><td>Shown by IUCN's written permission of 14 December 2026</td></tr>
      <tr><th scope="row">ChromoDB (IAPT/IOPB chromosome data)</th><td>Chromosome counts as published, each with its reference.</td><td><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></td></tr>
      <tr><th scope="row">WFO Plant List</th><td>Whether World Flora Online accepts the page's name, holds it as a synonym, or does not hold it.</td><td><a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a></td></tr>
      <tr><th scope="row">GRIN Taxonomy</th><td>English common names the search reads where the reference did not hold them (<a href="#grin-names">below</a>), never shown as a page's name; and the uses GRIN records, in its own classes.</td><td><a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a> by GBIF's record of the dataset, with GRIN's permission of 15 January 2024</td></tr>
      <tr><th scope="row">OpenAlex</th><td>The works whose title names the species (<a href="#papers">Published papers</a>).</td><td><a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a></td></tr>
      <tr><th scope="row">Biodiversity Heritage Library</th><td>A link to the page where a name was published, where its resolver gives one page for exactly Kew's citation.</td><td>A link only: nothing of BHL's is copied</td></tr>
      <tr><th scope="row">National checklists, through GBIF</th><td>A country-level range, said as that, only for a name Kew's checklist has no entry for, or holds only under another author whose entry is not taken as this plant's, and only where its older names give no range of Kew's; not asked where they lead to more than one entry. No page shows one today.</td><td>Per checklist, as GBIF publishes it</td></tr>
    </tbody>
  </table>
  </div>
  <p>Each licence above links its text. <a href="#notice">The full list of sources</a> is the source code's NOTICE. The frost watch's forecasts come from MET Norway (CC BY 4.0) and, in the US, the National Weather Service (public domain); they are asked for your location when you use the watch, and are no part of the reference. A town typed for your location is found in OpenStreetMap's data (© OpenStreetMap contributors, ODbL), through Nominatim.</p>

  <h3 id="names">The name</h3>
  <p class="sum">A page is headed by the name Kew's World Checklist accepts for it, with Kew's author and Kew's family. GBIF's name for the same plant, where it differs, is listed under Names &amp; registers as GBIF's name, and a plant you recorded under it still finds the page. A name is matched to a source only where the match is certain.</p>
  <!-- Each fold is named by its section for a screen reader, which lists them by name: thirty-four folds all called "The rules in full" said one name over and over (round eighty-six; review W's W15). -->
  <details class="full in-full"><summary>The rules in full<span class="sr">: the name</span></summary>
  <ul class="rules">
    <li>A page whose id begins <code>k</code> is headed by Kew's accepted name for that entry, with Kew's author, whole. A name below species carries its rank word (subsp., var., f.), on every page.</li>
    <li>GBIF's name for the page's key, where it is other words, is one of the page's older names, so its old address moves to the page, as any older name's does, and the search finds it.</li>
    <li>The family shown is Kew's, from the same entry.</li>
    <li>Kew is the authority for names everywhere. A name of a page's record that Kew's file places only in another plant is taken off the page's older names, its search names and its addresses.</li>
    <li>That test reads the names as the record writes them. A name of GBIF's below the species keeps its rank word, whatever the word ("proles", "subvar.", "nothosubsp."), so it is never cut to its first two words and so to another species' name: GBIF's "Paeonia corallina proles ovatifolia" is not taken for Paeonia corallina, which Kew files under Paeonia mascula.</li>
    <li>A page reached by another name says whose verdict joins the two names. GBIF's backbone accepts Agave amica, and Kew's World Checklist holds it as a synonym of Polianthes tuberosa, which heads the page: the page says so, never that GBIF accepts the heading.</li>
    <li>A plant you recorded under the old heading keeps its name and its GBIF key. The reference files the page's figures under the old heading too, for a plant of the page's own GBIF key only. The plant's page then shows that page, says the plant is filed under GBIF's name for its key, and offers to file it under the page's name.</li>
    <li>The old name leads to the page too, as one of its older names, except where Kew's file holds that name for another plant.</li>
    <li id="includes-parts">A subspecies, variety or form Kew's World Checklist accepts within the species is a part of it, not another name. The page says "Includes" and names it, with the others Kew accepts there, and never lists it under "Also called". A name Kew does not accept stays a synonym. GBIF's Backbone also holds, for many species, the species' own name repeated at a lower rank ("var. arboreum" of Aeonium arboreum). Where Kew does not accept it, Names and registers says both.</li>
    <li>A plant filed under a name that has no page of its own offers "Is it an older name?". Pressed, it looks among the older names. Where the name is an older name of a page, the plant's page says so, links that page, and offers to file it there, the old name kept as received.</li>
    <li id="name-change">Where Kew has changed a name you grow, the plant's page says so in one line, "Kew now accepts <i>the old name</i> as <i>the new one</i> (Kew's file of {KEW_DAY})", with two answers, "Use the accepted name" and "Keep the name on my label". Nothing happens until one is pressed. Today lists such plants once, until each is answered or the list is marked seen.</li>
    <li>Only by rule: the plant's key leads to a page Kew heads with another name, or its name is one the reference files as an exact synonym of a page. A near match is not announced, and a name is never changed for you; one with no page of its own is still found by "Is it an older name?", when you press it.</li>
    <li>Where a page holds a variety, subspecies or form of the name as an older name, and no page holds the name itself, that is said.</li>
    <li>The add form says a name is an older name of a page only when no page is headed by it and that page holds it as an older name, or the name's own page was merged into it. The same spelling by another author names another plant, so it is never called an older name.</li>
    <li>A name GBIF's name service gives the very key a page reads GBIF's records under is GBIF's name for that page, and the add form, the search, an imported plant's row and the plant's page all say so ("GBIF's name for Hoodia alstonii"), not that it is an older name.</li>
    <li>The add form and an import record with the plant which of the two they found the name to be. The plant's page asks the reference again when it opens, and says what the record holds only where the reference is not reached. With neither, it says only that the reference files the name under that page.</li>
    <li>When the field is left, or Return is pressed in it, the form first finishes asking whether the reference holds the name. Only when it does not, or holds it as an older name or GBIF's name of a page, does the button read "Add as typed", and then one press files the plant as typed.</li>
    <li>A name you keep as typed after the add form or an import named its page carries that page. The plant's page shows that species at once, found by its hash group.</li>
    <li>A page without a Kew entry of its own, a <code>g</code> page, is headed by GBIF's name. There were {countText(COUNTS_ON.gPages)} such pages on {COUNTS_ON.on}.</li>
    <li>A species is headed by its species entry. A subspecies or variety never lists its own species' accepted name as an older name, and an autonym, such as Stapelia hirsuta var. hirsuta, has no author of its own.</li>
    <li>The name is cited as Kew's World Checklist cites the entry whose number the page links. GBIF cites Ixora coccinea "Comm. ex Lam."; the page links and cites Kew's Ixora coccinea L., and says so under the name.</li>
    <li>Where GBIF's key is a usage with no synonyms and GBIF holds the name by Kew's author under another key, that usage's synonyms and common names are read too. GBIF's "Rubus parviflorus Kük." is not the thimbleberry, Rubus parviflorus Nutt.; the page says so under the name.</li>
    <li>A name the backbone holds as a synonym is followed to the species it accepts, and an accepted subspecies or variety one step further, to its species. The page says which name was asked for.</li>
    <li>A name other species of the reference hold too is said as that, never as a name the backbone accepts as this species.</li>
    <li>An older name of a species that is another species' accepted name here is shown with its author, as an older name of this species and not that species ("Annona muricata Vell." on Annona montana).</li>
    <li id="wfo">Under Names and registers, one line says how the WFO Plant List (World Flora Online's release of June 2026, CC0) reads the page's name: accepted, a synonym of another name it names, held but not yet placed, or not held. WFO's row is found by the name's IPNI identifier. Where WFO holds the same name and authors under another identifier, or none, that row is taken and the line gives both identifiers. Of several rows, the one carrying Kew's own number for the name, or spelt as the page with its authors, is taken. A name WFO holds only under other authors is not decided, and the line says so. The line is WFO's reading, beside Kew's, and changes nothing on the page.</li>
  </ul>
  </details>

  <h3 id="common">English names</h3>
  <p class="sum">The English name shown is one GBIF's sources give, picked by a fixed rule; a short list kept by hand, each entry with its reason and day, only sets a name back (<a href="/about/corrections#hand-list">the hand list</a>). Every name GBIF's sources mark as English is searched, whether shown or not; so are the English common names GRIN Taxonomy gives the species, which are never shown as its name. A name with no language marked is not shown on a page; only NCBI's are searched, so "peyote" finds Lophophora williamsii.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: English names</span></summary>
  <ul class="rules">
    <li>The common name is one GBIF's sources mark as English. A row with no language marked is on a page only as the heading, where English Wikipedia's article bears its name (<a href="#names-heading">below</a>). A page with no GBIF key takes Wikidata's (<a href="#no-gbif-key">below</a>). A page with none takes those GBIF holds under its Kew name or one Kew gives as the same type, and says which.</li>
    <li id="names-slurs">A name that holds one of a short list of slur words is left out before these rules pick the name a page leads with, from every source and in every language, so it is neither shown nor searched (<a href="/about/data#names-rule">the data page</a>).</li>
    <li>The rows NCBI's taxonomy gives with no language marked are searched. Of 121 on 788 pages read, 114 were English ("dragon fruit") and 7 were not. Other sources' are not read.</li>
    <li>A source that lists several names in one entry, separated by commas ("Sago palm, King sago, Sago cycad"), gives each as a name of its own. A comma inside brackets does not part names: "Prickly pear (Indian fig, Barbary fig)" is one.</li>
    <li>Spellings of one name count as one name: case, hyphens, spaces, apostrophes, accents, a full stop at the end, and a compound written open or closed.</li>
    <li>Names are put in order by a fixed rule: the name more of GBIF's sources give first, then a name GBIF marks preferred (a flag one dataset sets, so it only breaks a tie), then the order in which GBIF's list gives the names, which is not always the alphabet.</li>
    <li>A single word that names no species comes after every longer name, and is shown only when no source gives a fuller name. For Aloe vera it gives "Barbados aloe"; the rule for <a href="#names-heading">the heading</a> then puts "Aloe" first.</li>
    <li>A generic noun or a one-word name for a whole genus or family is never shown, as the heading or among the names, though it is still searched; a species no source gives a fuller name has no English name shown. The list: bulb, buttercup, cactus, cherry, cycad, daisy, fern, flameflower, flower, grass, herb, lily, orchid, palm, pipevine, plant, poppy, primrose, shrub, snowdrop, succulent, sumac, sumach, tree, vine and weed, each with an "s" too.</li>
    <li>A one-word name two or more species of one genus hold heads only the one whose sources give it most often, and none of them where two give it equally often. The others do not show it, and it stays searchable: Ficus carica keeps "Fig".</li>
    <li>A single word a source gives only inside a list ("Coral" from "Aloe, Coral") is set back the same way.</li>
    <li>A list of names separated by semicolons goes after every other name.</li>
    <li>Another genus of the reference named alone ("Osteospermum" for Dimorphotheca jucunda), or as the last word of a longer name ("String-of-Beads Senecio" for a Curio), goes after every other name.</li>
    <li>That rule spares a genus English uses as a noun of its own: acacia, agave, aloe, amaryllis, anemone, aralia, cereus, crocus, geranium, haworthia, iris, lotus, mimosa, petunia, verbena and yucca. "Lace aloe" and "Autumn crocus" stay.</li>
    <li>The species' own older name ("Senecio rowleyanus" for Curio rowleyanus) goes last too.</li>
    <li>Capitals are not read in these rules. A genus word that is not the last ("Arum lily") is not read, and the species' own genus only when it is the whole name.</li>
    <li>Of one name's spellings, one without a full stop at the end is shown first. Then a name ending in plant, tree, lily, daisy, palm, fern, cactus or orchid is shown open or hyphenated where some source writes it so ("Zebra-plant", not "Zebraplant").</li>
    <li>Then the spelling more sources give, so "Milkweed" and "Nannyberry" stay whole. Then, given by as many, a botanical source's before one only the World Register of Marine Species gives ("Showy tarweed", not "Showy tar weed").</li>
    <li>Then the spelling the species' botanical sources use more often across all its names ("Selfheal", as they write "Common selfheal"). Then one written open or hyphenated before one written closed ("Swamp-mahogany"), and last GBIF's first.</li>
    <li>A name's other spellings are not shown, but the search reads them: "blue mink" finds Ageratum houstonianum, shown as "Bluemink".</li>
    <li>Capitals are read word by word across every spelling. A capital some source gave on purpose is kept ("herb Robert", "star-of-Bethlehem"); one no source meant is taken off where some source writes the word in lower case. So "Butterfly milkweed" is shown over "Butterfly Milkweed".</li>
    <li>The first letter is shown as a capital. No letter is added or taken away.</li>
    <li>Letters of another script left at the end of an English name ("Hairy phlox ا") are taken off, and a name that still holds a letter of another script is not shown.</li>
    <li>GBIF's preferred flag and the count of sources exist only for species whose English names GBIF was asked for again, name by name. For the rest, each source a listed spelling names counts once, and a spelling that names none counts as one.</li>
    <li>A common name that is a scientific name the reference or Kew's World Checklist holds ("Babiana odorata" for Babiana villosula) is not shown, and the record says so.</li>
    <li>Nor is the species' own scientific name, or one of its older names, or one of them spelt one letter otherwise, written as an English one ("Calathea musaica" for Goeppertia kegeljanii). The page is found by those names as older names.</li>
    <li id="grin-names">The search also reads the English common names GRIN Taxonomy gives a species, where the reference did not already hold the name. Such a name is entered as GRIN writes it ("crape-myrtle"), after the names the page held, and it counts as held already whatever its capitals, hyphens, spaces, apostrophes or accents. It is never shown as the page's name, and the species page does not list it.</li>
    <li>GRIN's names are matched to pages by the plant's name: GRIN's accepted species only, by the exact name, the name with Kew's author or a homotypic synonym, and a name that fits two species is not taken. The plant's own scientific name written as a common one is left out. Some of GRIN's names are kept out of the search; <a href="/about/data#grin-names">the data page</a> says how many, by what rule, and the day GRIN's file was read.</li>
    <li id="names-heading">The heading: where the page's English Wikipedia article is titled with a name one of GBIF's sources gives the plant, in any language or none, that name heads the page (Peyote, which NCBI gives with no language marked, heads Lophophora williamsii); else a name a source marks preferred, in any language, that the article's opening paragraph uses as a word. An article title that is a genus, an older name, a generic noun, a name kept from heading, or holds brackets, digits or punctuation, is not read so. Otherwise the order above decides.</li>
    <li id="names-debris">A name that is a database's leftover ("species code …", or holding a bracket, brace or slash) is not shown. Two names one letter apart, each of five letters or more and not a plural of the other, are one name: the sources of both count once, and the spelling more sources give is shown, on a tie the longer, never one on the hand list.</li>
    <li id="names-hand">A name on the hand list (a slur, or a slip the rules let through) never heads a page and is not among the first three names shown. It stays in the full list and in the search. The list, each entry's reason and its day are on <a href="/about/corrections#hand-list">Corrections</a>.</li>
    <li>The species page and the catalogue use the same rule. The page shows the first four names under the name, separated by semicolons.</li>
  </ul>
  </details>

  <h3 id="range">The native range</h3>
  <p class="sum">The native range is Kew's, from its World Checklist, in Kew's own regions. Wild records are tested against it, so a garden escape abroad does not set the climate. Where Kew's entry is not certainly the page's plant, no range is taken.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: the native range</span></summary>
  <ul class="rules">
    <li>The range is read from Kew's files of the day the page states: the "Extracted" day of Kew's README, 4 June 2026 for this reference. The record of the page's sources says "as of" that day, not the day the page was built.</li>
    <li><span id="regions">A range is in Kew's units, the level-3 regions of the World Geographical Scheme for Recording Plant Distributions (TDWG), under the names Kew's checklist gives them, some of them areas, not countries (NW. Balkan Pen., Lebanon-Syria). A species page names them as Kew does and says so beside the range. Fifteen had other names here before (Yugoslavia, Zaïre): typed in the search they still find the region, and their old addresses lead to it.</span></li>
    <li id="native-counts">A region's page says how many species Kew lists as native there, beside how many this reference has. Kew's number is its accepted species, in version 16 of its file, by the entries not marked introduced, extinct there or doubtful. A wider region counts a species once.</li>
    <li>The box on the Regions page reads the start of a name, in your browser. Go sends the word to the site only where no name begins so, or without scripts. The site then shows the names a typing error away, and you choose. Two regions of one name, as Georgia is, are both shown.</li>
    <li>Regions where Kew records the plant as extinct, or as doubtfully present, are shown labelled so, and records are never tested against them.</li>
    <li>Where Kew gives only a broad region, the region is named and records are not tested against it.</li>
    <li>A page of the species list reads the range of its own Kew entry wherever GBIF's name leads to another entry or to none (GBIF's Chamaenerion angustifolium is Kew's Epilobium angustifolium), and says whose range it is.</li>
    <li>Where Kew has no entry, or holds the name only under another author and that entry is not taken as this plant's, the plant's older names are tried in Kew's files. Where they lead to one species that Kew gives a range, that range is taken. Where they lead to more than one entry, no range is taken and no national checklist is asked. Where they lead to none with a range, or could not be read, the range is the countries that national checklists report through GBIF, said as that. Those checklists state presence, not native status, so no record is tested against them.</li>
    <li>Kew's own one-line description of a species, its life form and climate class, is quoted and credited to WCVP, RBG Kew. Nothing is derived from it.</li>
    <li id="cultigen">A plant Kew lists only as a cultigen, its area given as "as a cultigen from Peru" (the tomato) or "as a cultigen from Greece" (saffron), has no wild range: its region is the one the crop comes from. The page names that region "(as a cultigen)" wherever it names it, quotes Kew's words, and reads no habitat climate from the plant's records, which are of gardens and fields.</li>
    <li id="seagrass">A seagrass grows under the sea, so it has no habitat climate, zone, elevation or rock.</li>
    <li id="artificial-hybrid">A plant Kew calls an artificial hybrid in its area text ("as a naturalised artificial hybrid", the garden strawberry) is read the same way: made in cultivation, with no wild habitat, so no habitat climate. The page names its regions "(as an artificial hybrid)". The test is Kew's words, never the × alone.</li>
    <li id="hybrid-planted">On any other hybrid's page with a habitat climate, the page says that some records inside Kew's range may be of planted plants, and that the figures are read from every record there.</li>
    <li id="ecoregions">The ecoregions a page's wild records fall in are read from RESOLVE Ecoregions 2017 (Dinerstein et al., BioScience, 2017; CC BY 4.0), a map of 846 ecoregions in 14 biomes, laid on the climate's own grid. The unit is the place: a cell of the grid that holds a wild record, counted once, the same cells the habitat climate reads, so the counts add up to its own. A cell whose centre falls in the sea or a lake beside a coast takes the ecoregion covering the largest part of it, and is outside every one only where none touches it. An ecoregion is named only where it holds at least a tenth of the page's places and at least two of them: three are named, and "and N more" opens the rest. A page that names none says how many it is spread across. The names and biomes are the map's own. Where its leading biome is the Mediterranean one, the year's rain is under 120&nbsp;mm and the page's own Köppen class is a desert's (BW), the page says that the map and the climate disagree: the map draws the fog desert of northern Chile and the west of Baja California with the scrub beside them. The line says where the records are, never that the plant prefers or needs a place. A page whose records were not read against the map says nothing of ecoregions: no line, no row, never "none".</li>
    <li>Kew's own names for each page's plant (its accepted entry, the names Kew files under it, and older names Kew accepts as species of their own) are read from Kew's files. The page lists the last apart from its other older names.</li>
  </ul>
  </details>
  <details class="more"><summary>How a name is matched to Kew's entry</summary>
  <ul class="rules">
    <li>An entry of Kew's is the page's own when its author is the backbone's, read in turn: the whole citation, the basionym's author in its brackets included.</li>
    <li>Then the author who published the name, read loosely ("Hook.f." is "Hook.fil."), with or without initials ("W.Heering" is "Heering"), and with letters such as "ı" read as "i".</li>
    <li>Then, where both cite one, the basionym's author: "(Engelm.) Lem." and "(Engelm.) Britton &amp; Rose" are one name, with or without an author before "ex" inside the brackets ("(Backeb. ex Spine)" and "(Backeb.)"); an author before "ex" alone never counts.</li>
    <li>Where Kew cites the author otherwise, it is the one entry Kew accepts under the name. Where Kew lists the name twice by one author, once accepted and once under another species, the accepted entry is the one (Datura metel L.).</li>
    <li>Kew's rows are read by the family of the entry Kew files each under. GBIF's Ixora coccinea "Comm. ex Lam." is a name Kew files under Embothrium coccineum, a Proteaceae; Kew's Ixora coccinea L. is the plant.</li>
    <li>A row Kew files under a subspecies or variety of the name itself gives way to the species Kew accepts by the name (Fragaria virginiana Duchesne, filed under F. virginiana subsp. virginiana, takes the range of Miller's species).</li>
    <li>An entry of the name by another author that Kew does not accept is another name, and the page says so. Kew's unplaced Ceropegia macrocarpa J.N.Haage &amp; E.Schmidt is not Ceropegia macrocarpa (Sprenger) Bruyns.</li>
    <li>Where the species' own row is one Kew holds as a synonym of another entry, the range is that entry's, and the page says so beside the map, with a link where that entry has a page here ("Kew holds Ceropegia mixta (Masson) Bruyns as a synonym of Orbea variegata (L.) Haw.; the range is Orbea variegata's").</li>
    <li>An epithet Kew spells in another gender is read so, by the same author: GBIF's Cyphostemma congoensis is Kew's Cyphostemma congoense.</li>
    <li>So is an epithet of six letters or more that Kew spells otherwise by at most two letters, under five conditions. Kew holds no row of the page's spelling; the authors are the same; only one such spelling is in the genus; its rows lead to one entry; and the reference has no page of it.</li>
    <li>So GBIF's Reicheocactus famatimensis is Kew's famatinensis, and its Aeonium tabulaeforme Kew's tabuliforme. Bisnaga hamatacantha (Muehlenpf.) is not Kew's Bisnaga haematacantha (Monv. ex Salm-Dyck).</li>
    <li>Where the range is Kew's entry of the name by another author than the page cites, the page says so beside the map. A name Kew holds as unplaced, or under an artificial hybrid, is said as that.</li>
    <li>Two entries that are the name by these rules leave it unresolved, and no range is attached.</li>
    <li>A name Kew holds no entry for is looked up under the species' older names. A name Kew holds with no native range is Kew's answer, and is not looked up further.</li>
    <li>An older name counts only where its author is the author of Kew's entry for it. A synonym GBIF marks pro parte is not used.</li>
    <li>A range found so is taken only when the older names lead to exactly one accepted Kew entry, at species rank. The page names that entry and the older name that reached it ("Kew's entry Erythrina afra Thunb., reached by Chirocalyx pubescens Walp.").</li>
    <li>Older names that lead to more than one entry are said as not taken, and so is one older name Kew holds twice by one author under two entries.</li>
    <li>So is a page whose own basionym, the older name of its epithet by the author its name brackets, is a record Kew holds apart from the entry the older names reach. The plant is then two of Kew's records, and no range is taken from either (Monsonia lheritieri).</li>
    <li>GBIF's synonyms are read to the end of the list. A list cut short, refused or failed is no answer for these older names, and the page says they were not asked.</li>
  </ul>
  </details>

  <h3 id="hybrids">Hybrids</h3>
  <p class="sum">A named hybrid such as Mentha × piperita is a page like any species, written with the sign as Kew writes it. It has a habitat climate when its wild records allow one. A cross you record with no page of its own has no habitat.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: hybrids</span></summary>
  <ul class="rules">
    <li>A hybrid's heading, title, tile and name in the search take Kew's name for its entry, with the sign, from <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/src/lib/core/hybrids.json">the list of hybrids</a>, made from the species list and Kew's file (1,016 hybrids, from Kew's file of 2026-06-04).</li>
    <li>The page says the parents Kew's file states for the hybrid's entry (its hybrid formula), and links each to its page here where Kew's ids lead to one.</li>
    <li>A parent is read by Kew's exact words, the genus written out only where Kew writes the hybrid's own genus by its initial ("A. glutinosa" under Alnus). Its words must name a row of Kew's file, and its page is the entry Kew accepts for that row.</li>
    <li>Where the words name other authors' names as well as the one Kew accepts, the accepted one is the parent, and the page says how many others there are. Words that name no row, or rows of more than one plant, are listed with why and linked nowhere.</li>
    <li>Each parent's habitat figures are shown beside the other's, each with its source, read from that parent's own page when the page is served: the coldest month's mean low, the warmest month's mean high and the year's rain (CHELSA), and the record low (NASA POWER). They are never combined into one climate for the hybrid.</li>
    <li>Names are compared without the sign, so GBIF's Lantana strigocamara is Kew's Lantana × strigocamara.</li>
    <li>Its address is the name without the sign. An address written with an "x" for it (<code>mentha-x-piperita</code>) moves there.</li>
    <li>A hybrid's POWO and IPNI links are its Kew entry's numbers wherever its record lacks either, and the page says so. Kew's copy at GBIF writes a hybrid's row with the sign, so the name without it never found that row.</li>
    <li>A cross you record from two parents, with no page of its own, has no habitat of its own, and its plant page says so. Where its parents have pages, it links them.</li>
  </ul>
  </details>

  <h3 id="keys">GBIF keys, and pages that are one plant</h3>
  <p class="sum">GBIF sometimes files one plant's records under two names. A page reads the other name's records too, but only where Kew holds that name as the same plant. Two pages that are one plant are merged into one.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: GBIF keys, and pages that are one plant</span></summary>
  <ul class="rules">
    <li>Records come from GBIF under the page's own key, as GBIF held them on the day it made the download, which the page states.</li>
    <li>Where GBIF files the same plant under another key too, that key's records and photographs are read as well: from GBIF's download where it holds them, and from GBIF's search otherwise, sampled as the page's own (<a href="#sample">below</a>). The page names each key and how its records were read.</li>
    <li>A key is read only when Kew's file holds its name and author as the page's own name or a name of the same type: the same name by the same author, a spelling variant, a synonym Kew marks homotypic, or an autonym of one. The same name by the same author with its epithet's Latin ending in another gender is the same name (GBIF's Rhus copallina for Kew's Rhus copallinum).</li>
    <li>It must not be a key GBIF already files under the page's key, another page's key, a key GBIF files under another page, or a pro parte synonym.</li>
    <li>Except a species GBIF holds as a synonym of another page's species, or a variety or subspecies GBIF files under one, where Kew's file holds it, same type, under a species of its own that has a page here and no GBIF key. That page reads it, with the keys GBIF files under it, and the other page leaves those records and their photographs out and says so. Echinopsis pachanoi, San Pedro, reads GBIF's Trichocereus macrogonus var. pachanoi, and Echinopsis macrogona no longer counts it; Eucalyptus tasmaniensis reads GBIF's subspecies of Eucalyptus delegatensis; Oxalis smalliana reads GBIF's Oxalis smalliana R.Knuth, which GBIF holds as a synonym of Oxalis oregana. The keys are in <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/extra-keys-infra.txt">the list of keys read from another page's species</a>.</li>
    <li>A heterotypic synonym's key is not read, unless the page it names was merged into this one.</li>
    <li id="keys-hand">One page reads a key matched by hand, the owner's decision: the common dandelion, Kew's Taraxacum sect. Taraxacum, reads GBIF's Taraxacum officinale. Its page says the match is by hand, and leaves out the names GBIF files under the key that Kew holds as another plant. The entry, its reason and its day are on <a href="/about/corrections#hand-keys">Corrections</a>.</li>
    <li id="left-out">Within a key that is read, a record GBIF identifies as a name Kew holds as another plant, or as another type, is left out, and so is one GBIF names no taxon for under such a key. Under the key of a page merged into this one, only another plant's names and pro parte synonyms are left out: the merge says the merged name is this plant, so what GBIF files under it as this plant is read whatever its type. The page names, key by key, the keys whose records it leaves out and how many records that took out.</li>
    <li>A page that loses a key at a rebuild loses the records it read under that key too: a build carries the records of the build before only to a page whose GBIF key is the one they were read under.</li>
    <li>Pages that are one plant are one page under the name Kew accepts. These are two pages whose names Kew holds as synonyms of one type (Coryphantha macromeris and Pelecyphora macromeris).</li>
    <li id="merged">They are also pages merged by the reference's own decision, eleven names in <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/merged-pages.txt">the list of merged pages</a>. Coryphantha macromeris is merged into Pelecyphora macromeris, Rebutia fidana into Weingartia fidana, Weingartia pulchra into Weingartia canigueralii, and Drosera parvula into Drosera paleacea.</li>
    <li>Ceropegia melanops is merged into Ceropegia nigra, Copiapoa boliviana into Copiapoa calderana, Echeveria sessiliflora into Echeveria pinetorum, and Echeveria peacockii into Echeveria desmetiana.</li>
    <li>Ceropegia nubica and Ceropegia cereiformis are merged into Echidnopsis cereiformis, and Bisnaga hamatacantha into Ferocactus hamatacanthus, one type (Echinocactus hamatacanthus Muehlenpf.), whose name Kew's file does not hold.</li>
    <li>Kew's file files the name Echeveria peacockii itself under Dudleya pulverulenta, whose page shows it among Kew's names.</li>
    <li>A merged page's key is read whatever its type, and its names are listed on the page. Its own name is an older name of the page in the search, which lists the page first for it.</li>
    <li>Its old address and a plant recorded under it lead to the page. A plant recorded under the old name or any key the page reads is listed among yours there, with your notes and following kept under the old name.</li>
  </ul>
  </details>

  <h3 id="no-gbif-key">Species with no GBIF key</h3>
  <p class="sum">Some species Kew accepts are not one accepted species in GBIF's backbone. Their pages take their names and range from Kew, and their records only from GBIF keys Kew's file names as this plant. Where there are none, the page says its records were not asked, and why.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: species with no GBIF key</span></summary>
  <ul class="rules">
    <li>A species Kew accepts is on the list by its own records, its collector genus or its page already here, whatever GBIF holds.</li>
    <li>Where GBIF's backbone holds no one accepted species of its name that is this plant, the page is never matched to GBIF by its name. GBIF may hold the name only as another species' synonym, not at all, only as several doubtful names, or only under a genus it files in another order than Kew's family while its accepted genus of that name is in that order (Xanthoceras sorbifolium, whose one accepted usage GBIF files in the grasses).</li>
    <li>Its id is Kew's, and its name, author, family, older names and range come from Kew's file.</li>
    <li>Its Wikidata item is the one that carries Kew's IPNI or POWO identifier for the name, taken only when exactly one taxon item does. Any GBIF key the item carries is not read.</li>
    <li>Its Wikipedia article is that item's, proved as any page's is. Its iNaturalist taxon is the item's or the one iNaturalist's name search gives, taken only when the taxon's name is the species' own or one of Kew's names for it and no other species here holds it.</li>
    <li>Its English names are that item's taxon common names (P1843) in English: the language <code>en</code> and every regional English (<code>en-gb</code>, <code>en-us</code> and the others), and no other language.</li>
    <li>A statement Wikidata ranks deprecated is refused. So is a name with a letter outside the Latin script, a scientific name written as an English one, a genus named alone (the genus of one of Kew's names for the species too), and a scientific name the reference holds as another species. So is a name with an accented capital inside a word (text mis-encoded), and a name that gives a genus twice. The record lists each name refused, with why.</li>
    <li>The others are ordered by the rule above. A name's sources are Wikidata itself and each reference of its statement that names a source outside Wikimedia, each counted once; a reference that only says the name was imported from Wikipedia or Wikispecies counts nothing.</li>
    <li>So the name more references give is first; then one Wikidata ranks preferred, which only breaks a tie; then the alphabet.</li>
    <li>The page says its English names are Wikidata's, spelt as Wikidata spells them, with the item and the day it was read. A slip in Wikidata's spelling ("Sierrra shootingstar") is kept, since correcting it would be a guess.</li>
    <li>Where Wikidata did not answer, or no one item was taken, the names are "not checked", with why. They are none only where Wikidata answered and holds none, or no item carries Kew's identifiers.</li>
    <li>They are read when the page is built, and again by a later fill of Wikidata's names. Since 8 December 2026 a page with a GBIF key whose GBIF names give it no English name takes its Wikidata item's English names by the same rule, read each day; once GBIF gives it one, they are taken away.</li>
    <li>Its GBIF records are read only under GBIF's keys for the names Kew's file holds as this plant (its own name and author, a spelling, the same name spelt in another gender, a homotypic name, or an autonym of one), never a name matched. They are listed in <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/extra-keys-kew.txt">the list of keys from Kew</a>.</li>
    <li>Those records make the page's map, marker, habitat climate and record counts as any page's do. The page keeps no GBIF key of its own, and shows the photographs of those records as other pages do.</li>
    <li>A page Kew's synonymy gives no such key has its GBIF records not asked. It has no points on the map, no marker, no habitat climate and no species of nearest climate, and each says "not asked", with why, never "none".</li>
    <li>The why is the page's own, read by the same rule from what GBIF's backbone holds of Kew's names for it (<a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/extra-keys-kew-none.txt">the list of pages with no key</a>). GBIF files those names under another page here, which the page names and links; or the backbone holds none of them; or only as another type's names, as names partly another taxon's, or under another author than Kew's.</li>
    <li>Where Kew accepts that other page's species apart from this one, the page says GBIF lumps what Kew splits. A record is shown on one page only.</li>
    <li>A plant of it is found by its name. A GBIF key a plant records for it is compared with the keys the page reads GBIF's records under, and the plant's page says whether it is one of them.</li>
  </ul>
  </details>

  <h3 id="climate-data">Climate and elevation</h3>
  <p class="sum">The monthly climate is CHELSA's, the elevation ETOPO's and the daily extremes NASA POWER's, read on one grid of 0.05° squares. The maps' coasts and regions are Natural Earth's.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: climate and elevation</span></summary>
  <ul class="rules">
    <li>Monthly climate normals come from <b>CHELSA V2.1</b> (1981–2010, 30 arc-seconds), packed to a 0.05° grid: day and night temperature, rainfall, solar radiation, relative humidity, vapour-pressure deficit and wind.</li>
    <li>Elevation comes from <b>ETOPO 2022</b> on the same grid.</li>
    <li>Daily temperature extremes come from <b>NASA POWER</b>, from 1981 on. Each page states how many years its series covers.</li>
    <li>The coastlines of the maps on a species page are <b>Natural Earth</b>'s (public domain), drawn from files this site serves itself.</li>
    <li>Both maps draw each native region by its simplified shape, the range test's own, from files this site serves and browsers keep, as they keep the coastline. A region with no shape is drawn as its box. Where one region's shape holds the whole close-up, the map says the frame is inside it.</li>
  </ul>
  </details>

  <h3 id="photos">Photographs</h3>
  <p class="sum">Photographs come from GBIF's records, iNaturalist and Wikimedia Commons, and for some pages with none from an open-access paper, each with its credit and licence. A photograph of the plant in cultivation leads where iNaturalist has one; cultivated ones are marked so. A file that may be another plant, a map, a drawing or a pressed specimen is not shown.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: photographs</span></summary>
  <ul class="rules">
    <li>Photographs come first from the media that <b>GBIF</b>'s occurrence download carries, drawn from records under an open licence first. Research-grade iNaturalist observations and other observation datasets reach GBIF this way.</li>
    <li>Where the records came as GBIF's SQL download, which carries no media, a download of the same records that carry images is read, and for a species that download did not ask for, GBIF is asked instead, human observations only, as the download is read.</li>
    <li>The other GBIF keys' photographs come after the page's own key's.</li>
    <li id="field-photos">A page still without a photograph is given the Smithsonian's, where there is one: photographs of living plants by its botanists, which GBIF holds beside its herbarium's sheets. One is taken only where it is marked CC0, names who took it, and its record calls it a photograph of the plant by a name of the page's own. Pictures of leaves under a microscope, loose seeds and cut stems are left out.</li>
    <li>Then <b>iNaturalist</b>'s wild set, from its open data, the export it publishes each month on AWS. These are research-grade observations of the taxon or one below it, with a CC0, CC BY or CC BY-SA photograph.</li>
    <li>Of a taxon with more than 24 such observations, the 24 iNaturalist puts first by votes, asked of iNaturalist directly when the daily fill reaches the page, since the export holds no votes; until then, the 24 whose photographs iNaturalist received last.</li>
    <li>A set iNaturalist's API gave before the build read its open data is read again by this rule when the daily fill reaches the page, and until then is the 24 iNaturalist put first by votes the day it was asked, each with the locality iNaturalist names and its page by the observation's number.</li>
    <li>A photograph's page is its observation's, by the observation's uuid.</li>
    <li>A taxon newer than the export is asked of iNaturalist directly, for species the download gave few of.</li>
    <li>Then iNaturalist's cultivated set: observations marked captive or cultivated, which iNaturalist never makes research grade. Each is taken only when its identifications agree: two or more current ones, the community taxon the observation's own, and none disagreeing.</li>
    <li>Cultivated photographs are marked "cultivated" on the page and "in cultivation" in their credits.</li>
    <li id="photos-again">Once a month, every page that shows no photograph is looked for again on iNaturalist, by the same rules: a photograph may have been added there, confirmed or given an open licence since the page was last read.</li>
    <li id="photos-unmarked">A photograph iNaturalist does not mark captive or cultivated is said to be "not marked cultivated (iNaturalist)", never "wild": a street tree or a garden escape far outside the plant's range carries the same mark. Whether each was taken inside the native range is not tested, since where each was taken is not kept.</li>
    <li id="photos-hand">A photograph on the hand list is not shown, or leads its page, as the list says; the list, each entry's reason and its day are on <a href="/about/corrections#hand-list">Corrections</a>.</li>
    <li>An observation of a taxon below the species that Kew's file places under another species is left out.</li>
    <li>Then, for a species the download does not hold and iNaturalist gave fewer than six, GBIF's records under an open licence (CC0 or CC BY). Last, <b>Wikimedia Commons</b>, whose files do not count towards the six.</li>
    <li id="paper-photos">A page with no photograph from any of these may be given one from an open-access paper: one picture cut out of a figure, with nothing painted out. The paper is under CC BY or CC0, its caption names the plant for that picture by a name Kew counts as the page's, and a photographer it names is named here first. One the paper shows by permission, or takes from a book, a website or an institution, is left out. Where the paper says the plant grew, that lies in Kew's native regions, or the page says the plant was cultivated; where it does not say, the page says that. A paper retracted, or corrected on that figure or name, is left out.</li>
    <li>Each picture from a paper was looked at before it was taken, by Claude, the AI model this site is built with, not by a botanist: whether it is one photograph, shows what the caption says, and holds nothing that speaks against the name. Where a paper names no photographer the credit says so. Such a picture comes after every other photograph and leads only where there is none. It is drawn whole and no larger than it is, and is taken down if its photographer asks. A page whose positions are shown rounded is given none.</li>
    <li id="commons-asked">Commons is asked only while a page shows fewer than twelve photographs of its own sources, each counted once. A page with more says Commons was not asked, and why.</li>
    <li id="commons-category">The category read is the one the plant's Wikidata item names, else the page's name. Where it holds no files, the category the item links on Commons is read instead, if the item names no category only where every name of those words in Kew's file is this plant. The record says which was read.</li>
    <li>Every photograph is restricted by its own licence to CC0, public domain, CC BY and CC BY-SA, whatever dataset it came through. A GBIF photograph whose own media item states no licence is not published under its record's.</li>
    <li>The credits under the gallery say the day each source was read: each photograph's own day where the build recorded it, else the day its source was asked, or, for GBIF's photographs read from a GBIF download, the day GBIF made the download.</li>
    <li>Each carries its licence, and its author where the source names one. An iNaturalist photograph's author is its observer, by name or, where there is none, login, under CC0 too ("Alan Weakley, no rights reserved (CC0)").</li>
    <li>Under CC BY and CC BY-SA a photograph without an author is not published. An e-mail address is never published as an author, and a credit naming only one counts as none.</li>
    <li>iNaturalist's grey stand-in for a photograph it has not yet processed is not a photograph.</li>
    <li>A photograph in the public domain is labelled "Public domain", never CC0, which is a waiver only an author can make.</li>
    <li>The lead photograph is taken from iNaturalist's cultivated set first, the plant as it is grown, then iNaturalist's wild set, then GBIF's, then Commons', then a paper's. Of these, one its source states at least 640 pixels on its long side leads: one not upright first, and the first photograph of its observation before a later one. Where no source states such a size, the first not stated smaller leads, one not upright first. GBIF's media of a record that is not an observation of the living plant, or on a herbarium's own host, is not shown, the Smithsonian's photographs of living plants (<a href="#field-photos">above</a>) apart.</li>
    <li>A photograph that two species' pages would both show is shown on neither. The one exception is an iNaturalist observation GBIF files under the other page by an older name Kew accepts as the first page's species: it is shown on the first page only.</li>
    <li id="photo-in-place">Pressed on a species page, a photograph opens larger in a sheet, uncut, with its credit, its licence and a link to its page at the source under it. Previous and Next go through the page's photographs. A middle press or a new tab opens the source, as a press does before the page's script has started.</li>
    <li>On a species page and on the compare page each photograph shows its author and licence. A small tile elsewhere gives the licence and the author's name, cut to forty characters ("Photo: CC BY, Jane Doe").</li>
    <li>A tile names the site the photograph came from instead where the credit cannot be said short and true. The species page it opens gives the full credit and a link to the source.</li>
    <li>A credit whose author's line names one licence and whose source tags another says the two disagree.</li>
  </ul>
  </details>
  <details class="more"><summary>Which Commons files are shown, and at what size</summary>
  <ul class="rules">
    <li>Commons' licence is read only from its short names CC0, CC BY, CC BY-SA, Public domain and PD. A file under any other, such as Commons' own "Attribution", is not shown.</li>
    <li>A Commons file's author is its Artist field, its first line, never its source ("Own work"); a derivative work names both, the original's author and its maker, and never the file's name.</li>
    <li>"See above", "Unknown author", a "(talk)" link, a web or e-mail address, a template's unfilled "MyName", and a derivative work's maker alone are not authors.</li>
    <li>"No machine-readable author provided. X assumed", "The original uploader was X at … Wikipedia", "Photo by X" and "Photograph by: X" name X. A signature's talk link and time, "Uploaded by …" and a footnote mark ("[1]") are taken off, keeping the person.</li>
    <li>A Commons file is shown only as a JPEG or WebP photograph whose name and categories mark it as none of the things below. The categories are read as Commons gave them to the build or to the fill.</li>
    <li>Not a map (in any language: "Areale", "mapa", "carte", "ареал"), or a file Commons keeps among a place's maps.</li>
    <li>Not a pressed, mounted or museum specimen, or one whose source is a herbarium's or museum's specimen record or a GBIF record that GBIF holds as a preserved specimen, or whose description calls it a herbarium, pressed, mounted, dried or preserved specimen, or a specimen of a natural-history museum (a plant on show in another museum is shown).</li>
    <li>A living plant in a garden is shown, whatever its category calls it. That Commons got a file through GBIF or iNaturalist does not leave it out.</li>
    <li>Not a plate, drawing or other printed illustration, or a paper's figure. Not seeds (a pod on the plant is the plant), resin, a stamp, a book, a label or an information board.</li>
    <li>Not a photograph whose name names no plant and which Commons files as a place (a river, a valley, a landscape, a plantation).</li>
    <li>Not an animal named in the file's name ("nymphs", "bees"), or a file Commons files under an animal unless its name names the species. A flower with an insect on it is the plant.</li>
    <li>Not a plant Commons calls unidentified, a hybrid ("hybrid" in its name, or the sign), or a plant named "aff." or "cf.".</li>
    <li>Not a photograph Commons files under two or more species, unless its name names this species and none of the others ("Vertical garden" names no Aloe vera). The species' own names and varieties count as the species.</li>
    <li>Not one whose description strikes out a name, and not another plant.</li>
    <li>A genus named alone is another plant only where a species of the reference is accepted under it and it is not the last word of an English name before it ("Pariette Cactus", "Autumn Crocus").</li>
    <li>A name that holds no two-word name and none of the species' epithets, but holds another species' epithet in its genus ("Heterodoxa pt12"), names that species.</li>
    <li>The species' own names are its accepted name, its older names from GBIF and, once Kew's file has been read for the page, Kew's synonyms of its entry, less the older names Kew accepts as species of their own.</li>
    <li>A name one letter from the species' is the species' where Kew and GBIF hold no such species, or where GBIF's record of it is one of the species' names by the same author, spelt otherwise.</li>
    <li>A Commons copy of an iNaturalist photograph the page shows, known by the photograph Commons names as its source or by the number at the end of its name, is shown once.</li>
    <li>A credit naming a lithographer or draughtsman ("lith.", "del.") or a post office marks a printed work or a stamp. So does a year from 1500 to 1899 in the file's name with other print evidence (a plate's or a book's words in the name, a category of scans, a licence for old works).</li>
    <li>A year cited after a page ("- 19 (1827)") is no year. Another genus of the reference named alone in the name marks another plant.</li>
    <li>Every binomial in the name, of the species' own genera or any genus the reference holds, is compared with the species' own names as genus and epithet together.</li>
    <li>An older name's epithet counts only with that name's genus; an older name counts only where no species here holds it as its accepted name; and one below species only whole ("Babiana stricta var. purpurea" is Babiana purpurea's; "Babiana stricta" is not).</li>
    <li>Another spelling of the species' epithet is the species': a gender ending within one declension (-us, -a, -um, or -is, -e), so "Euphorbia peplis" is not Euphorbia peplus; an adjective in -er in any gender ("stolonifer", "stolonifera"); hyphens and spaces.</li>
    <li>Also "ae" for "e" within a word, "oe" for "e" before a consonant, "ii" for "i", "ai" for a genitive "ae" after a consonant, and "afr-" for the "caffr-" the Code replaced in 2024.</li>
    <li>So is an uploader's slip of five letters or more (one letter added, dropped, changed or moved), but only where the reference holds no species of that name in that genus, and neither Kew nor GBIF holds it as a species or a name of another species. The same name by the same author spelt otherwise is one name.</li>
    <li>Kew and GBIF are asked by the build or the fill; until then the file is not shown.</li>
    <li>So "Mammillaria mabudae" is Mammillaria matudae; "Echinocereus schereri" is a species of its own, and "Ceropegia mariae" Kew's synonym of Echidnopsis scutellata.</li>
    <li>Of the rest, files whose name holds the species' epithet come first, and of those, files at least 500 pixels wide. A Commons file leads only a page with no photograph of a living plant from iNaturalist or GBIF.</li>
    <li>A Commons photograph is loaded at whichever of Commons' own versions the place needs: 960 pixels wide for the lead (500 on a phone, or where the screen needs no more), and 500 on the compare page.</li>
    <li>It is loaded at 250 on a front-page tile and on a Related tile, and at 120 in a catalogue row or beside a genus.</li>
    <li>The strip's photographs under a species' name are asked for only once the lead photograph has loaded or failed, or two and a half seconds after the page can wait for it, so on a slow connection the lead comes first. Their squares are kept meanwhile, so nothing moves when they arrive.</li>
    <li>It is never loaded as the original upload where Commons has a version the place can use. An upload from 501 to 960 pixels wide leads at its own width.</li>
    <li>One no wider than 500 is loaded at Commons' largest version below its own width, 250 or 120, and whole only where it is 120 pixels wide or less, or its width is not known.</li>
    <li>One Commons gave no smaller version of is shown as uploaded.</li>
  </ul>
  </details>

  <h3 id="summary">The quoted summary</h3>
  <p class="sum">The summary is the English Wikipedia article's opening paragraph, quoted word for word as plain text and credited, with the article's revision it was read at and the day it was read. It is quoted only where the article is shown to be about this plant.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: the quoted summary</span></summary>
  <ul class="rules">
    <li>Under the name, "What it is" shows the summary's first two sentences, cut only at a sentence's end, never at an abbreviation such as an author's "Hook.f."; "more" opens the rest of the quotation in place. Nothing is reworded, and the credit stays beside it.</li>
    <li id="first-quote-rule">On a phone the first of those sentences also stands under the names, in three lines at most. A longer one is cut after a whole word, with "…", its source named beside it, and "more" opens "What it is", where the whole quotation is, with its credit and licence. A page with no quotation shows nothing there.</li>
    <li>The summary is the article's opening paragraph: the first paragraph of the article's lead as <b>Wikipedia</b>'s API gives it in plain text (TextExtracts), word for word, its brackets kept. Where the plain text leaves a bracket empty, a pronunciation having been taken out, the empty bracket is closed up, and a label left with nothing after it ("US:") is taken out of a bracket that keeps words. A spelt-out pronunciation goes too, with the words that joined it ("or", "also UK:"). It is kept visibly apart and credited, with a link where more followed. It is four sentences at most, within the first 1,500 characters.</li>
    <li id="quote-about">The words are read as well as the title. An opening that names another species of the genus, points to another article, or stops before its verb is not quoted. "About the genus" is quoted only where the words are about the plant genus: Dracula is also a novel, and Viola an instrument. One of the genus's own species named in the first sentence is proof of it.</li>
    <li>A note at an article's head on another use of the name, or a line that points to another article, is passed over for the paragraph after it. A last sentence that only announces a list ("It contains the following species:") is left off, and one that is whole without its list ends with a full stop in place of the colon.</li>
    <li>It is cut only where a sentence ends. A summary that does not end a sentence, as Wikipedia gives it, ends with "…" and links the article, as one cut short does, whenever it was built.</li>
    <li>The paragraph and the article's revision are read in one request, so the revision the page names and links is the one the words were read at. A build asks for one article a request, as does the fill that checks a summary's title; the fill that reads stored summaries again asks for twenty. The page gives the day it was read too.</li>
    <li>A summary read before November 2026 is the text of Wikipedia's summary service (its REST API's page summary), which leaves out words in brackets, a pronunciation and often more; its credit names the service. A fill reads each such summary again as the opening paragraph, under the title it was quoted from, and quotes it anew where it differs. Where Wikipedia now moves that title to another article, holds no article under it or gives no revision, the fill leaves the summary as it was, and its credit still names the service.</li>
  </ul>
  </details>
  <details class="more"><summary>When a summary under another title is quoted</summary>
  <ul class="rules">
    <li>A summary under any title but the species' name is quoted only when that title is shown to be this species' article. That holds for a title Wikipedia reached through a redirect, and for the title of the species' Wikidata item.</li>
    <li>It is shown so when the title, or the taxon its Wikidata item names, is the species' name or an older name at species rank.</li>
    <li>Its epithet may differ only as the photographs' rule above allows, by a hyphen but not a space; a genitive in -ae is never read as a gender.</li>
    <li>Or when the title is the English article of the species' Wikidata item, but not when that title is a binomial, neither its name nor an older name, that GBIF holds as another species or under a variety or subspecies of this one and that Kew holds too.</li>
    <li>Or when another item has the same type as the species' item by Wikidata's basionym statements.</li>
    <li>Or when GBIF holds the title as a synonym of this species, or Kew holds the species' name under the title, both combinations of one basionym.</li>
    <li>Or when the title's item carries the species' IPNI identifier, or one whose IPNI record is the species' name by its author ("Rosa lucieae" for Rosa luciae).</li>
    <li>Or when the title's item carries Kew's IPNI or POWO identifier for a name Kew's file holds with the same type as the species, as the Wikidata item's rule below reads it ("Pseudofumaria lutea", whose item is Corydalis lutea's).</li>
    <li>A page Kew's name heads asks for its item's article first; with none, for the article of the one item of such a name, then by Kew's name, then by GBIF's.</li>
    <li>Or when the title's item names this species as the plant it is a product of, and no other plant but its genus ("Apple").</li>
    <li>Or when the title is a genus in which Kew's checklist, as Kew publishes it through GBIF, holds one accepted species, and that species is this one ("Welwitschia").</li>
    <li>What the article's opening says is never taken as proof.</li>
    <li>A summary quoted from under another title names its proof: beside the quotation where the title is one of the species' older names, and in the page's record of its sources otherwise.</li>
    <li>One not quoted is recorded as Wikipedia redirecting one title to the other. One whose proof could not be read, because Wikidata, GBIF, Kew or IPNI did not answer, is recorded as not checked, and is not shown until it is read.</li>
  </ul>
  </details>

  <h3 id="ids">Identifiers and links</h3>
  <p class="sum">The links to POWO, IPNI, World Flora Online and iNaturalist come from Kew's file and from Wikidata, and the links under "Elsewhere" from the page's own Wikidata item. An identifier is linked only where it is shown to be this plant's.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: identifiers and links</span></summary>
  <ul class="rules">
    <li>The species' identifiers in POWO, IPNI, World Flora Online and iNaturalist, and the title of its English Wikipedia article, come from <b>Wikidata</b>, from the item that carries the species' GBIF key.</li>
    <li>The IPNI and POWO links are Kew's number for the name and author wherever Kew holds one, read from the same file as the range, whether or not the Wikidata item gives a number, and whatever Wikidata answered. An item's number Kew holds for another author's name is never linked.</li>
    <li>A number Kew gives a name IPNI does not hold (one ending "-4") links POWO only. Where Kew holds the name only under another author, the page says so and links no POWO page.</li>
    <li>A page that is Kew's entry links IPNI's record of Kew's name for it, or none. It never links another name's record in its place, not even its basionym's.</li>
    <li>When Wikidata does not answer, the identifiers of the build that last read them are kept for at most 90 days. The page names that build and says beside its register links that they were not checked.</li>
    <li>Where that build's day is not known, they are kept for at most 90 days from the build that first kept them, and the page says so.</li>
    <li>Wikidata's items are read without waiting on its query service's lag, which no read of an item depends on, and a refusal or a busy answer is asked again after the wait it names, up to five times.</li>
    <li>"Elsewhere" links the other registers and floras the page's own Wikidata item names: Tropicos, Catalogue of Life, Euro+Med, Species+ (CITES), the IUCN Red List, the Red List of South African Plants, NatureServe, Flora of North America, Flora of China, USDA PLANTS, Calflora, Reflora, Flora of Australia, APNI, FloraBase, VicFlora, NSW Flora, Missouri's Plant Finder, CalPhotos, BHL, EOL, ITIS and NCBI. Species+ is left out while the page's CITES line says "not asked", and the IUCN Red List where the page's own Red List line links the assessment.</li>
    <li>Each is the item's own identifier, made a link by the address Wikidata gives its property (<a href="https://github.com/zomethingje-eng/cultifolio/blob/main/src/lib/dossier/elsewhere-links.ts">the list, with each property</a>). The page's own registers, GBIF, POWO, IPNI, WFO and iNaturalist, are linked once, by the build's identifiers; the item's are used only for one the page does not link.</li>
    <li id="where-growers-write">Under Cultivation, "Where growers write about this species" links searches of other sites for the name, each labelled by who writes it and chosen by a fixed rule (<a href="https://github.com/zomethingje-eng/cultifolio/blob/main/src/lib/ui/ref/growers-sites.ts">the table, with each search checked on its day</a>). The Pacific Bulb Society's wiki is linked where Kew describes a bulb, corm, tuber or geophyte; PlantZAfrica where the native range includes southern Africa; Trees and Shrubs Online for a temperate tree or shrub; the American Orchid Society for an orchid; the International Carnivorous Plant Society for its eight families. Nothing the searches find is read, quoted or counted. We have not checked it, and those sites are not this site's growers. A published guide from one of them is separate: that page was read on its own, by the rules for guides. A group none of them covers, cacti and other succulents for now, has no line.</li>
    <li>The items are read fifty a request, and the page says the item and the day it was read. A preferred value is read first, and a deprecated one never. An item read for another item than the page's now is not shown.</li>
    <li>Until its item has been read, the line says "not asked"; where Wikidata did not answer, "not checked", with the day. An item Wikidata no longer serves under the page's id, deleted or merged into another, gives no links, and the page says it was not answered.</li>
  </ul>
  </details>
  <details class="more"><summary>How the Wikidata item is chosen</summary>
  <ul class="rules">
    <li>A page with a Kew id is matched by those identifiers wherever Kew's file gives its name and author one. Of two items that carry its GBIF key, the one that carries Kew's IPNI or POWO identifier for it is taken; with none, the one item that carries either.</li>
    <li>Failing those, the item that carries Kew's IPNI or POWO identifier for a name Kew's file holds with the same type as the page's. That is its basionym, or the name a replacement name replaced, a name moved from either, or a synonym Kew marks homotypic.</li>
    <li>Of two such items, the basionym's is taken; otherwise no item, which the page says. A synonym Kew holds on another type is never read, and no name is matched by its words.</li>
    <li>The record names the name and why ("found by Kew's identifier 559896-1 for Hibiscus acetosella Welw. ex Hiern, which Kew holds as this species' basionym (same type)").</li>
    <li>Its label is read only where Kew gives its name and author no identifier (Mentha × piperita, whose name GBIF's copy of Kew's file writes with the sign), or on a page whose Wikidata record was made before this rule and is carried.</li>
    <li>Such an item is taken only once proved as below, by its IPNI or POWO number on nearly every such page. The record says so ("found by its label; its IPNI identifier 86934-2 is Kew's for Echeveria elegans Rose").</li>
    <li>When Wikidata finds no item that carries the key, the items in its first five answers to the name are read. An item counts when its label is the name exactly, or it gives the name as an alias (Fragaria virginiana's item is labelled "Virginia strawberry").</li>
    <li>An item whose label spells the epithet another way counts too: "Nepenthes burbidgeae" for Nepenthes burbidgei. That is a genitive ending only, never the adjective: an item labelled "Parodia ritteriana" is not Parodia ritteri.</li>
    <li>Each is a taxon by what Wikidata says it is (a print of the plant is passed over), and one is taken only when it shows it is this plant, in one of the ways below.</li>
    <li>It carries the species' GBIF key, or that of an older name with the same type. Or its POWO identifier is Kew's for this name by the backbone's author.</li>
    <li>Or its IPNI identifier is Kew's for this name by the backbone's author, or for the entry of these words Kew files that name under. If Kew cites the author otherwise, it may be Kew's for the one entry Kew accepts under the name, IPNI's own record of these words by that author, or IPNI's isonym of Kew's.</li>
    <li>The build asks IPNI itself, www.ipni.org, for the record of an identifier Kew does not hold, and of the identifiers a Wikipedia title's Wikidata item carries, at most once a second.</li>
    <li>An IPNI identifier that is Kew's for another author's name of these words refuses an item. A name with the same author before "ex" ("Welw. ex Hiern" for "Welw. ex Ficalho") is not another author's.</li>
    <li>A GBIF key of another author's name refuses it too, unless its POWO identifier proves it, and any other identifier proves nothing either way.</li>
    <li>Or, with no IPNI identifier, one of its GBIF keys (up to five are read) is GBIF's record of a synonym of the species, or of this name at species rank in the plant kingdom, and none is a record GBIF files under another species.</li>
    <li>Or, carrying no GBIF key GBIF still serves, it gives the name as its taxon name, which counts only when no other item shows more.</li>
    <li>Failing these, the item that carries Kew's IPNI identifier for the name is taken, before the older names with the same type are asked (Scilla siberica's item, labelled "Siberian squill", carries it).</li>
    <li>Two items that qualify are no answer, unless both name one basionym; then they are one plant, and the one Wikidata links to iNaturalist is taken.</li>
    <li>Of two items found by the older names, the one that carries the IPNI identifier of the entry Kew accepts is taken. The record says which rule took the item.</li>
    <li>Wikidata and iNaturalist are asked under older names when neither knows the species by its current name. A page Kew's name now heads is asked again under that name.</li>
    <li>That is only under the older names that share its type: the name it was first published under and names moved from it, never a name lumped in on another type. The answer is taken only when it is one item, or one taxon.</li>
    <li>GBIF or Kew not answering while an item is checked is said as theirs, and the previous identifiers are kept as when Wikidata does not answer.</li>
  </ul>
  </details>

  <h3 id="published">Where the name was published</h3>
  <p class="sum">The page quotes where its name was published, as Kew's file gives it. It links BHL only where BHL's resolver gives one page for exactly that citation.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: where the name was published</span></summary>
  <ul class="rules">
    <li>The citation is where Kew's file says the page's Kew entry was published, its title, volume and page, and year, quoted as Kew's file writes them ("Kew Bull. 16: 181 (1962)"), credited to WCVP with the day of Kew's file.</li>
    <li>BHL's resolver is asked only a citation it can be given whole: a title, a plain volume and page ("16: 181") or a page alone (": 293", a book), and one year ("(1962)"). Any other form, "5(9): 6" or "(1862 publ. 1863)", is not asked, and is shown as text.</li>
    <li>BHL's page is linked only when BHL answers one citation whose address is one page, numbered as the citation's page, in the citation's volume, dated in its year, and in a title whose words Kew's abbreviation begins, in order. A journal Kew cites with words in parentheses, as Bot. Mag. (Tokyo), is not taken for the abbreviation without them. Otherwise the citation is shown as text. No page is guessed.</li>
    <li>Where Kew's title matches several of BHL's titles, BHL is asked once more within the one title that IPNI (RBG Kew) links the name's publication to, and its answer must meet every rule above. The page then says so. A citation Kew's title answered with one page is not asked again.</li>
    <li>BHL is asked once a second at most, and 4,000 times a day. A citation it did not answer is asked again by the next run; one Kew's file changes is asked again.</li>
      <li id="type-specimen">The type specimen is read from GBIF's download of type specimens held as preserved specimens, CC0 and CC BY records only (doi:10.15468/dl.mmhn4x, 14 December 2026), against Kew's names. A sheet is read for a page where the name it typifies is the page's, or one Kew files under it as sharing its type (a homotypic synonym or a spelling), with Kew's author. A sheet that names no typified name is read where the herbarium's own name for it is such a name and it is a holotype, lectotype, isotype or syntype collected no later than the year the name bearing the type was published. A sheet read the second way is left out where Kew files under the species another name, not sharing its type, published that year or later, since the sheet may be that name's type; and UPS's Linnaean sheets, dated 1600 for no known year, are not read so. A sheet under a name Kew marks as not validly published is left out. The line names the holotype, else the lectotype or neotype, else a duplicate, its herbarium, the year collected and the GBIF record, and the name on the sheet where it is not the page's. A sheet read the second way is said to be the type "as the herbarium records it", since the herbarium's identification may differ from Kew's in ways no rule here can see. The second way was checked against the 3,633 sheets in the same download that name their typified name as well and pass the same tests: it found the name they typify for 3,468, and none of the 165 it missed was a name Kew sinks under the page. Those sheets come mostly from other herbaria than the ones the second way mostly reads, so the check is a guide, not a proof. Where every sheet found is left out, or herbaria disagree on which sheet is the holotype, the page says records were found and none is named, and why; so it does where the sheets name a name another page holds too. A page where none was found says none was found among the openly licensed records read, never that there is no type. A page with no entry in Kew's checklist is not read for a type, since no sheet can be matched to it.</li>
  </ul>
  </details>

  <h3 id="risk-cites">Extinction risk, CITES and chromosomes</h3>
  <p class="sum">Three lines come from files read whole by the build, offline. The risk and the chromosome counts are matched to the page by its IPNI identifier, and CITES by the exact name the Appendices print, or by a synonym Kew holds of it that is no other page's name, never by a likeness of names. Each names its source, the source's date, its licence and the day it was read.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: extinction risk, CITES and chromosomes</span></summary>
  <ul class="rules">
    <li id="risk">The extinction risk is Kew's model's (Bachman et al., New Phytologist, 2024), read from Kew's data of 1 February 2024. That is the probability the model gives that the species is threatened, its 95% interval, the class it predicts and whether that interval crosses the model's threshold. It covers flowering plants only.</li>
    <li id="risk-threshold">The model calls a species threatened from a probability of 0.433, not from one half, so a page can say "threatened" beside 45%. Its authors give that threshold, and every row of their file agrees with it.</li>
    <li>It is said as a model's prediction, never as an assessment. The file's Red List categories are not read. Where the page shows the IUCN Red List's own category (below), the prediction is folded under it; where the file marks the species as assessed and the page holds no category, the line leads with "Assessed by the IUCN Red List: read the assessment there", linking IUCN's page by the IUCN identifier the species' Wikidata item gives.</li>
    <li id="red-list">The IUCN Red List's category is shown by IUCN's written permission of 14 December 2026: the global category in IUCN's own words, the year of the assessment and a link to it, and nothing else of an assessment (no criteria, text, maps, threats, trend or tag). The build reads IUCN's list of the latest global assessments of plants through IUCN's API once for each version of the Red List, and a page shows what that read found; no request goes to IUCN when a page is served. The line cites IUCN, the version and the day it was read. A plant given as Extinct in the Wild is given no habitat climate.</li>
    <li>A page that holds an IUCN identifier from its own Wikidata item is matched by it. Where that identifier names no current assessment (IUCN has given the taxon a new one), or the page holds none, it is matched by name: its accepted name, then each homotypic synonym Kew files under it, never a shortened name, a heterotypic synonym or a likeness. An answer is taken only where it is one assessment, of a species, global and the latest; an identifier whose assessment is of a name Kew holds as a heterotypic synonym of the page's is not taken. Where IUCN assessed the plant under another name, the line says "assessed as" that name.</li>
    <li>The year is the year the assessment was made, as IUCN's own page leads with it ("Last assessed"), not the year IUCN published it, which is in IUCN's citation on the assessment's page and may be later. Where the list holds no assessment of the page's names, the line says so, with the version and the day; it never says the plant is not threatened. A page whose answer could not be taken keeps the line above, and a page that joined the reference after the read says it was not asked.</li>
    <li>The category is on the page alone: it is left out of the species files, the browse CSV, the Atom feed, the Zenodo deposit, the GBIF derived dataset and the page's structured data. Where the line links the assessment, "Elsewhere" does not link IUCN again.</li>
    <li id="conserve-pointer">Where a page holds a prediction or a CITES line, a fixed line under the quoted summary points to them. It does not say which source is right.</li>
    <li>The prediction is matched by the IPNI identifier of the page's name. The file's own numbers are an earlier form of Kew's, not those of the file the pages are built from.</li>
    <li id="cites">The CITES status is read from the plant listings of the Appendices, as CITES publishes them, transcribed by hand with the page and address each was read from. Nothing is read from Species+ or the CITES Checklist, whose terms do not allow it. Species+ is only linked, by the identifier the species' Wikidata item gives.</li>
    <li>A listing of the page's own name, or of a name it includes, is the page's. Failing that, a listing of a name Kew holds as a synonym of it, which the page names, unless that name is another page's own: then the listing is that plant's, and the page says so. A name the listing excepts (Aloe vera from Aloe spp.) is not listed.</li>
    <li>Failing those, a listing of its genus (Ariocarpus spp.), then of its family (CACTACEAE spp.), with the listing's exceptions, then of a synonym's genus.</li>
    <li id="cites-at-least">Where the family is listed and a synonym's genus is listed too, the page gives the family's listing, "at least" where the genus is in a stricter Appendix, and says whether the genus listing applies is not decided. Peyote: Appendix II at least, by CACTACEAE spp.; Ariocarpus spp., Appendix I, not decided. The same holds where the page's own genus is listed and the Appendices draw it narrower than Kew does. <i>Pelecyphora vivipara</i>, which Kew moved there from Escobaria: Appendix II at least; Pelecyphora spp., Appendix I, not decided.</li>
    <li>Not decided, and said so, where the page's names do not decide. That is where the Appendices' genus or family is narrower than Kew's (Kew's Didiereaceae holds Portulacaria, the listing does not), or where the listing is of "succulent species only": the page gives Kew's life form and says CITES's checklist is not read. Where only a synonym's genus is listed, the page first says its own names are not in the Appendices.</li>
    <li>The page says the Appendix, the listing and its level, its annotation and parenthesis, the day the Appendices are in force from, and links the official Appendices. It gives no reading of what a listing requires.</li>
    <li>The table is applied only once it has been checked, row by row, against the edition of the Appendices in force. Until then every page's CITES line says "not asked", never "not listed".</li>
    <li id="cites-points">Where the CITES line says Appendix I, II or III, for the species or a subspecies or variety listed apart, or says the listing is not decided, its record points are shown rounded to 0.1° (about 10&nbsp;km), with the map's marker and the spot its climate is read at. A position written out in the Wikipedia text is left out, marked “[…]”, and so is a place narrower than a province in Kew's words for the range, marked “(…)”. The climate's spot names only its country or island group where its province is smaller than the rounding. That holds on the map, in the page's JSON and in the export. The points are public at GBIF already, but some growers' societies object to collected plants' exact localities being published again. Every figure is worked out from the exact records.
      <br>So it is for any plant with few wild places here: one whose habitat climate is read on three grid cells or fewer, or whose records all fall in three places or fewer (squares of 0.1°, counted so that a grid line does not split one place in two). It stays so until it holds 12 spots and five such places. A plant with four places or more is shown exactly, unless CITES lists it, a source says it is taken illegally from the wild, or CITES lists its genus for other populations and it is not settled that no record of it stands there. The list of plants taken illegally from the wild is short, and a plant missing from it is not thereby safe.</li>
    <li id="chromosomes">Chromosome counts are ChromoDB's, from the IAPT/IOPB chromosome data series, version 3.1 of 8 November 2026. Each number is as published (2n, then n), with its reference linked to its DOI or stable address, and the name it was published under where that is another.</li>
    <li>A count is the page's only when its record's identifier is the page's IPNI identifier and its accepted name, without its authors, is the page's name. Records under that identifier with the name spelt otherwise are not taken, and the line says it is not decided. Counts their authors retracted and numbers inferred from genome size are left out. A page shows at most twelve counts and says how many more there are.</li>
    <li>Where a file was not there when the page was built, or could not be read whole, the line says "not asked", and why. A file read and holding nothing for the page says that, with the file's date.</li>
  </ul>
  </details>

  <h3 id="inat">The iNaturalist taxon</h3>
  <p class="sum">The iNaturalist taxon a page links is checked with iNaturalist before any photograph of it is asked for. It is taken only where it is shown to be this species.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: the iNaturalist taxon</span></summary>
  <ul class="rules">
    <li>Every iNaturalist taxon id, from Wikidata or kept from the previous build, is checked with iNaturalist: by the build, or, where the build left iNaturalist to the daily fill, by the fill, thirty ids a request, before it asks iNaturalist for any photograph of the taxon.</li>
    <li>Until the fill reaches it, a page may show the wild photographs the open data holds under an id not yet checked, or say it holds none.</li>
    <li>A build that leaves iNaturalist to the fill keeps the id the page had, and each of its iNaturalist rows says it was left to the fill.</li>
    <li>From iNaturalist, asked under older names, a taxon is taken only when its own name is one of the species' own names and never one this reference holds as another species. A variety it files an older name under, whose species is one of them, is read as that species. Its name search is limited to plants.</li>
    <li>Where the species' item gives no taxon, the taxon given by the item of a name Kew's file holds with the same type is taken, when there is one, or the basionym's item's. It is checked as any other.</li>
    <li>An id iNaturalist has made inactive is followed to the one current taxon it names. An id from Wikidata or an earlier build is kept only when that taxon is this species, in one of the ways below.</li>
    <li>Its name is one of the species' own: its name, an older name with the same type, or another name GBIF holds as its synonym that no species of this reference holds as its own, in any spelling of the epithet.</li>
    <li>Or GBIF's backbone holds the name as this species, or corrects it as a misspelling to this very species (GBIF's fuzzy match), while a correction to another species is never read as this one's.</li>
    <li>Or Kew holds it as a synonym of this species, or this species as a synonym of it.</li>
    <li>Or, where neither places it in this reference, it is this species' epithet in another genus, or its epithet one letter otherwise where no species here holds that name (Echinocereus chisosensis for Echinocereus chisoensis). In either case no other species of the family here has that epithet.</li>
    <li>A name Kew accepts as a species, or holds as a synonym of another, is never a slip. Nor is one GBIF holds otherwise than as this species, unless GBIF's record is this species' name by its own author spelt otherwise (GBIF's Othonna cakilifolia DC., which Kew spells cakilefolia: one name).</li>
    <li>A name in another genus is never taken when Kew accepts both (Lupinus longifolius is not Acacia longifolia).</li>
    <li>A taxon GBIF holds as another species of this reference is never taken, however it was found (Pinguicula antarctica for Pinguicula chilensis), nor one Kew holds so, except a taxon iNaturalist's own name search files the species under, for which Kew is not asked.</li>
    <li>The taxon an inactive id named is not taken from the name search either.</li>
    <li>A variety that is the species' own type (Tricyrtis formosana var. formosana) gives way to iNaturalist's taxon of the species.</li>
  </ul>
  </details>

  <h3 id="flowering">Flowering by month</h3>
  <p class="sum">A page counts iNaturalist's research-grade observations of plants not marked cultivated and marked as flowering, month by month, from one GBIF download. The months are the calendar's, as each plant was observed. Ferns and plants that bear cones show none.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: flowering by month</span></summary>
  <ul class="rules">
    <li id="flowering-gbif">The counts are from one GBIF download of iNaturalist's research-grade observations, the ones iNaturalist shares with GBIF: those its observers license CC0, CC BY or CC BY-NC. An observation counts when one of its annotations is "flowers", by the month it was observed in. Flower buds are not counted, and neither is "no flowers or fruits". The page cites the download as GBIF asks: its day and its DOI.</li>
    <li>The observations counted are those GBIF files under the page's GBIF keys, the same keys its records are read by: its own key, its synonyms and its varieties and subspecies, and the other keys the page reads, less the names each leaves out. A page with no GBIF key is not counted, and says so.</li>
    <li>A page with a key and no observation annotated flowers under its keys says so, naming the download. That is the download's answer, not a plant that does not flower: GBIF files some names under a genus or a family, not counted here.</li>
    <li>The download is asked for again each month, and every page counted again from it.</li>
    <li id="flowering-regions"><a href="/flowering">Native plants in flower</a> counts the same observations by the region of Kew's each was made in, from a download of its own. A plant is listed for a month where 10 or more of its observations are in the region, and two or more of them, and one in twenty, in the month.</li>
    <li>A page not yet counted from the download shows iNaturalist's own count, read from its API on the day the page names, with a link to the same search on iNaturalist: research-grade observations, not captive or cultivated, annotated "Flowering", for the page's iNaturalist taxon. Those counts include observations iNaturalist does not share with GBIF, so they are higher.</li>
    <li>An observation not annotated is not counted, so the counts say when people saw the plant in flower and said so, not how long it flowers.</li>
    <li>The months are never moved to your hemisphere: an observation is dated where the plant was seen. Where the habitat climate is read south of the equator, the page says so.</li>
    <li id="eflora">On a plant Kew gives as native to South Africa, a habitat text or a flowering time can be one published work's own words, in quotation marks, from the e-Flora of South Africa. A work on all of South Africa or southern Africa, or a revision of the plant's group, is taken first; then a flora of one region; then any other paper. Within each, the newest. The row's head names the area the work covers, where it says one.
      <br>Only a text whose own citation is marked CC BY is read. A text that names anywhere narrower than a region is left out on every page, since some say where the last plants of a rare species stand. Where no text is shown, the page says one thing whatever the reason.
      <br>A flowering time is shown only where fewer than ten observations are counted, and is never added to them. Its months are the southern hemisphere's.</li>
    <li id="flowering-sides">From the download of December 2026 on, the observations north and south of the equator are counted apart, by the latitude each was recorded at, and drawn one side at a time. Summed, a plant seen flowering in both hemispheres drew two seasons as one: Hydrangea macrophylla's tallest month was January, its southern summer. Where both sides hold observations, a switch shows the other; your side is drawn first when the site knows where you are, else the typical spot's side, else the side with more. Neither side's months are moved. An observation with no latitude is in the total only, and the page counts them.</li>
    <li>Under 12 observations there is no chart: a sentence names the months, with each month's count where any has more than one ("2 flowering records: September and December"), marked "from few records". Twelve is a judgment, the same as the habitat climate's: under one a month on average, twelve bars draw a shape the counts do not hold. Twelve months of nothing is said as no observation annotated, never as a plant that does not flower.</li>
    <li>Until a page has been counted, it says "not asked"; where iNaturalist's API did not answer, "not checked", with the day.</li>
  </ul>
  </details>

  <h3 id="papers">Published papers</h3>
  <p class="sum">A species page lists, under Literature, the published works whose title names its species, as OpenAlex counts them, once the fill has asked OpenAlex for that page; a page not yet asked says so in its record of sources. Nothing is summarised.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: published papers</span></summary>
  <ul class="rules">
    <li id="lit-rule">The match: the page's accepted name as a phrase in the work's title, never in its abstract alone; an article, review, book chapter or preprint; with a DOI. A dataset's DOI (GBIF's, DiSSCo's), a specimen record and a work whose title does not name the species are never listed. On 200 pages spread through the reference, the rule kept papers on 107 of the 149 that had any under a title-or-abstract rule, and on no page that had none.</li>
    <li>The lists: the three most cited, then the three newest that are not among them; each with its DOI in full, "book chapter" or "preprint" after the venue, and "free to read" where OpenAlex says a copy is free (not "open access": the flag covers copies free without an open licence). "Papers by decade" counts every work the rule finds, and the decades sum to "All N", which opens the same search on OpenAlex.</li>
    <li id="literature-fields">The fields: each work's field is OpenAlex's own classification of it (its primary topic's subfield). These come first: works in OpenAlex's subfields <span id="lit-subfields">Plant Science; Ecology, Evolution, Behavior and Systematics; Ecology; Horticulture; Agronomy and Crop Science; Forestry; Nature and Landscape Conservation; Global and Planetary Change; Paleontology; Soil Science; Insect Science; Genetics; Molecular Biology</span>, and works it does not class. Up to three works of other fields are kept apart under "Other fields", with their count among those read. A work OpenAlex lists twice, under one title and year, is shown once, and a title's markup is taken off.</li>
    <li>The asking: one request a page where it has 100 works or fewer (the most cited first; the newest and the decades read from the same answer), three where it has more; at five requests a second, under OpenAlex's thirty. OpenAlex's searches are paid past a free daily allowance; the site's are paid for. A page is asked once; its papers stay as read until it is asked again, and its record says on which day.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── The species list ─────────────────────────── -->
  <section aria-labelledby="list">
  <h2 id="list">Which species are here</h2>
  <p class="sum">The list of species was derived by rule, not by hand. It holds every species with three or more records of cultivated plants and every species of 173 collector genera, and grows by those with fewer{#if SECOND_SINCE}, then by wild relatives of the plants people grow{/if}. A species not here says nothing about the plant, only the list.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: which species are here</span></summary>
  <ul class="rules">
    <li>The list is <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/species-list.txt">the species list</a> in the source code, made by rule on 19 October 2026 and added to since only by the rules below.</li>
    <li>It holds every species Kew's World Checklist accepts with at least three records of cultivated plants.</li>
    <li>It holds every species Kew accepts of 173 collector genera taken whole: the cacti, the mesembs, the stapeliads and caudiciforms, the winter-growing bulbs and their like, less their hybrids, in <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/specialist-genera.txt">the list of collector genera</a>.</li>
    <li>It keeps every species that was already in the reference; 26 species are here for that reason alone.</li>
    <li id="queue">It grows, on the days the build runs, from <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/species-queue.txt">the queue</a>: every other species Kew accepts with a record of cultivated plants, counted the same way. The queue is ranked by those records, then by iNaturalist's observations among them, then by name. Each day's run adds the next species to <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/species-added.txt">the list's additions</a> and builds their pages.</li>
    {#if SECOND_SINCE}<li id="second">When none of those is waiting, it takes from <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/species-queue-second.txt">a second queue</a>, by a second rule. Kew accepts the species, and iNaturalist's open data holds at least two open-licence, research-grade observations of it not marked cultivated. Its genus has a species with three or more records of cultivated plants. Four groups come in turn, the most observed first in each: garden and food plants in GRIN Taxonomy; species of genera in which at least half the species have a cultivated record; plants Kew gives as native in Canada or the United States, Hawaii apart; and species of genera in which 30% to 50% do. This second list ends there; other species are not queued. These are the front page's "wild relatives": of the same genus as a plant people grow, and nothing more. That no cultivated record of a species was counted does not mean that nobody grows it.</li>{/if}
    <li>A new page is built without asking iNaturalist, which allows 4,000 requests a day. Its row for iNaturalist says it was not asked until that day's fill reads it.</li>
    <li>A species Kew accepts that GBIF folds into a variety or a synonym of another page's species gets a page of its own when growers name it. Echinopsis pachanoi, San Pedro, is one.</li>
    <li>Each page is the species of the Kew entry it cites, or of its name where Kew holds that name for one species alone. Pages whose names Kew's checklist does not place keep GBIF's key.</li>
    <li>The records counted are iNaturalist's observations marked captive or cultivated, and GBIF's living-specimen records from living collections.</li>
    <li>GBIF's count only from datasets that a stated rule finds to be living collections, by each dataset's own description. A dataset that names a genebank (germplasm, a seed bank, plant genetic resources or passport data, in the words of FAO's genebank standards) is left out.</li>
    <li>One whose title, keywords or publisher names a botanic garden, an arboretum, a garden or a living collection is counted. Any other, such as a register of street trees or a field survey, is not.</li>
    <li>The three lists are in the source code: <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/counted-datasets.txt">the datasets counted</a>, <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/excluded-datasets.txt">those left out</a> and <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/undecided-datasets.txt">those undecided</a>. So the genebanks' 1.9 million records, mostly wheat, rice and barley, count for nothing, and a crop is here by its growers' own records.</li>
    <li>No family is left out.</li>
    <li>The list holds species, so a cultivar or a trade name has no page of its own. A search for one that begins with a genus held here says so and links to the genus's species, never listing them as matches.</li>
    <li>Each name is matched to a species Kew accepts only where the match is unambiguous. Every name of Kew's of those words leads to one species; or GBIF's name and author lead to one; or, for iNaturalist, whose plant names follow Kew's POWO, Kew accepts exactly one species of those words.</li>
    <li>iNaturalist lists where its names depart from Kew's, but that list could not be read, so those departures are not applied.</li>
    <li>Every name refused, and why, is in <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/species-refused.txt">the list of names refused</a>. Each line of the list says why its species is there: its two counts, or its collector genus.</li>
    <li>The very large genera are not taken whole: Aloe has 324 of the 611 species Kew accepts, Euphorbia 703 of 2,118, counted on 24 December 2026.</li>
  </ul>
  </details>
  <h3 id="grown">"Popular genera"</h3>
  <p class="sum">"Popular genera" narrows the catalogue to the genera growers record most often in cultivation on iNaturalist. It is a count of observations, made once and dated.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: "Popular genera"</span></summary>
  <ul class="rules">
    <li>The catalogue is the same on every device: every genus and every species. It is no longer on the front page; its addresses (a grouping, a genus or family opened, a chip) still open it, and the browse pages list every region, family and genus.</li>
    <li>Its chip "Popular genera", off until chosen, narrows it to the popular genera. These are the fewest genera that, taken from the most observed down, hold half of iNaturalist's observations of plants marked captive or cultivated, across the reference's genera that were counted.</li>
    <li>It is a measure of genera, not of species or of growers. Each genus is counted with every taxon under it.</li>
    <li>The count was made on 22 October 2026, over the 6,539 genera the reference and its species list then held; 6,449 of them were counted. <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/most-grown-genera.txt">The list of counts</a> holds every count, the query and iNaturalist's terms.</li>
    <li>A genus is counted only where iNaturalist holds exactly one active genus of plants of that name. One it holds only as an old name, such as Callistemon or Mahonia, or one whose count did not answer, is not counted and is not under the chip, and nor is a genus that joins the reference after the count, until it is made again.</li>
  </ul>
  </details>
  <h3 id="feature">What the front page shows</h3>
  <p class="sum">The plant under the search, the two plants compared and the example windowsill are fixed choices. The search's examples and the tiles are chosen by rule.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: what the front page shows</span></summary>
  <ul class="rules">
    <li id="today">The plant under the search is <i>Welwitschia mirabilis</i> every day: by the owner's choice of 22 December 2026, not by a rule. Its figures are read from its page as it is that day. Its photograph is chosen too: one of its page's, taken in Namibia's Erongo Region, inside its native range, which iNaturalist does not mark cultivated. Should the page no longer hold it, the page's lead is shown. Where its record cannot be read, or lacks one of the parts below, a plant of the day stands in, headed "Today's plant". It is one of the fifty species most recorded in cultivation on iNaturalist among those with a habitat climate read from 12 spots or more, a record low read in a cell of 80% land or more, a photograph and an everyday name, leaving out those <a href="#read-in-part">read in part</a>; of equals, the most photographed, then by name. The date in UTC takes one in turn. Where that species' record holds no yearly lows, no quotation, or no photograph whose credit is dated, the next in the list is shown. Until the reference's index holds the list, it is one of the doors' species of the day, below, and where that cannot be read either, one of the day's strip.</li>
    <li>Every figure under the plant is its own page's: the median of the places' monthly highs for the present month, the coldest night on record at a typical spot, the rain in a year. The line about this month is said only where the month is the driest or one of the wettest there, or the last of its rains; otherwise the line says the habitat's season as its page does. The months are the habitat's own, never moved to yours. The three examples further down are read from the same record.</li>
    <li>The example names under the search are everyday names of species from the list of fifty above, taken in turn by the date, the genus of one of the doors' species of the day. The last, "Native where you live", opens the Regions page at its box.</li>
    <li id="doors">Near the foot of the page, six doors open the browse view of Kew's families as growers name them: Cacti (Cactaceae), Mesembs (Aizoaceae), Orchids (Orchidaceae), Bulbs (Amaryllidaceae, Iridaceae and Liliaceae), Carnivorous plants (Droseraceae, Lentibulariaceae, Nepenthaceae and Sarraceniaceae) and Aroids (Araceae). Each says how many species its view lists. A door is a list of Kew's families, never a group no source states.</li>
    <li id="starters">The doors' species of the day: one from each door, for the example genus. Of each door's species with an open photograph and at least one observation in cultivation counted on iNaturalist, the seven with the most, then the most photographed, then by name; the day takes one of the seven in turn. Until the reference's index holds this list, the first six of the day's strip are shown instead.</li>
    <li>The catalogue's addresses show a strip chosen by rule from the "Popular genera", most grown first. Of each such genus, one species with eight photographs or more and a habitat climate: the one most observed in cultivation on iNaturalist, then the most photographed. The first 48 genera that have one make the strip, and twelve of them are shown a day, in turn.</li>
    <li>A tile's photograph is its species page's lead photograph, chosen by that page's rule. Nothing reads what a photograph shows, so a tile can show what the observer photographed with the plant, such as a bird at its fruit.</li>
    <li>Any other lead photograph on the front page is that species page's lead, shown with its author, its licence and, where iNaturalist marks it, in the species page's words: in cultivation, or not marked cultivated.</li>
    <li id="pair">Under "Compare plants", the small picture is two species, Rhipsalis baccifera and Opuntia basilaris, a fixed choice; each figure is its species page's own, and the door opens them side by side on the compare page. On a phone the picture is not drawn.</li>
    <li>The windowsill under "Set it beside where you grow" is an example: a coldest night of 13 °C set beside the average coldest night of the year where the plant shown grows wild.</li>
    <li>The catalogue's addresses (a grouping, a chip, an opened group) lead with the coldest night on record at a typical spot where Welwitschia mirabilis grows wild, by the owner's choice of 28 November 2026: NASA POWER's lowest daily minimum over its years at the grid cell of a typical record. Where that record cannot give the figure, the first three species of the day's strip are read; where none of them holds one, no such figure is shown.</li>
    <li>The not-found page of an address that is neither a species address nor a page of your own collection shows the first species of the day's strip, with its lead photograph, its author and licence, and the day its credit was read.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Search ─────────────────────────── -->
  <section aria-labelledby="search">
  <h2 id="search">Search</h2>
  <p class="sum">Search finds a species by its name, an older name, an English name, its family or where it grows. A name you type exactly comes first, then the species whose English name it is. A query that matches nothing is tried again with a typing error forgiven, and the page says so.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: search</span></summary>
  <ul class="rules">
    <li>First, a name typed as a name, its genus first: <span class="ex" data-q="copi" data-order="Copiapoa" data-first>"copi" is the Copiapoas</span>. A word typed whole finds the common names holding it whole too: <span class="ex" data-q="rose" data-order="Rosa | Adenium">"rose" is the roses, then the desert rose, Adenium</span>. A genus that only begins with the word comes after those.</li>
    <li>Then an older name typed as one: <span class="ex" data-q="Sansevieria trifasciata" data-order="Dracaena trifasciata" data-first>"Sansevieria trifasciata" is Dracaena trifasciata</span>. A species that holds the name exactly comes first: <span class="ex" data-q="Cornus mascula" data-order="Cornus mas | Cornus officinalis" data-first>"Cornus mascula" is Cornus mas before Cornus officinalis</span>.</li>
    <li>Then the species that keeps the name's epithet, then one that shows the name among its six: <span class="ex" data-q="Aloe variegata" data-order="Gonialoe variegata | Aloe vera" data-first>"Aloe variegata" is Gonialoe variegata before Aloe vera</span>.</li>
    <li>Then the query read whole against each English name, every word in one name: <span class="ex" data-q="Black eyed Susan" data-order="Rudbeckia hirta">"Black eyed Susan" finds every black-eyed Susan, Rudbeckia hirta among them</span>, however it is capitalised. <span class="ex" data-q="snake plant" data-order="Dracaena trifasciata" data-first>"snake plant" is Dracaena trifasciata</span>, never the words of two names.</li>
    <li>Then every other match, such as a word of an English name with a word of a place.</li>
    <li id="search-everyday">An everyday name typed whole puts one species before all of these, under the heading "Everyday name": of the species that hold the name, the one with the most observations marked cultivated on iNaturalist, with the exceptions below. That counts observations, not plants grown or sold. The others that hold the name follow by the same count. A page lists its English names with those more sources give first, so a species that holds the name further down its list comes before one that holds it higher only with 10 times its count. Past the first six names it counts only where no species holds it higher, or where it has 5,000 and 10 times the count of one of its genus that does. For a name of two words or more, 3 times is enough where the name is the second on its page, or its page is headed by a name that begins with the same word; it takes 5 times where the other's page is headed by the name itself. Nothing is put before a first species that holds the name and has as high a count.</li>
    <li>A species that only ends a longer name with the words ("wax plant" ends "Common wax-plant") is taken where none holds the name whole, or where the longer name heads its page and it has 5,000 such observations and 10 times the count of any that does. One word is an everyday name only where the name heading the page holds it, or closed up (below), and never a generic noun. A scientific name typed keeps the order above.</li>
    <li id="search-level">A name of two words or more may mean several species equally. They then stand together under the heading, and Enter opens the list. That is so where the first is not headed by the name, another is, and the first has under 3,000 such observations and under 10 times the other's. Or another holds the name as high in its list and has more than half the first's count. Or the first has under 3,000 and does not head its page with the name, and the headings of three species of one other genus end with it: "air plant" ends "Giant Airplant", a Tillandsia. That genus must have twice as many such headings as any third, and its most observed of them at least one in 20 of the first's count.</li>
    <li id="search-closed">A name typed closed up, or in parts where it is one word, is that name: "snakeplant" is Dracaena trifasciata. "Common" before a heading's name is left out: "lilac" is Syringa vulgaris, "Common Lilac". One word that is not a page's heading gives way to another genus with three headings that end with it: "airplant" is a Tillandsia.</li>
    <li>So does a genus typed alone, unless a species of another genus has 5,000 such observations and 10 times the count of the genus's own most observed, and is called by that word ("nasturtium" is Tropaeolum majus) or ends a longer name with it and was once named in that genus ("pothos" is Epipremnum aureum, "Golden pothos").</li>
    <li>A family is matched by a whole word, or from its start by a word of six letters or more that is neither a genus here nor a word of the species' own name. So "aizoac" finds the Aizoaceae, and "plant" is never the start of Plantaginaceae.</li>
    <li>Within each, a name that is exactly the query comes first, the shown English name before the others.</li>
    <li>Of the species that hold a one-word query as a name, one whose shown English name holds the word too comes first, wherever the name stands among its others: <span class="ex" data-q="snowdrop" data-order="Galanthus nivalis" data-first>"snowdrop" is Galanthus nivalis, "Common snowdrop", first</span>.</li>
    <li>A generic noun matched alone comes after every match of whole words, unless the species' shown name holds the word. So does a one-word name species of two genera or more are called, unless it is the species' own shown name: <span class="ex" data-q="peppermint" data-order="Mentha × piperita | Eucalyptus" data-first>"peppermint" is Mentha × piperita before the Eucalyptus</span>.</li>
    <li>A one-word name several species of one genus hold leads with the one of them that has the most photographs; a species headed by it with fewer comes after the others that hold it: <span class="ex" data-q="pepper" data-order="Piper nigrum | Piper ponapense">"pepper" lists Piper nigrum before Piper ponapense, which has fewer photographs</span>.</li>
    <li>Then a match of whole words, then a match whose shown English name holds every word.</li>
    <li>Among the English names' matches, a tie goes to the species whose matching name comes earlier among its names. Then to a name written as typed. Then to the species with more photographs: <span class="ex" data-q="jade plant" data-order="Crassula ovata | Crassula arborescens" data-first>"jade plant" is Crassula ovata before Crassula arborescens</span>.</li>
    <li>Then the alphabet: <span class="ex" data-q="fig" data-order="Ficus carica" data-first>"fig" is Ficus carica first</span>.</li>
    <li>A genus typed alone lists its species by how much growers grow them (the count of observations marked cultivated on iNaturalist, <a href="#grown">as "Popular genera" counts them</a>), then by how many English names the sources give them, then by their photographs, then the alphabet: <span class="ex" data-q="echeveria" data-order="Echeveria elegans | Echeveria agavoides">"echeveria" lists Echeveria elegans before Echeveria agavoides</span>. With a second word begun, the species whose own name goes on with it come first, by the same count, most first, then by name: "aloe ma" lists Aloe maculata before Aloe macra. A species with no count comes after those with one in its group, which does not mean that nobody grows it. A whole name typed comes first.</li>
    <li>A species grown 1,000 times or more that the query reaches only by other words (the start of an older name, a spelling, its own text) stands among the English names' matches that hold the words, ordered with them by how much each is grown.</li>
    <li>So does the genus still being typed or misspelt, where one genus answers ("echev", "echevaria"). Another genus that begins with the word comes after it: <span class="ex" data-q="aloe" data-order="Aloe | Aloestrela" data-first>"aloe" is Aloe before Aloestrela</span>. Several genera begun ("c") keep the alphabet.</li>
    <li>Apostrophes are taken out of a word before it is read: <span class="ex" data-q="devils backbone" data-order="Euphorbia tithymaloides" data-first>"devils backbone" is Euphorbia tithymaloides, "Devil's-backbone"</span>.</li>
    <li>A word of four letters or more read as an English plural is matched by its singular too; a scientific name, as typed.</li>
    <li id="search-genus-word">An English word ("plant" and its like aside) that ends over half a genus's headings (five or more, and 15% of all it ends) offers the genus: "rose", Rosa. Of several, three at most; where none, a family likewise: "palm", Arecaceae. The genus goes above its one species of that everyday name where another has 100 times its count: "roses".</li>
    <li>Every older name the backbone gives a species at species rank is searched, though its entry shows six.</li>
    <li>So are the names GBIF or Kew files under one of the species' own varieties or subspecies, read as names of the species, as a name typed. A page does not show them.</li>
    <li>Kew's older names for the plant are searched only as a name typed: two words or more, the first the name's genus in full. <span class="ex" data-q="Echinocactus chrysacanthus" data-order="Ferocactus chrysacanthus" data-first>"Echinocactus chrysacanthus" is Ferocactus chrysacanthus</span>. They are never matched by a similar spelling or a word alone, and a page does not show them.</li>
    <li>An older name the record spells as another species' accepted name here, by another author or with no author, is searched only as a name typed. It comes after the species of that name and every species holding it as an older name of its own.</li>
    <li>Its row says "older name under another author: Sempervivum montanum Sibth. &amp; Sm.", as the species page says it. One the record writes by that species' own author is one name, which GBIF files under both, and stays an older name.</li>
    <li>The name of a page merged into another, typed as a name, lists the page it was merged into first, before every other species that holds the name as an older name: <span class="ex" data-q="Echeveria peacockii" data-order="Echeveria desmetiana | Dudleya pulverulenta" data-first>"Echeveria peacockii" is Echeveria desmetiana, then Dudleya pulverulenta</span>.</li>
    <li>Its row, in the catalogue and in the species picker, says "Echeveria peacockii is merged into this page".</li>
    <li>A match found by an English name its page shows, or by any of two words or more, has that name on its row.</li>
    <li>A match found by an older name says so on its row ("older name: Sansevieria trifasciata") and opens its page with the line that says whose name it is. A name of a subspecies, variety or form of the species found says "a subspecies or variety name filed under this species".</li>
    <li id="search-page">Every species matching the words is the results page, <code>/search</code>: drawn on the server with its first thirty species, so it works without scripts, and marked for search engines not to index.</li>
    <li id="exact-region">A country or region spelt as typed, or named in everyday words (USA, US, UK, Britain, Canaries), comes before a genus that only begins with its letters, and is never read as a genus a letter or two off: "Tibet" is the region before Tibetiodes.</li>
    <li id="cultivar-typed">A genus spelt as typed and two words or more that match no name, as a cultivar typed without quotes, is answered with the genus and the note that the reference lists species. No species is guessed for it. One misspelt word after a genus keeps its similar spellings.</li>
    <li>A genus typed with a region or country gives its Browse row. Enter waits for the answer to the words in the box; a row picked with the arrows opens at once. With no row picked, Enter opens a species' page only where the words are one of its names or begin its scientific name. Otherwise it opens the list of every match.</li>
    <li id="search-languages">Botanical names and English names are searched; a name in another language is not, and the search says so where nothing matches.</li>
  </ul>
  </details>
  <h3 id="search-reading">How a query is read</h3>
  <p class="sum">A query is read as a botanical name written the way growers write it, so an author, a cultivar or "cf." is left out. A query that finds nothing is tried again, and the page says how it read it.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: how a query is read</span></summary>
  <ul class="rules">
    <li>Var., subsp., f., fo. and v. are ranks; after cv. the rest is a cultivar and is left out.</li>
    <li>"cf.", "cfr.", "aff.", "vel aff.", "nr." and "near" (between two words of a name) are skipped. "sp.", "spp." and "nov." end the name.</li>
    <li>"x" or "×" marks a hybrid, and the name starts again after it, so the word after the sign is never an author. A hybrid is found the same with the sign, with an "x" or with neither.</li>
    <li>A cultivar in quotes after the name, any quotes („…“ and «…» among them), is left out when it begins with a capital. A cultivar whose name holds an apostrophe is not read as one, and its words are searched: "Galanthus 'Wendy's Gold'" finds nothing. Quotes around the whole query are taken off, and the text inside is searched.</li>
    <li>An author citation pasted after a name is left out, in either case ("L.", "l.", "Britton &amp; Rose").</li>
    <li>A capitalised word is read as an author only after an epithet of four letters or more. A word ending in a full stop, or a capitalised abbreviation of four characters or fewer ("St.", "L."), is read so only after an epithet or a rank.</li>
    <li>When the reading as a botanical name would leave words out, the whole query is read against the English names first.</li>
    <li>When nothing matches exactly, one typing error is allowed per word of four letters or more, against the species' names only. Family and places are matched only as written. The name nearest to the words comes first, and of names as near, the one whose species has the most such observations.</li>
    <li>A genus of four letters or more still being typed, or misspelt, that several genera answer lists them by how near each is to the word typed, then the genus with more species, then the alphabet: <span class="ex" data-q="lithop" data-order="Lithops | Lithophragma" data-first>"lithop" is Lithops before Lithophragma</span>.</li>
    <li>A genus of the reference typed in full is matched only as typed.</li>
    <li>After a first word with a capital, a capitalised word is matched only against a whole word: <span class="ex" data-q="Aloe Verra" data-order="Aloe vera" data-first>"Aloe Verra" is Aloe vera</span>, not a plant of Algeria, and "Echeveria Lola" is not Echeveria lilacina.</li>
    <li>Then the query is tried again on its first two words. A hyphenated epithet is one word, and a hybrid formula is tried on its first parent. A single letter, two words whose second is a small word such as "of", or the words of a sentence, are never tried again.</li>
    <li>Still nothing: a last word of five letters or more is read from fewer of its letters, as a name still being typed is (one, two and three fewer, then its first four), and the first reading that answers is shown. So "lithops lesleyi" is Lithops lesliei, and the page says which letters it read. A query of two words or more is read so only when its first word is a genus here: "false roselle" is never read as "false rose".</li>
    <li>Last, a genus followed by capitalised words (a cultivar without quotes, "Crassula Gollum") is answered with its genus, but only when the first word is a genus here. A common name in title case ("St Johns Wort") is never cut to its first word.</li>
    <li id="search-places">A sentence that names a place opens places, never a species: "plants native to Mexico" gives Mexico, then each of its regions with its count of native species. A name that is a country and a region of another, as Georgia is, gives both. "Flowers of" or "plants from" is read so only before a place spelt as the reference spells it.</li>
    <li id="search-nearest">"The nearest name" is a genus at most two letters from the word typed (one, for a word of under seven letters), where no other genus is as near. The site does not know what was meant.</li>
    <li>Whenever words were left out, the page says so: "Searched for “Copiapoa cinerea”, leaving out “Phil.”". When the query was tried again: "Nothing matched … as written. Showing results for …". When matches came by a similar spelling, it says that too.</li>
    <li id="search-limit">Searches from one network are counted together, on every page that searches. Past the limit each page says the same thing: "Too many searches from this network. Try again in N minutes", the wait rounded up to the minute.</li>
    <li>The search finds its matches in files the reference is built with (<a href="#corpus">below</a>). Where those files say only that more than 2,000 species would have to be looked through for every word, it lists none and says "Too many species match “…” to list them all. Type another letter or another word to narrow it."</li>
    <li>That is a query of two words or more whose every word begins words of more than 2,000 species ("a e"), a typing error of such a word ("provinses"), or a typing error whose similar spellings would mean looking through more than 12,000 species or putting more than 2,000 in order.</li>
    <li>A word alone, however common, is answered, from the reference's own best hundred answers to it. So is a region of origin typed whole whose every word is that common ("Cape Provinces").</li>
    <li>A query that names a region of origin, whole or in part ("cape prov"), is also answered with the broad region it is part of in the Origin grouping, linked to that row. A region is read through a typing error only where no species answered the query as typed.</li>
    <li>The page says how many species match ("30 of 259 matches"). It shows thirty, and sixty more each time "Show more" is pressed. A genus typed alone links to its catalogue row, which lists every species of the genus.</li>
    <li>An address under an older name goes to the one species that holds it, so /species/arbutus-uva-ursi is Arctostaphylos uva-ursi.</li>
    <li>An address that is an English name (/species/tomato) is answered "not found", with the species that bear it.</li>
    <li>A name two species or more hold goes to none of them, and Enter in the search box opens the list. The page says it is an older name of those species, and names each with the author under which its record holds the name ("Echeveria farinosa Lindl., now Dudleya farinosa; Echeveria farinosa VanHoutte, now Dudleya pulverulenta").</li>
    <li>Where GBIF files one name by one author under two of them it says so ("one name, not two").</li>
    <li>But the old address of a page merged into one of them goes to that one (/species/echeveria-peacockii is Echeveria desmetiana, though Kew's file also files the name under Dudleya pulverulenta). The page says the name is merged into it, and is also an older name of the others, with the author under which each one's record holds it.</li>
    <li>An address the backbone resolves through a subspecies or variety goes to its species, and the page says so, from the names its record holds under the species' varieties.</li>
    <li>An address under a name Kew's file holds as an older name of one species here goes to that species without asking GBIF; one Kew holds for two goes to neither. GBIF's answer never leads to a page whose record says Kew holds the name for another plant: the address is then answered "not found", saying what Kew holds.</li>
    <li>The search is kept in the page's address, so a reload or a shared link answers it again. Back from a species page returns to the same list, as long as it was, at the same place.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Who writes ─────────────────────────── -->
  <section aria-labelledby="written">
  <h2 id="written">Who writes the words</h2>
  <p class="sum">Nothing about a species is written for its page by a person or by AI, apart from credited quotations and the rows of published guides, which Claude shortens from their sources. Every other sentence is a quotation, a figure with its source, or a labelled reading of a fixed rule. The templates were written once, the same for every species.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: who writes the words</span></summary>
  <ul class="rules">
    <li>The figures at the top, the season card and the Cultivation section are figures with their sources, and the readings two fixed rules make of them. Each section's "How this section is made" says which figure each sentence rests on.</li>
    <li>The templates those sentences are filled into, the labels and the notices were written once, for every species, by the author with Claude, an AI coding agent, with which the app itself is built. No text about a species is written by it. They are in <a href="#source">the source code</a>, and no text is written or generated for any one species.</li>
    <li>The labels over the figures ("Cold floor (1 night in 100)", "Warmest month, mean daily high", "Rain a year (median across the range)", "Open-sky light") name the figures under them. They are not readings of them.</li>
    <li>No row says what a plant does, wants or tolerates, or what to do to it.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Refusals ─────────────────────────── -->
  <section aria-labelledby="refusal">
  <h2 id="refusal">A refusal is not an absence</h2>
  <p class="sum">Sources time out and go down. When one does, the page says "not checked", and where a source was not asked, "not asked", rather than showing an empty list. "We have no answer" and "there is nothing" are different facts, and a grower needs to know which.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: a refusal is not an absence</span></summary>
  <ul class="rules">
    <li>Where a page's records were not checked, it says so once, under the name, with why; each section that needs the records points there ("see the note at the top") rather than saying it again.</li>
    <li>Wherever there is no room for the sentence, the mark is one dashed pill reading "not checked", or "not asked" for a source not asked, the same on every page, and tapping it says which source, and when.</li>
    <li>A source that refused is said to have refused. One that failed or was silent has not answered. A call this site held back, or a source a build did not ask, is "not asked".</li>
    <li>A source that answered with two records where the rule takes one (two Wikidata items, two iNaturalist taxa, two Kew entries) is said as "not taken: two items answered", and nothing is taken from it.</li>
    <li>When a source refuses, the build keeps what it gave last time, and records the date it was carried from, and what that build recorded of it.</li>
    <li>What is carried is exact. The summary and the photographs are carried per source, so a refused iNaturalist does not discard the Commons photographs the same build got.</li>
    <li>The range, the records, the map marker and the climate are carried as one snapshot, never piecemeal: a range from one build with records from another would be a page no build made. They are carried only to a page whose GBIF key is the one the records were read under.</li>
    <li>A species page whose data cannot be read at the moment it is asked for says so, and no cache keeps that answer. It is never said to be absent.</li>
    <li>On Today, when the species pages do not answer within fifteen seconds, every plant past the rhythm you set is listed, and each stop says "Resting months not checked". They are asked again on "Check again" and at the next visit.</li>
    <li>The same holds the other way. A species with no habitat climate on file gets no climate rows derived from one.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Records ─────────────────────────── -->
  <section aria-labelledby="records">
  <h2 id="records">Which records count</h2>
  <p class="sum">GBIF's records include garden plants, herbarium sheets placed at the herbarium, and plants outside their native range. A species page keeps only wild records inside Kew's native range. Every record left out by the site's own checks is counted, and the page says why.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: which records count</span></summary>
  <ul class="rules">
    <li id="sample">The build reads a species' georeferenced records with no flagged geospatial issue: at most 2,000 from GBIF's download, or from one of those made for the species with too many records for it (<a href="#most-recorded">below</a>). Where no download holds the species, it reads up to three pages of 300 from GBIF's search.</li>
    <li>From the download, where GBIF holds more than 2,000 of a species' records, the sample is chosen by 0.05° grid cell, not by the file's order, the same way for every page: each record is ranked by a hash of its GBIF id. Where the records lie in 2,000 cells or fewer, every cell gives one record, and the rest of the 2,000 are further records in that hash's order. Where they lie in more, the sample is one record from each of the 2,000 cells whose best record ranks first, so a record alone in its cell can be left out.</li>
    <li>GBIF's search has no order by location. Where it holds more than the pages read, the build also asks for the first 300 inside the box of each of up to five native regions, the largest first, so no region is read only where GBIF's order puts it.</li>
    <li id="most-recorded">888 species have more than 100,000 records each under one of GBIF's keys, too many for that download, and are read from three downloads made for them.
      <ul>
        <li>763 are read from one that took one record in forty by GBIF's own record number and not by place, so each region has the share of it that it has of all GBIF's records of the plant. Where such a page reads another GBIF key too, that key's records are taken at the same share. Its climate is close to the middle of the recorded places read, not of every place the plant grows, and regions where few plants are recorded may count for less than they should. The page says so. Eighteen of these pages read such a key under another name than their own. There, records under names Kew's World Checklist does not hold, or that could not be matched to it, are counted in the page's record, and left out where they are over one in twenty.</li>
        <li>That download holds fewer than 1,168 records of the other 121 in their native range. They are read from one that was asked for every record of them in their native countries, and for none elsewhere. Each page's records are cut to the native range first, and to the names Kew holds as the plant; at most 2,000 are then taken from those left, one to a grid cell first. The climate too is close to the middle of the recorded places read. What such a page counts as outside the native range is what lies outside it in those countries.</li>
        <li>The last four are <i>Bursera simaruba</i>, <i>Dimerandra emarginata</i>, <i>Encyclia stellata</i> and <i>Quercus palustris</i>. The first download holds enough records of each, but many of them stand at the same few spots, so their pages would have rested on less of the range than before. They are read from a third, of every record GBIF has of them, cut to the native range and taken one to a grid cell first in the same way.</li>
      </ul>
    </li>
    <li id="read-in-part">These species were first read through GBIF's search, and that way of reading is no fair sample: 300 records stand for a region of a thousand and for one of a million, so the spot the cold figures are read at need not be close to the middle of where the plant grows. A page not yet read again from its download says so, no other species' closest climates name it, and the front page does not choose it for its list or its examples. A build no longer writes a page read that unevenly, and leaves the page as it was: one where 15% or more of the records read stand in the wrong region by GBIF's own counts, or where the middle of the openly licensed records is 500&nbsp;km or more from the middle of all of them. A build also leaves a page as it was, until someone has looked at it, where the new reading has under three quarters of the grid cells of the one it would replace.</li>
    <li>It drops living specimens (something somebody planted), and records marked introduced or managed.</li>
    <li>It drops every record within 1&nbsp;km of a botanic garden, arboretum, herbarium or zoo on Wikidata's list of them (CC0). Such a record is most often a planted plant, or a sheet placed at the herbarium that keeps it. A wild plant within that kilometre is left out with them, and counted.</li>
    <!-- Round 349 (the owner's D165): the notes rule, with the fixed file it reads, named by its sha256 (notes-left-out.ts). -->
    <li id="notes-planted">It drops every record whose own notes say the plant was planted or tended: its habitat notes, remarks or field notes, read by a fixed list of 21 words and phrases in six languages, such as "cultivated", "planted", "in cultivation", "potted", "greenhouse" and "nursery". A note that says only where a plant grew or how it got there (a garden, a roadside, a field, an escape) keeps its record. The list was read once, on {NOTES_FILE_DAY}, over two of the GBIF downloads the site reads (<a href="https://doi.org/{NOTES_DOWNLOADS[0]}">{NOTES_DOWNLOADS[0]}</a> and <a href="https://doi.org/{NOTES_DOWNLOADS[1]}">{NOTES_DOWNLOADS[1]}</a>), into one file of {NOTES_FILE_RECORDS.toLocaleString('en-GB')} records that every build reads: sha256 <code>{NOTES_FILE_SHA256}</code>. A record GBIF's search gave a page, and neither download held, was not checked for such notes, and the page says how many. Nor was any record from the two downloads of the <a href="#most-recorded">most recorded species</a>, and their pages say that too.</li>
    <li id="records-unseen">The tests leave out a garden plant that its source marks or its notes name, and cannot see one that neither does.</li>
  </ul>
  </details>
  <h3 id="default-points">Default points</h3>
  <p class="sum">Some datasets put records they have no locality for at a country's or a province's middle. A record at such a point is left out, unless its dataset states it is placed to within 10&nbsp;km.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: default points</span></summary>
  <ul class="rules">
    <li>A record at a dataset's default point is left out too, and counted. A default point is a coordinate where the open records of 20 species or more of this reference lie, nearly all with no year.</li>
    <li>It is most often a country's or a province's middle that a dataset gives records it has no place for: one in the middle of Mexico is on the maps of 180 species. The points are read from the reference's own records and listed in <a href="https://github.com/zomethingje-eng/cultifolio/blob/main/scripts/default-points.txt">the list of default points</a>.</li>
    <li>A record there whose dataset states it is placed to within 10&nbsp;km is kept. Most such points are survey plots and local floras that state where they are, and a country's middle states no such thing.</li>
    <li>A record at a default point that names a place but states no accuracy is left out. Some of these are true localities (a village, an estate); the rule accepts that loss, which falls mostly on the maps, since a record with no stated accuracy seldom reaches the climate.</li><!-- decision 5 -->
  </ul>
  </details>
  <h3 id="shapes">Inside the native range</h3>
  <p class="sum">Each record is tested against Kew's native regions, drawn from Natural Earth's provinces. A record just over a border, off a coast or on an island too small to draw counts only when it states that region's country, unless it lies on one of Natural Earth's minor islands placed in that region and states no other country. A record 0.02° or less inside a neighbouring region's shape counts for the native one only by its stated country and, where it names a state or province of one of the two regions (by its name, its ISO 3166-2 code or an old name), by that state.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: inside the native range</span></summary>
  <ul class="rules">
    <li>Each record left is tested against the native range from Kew, and a record outside it is discarded. Restricted records are tested exactly as open ones are.</li>
    <li>A record is inside a native region when it lies in the region's shape.</li>
    <li>A record in no region's shape counts for a native region within the buffer of 0.05° beyond its edge (about 5.6&nbsp;km), or off its coast within the coast reach. That is only when it states the country of the region it would count for.</li>
    <li>A record that states no country counts only where it lies inside a native shape, inside the box of a native region with no shape, or on a native minor island: no region is guessed for it.</li>
    <li>The shapes are simplified to about 2&nbsp;km (0.02°), so a border is drawn no closer than that. A record inside a neighbouring region's shape but within 0.02° of a native one counts for the native region when its stated country is that region's and not the neighbour's. Where both are of its country (the Free State and KwaZulu-Natal), the state or province the record names decides: it counts when that is the native region's, and not when it is the neighbour's. A state is read by its name, by its ISO 3166-2 code (KZN, TX, CN-YN) or by an old province's name (Natal, Transvaal). A code is read where ISO's subdivision is matched to one of Natural Earth's provinces, by its name or by hand: 235 of ISO's subdivisions are not, among them every one of Kiribati's and Morocco's. An old province that held land on both sides decides nothing, and the drawing does: the record lies in the neighbour's shape, so it is the neighbour's. A record that names no state or province, or a third region's, counts, since within the drawing's own accuracy the line cannot tell. So does a record whose state neither the shapes' names nor those codes and old names can match: it is read as naming none.</li>
    <li>Any other record inside another region's shape is that region's, native or not. Aloe vera's record at Khor Fakkan lies in the Gulf States' shape and states the Emirates, so it does not count for Oman, though Oman's border is in reach.</li>
    <li>These are the rules of shapes rule r87, which each page names: r86's, on the same shapes, with a record's stated state read by its ISO 3166-2 code and old provinces' names too. A page whose records were tested by r86 read a state by the shapes' names alone, so a record naming one by a code or an old province's name (Natal) counted, as one naming none. A page whose records were tested by r85 also let in, by the buffer and the coast reach, a record that stated no country, and none across a border.</li>
    <li>The shapes are Natural Earth's states and provinces (public domain), placed in Kew's regions by TDWG's own tables and simplified to about 2&nbsp;km. TDWG's own outlines are not openly licensed, so they are not used.</li>
    <li>They follow TDWG's scheme exactly. Morocco's southern provinces are split at the Western Sahara line, Tarfaya to Morocco and the rest to Western Sahara, and Darjeeling is in the East Himalaya, as TDWG's EHM-DJ. Since rule r86, Gilgit-Baltistan and Azad Kashmir are in the West Himalaya, where TDWG's gazetteer files Gilgit and Baltistan (WHM-JK, Jammu-Kashmir), not in Pakistan.</li>
    <li>A region's countries are those GBIF states a record's, Svalbard's SJ, Bouvet Island's BV, the Caribbean Netherlands' BQ, Saint-Martin's MF and Clipperton Island's CP among them.</li>
    <li>Islands a coarser drawing missed are placed in their regions: the Kermadec Islands, Los Roques, the Aru Islands and Cocos Island. The Snares stay in New Zealand South, where TDWG's gazetteer files them, and Kenting's records lie just off the drawn coast of Taiwan, so they count by the buffer.</li>
    <li>A province TDWG's tables write under an older code (the former Yugoslavia's), or under none (Somaliland, South Sudan, Northern Cyprus, the West Bank), is placed in its TDWG region. An islet the simplification would drop is kept as drawn.</li>
    <li>A remote island that does not fit its region is put in its own region, or left out, rather than costing the whole region its shape.</li>
    <li>366 of the 369 regions have a shape. The other three are tested by their boxes: Christmas Island and the Cocos (Keeling) Islands, which Natural Earth's provinces do not draw, and the South China Sea, whose Spratly Islands TDWG gives no country.</li>
    <li>A region's box is its bounding rectangle, tested with the same buffer as a shape. A box takes in its neighbours' corners, so it can let in a record from a country next door.</li>
    <li id="coast-reach">The coast reach is 0.15° (about 16.7&nbsp;km). A record in no region's shape, at sea or on an islet the shapes do not draw, counts for the region whose drawn coast is nearest within it, when it states that region's country. A record on another region's land never does: Belgium is no part of France's range, however near.</li>
    <li id="islands">A record beyond the coast reach, in no shape, counts for a native region where a source puts land there. That is an island of Natural Earth's minor islands, each given to the region of the nearest shape. Or the record states that region's country and lies within 0.5° of its shape (about 55&nbsp;km), or inside its box, and no other country's drawn land lies nearer.</li>
    <li>Each page's record of its sources says how its records, open and restricted alike, were tested: by the native regions' shapes, by their boxes, or by how many of each, and the rule of the shapes it used.</li>
    <li>A page's record of its sources gives the day it was built, and its records were tested by the rules of that day.</li>
    <li>It counts how each record was let in: inside a shape, by the buffer, by the coast reach, or on a small island.</li>
    <li>The page counts the records it discards. Where every record lies outside the range it says so, and where two or more do, that the range and the records disagree. The map, the marker and the climate count a spot once, however many records stand at it.</li>
    <li>The range has to be Kew's, with native status stated. A national checklist that only reports a plant present cannot tell a wild record from a garden one. For a name Kew does not carry, the page shows the records, says the range is unverified, and derives no marker, climate or sheet from them.</li>
    <li>Restricted-licence records (CC BY-NC) inform the marker and the climate like any other. Only openly licensed records are published, on the map, in the data, or as the marker itself.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Marker ─────────────────────────── -->
  <section aria-labelledby="marker">
  <h2 id="marker">The map marker</h2>
  <p class="sum">The marker is where the records are densest, and it decides nothing else. It sits on a real record where it can. The climate is not read at the marker.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: the map marker</span></summary>
  <ul class="rules">
    <li>Records are binned at 1°. The bin with most neighbours wins if it holds at least half the records or twice the runner-up.</li>
    <li>If no bin dominates at 1°, the test repeats at 2° and 4°, and the densest 4° block stands when none dominates even there.</li>
    <li>Inside the winning cluster the densest 1° population is found again. The marker is the openly licensed record nearest its middle, so the pin is somewhere the plant has been seen.</li>
    <li>When no openly licensed record lies in the population, the marker is the centre of the tenth-of-a-degree cell that holds the population's middle (moved a hundredth of a degree north when a restricted record lies exactly there), so a restricted record's place is never published.</li>
    <li>The page says which kind of point it is.</li>
    <li id="world-window">The world map shows 240° of longitude. Its window slides to hold the native range and the marker, across the date line where that is shorter; a range wider than 240° is drawn on the whole world.</li>
    <li id="no-wild-range">Where Kew gives no native region, the section is headed "Where it is recorded" and its records are records, not in-range records. A plant whose only regions Kew marks extinct says so at the top, in Kew's terms.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Climate ─────────────────────────── -->
  <section aria-labelledby="climate">
  <h2 id="climate">The climate across the range</h2>
  <p class="sum">The habitat climate is read across all the well-placed wild records read, not at one point. A spot is one coordinate to about 100&nbsp;m, however many records stand there. The page shows the middle year and the span the species is recorded in.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: the climate across the range</span></summary>
  <ul class="rules">
    <li>A record counts for the climate when it is placed to within 10&nbsp;km. With no stated accuracy, a person's observation with coordinates to three decimals counts.</li>
    <li>A herbarium sheet placed at a locality's centre with no figure, and every vaguer record, stays on the map and off the climate.</li>
    <li>Each record that counts names one 0.05° cell of the climate grid, and each distinct cell is read once.</li>
    <li>A cell at sea or on ice is dropped and counted. Land is the grid's elevation layer, which averages only land, so a cell with no land has no elevation. The few basins whose whole cell lies below sea level read as sea.</li>
    <li>A cell the elevation layer reads as sea is read all the same where a native region's drawn shape or minor island lies in it: an island narrower than the layer's 60″ pixels, such as Lord Howe Island. Its climate is the cell's, with no elevation, so no height correction is made there, and the page's record says how many such cells it read.</li>
    <li>A species recorded in strength on both sides of the equator takes its year from the larger side alone, since a January median over both is a month no place has. That is three or more cells poleward of 10° on the smaller side, and a fifth of the cells that far out.</li>
    <li>Cells within 10° of the equator stay in either way, and the page says what was left out.</li>
    <li>Three land cells holding in-range records placed to within 10&nbsp;km are the minimum; with fewer, the page says so and derives nothing, but where records placed to within 30&nbsp;km serve instead, which the page says too.</li>
    <li>Where there are in-range records and none is placed well enough, the page says how many records, at how many places, and that none is placed to within 10&nbsp;km by the climate's rule.</li>
    <li>For each month and each measure the app takes the median across the cells: the year the sheet reads. It takes the 10th and 90th percentiles too: the span the species is recorded in.</li>
    <li>The page draws both on a chart, the median as a line and the span as a band, and prints them in a table. It states how many cells and spots they rest on.</li>
    <li>The chart is drawn in the habitat's own months, and says so with the habitat's hemisphere. It shades the three months around the coldest month as the cold quarter, a mark for the eye and not a rule the sheet uses.</li>
    <li>The yearly rain's span is the 10th and 90th percentile of each cell's own yearly total. It is never a sum of monthly percentiles, which would be a year no cell has.</li>
    <li>Radiation is CHELSA's daily mean shortwave flux, taken to a daily total and converted to a daily light integral (DLI). PAR is taken as 45% of shortwave at 4.6&nbsp;µmol per joule, so 1&nbsp;MJ/m²/day is about 2.07&nbsp;mol/m²/day. The terrain is counted on a grid of about 1&nbsp;km. Anything smaller is not, nor shade from other plants or rocks.</li>
  </ul>
  </details>
  <h3 id="koppen">Climate class</h3>
  <p class="sum">The page gives the habitat's Köppen–Geiger class, worked out from the median year's months by the thresholds of Peel, Finlayson and McMahon (2007), each letter with the test that gave it.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: climate class</span></summary>
  <ul class="rules">
    <li>The thresholds are those of Table 1 of <a href="https://doi.org/10.5194/hess-11-1633-2007">Peel, Finlayson and McMahon (2007)</a>. The arid class B is tested first; summer is the warmer of October to March and April to September. Where both the dry-summer and the dry-winter test hold, the half with more rain is summer's rain, as the paper decides it.</li>
    <li>The months read are the median year, each month's median across the range's cells. The class is that year's, not each cell's.</li>
    <li>A warmest month of exactly 10&nbsp;°C is on the paper's boundary between the polar class and the others, and the page gives no class there.</li>
    <li>The same section names the months Walter and Lieth's climate diagrams draw as arid: those whose rain in millimetres is under twice the mean temperature in °C.</li>
    <li id="walter-lieth-diagram">It draws that diagram of the same median year: temperature and rain on one scale, 10&nbsp;°C to 20&nbsp;mm, rain over 100&nbsp;mm at a tenth. Arid months are dotted, humid ones shaded.</li>
  </ul>
  </details>
  <h3 id="rain-gauges">Rain beside weather stations</h3>
  <p class="sum">In the north of Chile and on the high plain of Bolivia and Argentina, CHELSA's rain is more than the gauges average, at every rain gauge read there. Pages whose places lie there say "reads high" after the figure. No figure is changed.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: rain beside weather stations</span></summary>
  <ul class="rules">
    <li>Each gauge's average yearly rain, 1981 to 2010, is set beside the climate cell it stands in, over the same years. A gauge is read where each month of the year has 15 years or more. The figures are those of Chile's water authority and weather service, as the <a href="https://www.cr2.cl/datos-de-precipitacion/">Center for Climate and Resilience Research (CR2)</a> compiled them in 2020, read on 26 December 2026.</li>
    <li>From the border with Peru to Pastos Grandes, 27.1° S, there are 78 such gauges. CHELSA gives more than the gauge at all of them. It gives more than twice at 69, up to 71 times at Azapa by Arica: 48&nbsp;mm a year, where the gauge averages 0.7&nbsp;mm.</li>
    <li>A page is marked where half or more of the cells its climate is read from lie in the north of Chile, from the border with Peru to 27.15° S, by the last gauge that agrees.</li>
    <li>From 23.7° to 25.4° S, about 190&nbsp;km, no such gauge stands. A gap is crossed only where the nearest gauges on both sides, at like heights, each show CHELSA at more than twice the gauge. Here they do. A page that is marked only because the gap is crossed says on its sheet how many of its cells lie there.</li>
    <li>From Caldera's airport to 28° S there are seven more gauges, and they do not agree, so a page there has no mark. CHELSA gives from 1.0 times the gauge, at El Totoral, to 6.4, at Jorquera. Peru is not judged: we have not read its gauges.</li>
    <li id="rain-andes">The high plain runs on into Bolivia and north-west Argentina. All 35 gauges read on it, at 3,400&nbsp;m or higher from 16.5° to 22.1° S, catch less than CHELSA gives. CHELSA gives 1.4 to 5 times the gauge at the 30 in Chile, from CR2. It gives 1.5 to 2.0 times at El Alto, La Paz, Oruro, Potosí and La Quiaca, from NOAA's GHCN-Monthly.</li>
    <li>So a cell over the border counts too if it lies at that height and in that span. It must also be in the puna on the <a href="#ecoregions">map of ecoregions</a>, as all 35 gauges are. Cells on both sides of the border are counted together, and half or more marks the page. Pages over 1,330&nbsp;mm a year are not marked, since no gauge read stands where CHELSA gives so much.</li>
    <li>How much less rain falls at a page's own places is not known, so its figure stays as CHELSA gives it. Filters and the order of a list use that figure too. The spreadsheet has the mark in a column of its own.</li>
  </ul>
  </details>
  <h3 id="few">From few wild spots</h3>
  <p class="sum">A climate read from fewer than 12 spots, or fewer than 5 grid cells, is marked "from few wild spots", with both counts. The cold is read at one of them, the typical spot. Its temperatures are shown as read. Fewer than 12 spots give no hardiness zone.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: from few wild spots</span></summary>
  <ul class="rules">
    <li>Three agreeing spots are enough for a narrow endemic.</li>
    <li id="few-lows">Where a low from fewer than 12 spots is printed with the count out of sight, it says "from 3 wild spots" after the figure.</li>
    <li id="sea-lows">A low read in a weather cell under 80% land is marked the same way. It says "reads warm" after the figure wherever it is printed away from its species' page. On that page it says so beside each cold figure, and so does Compare.</li>
    <li>A page with few spots shows where its typical cell is, beside the figures read there, and Kew's own words for where the plant grows, where Kew gives them.</li>
    <li id="range-words">Where the place shown, or a tenth or more of the records, lies outside Kew's words for the range, the climate says so, by a rule made to miss and, for a few, by hand. “A to B” is all the land between. Compare and a plant's page say so too.</li>
    <li id="food">Where GRIN Taxonomy gives a plant, or a subspecies or variety of it, a use as human food, the climate says some records may be of planted plants. So it does where iNaturalist counts 1,000 or more in cultivation, over five times the published wild records, or where the climate rests on fewer than 1 in 20 of 100 or more wild spots.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Coarse (round 108) ─────────────────────────── -->
  <section aria-labelledby="coarse">
  <h2 id="coarse">From records placed only to within 30&nbsp;km</h2>
  <p class="sum">Where 10&nbsp;km records give no climate, records placed only to within 30&nbsp;km are read, each as the land around it, with no cold floor.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: from records placed only to within 30&nbsp;km</span></summary>
  <ul class="rules">
    <li>A spot here is a coordinate as written, known only to 30&nbsp;km. Only in southern Africa (17° to 35° S, 11° to 33° E) and South-East Asia (6.5° S to 7.5° N, 95° to 119.5° E), never mixed with 10&nbsp;km records; three areas needed, each the land within 15&nbsp;km.</li>
    <li>Tested on 422 species, their exact records blurred: months within 1&nbsp;°C, rain 15%, light 10%. The cold floor, read at one point, failed.</li>
  </ul>
  </details>
  <!-- Round 196 (the review hand-off's 72): coverage by family, counted from the reference the site serves (/api/coverage). -->
  <h3 id="coverage">Coverage by family</h3>
  <p class="sum">How many of each door's families' pages have a habitat climate, and why the rest have none, counted from the reference as served.</p>
  <Coverage as="table" />
  <details class="full in-full"><summary>Why coverage is thin<span class="sr">: coverage by family</span></summary>
  <ul class="rules">
    <li>A family's coverage is thin where few of its wild records are placed to within 10&nbsp;km inside its native range. Publishers often withhold or blur the locations of plants at risk of collection from the wild, and a record placed only to within 30&nbsp;km is read only in the two regions above.</li>
    <li>A page with no GBIF key has its records not asked, and a page whose range Kew does not state as native cannot tell wild records from cultivated ones; each says so.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Extremes ─────────────────────────── -->
  <section aria-labelledby="extremes">
  <h2 id="extremes">The extremes at a typical spot</h2>
  <p class="sum">Cold nights and hot days need one daily weather series, so they are read at one place in the range: a typical spot. They are corrected for height. Where the series and the habitat disagree by more than that correction can explain, they are set aside, and the page says why.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: the extremes at a typical spot</span></summary>
  <ul class="rules">
    <li>The typical spot is the grid cell whose coldest month's mean nightly low is close to the median of that figure across the range. A new page takes the cell nearest it.</li>
    <li>Cells within 0.5&nbsp;°C of that nearest one count as equally near, and of those the cell is taken whose average coldest night is <a href="#spot-inside">nearest the middle of theirs</a>; where fewer than two weather cells can be read, the one holding the most records.</li>
    <li id="spot-kept">A page keeps its spot at each rebuild while five things hold, and chooses again when one does not:
      <ul>
        <li>a record the page keeps still stands in that cell;</li>
        <li>its coldest month's mean nightly low is no more than 1&nbsp;°C further from the median than the nearest cell's;</li>
        <li>the number of records read has not gone up or down by half or more since the day the spot was chosen;</li>
        <li>its NASA POWER cell is land by the rule below, and no more than 1,000&nbsp;m above or below it;</li>
        <li>its average coldest night is no more than 3&nbsp;°C from the <a href="#spot-inside">middle of the typical ones</a>, or none of them is nearer it by half a degree.</li>
      </ul></li>
    <li>Many cells are nearly as typical as the nearest, and some are a continent away, so a few records used to move the spot. Measured on 1,923 pages drawn at random, with one record in twenty left out: the average coldest night moved by more than 2&nbsp;°C in 4.6% of trials before, and in 0.5% with the spot kept by the first four. With the fifth, on 1,768 pages, it is 0.6%. It makes the figure steadier, not truer.</li>
    <li id="spot-alike">Another cell as typical can read several degrees apart. On 59% of those 1,923 pages, at least, the cells within 0.5&nbsp;°C of the nearest differ by more than 3&nbsp;°C in their average coldest night, and on 38% by more than 5&nbsp;°C. Each page says what they read: a reading for each weather cell they stand in, at the places' own height, the lowest to the highest. From ten other weather cells up it is the range eight in ten fall in, with the two ends beside it.</li>
    <li id="spot-inside">A page that chooses its spot takes, of the equally typical places, the one whose average coldest night is nearest the middle of them all; the most records break a tie. A spot kept from before can stand outside the range, and the page says so. Pages older than this rule chose again once, in December 2026, where the figure was outside the range or more than 2&nbsp;°C from the middle and another typical place was nearer it.</li>
    <li>So a spot can depend on a page's past, and two plants with the same records can have different ones. Each page says the day its spot was chosen and the records it had then. A page older than this rule says since when it is known to have read it.</li>
    <li>Its NASA POWER cell (0.5° by 0.625°) must be land: the share of it that is not sea, counted on ETOPO&nbsp;2022's 60-arc-second map. A cell on a coast or an island is averaged with the sea, so up to eleven more candidates within 2&nbsp;°C of the median are tried. The first in a cell of 80% land or more is taken, and the page then reads only its typical places in such cells; those in others count as not read.</li>
    <li id="land-line">Where no candidate has a cell of 80% land, one of 50% serves and the page says its nights read warm. Where none has that, the nearest stands, and the page says what fraction of its POWER cell is land.</li>
    <li id="land-share">Until 25&nbsp;December 2026 the share was read too high on every coast: Gran Canaria's cell as 64%, where 47% of it is land.</li>
    <li id="land-lakes">Large lakes count as land, though the largest warm their shores' nights much as a sea does.</li>
    <li id="land-stations">Tested in December 2026 at 18 coastal weather stations of GHCN-daily (NOAA) with 20 or more full years: in Australia, on the Mediterranean, in California, and on the Gulf of Mexico and in Florida. Each station's average coldest night was set beside two weather cells: the part-sea one it stands in, and the nearest of 80% land in reach. The cell of 80% land was nearer at 17 of the 18. The part-sea cell missed by 4.2&nbsp;°C at the median.</li>
    <li id="land-stations-gaps">Chile, South Africa and Madagascar have only stations with gaps, read on the days they hold: the cell of 80% land was nearer at all four of theirs, and at all seven such stations.</li>
    <li id="land-still-warm">At 18 coastal stations, a cell of 80% land missed the average coldest night by 1.8&nbsp;°C (3.2&nbsp;°F) at the median, and it usually read too warm, by 1.6&nbsp;°C (2.9&nbsp;°F) at the median. And a page does not do quite what was tested: it takes another of its own typical places, which stands in such a cell.</li>
    <li>The position printed for that cell is the cell's centre, never a record's coordinate.</li>
    <li>The app reduces POWER's daily series for the cell: the record low, the 1st-percentile night, the 99th-percentile day, and frost nights as a count over the whole record, so one frost in forty years is printed as one night.</li>
    <li>A series is used only if it covers twenty years at 95% completeness.</li>
    <li>POWER's cell and the grid cell stand at different heights, so the series is corrected at 6.5&nbsp;°C per 1,000&nbsp;m of the difference, and the page says by how much. The grid cell's elevation is its land's alone (the sea floor ETOPO gives under water is left out of a coastal cell's mean, and a cell with no land has no elevation).</li>
    <li id="stations">At ten mountain stations from 2,500&nbsp;m up, the cold floor worked out this way was 4.5&nbsp;°C (8.1&nbsp;°F) off on average, and the USDA zone 1.7 half zones. The stations are GHCN-daily's (NOAA), up to 4,535&nbsp;m, on the Tibetan Plateau, in the Alps and the Rockies, 1981 to 2024. Lower ground was measured only at <a href="#land-stations">coastal stations</a>, and only for the average coldest night. CHELSA's daily series at the station's own kilometre missed by 3.7&nbsp;°C and 1.4. On the Alpine summits, POWER's cells lie 1.2 to 1.8&nbsp;km below, and its correction of 9 to 12&nbsp;°C left it 6 to 8&nbsp;°C too cold: on cold nights a summit lies above the valleys' cold air. So a page whose correction is over 800&nbsp;m says so beside its cold figures. The stations and their figures are in docs/PLAN-146.md in the source.</li>
    <li>When no height is on file for either cell, no correction is applied, and the page says so. The Temperature card says "0&nbsp;m or none" for either; the extremes' line under Evidence used says which.</li>
  </ul>
  </details>
  <h3 id="set-aside">When extremes are set aside</h3>
  <p class="sum">The extremes are set aside when the weather cell stands too far above or below the spot, or when its nights are more than 1.5&nbsp;°C warmer than the habitat's coldest month allows. The page says which, and keeps the figures in its record.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: when extremes are set aside</span></summary>
  <ul class="rules">
    <li>The extremes are set aside, and no cold floor is read from them, for one of three reasons. The page names the one that applies, in its own words, wherever it says they were not used.</li>
    <li>The ground is too far off: the weather cell stands more than 1,000&nbsp;m above or below the typical spot, so its extremes are other terrain's.</li>
    <li>The record low is more than 1.5&nbsp;°C warmer than the coldest month's mean nightly low across the range. At any one spot a record low is colder than any month's mean night, so the weather cell's nights and the habitat's months disagree.</li>
    <li>The 1-in-100 night is more than 1.5&nbsp;°C warmer than that month's mean nightly low. Usually several of that month's nights fall below its mean, more than one in a hundred of the year's, so this is a check that the weather cell's nights and the habitat's months disagree.</li>
    <li>The margin of 1.5&nbsp;°C is the height correction's own uncertainty. A gap within it is no disagreement, and the extremes are kept.</li><!-- decision 7; B2 -->
    <li>Neither of these two checks proves that either source is wrong. It says the two do not describe the same place well enough to put a cold floor beside the habitat's months. The figures set aside stay in the page's record of its sources, which says NASA POWER was read and its figures set aside.</li><!-- decision 7; B2 -->
  </ul>
  </details>
  <h3 id="hardiness">How cold it gets</h3>
  <p class="sum">The section draws the lowest night of each year at the typical spot, the bars the habitat's USDA zone is the mean of, with their mean, the cold floor and the coldest year. From the same nights, the page works out the USDA hardiness zone and the RHS hardiness band of the habitat. The zone is the habitat's, read from where the plant grows wild, not a tested hardiness of the plant.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: hardiness of the habitat</span></summary>
  <ul class="rules">
    <li>USDA's zones are the 30-year mean of each year's lowest temperature, in 10&nbsp;°F zones from −60&nbsp;°F, each split into 5&nbsp;°F halves, "a" the colder (<a href="https://planthardiness.ars.usda.gov/">USDA Plant Hardiness Zone Map</a>).</li>
    <li>The app takes the lowest night of each calendar year from NASA POWER's daily series at the typical spot, corrected for height as the record low is. A year counts only with 347 of its days. It averages the years, turns the exact mean into °F (× 9 ÷ 5 + 32), rounds that to a tenth, and names the zone it falls in. The mean is of the years the series holds, up to 44 from 1981 to 2024, not USDA's 1991 to 2020, and the page says how many. Fewer than 20 complete years give no zone.</li>
    <li id="below-zone">Under the chart, a line counts the years whose lowest night fell below the lower edge of the habitat's own USDA half zone (1a from −60&nbsp;°F, each half zone 5&nbsp;°F): "In 39 years, the lowest night fell below 4.4&nbsp;°C, the lower edge of zone 11a, in 1." It is a count of the bars drawn. No curve is fitted and no return period stated. A page with no zone has no such line.</li>
    <li>The RHS rates a plant H1a to H7 by the coldest it takes (<a href="https://www.rhs.org.uk/plants/trials-awards/award-of-garden-merit/rhs-hardiness-rating">RHS hardiness rating</a>). The page says which band the record low falls in. A figure on a band's edge is in the warmer band, but for 15.0&nbsp;°C, which is H1b, since H1a is warmer than 15&nbsp;°C.</li>
    <li>The chart draws each year's lowest night as a bar, from NASA POWER's daily series. A year with fewer than 347 days is a gap, not a zero. The dashed line is the mean of the bars, with the zone it gives. The dotted line is the cold floor: 1 night in 100 is colder. The coldest year's bar is darker and carries its figure.</li>
    <li>Four figures stand beside it: the lowest night of the series with its year, the USDA zone, the RHS band (which rests on that one night), and the frost nights over the series. The hottest day in 100 (99 of 100 days are cooler) is in the Heat panel.</li>
    <li id="record-low-year">Under them: the record low with its year and the next lowest with its year, read from the yearly lows of the same series. The RHS band rests on that one night of a coarse weather model; the USDA zone on the mean of every year's lowest.</li>
    <li id="not-derived">A page whose extremes are set aside, or were never read, shows neither and draws no chart. It says "USDA zone: not derived" under the name, and here the page's own reason: records placed only to within 30&nbsp;km, a weather cell mostly sea, or one too far above or below the typical spot.</li>
    <li id="zone-part-sea">A weather cell under 80% land is part sea, and the sea keeps its nights warmer than the land's. A page read in one keeps its cold figures, says they are likely too mild, and gives no zone and no RHS band: "Habitat zone: not given". Comparisons with those figures are still made, with the same warning after them, and Compare leaves them out when it marks where plants differ: the row names the plant left out, or, with one plant left, says why nothing is marked. The record-low filter keeps such pages and says how many there are.</li>
    <li id="zone-few">A habitat read from fewer than 12 wild spots, or in a weather cell under 80% land, is given no zone and no RHS band. With few spots, the page says "3 wild spots: too few for a zone" where the zone would stand. A zone reads as a verdict on the plant, and a few spots may stand at one edge of where it grows.</li>
    <li id="snow-frost">Below the chart, where not zero: the days a year snow covers the ground (CHELSA V2.1's snow cover days) and the times a year the temperature crosses freezing (its frost change frequency). Each is the median across the range's cells with its 10th to 90th percentile, 1981 to 2010: the habitat's, not a tested hardiness of the plant. Some cells hold no count of crossings. Where fewer than half have none, the page gives the others' median and count; where half or more have none, it gives no line. The nights above are NASA POWER's, at one spot: a page can show crossings and no frost night.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Seasons ─────────────────────────── -->
  <section aria-labelledby="year">
  <h2 id="year">What the rules read</h2>
  <p class="sum">Two fixed rules read the middle year for seasons: one from the rain, one from the temperature. Every sentence they make is labelled as a reading. None of it says when the plant grows.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: what the rules read</span></summary>
  <ul class="rules">
    <li>The rain rule: the wet season is the smallest set of months that carries 70% of the median year's rain.</li>
    <li id="season-share"></li>
    <li>A wet season over half a degree cooler than the year's mean is wet winters; warmer by as much, wet summers; between, neither. Each needs 55% of the year's rain in its own half of the year, winter's being October to March (south, April to September). Under that it is a rainy season, as are cooler rains within 23.5° of the equator where the month of the coldest nights is dry.</li>
    <li>Where a month of the cooler wet season has a mean nightly low below 0&nbsp;°C, the words add nights below freezing. Today reads no resting months from it.</li>
    <li>When 70% of the rain takes eight months or more, no short rainy season is read: the rain is spread, which says nothing against a long one.</li>
    <li>A temperature curve that moves less than 4&nbsp;°C between its warmest and coldest month is flat: a sharp rainy season is then called neither winter nor summer.</li>
    <li>Under 120&nbsp;mm in the median year (its twelve monthly medians added) there is no rainy season to read. The temperature rule then names the cooler six months, if they are at least a degree cooler than the other six; a flat year names nothing.</li>
    <li>A season that falls in two runs of months is printed as two runs.</li>
  </ul>
  </details>
  <h3 id="shift">Your months</h3>
  <p class="sum">Habitat months are named with their hemisphere. Once you have said where you grow, the year panel's "My months" shifts them by six months for a reader in the other hemisphere.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: your months</span></summary>
  <ul class="rules">
    <li>Wherever habitat months are printed, the page names the hemisphere they belong to.</li>
    <li id="habitat-hemisphere">The habitat's hemisphere is that of the climate's typical cell, chosen among the cells the climate kept. The map's marker is read only where the page has no habitat climate. The build lists each page where the two lie either side of the equator.</li>
    <li>Where the shift rule applies, it gives them shifted six months for a collection in the other hemisphere. The rule applies where the temperature curve moves 4&nbsp;°C or more and the habitat lies 10° or more from the equator.</li>
    <li>So a Namaqualand plant whose rain falls in May to August has that season in a northern greenhouse from November to February.</li>
    <li>The label line and the sheet format a season through one function, so they cannot disagree.</li>
    <li>A species page's year panel (<a href="#year-panel">below</a>) opens in your months where the shift rule applies and your hemisphere is not the habitat's, the habitat's month under each of yours, in the table too; "Its months" draws it in the habitat's, and the one you choose is kept: the next species page and Compare open in it. Where the rule does not apply, or your hemisphere is the habitat's, it has no switch. While your hemisphere is not known, it opens in the habitat's months, and "My months" asks whether you grow in the north or the south, keeps the answer on this device as Settings does, and then draws yours.</li>
    <li>The one chart under it, folded, opens in the same months as the panel. Where the shift rule applies and your hemisphere is not the habitat's, it is drawn in yours unless you last chose the habitat's, every figure moved by six months and named so; "Show in my months" turned off, it is the habitat's. Where the rule does not apply, or your hemisphere is the habitat's, there is no switch and the page says why. While your hemisphere is not known, the switch asks for it first.</li>
    <li>Your hemisphere is your location's, else the hemisphere you chose (north or south, under the year chart or in Settings), else that of your first space with coordinates, and the page says which under the chart.</li>
    <li id="months-not-said">With none of these your hemisphere is not known, and no page guesses it. Months are the habitat's own, with its hemisphere named: "June to November at the habitat (southern hemisphere)", on a label "(hab., S)". Today sets no plant apart by its habitat's season, no rest months are offered, and the page asks which hemisphere you grow in.</li>
    <li id="compare-months">Compare has the same choice for its whole page, "My months" or "Each habitat's own months": it governs the table, both charts and the tables under them. In your months each habitat is moved by its own hemisphere, by the shift rule. Where the rule does not apply, a habitat in the other hemisphere keeps its own months, and the page says which.</li>
    <li id="months-kept">The choice you last made, on a species page's year panel or on Compare, is kept on this device, and Compare opens in it. A species page opens in your months.</li>
  </ul>
  </details>
  <h3 id="year-panel">The year panel</h3>
  <p class="sum">A species page draws the habitat's year as three charts and five small charts on one month axis, with a table of the same figures.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: the year panel</span></summary>
  <ul class="rules">
    <li>Temperature (days, nights dashed, the cold floor dotted where the extremes are on file), rain (bars, the 10th to 90th span as whiskers) and light (the open sky's DLI) each have their own scale. This month is shaded, and its figure is named beside the chart's name.</li>
    <li id="air-error">CHELSA's makers set their layers beside weather stations for 1981 to 2010 (<a href={CHELSA_ERROR_URL} rel="noopener">Brun and others 2022</a>, Table 2). On average its humidity was {-CHELSA_ERROR.humidity.bias} points too low ({CHELSA_ERROR.humidity.stations.toLocaleString('en-GB')} stations), its VPD {CHELSA_ERROR.dryness.biasKpa}&nbsp;kPa too high ({CHELSA_ERROR.dryness.stations.toLocaleString('en-GB')}), its cloud cover {-CHELSA_ERROR.cloud.bias} points too low ({CHELSA_ERROR.cloud.stations.toLocaleString('en-GB')}) and its snow cover {CHELSA_ERROR.snow.biasDays} days a year too long ({CHELSA_ERROR.snow.stations.toLocaleString('en-GB')}). The error differs from station to station, so the pages say it and add nothing to a figure. "More humid than 60 in 100 species" compares CHELSA with itself.</li>
    <li id="sea-air">On a small island CHELSA's days and nights can be the sea's. Where it gives days less than {SEA_AIR.gapC}&nbsp;°C warmer than nights in every month, the page says that it reads like sea air. The figures stay.</li>
    <li id="small-scales">Day length, humidity, VPD, wind and, where the page holds it, cloud cover are five small charts, each scaled to the species. A chart's scale runs from the lowest to the highest figure it draws (the months, their 10th to 90th percentile, and your figures under "Compare with"), with 6% room. It is centred on that range and slid back inside what is possible: nothing below zero, humidity and cloud cover not above 100%, day length 0 to 24&nbsp;h. Each is never tighter than a set span: {SPAN_WORDS}. Each prints its scale's two ends at its right edge; the figure printed over it, "low–high over the year", is the same either way. No figure is drawn anywhere but at its own height.</li>
    <li>Day length is computed, not read: the hours the sun's centre is above −0.833° (the standard refraction and the sun's half-width) on the 15th of each month, at the typical cell's latitude.</li>
    <li>Table shows the charts' figures, each median with its 10th to 90th span where the span differs. It is read by screen readers in either view. CSV gives the table as shown, made in your browser; JSON is the page's record.</li>
    <li id="day-to-night">Day to night is the month's median day less its median night, to a tenth of a degree: the difference of the two medians, not a median of each cell's difference. The table and its CSV say so.</li>
    <li>Under the panel the year is said in two halves: the wet months and the dry where the season rule reads a rainy season, else the warmer six months and the cooler six, with their days, nights, rain and light.</li>
    <li id="year-runs">A half's months are written as runs: one run across the new year where the half crosses it ("November to April"), two where it has a gap ("March to June; September and October"). Its rain is given as its share of the twelve typical months' rain added up, not of the page's yearly figure, and how far apart its days and nights are is the difference of the two figures as printed.</li>
    <li id="axis-steps">Each scale's step is chosen in your units, °C or °F, millimetres or inches: 1, 2 or 5 times a power of ten, with at most six figures on the axis.</li>
    <li id="units-words">In °F and inches a sentence says "inches" in full, and a rule's threshold is in your units with the rule's own figure after it: "under 0.20&nbsp;in (5&nbsp;mm)". Every temperature is written with a true minus sign, and a range with a negative end as "−12 to 1".</li>
    <li id="lens">"Compare with" sets your own conditions over the habitat's figures. Outdoors takes your location from Settings; Growing it's Outdoors panel sets it too. Its months are from the same grid as the habitat's (CHELSA V2.1, 1981 to 2010, the 0.05° cell holding your location), drawn dashed: your days and nights on Temperature, your rain on Rain, your day length on its row, and a mark under each month whose average night is below the habitat's cold floor. Its card says, each line with your figure and the habitat's, your coldest month's average night against its coolest month's, then its cold floor with the words that your location's coldest nights are not read, so nothing is set against it; your rain a year against its, and your day length against its; then "It compares. It does not say what the plant will do." Your location's yearly lowest night is not compared: the grid holds monthly figures only. While comparing, the months are yours. Your figures are printed beside the habitat's: in the month's read-out ("nights 13.4&nbsp;°C · yours 1.2&nbsp;°C"), in what a screen reader hears, and as "Yours" columns in the table and its CSV. With no location set it asks you to set one, and nothing is asked.</li>
    <li id="climate-like"><a href="/climate-like-yours">A climate like yours</a> compares the same grid's figures for your town with each habitat's. The page gives its limits.</li>
    <li id="lens-spaces">Greenhouse, Windowsill and Under lights read your spaces, on this device only: a space's kind is its own or the nearest space above it that sets one, and its temperature and light are inherited as everywhere in My plants. A greenhouse or cold frame opens Greenhouse; a windowsill, or a room, shelf, bench or tray without a lamp, Windowsill; a room, shelf, bench or tray with its hours of light set on that space itself, Under lights; a garden bed or an outdoors space, Outdoors. Greenhouse sets the temperature the space is held at, or bottoms out at, against the average coldest night of the year (<a href="#set-beside">the figure the box under the six uses</a>), drawn as a solid line, and says "Light under glass is not estimated."; it asks nothing of the site, and shows your location's months only when they have been read on the same page (by Outdoors, or by Growing it's Outdoors panel). Windowsill sets the space's light as mol/m²/day (µmol/m²/s × hours × 3,600 ÷ 1,000,000) against the habitat's darkest and brightest months, and its coldest temperature against the average coldest night of the year; that night is drawn on Temperature over the habitat's three coolest months only, as a winter figure. A space whose temperature is the room's at night says "your room at night" in each of these, and is set against the coolest month's average night alone, the one figure of a space's cold also read against the range of the months' nights. On a page with no yearly lows a coldest night is given beside that month's average, with no difference between them. Under lights is a table of the light at the plant, in µmol/m²/s, that gives 25, 50, 75 and 100% of the habitat's darkest month in 12, 14 and 16 hours (mol/m²/day × share × 1,000,000 ÷ (hours × 3,600)), and the year's mean last; your lamp's cell is marked when it is within 5% of one. Where you have several spaces of one kind, the one holding a plant of this species is shown, else the first, with a way to choose. A light reading typed in lux is saved as µmol/m²/s × 0.0185, Apogee Instruments' factor for sunlight (which Apogee credits to Thimijan and Heins, 1983), daylight through glass taken as sunlight.</li>
    <li id="lens-species">Another species sets a second species' habitat beside this one: the search box asks the catalogue's search with the words you type, as the header's does, and the species you pick is read from its page's JSON, as any visitor's browser reads it; nothing of yours is sent. Its medians are drawn dashed, without their bands, and each species is shown in its own season: where the two typical cells lie in different hemispheres, its months are moved six, and the card says so. The card's lines are the two ranges of average nights, the two cold floors, the two pages' own rain a year and the two warmest months' average days, each line with both figures; "The full comparison" opens the compare page with both.</li>
    <li id="growing-panels">A species page's Growing it holds the same comparisons as four panels: Outdoors at your location, In your greenhouse, On your windowsill and Under your lights, each with the sentences its view above writes for the same location or space, and a link that turns it on in the year panel. Before a location or space is set, the panel sets it in place. "Add a greenhouse or cold frame", "Add a windowsill" and "Add a shelf or tray with a lamp" open "Where you grow" (<a href="#where-you-grow">below</a>) at that kind. The rule-read cards (Seasons, Rain, Light, Warmth and air) fold under "The habitat's year, read by rule", below the panels.</li>
    <li id="where-you-grow">"Where you grow" is a sheet on the species page that sets your location or a space for these comparisons. "Set it beside where you grow", under the figures, opens it, as do the year's "Set your location" and Growing it's add links. Outdoors asks your location, or a town you find by name. Asked from "Set it beside where you grow", it also takes the coldest night your own thermometer has read outside, saved as a garden space. A greenhouse or cold frame asks its lowest temperature inside, unheated or held there by a heater. A windowsill asks its coldest temperature, or its light. With no thermometer at the plant it takes the room at night instead, and every line with that figure says "your room at night". Its light is typed in lux or µmol/m²/s, lux × 0.0185 as above, and a lamp's in µmol/m²/s only, since that factor is for sunlight. Under lights asks the hours the lamp is on, and a light reading if you have one. A figure left empty is left out, and nothing is assumed in its place. Saving shows the year with it under "Compare with", or, asked from "Set it beside where you grow", the answer there; a note says what was saved, with Undo.</li>
    <li id="set-beside">"Set it beside where you grow" sets one figure of yours beside the habitat's figure of the same kind, in a sentence fixed and filled in by code. The coldest at the plant, one night, is set beside the average coldest night of the year: the mean of the yearly lows, the figure on the Cold card (NASA POWER). A room at night is set beside the average nightly low in the habitat's coldest month (CHELSA, the median year). A page with no yearly lows gives your coldest night and that month's average, no difference between them, and says why. Outdoors sets the average nightly low of your location's coldest month beside the habitat's, or your own coldest night, where a garden space holds one, beside the average coldest night of the year. A light reading is one moment and the habitat's figure is a whole day, so they are compared only with the hours of light: µmol/m²/s × hours × 3,600 ÷ 1,000,000, the reading taken as held for them, beside the open sky in the habitat's darkest month. The sentence gives both figures, how far apart they are, and what it leaves out: shade in the wild, and what one reading misses in a day. The difference is that of the two figures as printed, in your units. Of several spaces, the one holding your plant of this species is shown, else the kind you looked at last. A plant's own page, and the line after you add one, use the same sentences. On the species page your figure is in the text's colour and the habitat's in the colour of the chart's nights, and a line under the sentence marks where the two stand, the lower at the left, with the typical places' span behind them where the sentence gives it. The line has no scale: it shows which is lower, and by how much only roughly.</li>
    <li id="lens-plant">A plant's page sets the same lens on its own space: "On <i>space</i>, against its habitat", open under its figures, with a small chart of the habitat's year and the space's own temperature or light across it, the lines of the space's view, the closing line and a link to the species page. Its temperature is in the words of "Set it beside where you grow". A space's view is read from its kind and the spaces above it: a room, shelf, bench, tray or other space with its hours of light set on itself is under lights; without them it takes the view of the nearest space above it that has one (a bench in a greenhouse is under glass), else Windowsill. A missing input is said as the setting to make, never as a figure. The part of the page under its buttons waits for the species' figures for at most 0.6 s, saying "Reading the species sheet…"; later ones are shown that visit at the foot of the page. The room for the reference's photograph stays when none comes, and says why: "The reference has no photograph of this species", "No species page under this name, so no reference photograph", "The reference was not reached, so its photograph was not asked for" or "The reference’s photograph did not load".</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Floor ─────────────────────────── -->
  <section aria-labelledby="floor">
  <h2 id="floor">The cold floor</h2>
  <p class="sum">The cold floor is the night only one in a hundred is colder than, at a typical spot in the range. It is a fact about a place, not a tested limit for a plant in a pot. Where it cannot be read, a monthly figure stands in, named as what it is.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: the cold floor</span></summary>
  <ul class="rules">
    <li>The floor is the 1st-percentile night at a typical spot in the range, from NASA POWER.</li>
    <li>When no extremes are on file, no floor is read. That is when none were read, the source refused or was not asked, the weather cell is mostly sea, or they were set aside (<a href="#set-aside">above</a>).</li>
    <li>The coldest month's mean nightly low in the median year, from CHELSA, is shown in its place, named so. A line says it is not a floor, since a month's mean of its lows is warmer than the nights a floor is read from. A label prints neither.</li>
    <li>Nothing stands in for a floor: the plant groups carry no figure.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Archetypes ─────────────────────────── -->
  <section aria-labelledby="archetypes">
  <h2 id="archetypes">Plant groups</h2>
  <p class="sum">The app keeps a small table of plant groups, such as "cactus or succulent". A page takes its group where Kew's own description of the species agrees, or from Kew's words alone where they name one of three groups. A group gives no figure and no advice.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: plant groups</span></summary>
  <ul class="rules">
    <li>The groups: cactus or succulent; bulb, tuber or caudex; tropical foliage plant; orchid; epiphyte; fern; carnivorous plant; temperate garden plant. They are resolved species, then genus, then family.</li>
    <li>Most of the table lists whole genera, and a genus can hold more than one kind of plant. So a page takes its listing only where Kew's own description of the species (its life form and climate, shown as "Kew's description") agrees.</li>
    <li>"Succulent" or "semisucculent" for a cactus or succulent. A geophyte, bulb, corm, tuber or caudex for a bulb, tuber or caudex. An epiphyte for an epiphyte; an epiphyte, lithophyte or climber for an orchid.</li>
    <li>A tropical climate ("wet tropical", "seasonally dry tropical" or "montane tropical", not "subtropical") for a tropical foliage plant, and not one Kew calls a bulb, tuber, corm, caudex or succulent. A temperate, subalpine or subarctic climate for a temperate garden plant, and not one Kew calls an epiphyte. A species the table lists by its own name keeps that listing.</li>
    <li>No life form names a fern or a carnivorous plant, so those two need only a life form on file.</li>
    <li id="group-words">Where the table does not list the plant, or Kew's description does not agree, the page takes a group from Kew's own words, and says so. Three groups alone are taken this way.
      <ul>
        <li>Cactus or succulent, where Kew says "succulent".</li>
        <li>Orchid, where Kew calls an orchid an epiphyte or lithophyte.</li>
        <li>Bulb, tuber or caudex, where Kew says so of a plant whose genus or family the table lists. Kew calls monkshood tuberous too, and the table does not list it.</li>
      </ul></li>
    <li>Some genera are in no group whatever Kew says, such as the slipper orchids and Dyckia.</li>
    <li>Where Kew gives no description, or its words name none of these, the page states no group. Groundsel would be "a cactus or succulent" by its genus, Senecio, and bitter melon "a bulb, tuber or caudex" by Momordica.</li>
    <li>The page says which group, from which listing, and what Kew says, as the table's listing and not as a claim about the plant.</li>
    <li>The table once gave four groups an indoor minimum with no source; those were removed.</li>
    <li>Terrestrial and frost-hardy genera are kept out of the tropical groups. The terrestrial bromeliads (Dyckia, Puya, Hechtia, Deuterocohnia, Encholirium, Fascicularia and their like) are in no group.</li>
    <li>Nor are the terrestrial or temperate orchids (Bletilla, Pleione, Disa, Habenaria, Cypripedium, Calanthe, Dactylorhiza, Ophrys, Paphiopedilum, Phragmipedium, Phaius, Ludisia, Cynorkis, Cymbidium and their like), the rock and ground bromeliads Alcantarea and Billbergia, or Selaginella.</li>
    <li>Brocchinia and Catopsis, bromeliad genera with few carnivorous species, are listed by those species alone.</li>
    <li>A family that splits between groups (Bromeliaceae, Orchidaceae, Araceae and the like) assigns no group by the family alone. Only a genus or species on the table does; where neither is, the app guesses nothing.</li>
    <li>Browse can be filtered by the group, and each group has its own page, listed at <a href="/group">/group</a>. A species in no group is counted as in none. The search offers a group's page for its words ("carnivorous", "orchids").</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── The figures at the top ─────────────────────────── -->
  <section aria-labelledby="notes">
  <h2 id="notes">The figures at the top</h2>
  <p class="sum">The top of a species page answers six questions of the habitat, each with its source beside it. The year at the habitat, further down, draws it in one chart, with the rest of the figures and the rules folded under it. A plant's own page puts the same figures beside the space it lives in, and gives no verdict.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: the figures at the top</span></summary>
  <ul class="rules">
    <li id="how-we-know-rule">"The habitat in six figures" is six answers in the same order on every page. Over them "How we know" gives the wild spots its climate is read from, or, where they are under half of those in Kew's native range, both counts and why the rest are left out, and the years of nights the cold figure is read from. Cold: the average of the lowest night of each year, the figure a zone is built on. Heat: the warmest month's mean daily high. Rain: the year's rain. Light: the darkest to the brightest month's light under open sky. Air: the humidity of the driest to the dampest month. Ground: the median height above sea level across the cells read (ETOPO 2022, each cell's land mean), or the typical cell's on a page read before. Each names its source.</li>
    <li id="bars">Under each of the six figures a bar shows where the habitat sits among the species whose habitat climate rests on 12 spots or more, and the figure's sheet says it in words: "Wetter than 82 in 100 species". The count is of species strictly below, rounded down, so it stops at 99. Cold ranks the average coldest night of the year, among the species with a habitat zone. A page whose weather cell is part sea gives no zone, so it has no rank for cold and is not counted there. Heat ranks the warmest month's daily high; rain an average year's; light and humidity the average of their twelve months; ground the median elevation. A climate read from fewer than 12 spots is ranked for none of the six and counted in none: the page says so in place of the bars. A bar compares habitats. It says nothing of what a plant would do elsewhere.</li>
    <li id="figure-sheet">A figure opens a sheet, "Where this figure comes from". Its first steps count GBIF's records: those published with a position, those read, those kept, and what the rest were left out for, in numbers that add to the records read. Where a page's record did not keep all of those numbers, its sheet says so. The next steps are the places: for the cold figure one typical spot and every night there, for the others each grid cell (0.05°) that holds a kept record, read once, and the median across them. Under the steps are the figure's range, its other readings and the day it was read. It describes a place, and is not a tested limit for the plant.</li>
    <li id="brief-rain">On the Rain card, a line says "Reads high: gauges in the north of Chile catch less", or "on the high plain", where <a href="#rain-gauges">the gauges say so</a>, with their count and source on its sheet. A page that reads high has no bar for its rain, and is not counted in other pages' bars. Compare leaves it out as it does a night that reads warm.</li>
    <li id="brief-cold">On the Cold card, the source line says "from 3 wild spots" where they are few, and a tag says when records are placed only to 30&nbsp;km. Where the weather cell is under 80% land the card says "Reads warm" with the cell's share, and what the typical places read is on its sheet. In its sheet, the typical spot's town and elevation stand beside it. Where the coldest month's nights span more than 15&nbsp;°C across the range, a line says one spot cannot stand for it.</li>
    <li>"Habitat in brief", beside the name, says the same figures in sentences. They are the mean of the yearly lowest nights at the typical spot and where it is, the record low with its year, the frost, the cold floor and what thin figures rest on. Then the USDA zone and RHS band of the habitat, the rain, the hottest day in 100, and Kew's climate and the native range. The sentences are fixed and filled from the page's figures by code; no person or model writes them for any page. A sentence whose figure the page does not hold is left out, and each figure's source is on the line beneath. The page's title and its description are made from the same figures.</li>
    <li id="phone-sections">On a phone, under 700 pixels wide, each section below the top is one row until it is opened. The row holds its heading and one line from the page's own record (the opening sentence of the Wikipedia quotation with "Wikipedia" after it, or Kew's description in Kew's words where there is none, the record low, the season, the photographs' count), which repeats no figure shown above it. The year and the literature add a small picture of the same figures. "Habitat in brief" shows its first sentence and "more". An opened section's heading stays under the top bar with Close. A section you open stays open on the next species page on this device (the key is on <a href="/about/privacy">the privacy page</a>), and "Full", beside the family and genus, opens every section on every species page until you choose "Brief" again. The sections' names are a row of links that stays under the top bar. A section with nothing in it is one quiet line saying what was looked for. The record's card, with the sources, the day the page was built, Cite and the data, is always shown. Printed, and from 700 pixels wide, every section is open; with scripts off, every section is open at every width.</li>
    <li id="trust-line">Under the six one line says what no figure measures: "Fog, dew and shade are not measured." It adds that the rain is the habitat's, not a measure for a pot. Where the records are few, or placed only to within some km, it says how many there are and links the page's note on them. "Wild records" are the records inside the native range Kew gives, where they were tested against it; elsewhere they are "records". With the line come "How this is worked out", "The record" and the units.</li>
    <li id="identity-line">Under the common names, one line says what the plant is and where it is native: Kew's life form, quoted because the words are Kew's ("A “subshrub”, in Kew's words"), then the native regions. A range of more than three regions is given in Kew's own words, quoted; where those are too long for the line, or in doubt, the regions are counted. Without a life form it says "Native to" and the regions. A cultigen is never said to be native: the line names its region of origin with "(as a cultigen)". The habitat's USDA zone ends the line, as "Habitat zone", where the page holds one; a habitat read from too few spots says so there. A page with neither has no line.</li>
    <li id="site-line">A few lines say what the site is and that any growing advice here comes from growers and named sources, never generated: under the name on a wide screen's first visit, until "Got it" puts them away on this device, and at the head of Cultivation on a phone. A page with no habitat climate shows none of the six and says why; a pending one says pending. <a href="#set-beside">"Set it beside where you grow"</a> stands under the name on a wide screen. On a phone it is a button under the six, which opens it there and is open on the next page if you left it so.</li>
    <li>A word of art on a species page (the cold floor, DLI, a cell, the 10th to 90th percentile span, a typical spot, the USDA zone, the RHS band, the Köppen–Geiger class, the Walter–Lieth diagram, research grade, the CITES Appendices) is dotted, and opens the first words of its entry in the <a href="/glossary">glossary</a>, with a link to it. With a pointer or a keyboard they are in a tip beside the word, under a finger in a sheet.</li>
    <li>A species page's title is its names, then the first description of what it holds that is true of it and fits in 60 characters. These are "native range, rainfall, habitat climate", "habitat climate", Kew's life form in its words and "native range and photographs". Where none fits, the shortest is added all the same, so a search result cuts the description and never a name. A title is followed by " · Cultifolio" only where the whole fits in 60.</li>
    <li id="head-description">A page's description, which a search result or a pasted link shows, gives each figure with its source, within 160 characters. With cold figures it gives the habitat zone, cold floor and rain (NASA POWER, CHELSA). Without them, the rain, its dry, wettest and driest months and Kew's climate word. Without a climate, Kew's words quoted, the range, older names and records in the range (GBIF), a climate not checked said before those two. A link's preview shows the lead photograph at quality 80, or the site's card.</li>
    <li id="structured-data">The structured data a search engine reads is the page's own: the species with its genus and family, its English and older names, its GBIF and IPNI numbers, the registers the page links, the photograph and the description, and the trail. <a href="/about/data">The data</a> describes the reference as a dataset, each source with its licence as the page states it.</li>
    <li id="title-cold">A page with a habitat zone or its nights is titled its names, then "habitat hardiness zone and climate" (or "habitat climate and coldest night"). The English name is left out where the whole would pass 70 characters. "Hardiness zone" never follows a plant's name without "habitat" before it.</li>
    <li id="genus-sheet">A genus page offers its species as one sheet to print: the coldest night on record at one typical spot in each species' habitat, coldest first, with the spots it rests on, the rain a year and the season. The lows that read warm or rest on fewer than 12 spots come after the others. Every species with no figure is listed after it, with why. The sheet names its sources and the build's day, and says a habitat's record low is not what a potted plant survives.</li>
    <li>Under the name, the page's classes stand as chips, each only where the page holds it: the Köppen–Geiger class and the CITES Appendix, with the Red List mark where there is one. The RHS band is under How cold it gets, with its night. A page with a climate and no zone shows "USDA zone: not derived", or how few its spots are.</li>
    <li>Under the strip of photographs, where a page holds both, a switch shows all of them, those iNaturalist does not mark cultivated, or those in cultivation, for the lead and the strip. Only what a source marks counts: iNaturalist marks each photograph, and the Smithsonian's say so where the plant was cultivated. Commons and other GBIF photographs, which carry no mark, are under All alone.</li>
    <li>Lower on the page: "Where it grows wild" opens its facts with the ground, the typical cell's elevation from ETOPO 2022, and points to the range across the cells, or says it is not in the reference yet. The photographs stand in rows by what their source marks, "In cultivation", "Not marked cultivated" and "Not marked by their source", each with its count. A species of similar climate you grow says "You grow this" and comes first, decided in this browser from your collection, which is not sent. The record names the registers that accept the name, with each file's day and the id; what was looked for and is not there; and where each figure comes from, with the day the source was asked, which is the same in every list on the page. A row a build kept from an earlier one gives that build's day. How many observations iNaturalist marks captive or cultivated is there too, with the day of the count. "Cite this page" gives the site, the name, the build's day and the page's fingerprint, and its address.</li>
    <li id="report-problem">Beside "Cite this page", while the editor's desk is open, "Report a problem with this page" (<DeskOpen />): which part (the name, the climate, the map, a photograph, the literature, something else), what is wrong in 500 characters, and where you read otherwise, which the editor sees as text, never as a link. For a photograph it asks which one from the page's list, or none in particular. It goes to the editor's desk. What arrives is a lead, never data: nothing a reader sends changes a figure; the editor checks it against the source. What was wrong, whose error it was and what was done are listed on <a href="/about/corrections">Corrections</a>, and a problem not yet looked at is not yet checked, which is not the same as none.</li>
    <li>The order of a species page answers a grower's questions in turn. It opens with the figures of its habitat and a way to set them beside where you grow. Then what the plant is, and its habitat: how cold it gets, the year, and where it grows wild. Then growing it: cultivation, and what growers write. Then its photographs, related species, names and registers, and papers. Last, the record: where each figure came from.</li>
    <li>The warmest month's mean daily high is in the chart's description and in the year panel's table.</li>
    <li>The rain a year: the median of the range's grid cells' own yearly totals; under the chart, how many months of the median year bring 25&nbsp;mm or more. Each cell's twelve months are added first, then the middle of those totals is taken, or the halfway point between the two middle totals when the cells are even in number.</li>
    <li>The open-sky light: the DLI of the darkest and brightest months.</li>
   <li>All but the cold floor and the record low are from CHELSA, and all of those but the rain a year from the median year across the range.</li>
    <li>The chart draws each month's median, and its description gives their total as that. The season rules read the same median year, since "70% of the median year's rain" must be a share of the months it adds up. So the rain rule's total can differ from the figure at the top.</li>
    <li>The sheet's Rain line and the season reading give the median year's total, named "in the median year". Where the page has the cells' median too, the Rain line gives both and says which is which.</li>
    <li>Where two or more months tie for a figure as printed, every one of them is named.</li>
    <li>Under the chart, the season's reading in words and whose months are drawn. The cultivation cards hold the full sentences and rules, each closed until opened but the first; printing the page opens them all.</li>
    <li>A plant's printed label carries two of these in one line, the habitat line, when it is ticked: the season, its months marked "(your months)" where they are moved to yours, and the open-sky light ("open sky 30–65 DLI (CHELSA)"). It carried the cold floor until 24 December 2026.</li>
    <li>Each is printed whole or not at all. On a label too small for both, the last is left off, never cut mid-figure.</li>
    <li>A plant's own page shows, for each compared figure, the habitat median with its 10th–90th span beside the space's setting. It says where your figure sits in the recorded range, and gives no verdict on the plant: the sky over a habitat and a climate percentile are facts about places, not tolerances of a plant in a pot.</li>
    <li id="lens-range">Under the lens, each measure it compares gets one fixed line, except a space's coldest night or the temperature it is held at: that is an extreme, and the range is of average nights. It says where your figure falls against the habitat's 10th to 90th percentile across its cells, month by month in the same season: "inside the range it is recorded in", or below it ("colder than nine in ten of the cells it is recorded in"; drier, dimmer, cooler), or above it (warmer, wetter, brighter), each with its months. A figure on an edge is inside. It states a position and never says "too", "will", "needs", "safe" or "risk": the range is where its records are, not the limit of where it can grow.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── At home (round eighty-seven, stage 2; the lens since round 129) ─────────────────────────── -->
  <section aria-labelledby="at-home">
  <h2 id="at-home">At home</h2>
  <p class="sum">A species page sets your own conditions beside the habitat's in its year panel, with "Compare with" (<a href="#lens">the lens</a>), and under Growing it as four panels (<a href="#growing-panels">the panels</a>). It compares, and never says what the plant will do. The four figures of the old "At home, aim for" are each where they are read with the rest.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: at home</span></summary>
  <ul class="rules">
    <li>Winter nights, the coolest month's mean nightly low from the 10th to the 90th percentile across the range's cells: the Cold answer under the name, and the Nights row of the panel's table.</li>
    <li>Summer days, the warmest month's mean daily high, the same way: the Heat answer, and the table's Days row.</li>
    <li>Grow light: Under lights' table, the light at the plant in µmol/m²/s for 25, 50, 75 and 100% of the darkest month at 12, 14 and 16 hours, and its last row the year's mean, the figure this section gave: µmol/m²/s = mol/m²/day × share × 1,000,000 ÷ (hours × 3,600). The light is the open sky's; a plant among rocks or shrubs gets less.</li>
    <li>Humidity, the lowest to the highest month: the Air answer, and the table's RH row.</li>
    <li>Your own figures in each view: mol/m²/day = µmol/m²/s × hours × 3,600 ÷ 1,000,000; a reading in lux × 0.0185 = µmol/m²/s (<a href="#lens-spaces">the views on your spaces</a>). With no hours set, a space shows the reading and no day's total. A page's old address <code>#at-home</code> lands on the year panel.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Related ─────────────────────────── -->
  <section aria-labelledby="related">
  <h2 id="related">Similar habitat climate</h2>
  <p class="sum">Near the foot of a species page, Related lists up to six species whose habitat climate is nearest. It compares climates month by month, and nothing else. Two plants from alike climates can still want different things in a pot.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: similar habitat climate</span></summary>
  <ul class="rules">
    <li>The distance is one number: the root of the mean squared difference, month by month, in mean daily high and mean nightly low, plus the difference in rain on a log scale.</li>
    <li>The rain is taken as each month's rain plus 1&nbsp;mm, so a month with none can be compared, and weighted so that a factor of 2.7 in that figure counts as three degrees: in a month of 100&nbsp;mm against one of 270&nbsp;mm, three degrees; in a month of 1&nbsp;mm against one of 2.7&nbsp;mm, under two.</li>
    <li>Months are compared in calendar order, so a habitat with the same seasons six months apart is far, not near. On a bench in one hemisphere, two such plants want opposite halves of the year.</li>
    <li>Range, family and photographs do not enter. The list is computed once when the index is built, from the same figures the pages show, and the page says which figures were compared.</li>
    <li>Photographs do not enter the list, only how it is shown: in each strip, and in "Other" species of the genus, the species with a photograph come first and the rest follow as tiles of their name alone, in their order. None is hidden: a related species with no photograph is still a result.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Corpus ─────────────────────────── -->
  <section aria-labelledby="corpus">
  <h2 id="corpus">How the reference is stored</h2>
  <p class="sum">The reference is built on a PC and uploaded as files: one per species page, and small files the server reads instead of the whole index. Each file is named by a hash of its content. So no cache can mix two versions, and a refresh uploads only what changed.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: how the reference is stored</span></summary>
  <ul class="rules">
    <li>Beside the species files, the build works out once what the server would otherwise work out for every request: the index, each hash group's entries and figure sheets, the search's files, and the catalogue's rows for each grouping and chip.</li>
    <li>The index carries each page's record low (<code>low</code>, °C to one decimal, where the page shows one) and the day it was first seen (<code>first</code>). A page's record keeps no first build of its own, so the first day is the earliest day the record still notes, or the day an earlier index gave. For the pages of the reference in November 2026 it is no earlier than the page's first build, and can be later: every day a record notes is a build's or a later reading's.</li>
    <li>The rows under "Popular genera" are worked out by the server from the genus rows' files and the counts' file, once for each reference.</li>
    <li>It writes the files every other name is looked up in. Each page's address, with what a page needs of each species (its tile, its older names, its nearest climates), sits in small files split by a hash of the address. Each other name the reference answers to sits in files of its own.</li>
    <li>It writes the genera with their counts, the front page's photographed species, the browse pages' table with the counts the front page shows of it, and the sitemap's addresses.</li>
    <li>A manifest names every current file by its hash, and the server reads it first. A manifest whose files are not all there is not adopted, nor one whose genera do not count its species.</li>
    <li>The reference's id is a hash of every file's hash, so the same build is the same id.</li>
    <li>A species page, the front page, a species' data file, the sitemap and the search read only the few small files they need. The server never reads or holds the whole index.</li>
    <li>The search's files hold, for each one-, two- or three-letter beginning of a word of a species' names, family and regions, every species with a word so begun, and only what the order reads of it. So a new photograph rewrites none of them.</li>
    <li>A beginning shared by more than 200 species has files one letter longer too. A beginning shared by more than 2,000 species has no file of its own, but the reference's own best hundred answers to that word alone, and how many species match it.</li>
    <li>A second set holds the beginnings with one letter taken out, for similar spellings. Another holds, for each genus of Kew's older names, the species holding one of them.</li>
    <li>A query reads the file of its least common word and those species' photograph counts (kept apart, 4,096 to a file), and puts them in order by the rules above, so its answer is the one the whole index would give. Only then does it read the matches' own entries, from files of 16 species each.</li>
    <li>The build reads each Commons photograph's title against every name the reference holds, and stores the verdict with the photograph. So the server shows a page's photographs without holding those names.</li>
    <li>A species page's id is Kew's: <code>k</code> and the plant_name_id of the taxon Kew accepts for the page, where that taxon is the page's alone. Otherwise it is <code>g</code> and the page's GBIF Backbone key.</li>
    <li>A page whose Kew rows do not decide which taxon it is keeps its GBIF key. So do two pages Kew accepts as one taxon (which is Kew's is not guessed; merging them decides it), and a page merged into another.</li>
    <li>The id is worked out again each time the reference is built. A page's address is its name, not its id, so neither an address nor a link moves when an id does.</li>
    <li>A plant you record keeps the GBIF key the name service or the picker gave it. The reference's files hold each page's GBIF key beside its id, so a plant, an older name and a GBIF key in an address all find their page.</li>
    <li>The sitemap dates each species page by the day its data last changed in what the page shows, so a refresh that changes nothing does not move it. It lists the front page, the about pages, the changes, every species page in files by kind (with a habitat climate; without; then those with no photograph, English name or cultivated record), then the browse pages; the old catalogue's genus rows (<code>/?by=genus&amp;open=</code>) move to the genus pages.</li>
    <li id="sitemap-dates">A region, genus or family page takes the latest day among the species it lists, and the list of guides its newest one's. A page whose day is not known carries no date: never the day of a run or a deploy, which is no page's day.</li>
    <li id="indexnow">After each update, once the reference is up and checked, the site tells the search engines that take part in IndexNow, through <code>yandex.com</code> (Bing among them; Google does not), the addresses of its own pages that are new or changed since the last such message, and a grower's guide when it goes live, changes or goes. Only those addresses: nothing about any reader.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Collection ─────────────────────────── -->
  <section aria-labelledby="collection">
  <h2 id="collection">Your collection</h2>
  <p class="sum">Everything you record stays in this browser, as a log of changes. Two copies of a collection merge by one rule, so a restore or a sync drops no change. Sync encrypts on the device with a key only you hold.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: your collection</span></summary>
  <ul class="rules">
    <li>Your records live in your browser's storage as an append-only log of field-level changes, each stamped with a hybrid logical clock.</li>
    <li>What the app shows is a reading of the log from the start. It is kept as a snapshot between loads, so opening the app does not read every change again; <a href="/about/formats#snapshot">the formats page</a> says when the snapshot is dropped.</li>
    <li><span id="merge-words">Every change is kept in the log; where two devices changed one field, the page shows the later one. The earlier stays in the log, which a backup holds whole (changes.json).</span></li>
    <li>Two devices merge by taking the union of their logs; restore and sync use that one rule, so an old backup restored over a newer collection drops no change, and a sync cut off halfway resumes.</li>
    <li>Sync encrypts every sync bundle on the device with a key only you hold. The server stores ciphertext and cannot read a plant name.</li>
    <li>The server holds a token derived from the key, which cannot be turned back into the key. It is sent with every request, so it is visible wherever request headers are, the platform included.</li>
    <li>Whoever holds the token can read the ciphertext, write junk into the vault up to its limit, and take a photograph's name before your upload does. They cannot open anything.</li>
    <li>The key sits in this browser's storage in the clear, as the collection does, so anyone with this browser profile has both, unless the collection is <a href="#sealed">encrypted on the device</a>, when the key is sealed with it. There is no rotation and no revocation yet.</li>
    <li>"Stop syncing" forgets the key on this device and revokes nothing on the server. A key you believe exposed means a new vault.</li>
    <li>Sync also trusts the server's listing. A device cannot detect a bundle the server withholds, since bundles carry no chain. It can detect a bundle altered in transit (the seal fails) and a photograph swapped (its hash is in the record).</li>
    <li>A plant number is at most 32 characters, with no more than 15 digits in a row. An import keeps a longer one in the plant's notes and gives the next free number.</li>
    <li>When you add a plant, make a new batch or change a plant's name, the reference's own key for a name it heads is filed, whichever answer came first. One press of Add adds one plant.</li>
    <li id="payoff">One plant added opens its page with one comparison at the top: its space's temperature beside the habitat's, else its light, in the sentences of <a href="#set-beside">"Set it beside where you grow"</a>. Each figure is named with where it came from, and nothing is advised. A plant with no space is asked for one there, each space a chip where there are six or fewer, so one tap puts it there and the comparison shows at once; a space with neither figure is asked for its floor. Under it: "A comparison of two climates, not a prediction for your plant." It shows on that visit only, until Close.</li>
    <li id="one-home">My plants, Spaces and Propagation are one switch at the head of each, with their counts; each keeps its address, so no link breaks. My plants offers each space holding plants of its own in a list, in the order the spaces are kept, after All spaces; a space that holds only other spaces is not one. "To look at" lists the plants past their watering rhythm. When Today has plants to look at, a line under the head says how many and where, and leads there; it counts as Today does. On a wide screen the spaces, inner ones indented, and these lists are a column at the left.</li>
    <li id="plant-actions">On a plant's page, Since watered says, with three gaps or more between its waterings, how often you water it on average.</li>
    <li id="identity">A plant's page says its name's state: as received; checked by you, with the day and what you checked it against; or verified by someone, with their name and the day. It is kept in the identification fields of the International Transfer Format (ITF2, BGCI's "Taxonomic Verification"): level 1 for your own check, level 2 for someone else's. It is a record you make; the site infers nothing from it.</li>
    <li id="space-page">A space's page gives its three conditions (temperature, days between waterings, dry months), each "from" the space above when inherited; one set nowhere is not shown. Watered records a watering on every growing plant in the space and those inside it.</li>
    <li id="space-label">A space has a label of its own on the Labels page: its name, the space it sits in, and a code that opens its page, in the chosen sheet's first cell. On an iPhone or iPad a scanned code opens Safari, as a plant's label does.</li>
    <li id="walk-order">Spaces are listed in your walking order: each space has a handle that moves it among the spaces beside it, by dragging or by the arrow keys. Today, that list and every space picker follow that order. It is kept with the collection, so it syncs and is in the backup; two devices that reorder at once keep the later change, and a tie goes by name.</li>
    <li id="move-sheet">Plants moved together: each plant's log gets its move, and one Undo takes them all back.</li>
    <li id="known-as">A plant added by an everyday name leads with it, the botanical name beside it. On the add form that name is kept only where the reference holds it for that species and what you typed is that name or part of it. "Just call it", and "Name you use" in Edit, keep any name you type. Labels, exports, guides and the printed report keep the botanical name; a plant with none is printed under the name you gave it.</li>
    <li id="plant-views">My plants as rows shows each plant's own newest photograph, or a camera tile where it has none, never the species photograph. Under All, the table's Watered records a watering, dated today, on each growing plant listed of that space. "CSV of these" gives the plants listed in the columns of the backup's plants.csv.</li>
    <li id="today-no-rhythm">Today says "All caught up" only where you have set a watering rhythm and none has passed. With none set it says so, and offers to set one or to keep a log without watering reminders. That choice is kept on this device, and setting a rhythm undoes it.</li>
    <li id="today-spaces">Today lists your spaces, not your plants: each one row in the order they are kept, those with plants to look at first, each with a pill ("2 to look at", "next due Sunday", "nothing due"). Frost comes first when the watch has something to say, with the outside plants whose habitat's record low is above the forecast low, and those whose habitat's hottest day in 100 is below its high; a windowsill, room or shelf counts as indoors unless you say otherwise. The open space lists its plants to look at with a tick each: a plant past its rhythm, or with no watering recorded, opens ticked; one listed only for a look (its habitat's dry season, or unseen) opens unticked. One Done records a watering on each ticked plant and "Looked at, left dry" on each unticked one, dated today, with Undo, and opens the next space. Skip, on an unticked plant not got to, records nothing: it stays on Today, the skip held on the device for the day. A plant with no watering rhythm you set is never due; its space lists it by the days since it was watered. After the frost watch, a card gives each species' habitat month now, from its species page, and says where that is the driest or wettest month or the start or end of the rains.</li>
    <li id="left-dry">"Looked at, left dry" is a line on the plant's log, also under Record… on its page; Today's Done writes it for an unticked plant, never a skipped one. It does not change "since watered". It keeps the plant off Today until half the watering rhythm in force has passed, and for at least three days: a judgment, made so a plant still wet is not asked about the next day. A row on Today opens its reason, and, with three gaps or more between its waterings, "You have watered it about every N days": the middle of the last six gaps, in whole days. That is your record said again; it changes nothing Today decides.</li>
    <li id="first-ways">An empty My plants leads with one button, Add your first plant, the example collection under it, then Photo walk and Import a list. It asks for nothing first: a plant's page asks where it lives, and Today asks for the frost watch's location.</li>
    <li>One plant added is said as "Added as" its number, with Undo for a few seconds, which removes it; its number stays reserved. A growing plant's page shows three small steps, Placed, Photograph and First measurement, each marked once done, until all three are.</li>
    <li>In the example collection the reference's photographs are on, for plants without their own, and a photograph in the grid marks one as "ref"; the rows show a plant's own photographs only. A plant of the example whose key the reference has moved from takes the reference's key; a plant of yours is asked first.</li>
    <li>With ten plants or more, no backup ever taken on this device and no sync, My plants says so once, in one line. Not now puts it away for 30 days, after which it comes back if anything has changed. After a backup it asks again once 30 days have passed with changes. Sync ends it.</li>
    <li>A pasted list knows a plant it added before by its line's words alone. Such lines are left out and said; one press adds them as new plants.</li>
    <!-- Round eighty-seven (t1): identity and provenance (src/lib/core/identity.ts). -->
    <li id="items">An offset, division or bulb split can be split off a plant as an item of its accession: a plant of its own under the accession's number and the next free letter, 2026-0012/A, then /B. A letter is never given twice.</li>
    <li>Renumber on an item gives it the accession's next free letter. A plant renumbered, or brought back under a new number, takes its items to that number, each with a line. An item an older version renumbered to a bare number is a plant of its own.</li>
    <li>An import links a plant numbered as an item to the line in the sheet that holds its accession's number. With no such line, it links it to your plant of that number only when the two have the same name, and otherwise adds it as a plant of its own and says why.</li>
    <li>The plants of one accession share their name, identification and provenance, so a change to one is saved on each. Each keeps its own space, log and photographs.</li>
    <li id="no-longer-held">A plant you no longer have is recorded as no longer held, with a reason (died, given away or sold, lost, propagation failed, stolen, reaccessioned), a day and a note. Nothing is deleted: its page stays, with Restore, and it is listed under No longer held.</li>
    <li>A plant marked growing is held, whatever reason an older version left on it, and its next edit clears that reason.</li>
    <li>Recording a death records the plant as no longer held, died, on the death's day. Remove is for a record made by mistake, and a removed plant is listed under No longer held too, with Restore.</li>
    <li id="itf2">Provenance can be given in the codes of ITF2, the International Transfer Format botanic gardens use: the provenance type (W, Z, G or U) and the propagation history. Where your own provenance word means the same in ITF2, the plant's page shows that code and says it was read from the word.</li>
    <li>Wild-collected and F1 are read as W; cultivated seed and vegetative, which ITF2 splits into Z and G, are not read as a type. A pair of codes ITF2 does not allow together, or a code your provenance word contradicts, is refused with the reason.</li>
    <li id="field-numbers">A field number is kept as typed, and read as the collector's code and number where it reads as one: KK1398 is KK and 1398.</li>
    <li>A change of name keeps the name the plant had, the day it stopped and how it had been identified, under Earlier names. A qualifier in the name (cf., aff., nr.) is shown with what it means; sp. names the genus only.</li>
    <li>A rename whose line ("Renamed from … to …") is in the plant's log but whose earlier name is not under Earlier names, as an older version wrote it, is shown there from the line, dated by it, and kept by the plant's next edit.</li>
    <li>The plants sheet carries all of these, under ITF2's column names where ITF2 has a field (prot, prohis, cnam, cid, cdat, idql, vlev, vnam, vdat, vhist), and the import reads them back.</li>
    <li>The <a href="/about/formats">formats page</a> has the details.</li>
  </ul>
  </details>

  <h3 id="season">A plant's growing season</h3>
  <p class="sum">You set a plant's season; its page offers rest months from the habitat's rain and names none. Today does not count it as due in its rest months.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: a plant's growing season</span></summary>
  <ul class="rules">
    <li>Where the rain rule reads wet winters, wet summers or a cooler or warmer rainy season (<a href="#year">the rules</a>), the page offers the months outside the rain, in your hemisphere: "Rest it October to April". While your hemisphere is not known it says the habitat's months and asks. Nothing is written until you take it or set your own.</li>
    <li>Nothing is offered under 120&nbsp;mm a year, for spread rain, a rainy season at the year's mean, a flat curve, frozen wet months, or a hybrid. The page says why.</li>
    <li>A season from the offer reads "Resting October to April, as you set it from its habitat's rain"; a winter-grower, a summer-grower or no rest is one you chose.</li>
    <li>In them Today lists it as resting, with no Water button, and says why.</li>
    <li>A plant's rest months add to its space's dry months: a plant with no rest, in a space kept dry in winter, is kept dry there.</li>
    <li>A plant with a season set is not listed apart in its habitat's dry season; its own months decide. The watering calendar leaves its rest months out too.</li>
  </ul>
  </details>

  <h3 id="attachments">Papers kept with a plant</h3>
  <p class="sum">A plant's page keeps its papers (a CITES permit or certificate, a phytosanitary certificate, an invoice) as a PDF, JPEG or PNG of up to 10 MB, synced and backed up as its photographs are.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: papers kept with a plant</span></summary>
  <ul class="rules">
    <li>A file is taken by its own first bytes, never by its name: a PDF, a JPEG or a PNG, up to 10 MB, and thirty a plant.</li>
    <li>It is kept in this browser as a photograph is: encrypted on the device only when the collection is (<a href="#sealed">below</a>). With sync on it goes into the vault sealed on the device, and the device that receives it checks its hash.</li>
    <li>Open shows it in a new tab from the file on this device; Download saves it under its own name. A paper whose file has not yet come from the device that added it says so.</li>
    <li>A backup holds each paper's file and a restore puts it back. A version of the app made before papers keeps one as a record waiting for fields, syncs and backs up its file, and never shows it as a photograph.</li>
    <li>A collection's papers hold at most 300 MB in all, so the sync vault keeps room for photographs and the log, and a backup with every paper still opens on a phone. The Backup page shows how much the papers hold, warns from 240 MB, and a paper that would pass 300 MB is refused with a sentence saying so.</li>
  </ul>
  </details>

  <h3 id="labels">Labels</h3>
  <p class="sum">Labels print on Avery sheets, on strips to cut, or on label tape 12, 18 or 24&nbsp;mm wide. Each label's QR code carries the plant's number and identity tag.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: labels</span></summary>
  <ul class="rules">
    <li>The code is the plant's address by its number, such as /plants/2026-0012, and after a # the plant's tag, six letters and digits made from its identity: /plants/2026-0012#i=k3x9q2. A sheet label's code adds the species and the name after the tag. What follows the # stays on the phone.</li>
    <li>The plant's page finds the plant by that number in the collection on this device, so it opens with no network, as the rest of your collection does. Any phone's camera shows the number in the address it reads.</li>
    <li>A number can change hands: two devices gave it out offline and one plant was renumbered, a plant brought back took a new number, or a plant came from another collection with its label. So the page opens the plant holding the number only when the code's tag is that plant's.</li>
    <li>When the tag is another plant's on this device, the page says the label was printed for a plant numbered otherwise now, lists that plant and the one holding the number, and opens neither.</li>
    <li>When no plant on this device has the tag, the page says the label names a plant this collection does not hold under that identity.</li>
    <li>A code printed by an earlier version carries the plant's identity, and still opens it. An address with a number and no tag opens the plant holding it, unless a renumbering moved another plant off that number: then it lists both.</li>
    <li>Label tape prints one label a page, 50, 60 or 70&nbsp;mm long, the code and the text 1.5, 2 or 3&nbsp;mm clear of each edge of the tape. Choose the tape printer in the print dialog, set its tape, and print at 100%.</li>
    <li>On 12&nbsp;mm tape the code is 9&nbsp;mm across, and is drawn with error correction L, which reads with up to 7% of it damaged: that keeps it 29 squares a side with the tag, each about 0.31&nbsp;mm. The other stocks' codes use M, which reads with up to 15% damaged.</li>
    <li>A backup label is a second label for each plant with the number alone, as large as the label holds, for the back or the bottom of the pot.</li>
    <li>The large number prints the number at 14 points on a sheet label (9 on the pot-rim stock), or over a third of the tape's width, with the name on one line.</li>
  </ul>
  </details>

  <h3 id="exports">The plants sheet and the report</h3>
  <p class="sum">My plants downloads the plants as a spreadsheet, one column a field, and prints a collection report with photographs.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: the plants sheet and the report</span></summary>
  <ul class="rules">
    <li>The sheet is the backup's plants.csv. After the columns it has always had come the GBIF key, the plant's own watering rhythm and the page its name is an older name of. Then its identity and provenance, the plant it was taken from and how, its season, rest months and where the season came from, its number of photographs and its papers, then its id.</li>
    <li>The log's bookkeeping (a notes edit's base, an import's key, the cover's id) is left out; the whole log is in the backup. An import of the sheet reads back the columns it always has, the identity and provenance, and the plant it was taken from. It names the others apart.</li>
    <li>Prices are totalled by currency as written, never converted.</li>
  </ul>
  </details>

  <h3 id="lock">The app lock</h3>
  <p class="sum">Settings can set a passcode this device asks for before it shows the app. Alone it is a screen, not encryption, keeping out a casual look; Settings can also <a href="#sealed">encrypt the collection</a> under it.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: the app lock</span></summary>
  <ul class="rules">
    <li>Unless the collection is encrypted on the device, the collection, its photographs and papers, and the sync key are kept in this browser's storage as they are. Sync encrypts what it sends.</li>
    <li>So, unless it is encrypted, anyone who can read the browser's storage, through its developer tools, the device's files or a copy of them, can read the collection with or without the passcode.</li>
    <li>The passcode is kept on this device only, as a salted PBKDF2-SHA-256 hash of 600,000 rounds. It is never synced and never in a backup, so each device has its own or none.</li>
    <li>Someone who can read the browser's storage can try passcodes against that hash as fast as their computer allows, and finds a short passcode that way. The hash keeps only a long passcode from being read off the device.</li>
    <li>It asks when the app opens in a new tab or window, and again once the app has been out of sight for the time set: at once, or after 1, 5 or 15 minutes. A reload of an unlocked tab stays unlocked; with the collection encrypted, only while another tab of the app is open to hand it the key.</li>
    <li>After five wrong passcodes it waits 30 seconds. The count and the wait are kept in this browser's storage, so a reload, another tab or a new window does not start them again. The about pages are never behind it.</li>
    <li>If you forget the passcode, this device's sync key opens the app, and so does a backup file of this collection, read on the device and not restored. Either takes the passcode off, to be set again in Settings. The lock screen says which of the two this device has. With the collection encrypted, a backup file cannot open it (<a href="#sealed">below</a>).</li>
    <li>Stopping sync on a locked device says first that the key is a way back, and offers to take the lock off or make a backup. The device keeps a SHA-256 hash of the key it synced with beside the lock, so that key still opens it.</li>
    <li>So it can be set only while sync is on or after a backup made in the last day. With neither the key nor a file, clearing the site's data in the browser takes the lock off, and the collection on this device with it.</li>
    <li>The example collection has no lock.</li>
    <li id="sealed">With the collection encrypted on the device (Settings, under the lock), a random 256-bit key encrypts, with AES-256-GCM. It is kept in the collection's own database only wrapped: under a key derived from the passcode (PBKDF2-SHA-256, 600,000 rounds, a random salt), and under a key derived from each sync key this device has synced with (HKDF-SHA-256).</li>
    <li>Encrypted: each change's value, bound to its stamp, kind, record and field, so it cannot be moved to another record unseen; each photograph's and paper's file and thumbnail, bound to its id; the sync record, which holds the sync key; and the snapshot's reading of the collection.</li>
    <li>Not encrypted, so the database works as before: each change's stamp, kind, record id, field name and time written; the order changes arrived in and the stamps waiting to be sent; and the plant and batch numbers given out.</li>
    <li>Nor the stamps set aside as parked, the device's id, the day of the last backup, or the snapshot's rules, counter and time saved.</li>
    <li>So someone with a copy of the browser's storage and without the passcode or a sync key sees how many records there are, which fields changed and when, and the plant numbers, but not what any record says, nor the photographs, papers or sync key.</li>
    <li>The passcode is the protection: it needs 8 characters or more. The rounds slow each guess and do not make a short passcode safe, since what is stored can be tried against offline.</li>
    <li>Nothing of the collection is read until the passcode opens the key. A new tab asks; a reload of an unlocked tab takes the key from another open tab of the app, or asks. Locking a tab, or its time out of sight passing, forgets the key there and reloads the page.</li>
    <li>Turning it on or off rewrites the collection record by record. A record reads whether it is encrypted or not, so one cut off part-way loses nothing, and the next unlock finishes it.</li>
    <li>Records kept before it was turned on may stay in the browser's own files until the browser tidies them, which the app cannot force.</li>
    <li>A forgotten passcode: a sync key this device synced with opens it, decrypts the collection and takes the passcode off. A backup file holds no key and cannot open it. Without a sync key, the lock screen can delete the collection on this device so it can be restored from a backup file, losing what was added since the file was made unless another device syncs it.</li>
    <li>So it can be turned on only while sync is on or after a backup made in the last day. Taking the lock off decrypts it first.</li>
    <li>A backup file is not encrypted: it is the collection as it is, wherever it is saved. Sync encrypts what it sends, as always.</li>
    <li>While the app is unlocked, the page holds what it shows in memory, as any page does. The example collection is never encrypted.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Lineage, batches and flowering (round eighty-seven, stage 3, t2) ─────────────────────────── -->
  <section aria-labelledby="lineage">
  <h2 id="lineage">Lineage, batches and flowering</h2>
  <p class="sum">A plant's parents and offspring, a batch's counts and the flowerings are read from what you record, never from a photograph.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: lineage, batches and flowering</span></summary>
  <ul class="rules">
    <li>A cross is a Pollinated line on the seed parent, with the pollen parent chosen from your plants, and is written seed parent first: 2026-0001 × 2026-0002. A batch can be sown from it, and the plants potted up from that batch list both parents.</li>
    <li>A batch sown from a cross is filed under the seed parent's species name. The cross is said beside the name, never in its place; a parentage you write yourself stays yours.</li>
    <li>A graft is a Grafted line on the grafted plant, naming the plants its scion and its stock came from, either of which may be none of yours. A graft batch keeps the stock's plant beside the scion's.</li>
    <li>A plant added as an offset, a cutting, a division, a leaf or a bulbil of one of yours keeps a link to it, as a plant potted up from a batch of cuttings does through the batch.</li>
    <li>A plant's page shows its parents and its offspring, one step each way, as links. A parent or a child that is dead, archived or removed is still shown and linked, and one this device holds no record of is said as that.</li>
    <li>A batch's page lists each count as a checkpoint: what had come up or struck by then, what had been potted up and lost by that day, what was alive in the pot, and its share of what went in. Its losses are grouped by the cause you wrote, and a loss with none is said as not stated.</li>
    <li>Pot up splits a batch into plants, each with its own number and its batch.</li>
    <li>Fruit set and seed set are dated lines on a plant, as a flowering is.</li>
    <li>Today's "Flowered this week in past years" lists your plants with a Flowered line in an earlier year whose day and month fall within three days of today's. A line of 29 February counts as the 28th in a year without one. Dead plants are left out.</li>
    <li>The flowering calendar, under My plants, shows which plants flowered in which month, from their Flowered lines, every year together, with the number of years in each month. The species page's flowering by month is from wild records, and is another thing.</li>
    <li>The photo walk, under My plants, adds a room of plants one photograph at a time: take a photograph, name the plant, next. Each becomes a plant with its photograph, in the space chosen at the top.</li>
    <li>The name is the one you type, checked against the reference as the add form checks it. The photograph is resized and kept on this device as every photograph is, and is sent nowhere to be identified.</li>
    <li id="photo-round">The photo round, from a space's page, steps through the space's growing plants in number order, by default those with no photograph in twelve months. Photograph keeps the picture with that plant and counts it as seen, as the space's Stock check does. Not here records it as not seen, and Skip writes nothing.</li>
    <li id="seed-offer">Seed I can offer, under Propagation, lists the plants with a "Set seed" line in the year you choose, for a seed exchange. Each line says garden seed, with the parent's provenance and field number as you recorded them. Where the parent was collected is added only when you tick it. The list is made on this device.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Browse, with your collection (round eighty-seven, stage 2) ─────────────────────────── -->
  <section aria-labelledby="browse-own">
  <h2 id="browse-own">Browse, with your collection</h2>
  <p class="sum">The browse pages are the same for everyone. Pins and the collection lens are worked out in your browser from your own collection.</p>
  <ul class="plain">
    <li>A browse view can be pinned: its filters (regions, family, genus and the rest), not its order or its page. A pin is kept in your collection, so it syncs and is backed up with it; the pin itself goes nowhere else; its view is asked of the site as opening it would be.</li>
    <li>A pin keeps the page ids of the view's species as they were when it was pinned, or when its changes were last opened. Your front page and the empty search box show each pin, and "+3 · −1 since 12 Nov" is the species the reference has added to the view and taken from it since then.</li>
    <li>A view of more than 3,000 species keeps no such list, and its pin says it is too many to follow for changes.</li>
    <li>A pin of a region the reference no longer holds says so, by the region's code, and opens the rest of its view, which it does not follow for changes.</li>
    <li>Opening a pin from the front page or the search box opens its changes, each species by name; one taken from the view that the reference no longer holds is counted, not named. From then on the pin counts from the view's species of that day. That it was opened from a pin is carried by the move itself, never in the address or the browser's storage.</li>
    <li>At most fifty views are pinned; past that, Pin says so.</li>
    <li>On a region's, a genus's or a family's page, a collection with a growing plant shows which of the page's species you grow now and which of your plants belong there. Your plants are matched in this browser against the reference's entries for their species, asked by hash group. In this tab Yours shows all of them, Not yours the others; neither is in the address or in any request. On a region's or a genus's page the lens stands below the results and the regions, and on a family's above the results. Its frame is drawn at once and holds its room while your plants are matched, so nothing on the page moves when it fills; which of your plants belong, and next door on a region's page, are under "Your plants here".</li>
    <li>The search box at the top of every page and the front page's large box are one search. Its Your plants rows are matched in this browser from your collection, by number, field number, name and species, and nothing of them is sent. A species row's figures are the index's: the record low and the rain a year, as the species page reads them. A genus with no habitat climate says so once, on its row.</li>
    <li>A plant filed under another page's name counts as that page's. A plant filed under its genus alone counts on its genus's page only.</li>
    <li>The map picker draws every TDWG level-3 region on the world map from this site's own files, and ticks a region by a press on it, by its keyboard, as the picker says, or by its list. Its files are fetched when it is opened.</li>
    <li>The results map shows how many of a view's species are native to each region, in steps its legend names. A region the view is filtered by holds every result and is drawn apart. Its files are fetched when the map is near the screen, and once the page is idle, so a printed page holds it.</li>
    <li>A region's page names the regions next door: those whose outlines in the shapes file touch it, a corner of one within 0.022 degrees (about 2.4&nbsp;km) of the other's outline, minor islands left out. Three regions have no outline there (Cocos (Keeling) Is., Christmas I., the South China Sea), and their pages say none was worked out.</li>
    <li>The list's record low is the index's: the lowest night in NASA POWER's daily series at the habitat's typical spot, as the species page gives it. An index built without it says "not in this index" and offers no order by it.</li>
    <li>A browse view opens in its default order: the species with a habitat climate first, then the most grown, then the alphabet, so its first tiles show what a page here holds. Its other orders are most grown alone, the alphabet, the coldest month's nights and the record low, each coldest first. In an order by a cold figure, the species the index holds no such figure for follow, A to Z, and the page says how many. By the record low, the lows that read warm or rest on fewer than 12 spots come after the others, in the same order among themselves, since such a low has no rank. The page says how many they are, and that a low is read at one spot in the range, which can lie outside the region shown. Each row in that order names the province or state its low was read in, where the index holds it. Where nothing is counted as grown, the default is the alphabet.</li>
    <li id="browse-filters">Six filters sit first in the rail. Under Habitat: the habitat's record low, the coldest month's mean night, the rain a year and the season, each in bands, in your units. Under Kind of plant: the plant group and Kew's life form, by the words Kew's descriptions use. Ticks within one filter are any of; the filters together, all of. Each choice says how many species ticking it gives.</li>
    <li>Each filter is named as the habitat's figure, or as Kew's words, never as what a plant can take. The record low and the coldest month's nights are two figures of two sources (NASA POWER's daily series, CHELSA's monthly means), never merged. A tile or a list's row gives the nights' average first, then the record low or that the page has none.</li>
    <li>A species the index holds no such figure for is in no band: each filter says how many species have none, and a tick leaves them out, never reading them as warm or dry. An index built without a column offers no such filter and says so.</li>
    <li>A list of more than one page can be jumped within: by first letter in A to Z, by band in a cold order.</li>
    <li>Names on the browse pages are in one alphabet, English at base strength: accents and case are not differences, Æ is read as Ae, and numbers as numbers.</li>
    <li id="ready-views">The ready-made views (<a href="/views">/views</a>) are browse addresses with names, made by rule: each has a short name for its filters, with the filters under it in the words the browse page heads that address with, and is counted as the address gives today. A view whose filter the index does not hold says so and counts nothing; each filter on a habitat figure says how many of the view's species have no such figure in the index. "A species at random" (<a href="/random" data-sveltekit-reload>/random</a>) is drawn from the species that have a photograph and a habitat climate, each as likely as the next, drawn again at each visit. Where the index in use does not hold which species have a photograph, it opens any species, and <a href="/views">/views</a> gives the whole number.</li>
    <li>A list row of a browse view, and each tile of a species page's related strips, has Compare: it puts the species in the compare tray, three at most, as a species page's Compare does.</li>
    <li id="compare-pairs">With nothing chosen, Compare offers three pairs, each with the one figure that sets them apart, read from the two species' pages as they are now. The first is the front page's. The others are two species of one genus, each with a habitat climate, eight or more photographs, at least 100 records in cultivation, and a weather cell that is all land.</li>
    <li>Of those, the second pair is the two whose coldest night on record differs most, and the third, sharing no species with the others, the two whose rain in a year differs most by ratio. A pair whose page or figure is missing is left out.</li>
  </ul>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── From growers (round 143; GROWERS round 41) ───────────────────────────
       The allow-list, the never-list and the limits are printed from the code that applies them (rule 5). -->
  <section aria-labelledby="from-growers">
  <h2 id="from-growers">Growers' guides</h2>
  <p class="sum">A guide is one grower's experience of growing a plant, signed and dated, with their tips. It is theirs, not advice from the site, and is kept apart from the habitat's figures. A grower can post one while the editor's desk is open (<DeskOpen />); a first guide is read before it appears, and nobody tests what one says.</p>
  <details class="full in-full"><summary>The rules in full<span class="sr">: guides by growers</span></summary>
  <ul class="rules">
    <li id="growers-page">Once one guide is live, <a href="/growers">Growers</a> opens on the latest guides, the plants that have one, the longer guides, then the way to write your own. With none yet, it opens on how to write the first.</li>
    <li>A guide is one grower's experience of one plant or batch, or of plants of one species they have grown. "From their log" means it draws on a log in the app with lines on two days or more, the day the plant was got not counted, nor a last watering or repotting an imported sheet brought. So the grower's device says; the server cannot check it. "From memory" means it was written without such a log, and it says so on its face. Where the plant is in the app all the same, the month it was got is said as "by their own log". A guide whose rows hold both a line of the log and the grower's own words or choices says "partly from their log". A guide says whether the plant is alive, died, or is no longer the grower's; one no longer theirs is counted neither as living nor as lost. A plant that died is said so in the guide's heading. Where some of several died, the heading says how many of how many. The count over a list says how many guides are of plants that died where every guide in it was read, and counts only those where all of them did. From memory a grower may also state the coldest night it came through and the months it flowered, and add one photograph from the device, each said as from memory.</li>
    <li id="published-guides">Published guides are chosen by the editor. Claude, an AI, picks each row from the source's own words and cuts it short. A second pass, also by Claude, checks it against the page. A card gives the warnings its source gives. No warning does not mean a plant is safe. The card links to the source and gives the day it was read. It says where its advice was written for or, where the page does not say, where its source is. Where the page lists the plant under another name, the card gives that name. A site that refuses automated reading is not read by a program. An author who wants a card removed <a href="/about/corrections">can ask</a>. A guide that warns of poison comes first, then guides to the plant, then those to its genus, the newest first. A guide to a genus stands on the genus's page and on each species it names, but for one named only for its uses or its history where the advice is plainly for another kind of plant; the genus's other species link to it where they have none of their own. A source's own warning against growing a plant, or that it is invasive somewhere, stands at the top of its card. Where no guide on a page warns of poison, and a guide to its genus or to another plant of it does, the page says so. Under "More growing guides elsewhere" are signed guides this site links to and has not shortened. None of these guides is in a count of growers' guides, in the dataset, the feed or a download.</li>
    <li id="guides-one-list">All guides are at <a href="/guides">/guides</a>, in one list. A longer guide is about one species, a genus or a family, by a named grower, and the editor adds it as a file of the site. A species page shows the most exact guide that covers it, and a genus or family page its own; a guide may name the source it draws on.</li>
    <li>A guide holds only these fields: {#each ALLOWED as f, i (f)}{i ? ', ' : ''}<code>{f}</code>{/each}. Anything else is refused, naming the field.</li>
    <li id="report-evidence">A guide from the log may carry three counts from the plant's log on the day it was written: its waterings, its repots and its photographs, each only where it is one or more. Its card shows them, then the months of the log's first line and its last. They are counts alone: no day and no interval goes with them. The grower may leave them out. They came with the format's second version; a guide of the first has none. The third adds the waterings counted by month of the year over the whole record, with the months of the first and the last, in place of the middle of the last six gaps, and the dry months on their own. It adds a batch's germination, the months it flowered, feeds in the last year and one measure then and now; and, only if the grower ticks it, the cultivar or a collector's field number, which is not a plant's number. The fourth adds a second text, for what went wrong or was lost, and how long the plant has stood where it grows, as the grower answers. The fifth adds the water and the light in the grower's own words, what covered the plant on its coldest night, and whether the first question asked how they grow it. The sixth, since the last day of 2026, adds the winter, tips, how many plants the grower has grown and how many of them are alive, how many other species of the genus they grow the same way, and that a plant is no longer theirs. The water, a mount and the sun, and the grower's zone or climate class in any setting, are the grower's statements, shown as theirs; the class is chosen from a list, so nothing of where they are is sent.</li>
    <li id="report-questions">The form asks where the plant grew, how long it has stood there and how many the grower has grown; whether it is alive, died or is no longer theirs, with nothing chosen beforehand, and, of more than one, how many are alive; the hemisphere; then how it has gone, in their words, which leads the card. How they grow it follows, light, water and winter, then what went wrong and tips for someone starting with it, or, of a plant that died, what they would do differently; any of it may be left empty. To post it needs where the plant grew, how it is now, the hemisphere, a name to sign with and words in one box. Where a plant of the grower's own has a log, a question may offer one line of it, with "Use this": nothing of the log goes in unless the grower presses it. What came from a log has "from their log" after it on the card. What the grower only set in the app does not: a space's hours of light and how cold it is set to get, and the dry months of the plant or its space, which are said as planned. A guide's title joins a length of time to a setting only where the grower said how long it has stood there. Otherwise it says when the plant was got and where it stood on the day of writing, each apart.</li>
    <li id="guide-genus">The form asks how many other species of the genus the grower grows the same way, except of a plant that died. Where they give one or more, the guide is shown on the genus's page too, with that number and the species it is written about, and on no other species' page.</li>
    <li id="report-seasons">The settings are seven: {SETTINGS.map((s) => s.label).join('; ')}. The last of them is for a plant carried out and in with the year. Only the grower can say so, since the app holds one space at a time. Beside a reader's own plant it counts as half a match, indoors or outside.</li>
    <li id="report-moments">When the app asks for a guide: once after a loss is recorded, once the first flowering is recorded, once a plant has been held a year or five (the latest only), and once a batch's seedlings are potted up, else its first germination. A batch's loss counts once it is given up or has lost half or more of those up. Each is one line on the record's page, after it is saved, one at a time, with Not now as large as the offer. Not now quiets those shown until a new one arrives, and is kept with the record. No year is asked of a record made in the last 30 days, and nothing for 30 days after an import or a restore. A guide being written is kept as it is typed, with the record on the device, so it is in your backup and syncs as the record does; posting it clears it. It is worked out on the device: nothing is sent and nothing is counted.</li>
    <li>These private fields are left out: {NEVER.join(', ')}. The grower's name is not in the document; it is kept with the grower.</li>
    <li id="example-no-post">Nothing can be posted from the example collection: its plants and their records are made up. Its form goes as far as the preview and says so in place of Post, it offers no guide at a moment, and the app's post call refuses there.</li>
    <li>A photograph is drawn again on the device, {PHOTO_LONG_EDGE} px on its long edge at most, so nothing of where it was taken goes with it, and any metadata block the browser's own encoder writes is taken out before it is sent. The server refuses a file with any metadata block, with anything after the picture, or with a longer edge.</li>
    <li>What appears at once: an accepted grower's guide and its changes. What waits for the editor: a grower's first guide, every photograph until the editor trusts a grower's, and any words with a web address, an email address or a phone number, whoever wrote them, the species' name as the grower wrote it included. A held grower's guides wait again; a blocked grower's are refused. A guide the editor took down waits again if posted again, and a grower with none accepted may have {NEW_GROWER_WAITING} waiting at most.</li>
    <li id="grower-names">A grower may change the name they sign with. Every change is in the editor's log with the old name and the new. An accepted grower's new name waits for the editor, as does any name that reads as another accepted grower's (the same letters, whatever their case or form), and the cards keep the old one until then. A name may not hold an invisible character.</li>
    <li id="registry-copy">The registry of growers and guides (each grower's name, state and id, each guide's state and species, the editor's log) is copied once a UTC day, and each of the editor's acts as it is made, to the site's own storage, so it outlives the one server object that holds it. No guide's text and no address is in the copy. Each day's copy of the registry is kept 30 days, then deleted by the storage's own rule; the copies of the editor's acts are kept.</li>
    <li>The editor reads for this alone: that it is first-hand, about the plant, sells nothing, names no other person's private details and abuses no one, could not hurt a person or an animal, in any box, the tips too, and says enough to use: where, how long, or what the grower does. One person reads them, by hand, and there is no set time. A guide taken down says so at its address, with the reason, which its author is shown.</li>
    <li>"Report a problem" sends a reason to the editor, who sees it on the guide: the last 20 are kept with it, and those about a person or abusive are read first. Three flags from growers with an accepted guide hide a guide until the editor looks; flags from others never hide anything.</li>
    <li>The counts across a species' guides start at the third grower, stand after the guides, and each says how many guides it counts and how many of those are from logs and how many from memory. None gives a middle: the waterings a year and the age at first flowering are the least and the most. None makes a tie its figure. Each is drawn only where two growers give it, and says how many do, so one grower's two plants are no range; Watered and Medium count living plants, the lost apart, and those no longer the grower's in neither. Each coldest night is listed on its own, with its setting, what covered the plant if they say, and its guide. A guide alone on its page is said to be one grower's account. Helpful is a count of presses, which one person could press from several browsers, and is in none of these counts.</li>
    <li id="orders">Guides can be read Newest, Oldest or Most helpful (a tie goes to the newer). Most helpful is a choice and never the default: a count of presses grows fastest on what was seen first. A species page lists its guides nearest your conditions first, once they are read on your device, and newest first until then. The first of a living plant is open and the others are closed. In the card near the top of the page each grower's first comes before anyone's second; within that, those from a log, then those with words, then the longest held (the time it stood there counts), then the newest. Any list can be read so too. The front page shows one guide by the same order, of the {FRONT_FROM} newest first guides by growers the editor has accepted. The other lists open newest first. Helpful is on longer guides too, once a reader.</li>
    <li id="helpful-totals">Beside a grower's name, once above zero, and on their page: how often readers marked their guides helpful, and on their page from how many readers. It is a count and never a title: a mark says a reader found it useful, not that it is right, and no number of marks makes anyone known to the editor.</li>
    <li>A grower's page counts what they posted and ranks no one. "Known to the editor" marks a grower the editor knows. It is not a count, and no judgment of what a guide says.</li>
    <li>There are no comments, replies or messages: a grower who sees it differently writes their own guide.</li>
    <li>The limits, counted on the server: {GROWER_POSTS_PER_DAY} guides posted or changed a grower a day; {NEW_GROWERS_PER_ADDRESS} new growers an address a day; {GROWER_HELPFUL_PER_DAY} Helpful marks and {GROWER_FLAGS_PER_DAY} flags an address a day; {GROWER_REPORTS_MAX.toLocaleString('en-US')} guides waiting or live in all, and {WAITING_MAX.toLocaleString('en-US')} waiting for the editor. The daily ones lift at midnight UTC; a guide withdrawn or taken down gives its place back. New growers are counted by address and by network (an IPv4 /24 or an IPv6 /48, four times as many).</li>
    <li>Everything posted is the grower's, licensed CC BY 4.0 and credited "© name, CC BY 4.0" wherever it shows. A grower changes or withdraws a guide from the plant's page, or from My guides; its address then says withdrawn. Withdrawing takes it off this site; copies others made under the licence keep it. The <a href="/about/posting">posting terms</a> say the same in full.</li>
  </ul>
  </details>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Privacy ─────────────────────────── -->
  <!-- Round 260 (the UX hand-off's 97): Privacy is a page of its own. The heading stays where the section was, and the ids
       that moved stay here as anchors, so a link made before lands beside the link to the page. -->
  <section aria-labelledby="privacy">
  <h2 id="privacy">Privacy</h2>
  <p class="sum"><span id="withdrawn-text"></span><span id="bcss"></span><span id="on-device"></span><span id="offline-fallback"></span><span id="site-square"></span><span id="problem-sent"></span><span id="lead-q80"></span><span id="nel"></span><span id="cloud-limit"></span><span id="keys-kept"></span><span id="http-cache"></span>What the site knows about you, on this device and on its server, is on <a href="/about/privacy">its own page</a>.</p>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <!-- ─────────────────────────── Glossary ─────────────────────────── -->
  <!-- Round 198 (the review hand-off's 72.9): the glossary has its own address; the anchor stays, for links made before. -->
  <section aria-labelledby="glossary">
  <h2 id="glossary">Words the app uses</h2>
  <p class="sum">The app uses a few words in a set sense, each defined once in the <a href="/glossary">glossary</a>, which has its own page. A word dotted on a species page opens its first words there in a tip.</p>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>

  <section aria-labelledby="source">
  <h2 id="source">The source</h2>
  <p class="sum">Cultifolio is open source: the app under AGPL-3.0, the reference's tooling under MIT. Everything on this page can be checked, run and rebuilt from <a href="https://github.com/zomethingje-eng/cultifolio">github.com/zomethingje-eng/cultifolio</a>, including the scripts that build the reference. Problems and corrections are welcome there.</p>
  <p id="notice">The source code's NOTICE names every source the reference reads, with its licence: those in <a href="#sources">the table above</a>, and the lists read only as codes, names or links (TDWG's region codes and tables, IPNI's and POWO's identifiers, iNaturalist's taxon numbers, and GBIF's dataset descriptions).</p>
  <p class="tocback"><a href="#contents">Contents</a></p>
  </section>
</article>

<style>
  /* A link in a sentence of a plain list still carries the underline (round 219; axe link-in-text-block). */
  .prose { max-width: 720px; font-size: var(--fs-base); line-height: 1.6; color: var(--ink); font-family: var(--ui); }
  /* The brief flush with the page under a rule (round eighty-seven's look; the review of stage 2's pages, 8). Round 268
     (UX-5 2.2): the headings are the serif at 400, upright; it was the scientific names' alone before. */
  /* Round 260 (the UX hand-off's 94.4): an h2 is never lighter than the h3 under it (600, theme.css); it was 400. */
  .prose h2 { font-family: var(--serif); font-weight: 400; font-size: 1.25rem; margin: 32px 0 8px; }
  .prose h3 { font-family: var(--ui); font-size: var(--fs-lg); margin: 20px 0 6px; }
  .prose p { margin: 0 0 12px; }
  .brief { background: none; border-radius: 0; box-shadow: none; border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); padding: 4px 0 14px; margin: 0 0 18px; }
  .brief ul, .plain { padding-left: 1.1rem; }
  .brief li, .plain li { margin: 4px 0; }
  .counts { margin: 8px 0 10px; }
  .toc { font-size: var(--fs-md); line-height: 2; }
  /* Round 260 (the UX hand-off's 94.4): from 1100 px the contents stay in view beside the text, in the room the 720 px
     column leaves; under that each section ends with a link back to them. */
  .tocback { margin: 4px 0 0; font-size: var(--fs-md); }
  @media (min-width: 1100px) {
    .prose { display: grid; grid-template-columns: minmax(0, 720px) minmax(0, 240px); column-gap: 40px; max-width: none; align-items: start; }
    .prose > :global(*) { grid-column: 1; }
    .prose > .toc { grid-column: 2; grid-row: 1 / span 400; position: sticky; top: calc(var(--bar-h, 56px) + 16px); max-height: calc(100vh - var(--bar-h, 56px) - 32px); overflow-y: auto; flex-direction: column; flex-wrap: nowrap; gap: 2px; line-height: 1.5; }
    .tocback { display: none; }
  }
  /* The section's plain summary: what a grower reads first, before the rules (round eighty-four; the reviews' S5, A19). */
  .sum { font-size: var(--fs-lg); line-height: 1.55; margin: 0 0 12px; }
  .rules { padding-left: 1.1rem; margin: 0 0 12px; }
  .rules li { margin: 6px 0; }
  .more, .full { margin: 4px 0 14px; }
  .more > summary, .full > summary { cursor: pointer; font-weight: 600; min-height: var(--tap); display: flex; align-items: center; } /* 44 px under a finger */
  /* The species page's "›", turned when open, so a fold reads as one that opens: display flex drops the browser's own
     triangle, and "The rules in full" read as a small heading (round eighty-six; review P's P8). */
  .more > summary::before, .full > summary::before { content: '›'; content: '›' / ''; display: inline-block; width: 1em; flex: none; color: var(--accent); font-weight: 700; transition: transform 0.15s; }
  .more[open] > summary::before, .full[open] > summary::before { transform: rotate(90deg); }
  @media (prefers-reduced-motion: reduce) { .more > summary::before, .full > summary::before { transition: none; } }
  .tablewrap { overflow-x: auto; margin: 0 0 12px; }
  .src { border-collapse: collapse; width: 100%; font-size: var(--fs-md); }
  .src th, .src td { text-align: left; vertical-align: top; padding: 6px 8px; border-bottom: 1px solid var(--line); }
  .src thead th { font-weight: 700; }
  .src tbody th { font-weight: 600; }
  @media (max-width: 520px) {
    /* A phone reads the table as cards: each source a block, its three cells stacked (no sideways scroll at 320 px). */
    .src thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    .src, .src tbody, .src tr, .src th, .src td { display: block; width: auto; }
    .src tr { border-bottom: 1px solid var(--line); padding: 6px 0; }
    .src th, .src td { border: 0; padding: 2px 0; }
  }
  /* An anchor, /privacy among them, lands 16 px under the top bar, whatever the bar's height: the page's own scroll
     padding is the bar's measured height (--bar-h, theme.css) and 12 px, and this adds 4. Until round eighty-seven it
     added 44 + 16 px, a bar of 44 px counted twice; the bar is 52 to 57 px now, and --bar-h follows it. */
  .prose [id] { scroll-margin-top: 4px; }
  /* The repository's address breaks rather than pushing the page sideways at 320 px and 200% text. */
  .prose a, .prose code { overflow-wrap: anywhere; }
</style>
