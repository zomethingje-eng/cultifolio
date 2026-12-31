<script lang="ts">
  /**
   * The glossary at its own address (round 198; the review hand-off's 72.9). It was the 24th of 25 sections of
   * /about/how, its 53 entries in eight runs with no headings, linked from neither More nor the footer, and /glossary was a
   * 404. Now each group is headed, the words a species page uses first, each group in alphabetical order (a leading "A" or
   * "The" set aside). The entries are /about/how's, word for word, their links to its sections now full addresses; a dotted
   * word's tip is its entry's first words ($lib/ui/ref/terms, tests/unit/r103b-terms.test.ts) and links here.
   */
  import SiteHead from '$lib/ui/SiteHead.svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import AboutNav from '../about/AboutNav.svelte';
</script>

<SiteHead title="Glossary" path="/glossary" description="The words Cultifolio uses in a set sense, each defined once: the species page's, the sources' answers, names, records, your plants, sync, growers and the server." />

<PageHead title="Glossary" kick="About" places={false} sub="The words the app uses in a set sense, each defined once. Where a page uses one, it means this." />

<AboutNav at="glossary" />

<article class="glossary">
  <p class="sum" id="glossary-sum">A word dotted on a species page opens its first words here in a tip. Under a finger they open in a sheet. The groups: <a href="#g-species-page">On a species page</a> · <a href="#g-answers">What a source answered</a> · <a href="#g-names">Names</a> · <a href="#g-records">Records and ranges</a> · <a href="#g-plants">Your plants</a> · <a href="#g-sync">Sync</a> · <a href="#g-growers">Growers</a> · <a href="#g-server">The server</a>.</p>

  <section aria-labelledby="g-species-page">
  <h2 id="g-species-page">On a species page</h2>
  <dl class="gloss">
    <div id="term-across-the-range"><dt>Across the range</dt><dd>Across every cell of the climate grid that holds the species' wild records inside its range. A figure across the range is the median of those cells, with the 10th to 90th percentile span.</dd></div>
    <div id="term-biome"><dt>Biome</dt><dd>In RESOLVE Ecoregions 2017, one of the 14 broad kinds of natural community, such as deserts and xeric shrublands, that the map groups its 846 ecoregions into. A page names each ecoregion's biome as the map gives it. <a href="https://doi.org/10.1093/biosci/bix014" rel="noopener">Dinerstein et al. 2017</a>, BioScience; <a href="/about/how#ecoregions">Ecoregions</a> on How it is made says how a page counts them.</dd></div>
    <div id="term-cell"><dt>Cell</dt><dd>One square of the climate grid, 0.05° on a side: about 5.6&nbsp;km north to south, and less east to west away from the equator.</dd></div>
    <div id="term-cites-appendices"><dt>CITES Appendices</dt><dd>The lists of the Convention on International Trade in Endangered Species of Wild Fauna and Flora, Appendices I, II and III. The page says a listing as CITES publishes it, never what it requires: that is the Convention's text, linked from its entry. <a href="https://cites.org/eng/disc/text.php" rel="noopener">The Convention's text</a>; <a href="/about/how#cites">CITES</a> on How it is made says how a page's listing is read.</dd></div>
    <div id="term-cold-floor"><dt>Cold floor</dt><dd>The 1st-percentile night at a typical spot, from NASA POWER, so one night in a hundred is colder. <a href="/about/how#floor">The cold floor</a> on How it is made says how it is read, and what stands in when none is.</dd></div>
    <dt>Day and night</dt><dd>On the chart and in the table, CHELSA's monthly means of the daily maximum and the daily minimum. A month's "mean daily high" and "mean nightly low" are these, not its mean temperature.</dd>
    <div id="term-dli"><dt>DLI</dt><dd>How much light a whole day brings, not how bright one moment is. Daily light integral: the light a day delivers, in moles of photosynthetically active photons per square metre. The habitat's is the open sky's, converted at 2.07&nbsp;mol of PAR per MJ, and says nothing of the shade a plant grows in.</dd></div>
    <div id="term-ecoregion"><dt>Ecoregion</dt><dd>In RESOLVE Ecoregions 2017 (Dinerstein and others, 2017), one of 846 areas of land, each with its own natural communities, drawn on one map of the world. A page counts the places its wild records fall in by the map's ecoregions; it says where the records are, not where the plant would grow. <a href="https://doi.org/10.1093/biosci/bix014" rel="noopener">Dinerstein et al. 2017</a>, BioScience; <a href="/about/how#ecoregions">Ecoregions</a> on How it is made says how a page counts them.</dd></div>
    <dt>Habitat months</dt><dd>Months as they fall where the species grows wild, in its hemisphere. A page moves them to yours once a location or a hemisphere is set; until then it names the hemisphere they belong to.</dd>
    <div id="term-iucn-red-list"><dt>IUCN Red List</dt><dd>IUCN's assessments of the risk of extinction a species faces. The page shows its global category in IUCN's words, the year assessed and a link, by IUCN's permission. It never shows the assessment's criteria or text, nor a category the site worked out. <a href="https://www.iucnredlist.org/" rel="noopener">The IUCN Red List</a>; <a href="/about/how#red-list">The Red List</a> on How it is made says how a page finds its assessment.</dd></div>
    <div id="term-koppen-geiger-class"><dt>Köppen–Geiger class</dt><dd>A short code for the kind of climate: its first letter is A tropical, B dry, C temperate, D cold or E polar. In Beck and others' words (2018): "The Köppen-Geiger system classifies climate into five main classes and 30 sub-types. The classification is based on threshold values and seasonality of monthly air temperature and precipitation." <a href="https://www.nature.com/articles/sdata2018214" rel="noopener">Beck et al. 2018</a>, read 21 November 2026; <a href="/about/how#koppen">the class</a> on How it is made says how a page's is worked out.</dd></div>
    <div id="term-research-grade"><dt>Research grade</dt><dd>In iNaturalist's words: "Observations become Research Grade when the community agrees on species-level ID or lower." Such an observation has a date, a location and a photograph or sound, and is not of a captive or cultivated organism. <a href="https://help.inaturalist.org/en/support/solutions/articles/151000169936" rel="noopener">iNaturalist's help</a>, read 21 November 2026.</dd></div>
    <div id="term-rhs-band"><dt>RHS band</dt><dd>How much cold a plant is likely to survive, on a British scale from H1a, the least, to H7, the most. In the RHS's words: "Hardiness ratings are determined by the lowest temperature a plant is likely to withstand." Its nine bands, H1a to H7, are ranges of the absolute minimum winter temperature; the page names the band the habitat's record low falls in. <a href="https://www.rhs.org.uk/plants/trials-awards/award-of-garden-merit/rhs-hardiness-rating" rel="noopener">The RHS's ratings</a>, read 21 November 2026.</dd></div>
    <!-- Round 346: the seed dormancy card's term, as the reviewer's reply 16 accepted it, word for word as the card's file holds it (DORMANCY_GLOSSARY; r198a holds the two the same). -->
    <div id="term-seed-dormancy"><dt>Seed dormancy</dt><dd>What keeps a live seed from germinating when it has water, air and warmth. The page shows the class Rosbakh et al. (2023) give the species. <b>Non-dormant</b>: no such block. <b>Physiological</b>: the seed's own hormones hold germination back. <b>Morphological or morphophysiological</b>: the embryo is not fully grown when the seed is shed, alone or with physiological dormancy. <b>Physical, alone or with physiological</b>: a seed or fruit coat that lets no water in. Each of the last two is two classes the data give under one code. The class is not sowing advice. <a href="/about/data#ls-note-seed-dormancy-0">Rosbakh et al. 2023</a>, New Phytologist 240: 555-564, after Baskin &amp; Baskin 2021.</dd></div>
    <!-- Round 326: the soil card's label, in the reviewer's reply 33's words, word for word as the card's file holds it (SOIL_GLOSSARY; r198a holds the two the same). -->
    <div id="term-soil-coldest-months-minimum"><dt>Soil, coldest month’s minimum</dt><dd>The lowest of the twelve monthly minimum temperatures of the soil 0 to 5 cm deep, from a model fitted to soil temperature loggers. At a logger, a month's minimum is, in the paper's words, "the 5% lowest … instantaneous measurement in that month", which the paper says corrects for outliers. It is not a record low. Lembrechts et al. 2022, Global Change Biology.</dd></div>
    <dt>Species page</dt><dd>The reference's page for one species, built ahead of time from the sources <a href="/about/how#sources">How it is made</a> lists.</dd>
    <div id="term-type-specimen"><dt>Type specimen</dt><dd>The specimen a plant's name is fixed to. The page names the type GBIF's openly licensed herbarium records give for its name: the holotype, else the lectotype or neotype, else a duplicate, with its herbarium and the year collected. A sheet is read for the page only where its typified name, or its own name with a dated status and a year that fits, is the page's name or one Kew says shares its type. <a href="/about/how#type-specimen">The type specimen</a> on How it is made says how a page reads it.</dd></div>
    <div id="term-a-typical-spot-in-the-range"><dt>A typical spot in the range</dt><dd>One cell whose coldest month's mean nightly low is close to the median across the range. The daily extremes, which need one weather series, are read there, and the page keeps it while it still fits. On some pages it lies outside Kew's own words for the range, and the page says so.</dd></div>
    <div id="term-usda-zone"><dt>USDA zone</dt><dd>How cold the coldest night of the year is, on average. Lower numbers are colder. In USDA's words: "The map is based on the average annual extreme minimum winter temperature, displayed as 10-degree F zones and 5-degree F half zones." The habitat's zone is worked out the same way from the yearly lowest nights at a typical spot. <a href="https://planthardiness.ars.usda.gov/" rel="noopener">USDA's map</a>, read 21 November 2026; <a href="/about/how#hardiness">Hardiness</a> on How it is made says how. A habitat read from fewer than 12 records is given no zone and no RHS band.</dd></div>
    <div id="term-walter-lieth-diagram"><dt>Walter–Lieth diagram</dt><dd>A chart of the habitat's median year: mean temperature and rain on one scale, 10&nbsp;°C to 20&nbsp;mm, rain over 100&nbsp;mm at a tenth. A month whose rain curve falls under its temperature curve is arid. <a href="/about/how#walter-lieth-diagram">The diagram</a> on How it is made says more.</dd></div>
    <div id="term-wild-record"><dt>Wild record</dt><dd>A record inside Kew's native range that passed the page's tests: its source does not mark it a living specimen, introduced or managed, its own notes do not say it was planted or tended, it is not within a kilometre of a known garden, arboretum, herbarium or zoo, and it is not at a country's or a province's default point. The tests leave out a garden plant that its source marks or its notes name, and cannot see one that neither does. So a garden or roadside plant inside the range can be among the wild records. <a href="/about/how#records">Which records count</a> on How it is made lists the tests in full.</dd></div>
  </dl>
  </section>

  <section aria-labelledby="g-answers">
  <h2 id="g-answers">What a source answered</h2>
  <dl class="gloss">
    <dt>Not asked</dt><dd>A source the build did not ask, such as GBIF's records for a page with no GBIF key, or a call this site held back because its calls were used up for the minute. Not "none" either.</dd>
    <dt>Not checked</dt><dd>A source that did not answer when a page was built: it refused or failed. Not the same as a source that answered "none".</dd>
    <dt>Not reached</dt><dd>This site could not be reached from the device just now. Not the same as "not in the reference".</dd>
    <dt>Pending</dt><dd>The habitat climate has not been derived yet; not a refusal.</dd>
  </dl>
  </section>

  <section aria-labelledby="g-names">
  <h2 id="g-names">Names</h2>
  <dl class="gloss">
    <dt>Autonym</dt><dd>The name a species' own subspecies or variety takes when another is named, repeating the species' epithet: Stapelia hirsuta var. hirsuta. It has no author of its own.</dd>
    <dt>Backbone</dt><dd>GBIF's list of names, each with a number (its key), last built on 28 August 2023. GBIF now files its records under the Catalogue of Life too; this site reads them by the backbone's keys.</dd>
    <dt>Basionym</dt><dd>The name a species was first published under, whose epithet a later name keeps: Echinocactus hamatacanthus is the basionym of Ferocactus hamatacanthus.</dd>
    <dt>Epithet</dt><dd>The second word of a species' name: "vera" in Aloe vera. A subspecies or variety has one of its own after its rank word.</dd>
    <dt>Homotypic</dt><dd>Of two names: resting on one type specimen, so one plant by definition, as a basionym and every name moved from it are. A heterotypic synonym rests on another type: a botanist's judgement that two plants are one.</dd>
    <dt>Older name</dt><dd>A name the species was once published under, or that a source still files it under: a synonym.</dd>
    <dt>Pro parte</dt><dd>"In part": a synonym that stands for only part of a species. Its records are no one species', so they are not read.</dd>
  </dl>
  </section>

  <section aria-labelledby="g-records">
  <h2 id="g-records">Records and ranges</h2>
  <dl class="gloss">
    <dt>Box</dt><dd>A region's bounding rectangle, used to test records where the region has no shape.</dd>
    <dt>Buffer</dt><dd>How far beyond a region's drawn edge a record still counts for it: 0.05°, about 5.6&nbsp;km, the drawing's own accuracy. Only for a record in no region's shape that states that region's country.</dd>
    <dt>Coast reach</dt><dd>How far off a drawn coast a record at sea, or on an islet too small to draw, still counts for the region whose coast is nearest: 0.15°, about 16.7&nbsp;km. Only for a record that states that region's country.</dd>
    <dt>Default point</dt><dd>A coordinate a dataset gives records it has no place for, such as a country's middle. <a href="/about/how#default-points">Records there</a> are left out.</dd>
    <dt>Record</dt><dd>One sighting or specimen of a plant with a place, from GBIF. An open record is under CC0 or CC BY; a restricted one (CC BY-NC) is used but never published.</dd>
  </dl>
  </section>

  <section aria-labelledby="g-plants">
  <h2 id="g-plants">Your plants</h2>
  <dl class="gloss">
    <dt>Batch</dt><dd>A sowing or a tray of cuttings, numbered like a plant, from which plants are potted up.</dd>
    <dt>Checkpoint</dt><dd>A batch's count on a day, with what was alive in the pot that day.</dd>
    <dt>Cross</dt><dd>A pollination you recorded between two of your plants, seed parent first, and the seed it gave.</dd>
    <dt>Plant</dt><dd>One plant (or one pot of a clump) under its own permanent number, the plant number. The number is never reused, even after the plant is gone.</dd>
    <dt>Space</dt><dd>A room, bench, shelf or tray, nested, with the conditions a plant inherits from it.</dd>
  </dl>
  </section>

  <section aria-labelledby="g-sync">
  <h2 id="g-sync">Sync</h2>
  <dl class="gloss">
    <dt>Could not be read here</dt><dd>A sync bundle this version of the app could not read, usually from a newer version, kept whole on the sync page for a later version. Nothing in it is lost.</dd>
    <dt>Held</dt><dd>A change dated more than five minutes ahead of this device's clock, kept out of the collection until the clock reaches it.</dd>
    <dt>Parked</dt><dd>A change from a clock that was badly wrong (stamped more than two days past the arrival of its bundle), kept in the log but counted only if you apply it, on every device alike.</dd>
    <dt>Reading the log</dt><dd>Applying every change in the log in order to get the collection you see; the formats page calls it folding. A change is folded when it is applied.</dd>
    <dt>Sync bundle</dt><dd>A sealed bundle of changes one device sends, as the sync page names it; the formats page calls it a log batch. Also the unit a device keeps whole when it cannot read one.</dd>
    <dt>Sync key</dt><dd>The thirty symbols that encrypt the vault and let a second device join it. There is no account behind it and no recovery.</dd>
    <dt>Vault</dt><dd>The encrypted copy of your collection on this site's server, which sync keeps. It holds sealed bundles of changes and photographs the server cannot read.</dd>
    <dt>Waiting</dt><dd>A record on this device that lacks a field this version requires (a name, a status), usually because its bundle could not be read here. It is kept, not shown, and completes when the field arrives.</dd>
  </dl>
  </section>

  <section aria-labelledby="g-growers">
  <h2 id="g-growers">Growers</h2>
  <dl class="gloss">
    <dt>The editor</dt><dd>The site's owner, reading what waits before it appears.</dd>
    <dt>Growers' guides</dt><dd>A species page's section of guides by growers, kept apart from the habitat's figures.</dd>
    <dt>Guide</dt><dd>One grower's experience of growing a plant, signed and dated, with their tips, from the plant's log or from memory. A longer guide is about one species, or a group grown alike, and the editor adds it.</dd>
    <dt>Helpful</dt><dd>The one mark a reader can give a guide: a count of presses, with no opposite.</dd>
    <dt>Known to the editor</dt><dd>A mark on a grower the editor knows. It is not a count, and no judgment of what a guide says.</dd>
    <dt>Medium</dt><dd>What a plant grows in. Its mineral share is how much of it, by volume, is mineral: all, most, half, some or none.</dd>
    <dt>Your log</dt><dd>A plant's dated lines, kept on your device: waterings, repottings, flowers. Nothing in it is posted unless you put it in a guide.</dd>
  </dl>
  </section>

  <section aria-labelledby="g-server">
  <h2 id="g-server">The server</h2>
  <dl class="gloss">
    <dt>/24, /48, /64</dt><dd>A block of internet addresses that share their first part. An IPv4 /24 is 256 addresses, often one office or one mobile carrier's cell. An IPv6 /64 is usually one household, and a /48 one site or one customer of a provider.</dd>
    <dt>Hash group</dt><dd>One of the groups of a few hundred species your pages ask the reference for, by a hash of the species' address, so the server never learns which species you grow.</dd>
    <dt>KV</dt><dd>Cloudflare's key-value store, in which the server keeps its short-lived counters and some copies.</dd>
  </dl>
  </section>
</article>

<style>
  .glossary { max-width: 72ch; }
  .glossary h2 { margin: 28px 0 8px; }
  .gloss { margin: 0; }
  .gloss dt { font-weight: 600; margin-top: 12px; }
  .gloss dd { margin: 2px 0 0; }
  .gloss > div:target dt, .gloss > div:target dd { background: var(--sunk); }
</style>
