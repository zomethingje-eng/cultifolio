<script lang="ts">
  import SiteHead from '$lib/ui/SiteHead.svelte';
  /**
   * Privacy, a page of its own (round 260; the UX hand-off's 97, board 18): what the site knows about a visitor, moved
   * whole from /about/how, where the Privacy tab opened the middle of another page with "How it is made" lit. Not a word
   * of it is rewritten; its links to the rest of /about/how say that page. /about/how keeps a heading where it was, a
   * sentence and a link here, and the ids that moved as anchors beside that link, so an old link lands by it.
   */
  import { onMount } from 'svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import AboutNav from '../AboutNav.svelte';
  import { PROBLEMS_PER_DAY, REVISIONS_KEPT, WITHDRAWN_TEXT_WORDS } from '$lib/growers/limits';
  import { revealHash, printOpens } from '$lib/ui/about-fold';
  onMount(() => {
    // A link to a rule inside a folded list (#on-device, #keys-kept) opens the lists around it; print opens every one.
    const a = revealHash(), b = printOpens();
    return () => { a(); b(); };
  });
</script>

<SiteHead title="Privacy" path="/about/privacy" description="What Cultifolio knows about you: no sign-up, no analytics, no tracking; your plants stay in your browser unless you turn on encrypted sync. Everything kept on your device and on the server, listed." />

<PageHead title="Privacy" kick="About" places={false} sub="What the site keeps, on your device and on its server, and what it never asks for." />

<AboutNav at="privacy" />

<article class="prose">
  <!-- ─────────────────────────── Privacy ─────────────────────────── -->
  <section aria-labelledby="privacy">
  <h2 id="privacy">What the site knows about you</h2>
  <p class="sum">There is no sign-up, no email, no password, no analytics and no tracking. Your plants stay in this browser unless you turn on sync, which encrypts them first. The list below is everything your pages send, and everything the server keeps.</p>
  <ul class="plain">
    <li>No sign-up, no email, no password, no analytics, no tracking, and no third-party scripts, with one exception: Cloudflare, which stands in front of this site, may <a href="#edge-check">check a browser</a> with a script of its own.</li>
    <li>Posting a grower's guide sends the guide as previewed, the name it is signed with and the grower's token, made from a key on the device the first time you post. With it goes its draft id, not shown in the preview: a keyed hash under your grower's key, so a change from any of your devices replaces the guide; nothing of the record, the device or the time can be read from it. The server keeps the guide and at most {REVISIONS_KEPT} earlier texts a change replaced, the name, the grower's id and a hash of the token; it gives the draft id to nobody.</li>
    <li>A withdrawn guide's address goes on saying it was withdrawn. <span id="withdrawn-text">{WITHDRAWN_TEXT_WORDS}</span></li>
    <li>Pressing Helpful sends the guide's id and a random reader's id, nothing of a grower's; the server keeps what it needs to count that reader once. A flag sends its reason, which is kept with the guide for the editor; from a device that holds a grower's key it sends that grower's id and token too, since a flag from a grower with an accepted guide counts towards hiding one. Addresses are counted for these limits as for sync's, and dropped two days after, on the first post, flag, Helpful press or problem reported on a later day. Nothing the server keeps for a grower names a device or a sync vault.</li>
    <li>Your collection is stored in this browser. It leaves only through sync, encrypted on the device, or a backup file you download.</li>
    <li>Your plant pages ask the server for the reference's figures by hash group (a few hundred species each), never by name.</li>
    <li>A plant page's "Is it an older name?" sends that plant's species name to the catalogue's search, as the search box does, only when you press it.</li>
    <li id="bcss">A plant page's "Look up at BCSS Field Number Database" sends that plant's field number to the British Cactus and Succulent Society's database only when you press it. It opens in a new tab, without this page's address. The page never asks BCSS anything by itself.</li>
    <li>The frost watch sends the coordinates of your location and of any space that has them, rounded to about a kilometre, with an altitude if one is set, and your units. This server asks the weather services.</li>
    <li>Frost shows on Today, and under the top bar on every page, when a frost is within the next 72 hours for a plant outside or in no space, or a night colder than one of your spaces gets. It is red only at or below freezing, and dated. No notification is sent: that would mean the server keeping a push address and a location for each device.</li>
    <li>A search typed in the catalogue or on the compare page goes to the server. A search of your own plants stays on the device.</li>
    <li>A place typed under "Native where you live" is matched in your browser. One no name begins with, or one of two letters, goes to the server when you press Go. So does any name sent before the page has finished loading, or with scripts turned off. The server does not keep it.</li>
    <li>The species picker sends the name you are typing to the server twice. Once as typed, to the catalogue's search, which the server answers from the reference's own files. Once as its species part alone (the genus as typed and the epithet in lower case) to the name service, which the server passes on to GBIF.</li>
    <li>The picker's list shows the reference's species pages first, at most six. Then at most two names with no species page: the genus with a cultivar kept after it, and GBIF's name spelt as typed. GBIF's other names wait behind one row, "N more names in GBIF", which opens them below. Each group keeps its place while the two answers come in, and an answer to text since changed is dropped. GBIF's names are not filtered: its suggest answer marks no fossil taxon, so a fossil genus (Welwitschiapites, for "welw") can be among them.</li>
    <li>The species part never holds a qualifier, a rank and what follows it, a cultivar, an author or a field number. When the species is not found and the name is a genus followed by capitalised words, the genus alone is asked too.</li>
    <li>The names in a list you import are checked by hash group, then by the catalogue's search, never by GBIF's name service.</li>
    <li>The about pages ask this site once for the reference's counts (<code>/api/counts</code>) and coverage (<code>/api/coverage</code>), and whether the editor's desk is open (<code>/api/growers/open</code>), which carry nothing of yours. The not-found page asks once for the species of the day (<code>/about/data/today</code>), which carries nothing of yours either; under a species address or the address of a page of your own collection it asks nothing.</li>
    <li>A browse page's own requests (<code>/browse/data</code>) carry the view's query alone: its count as you tick regions on the map, its regions' counts, its species for a pin. A pin's changes are asked with that pin's query, one request a pin shown, as opening the view would. Nothing of your plants is sent, and the collection lens asks only by hash group.</li>
    <li>Two small cookies: your units (<code>cultifolio.units</code>), and once a location or a hemisphere is set, that hemisphere and whose months you last chose (<code>cultifolio.hemi</code>). The units are set in the browser once the page has started; a press on °C or °F before that is a request to this site (<code>/api/units</code>) carrying the units and the page's address, which sets the same cookie, and nothing else, and sends you back to the page (a page of this site only).</li>
    <li id="edge-check">A third cookie can be Cloudflare's, not this site's: <code>cf_clearance</code>. A filtered view opened as a page of its own (<code>/browse</code>, or a genus's, family's, region's or plant group's page, with a filter in its address) may first be checked by Cloudflare, which stands in front of this site. The check runs Cloudflare's script in the browser and, once passed, sets that cookie, so the browser is not checked again for a while. This site asks for the check on those views alone, and not for a filter chosen inside the app. Cloudflare may also check a browser it takes for a program on another page. Without JavaScript the check cannot pass, so a page it is asked on cannot be opened then. This site's code does not read the cookie.</li>
    <li>The app's service worker keeps the app on the device for use without a signal. It is installed from the second page this device opens on the site, or at once on a page of your own collection, or as soon as the device holds a collection (<a href="#on-device" class="under">in full below</a>).</li>
    <li>A visit of one page of the reference installs nothing, and nothing is fetched for offline use.</li>
    <li>The server keeps short-lived rate counters by internet address, dropped within two days, and nothing about your plants.</li>
    <li>Public answers are kept for a while by Cloudflare's edge, linked to no address, and the server keeps its own copies under keys that name the app's version, so a new version is never answered from an old one's copies.</li>
    <li>The edge keeps no copy of an error or of a redirect to another page: an address the reference does not hold is answered "not found" anew each time. The server keeps GBIF's answer on whether it is an older name for a day, and your browser may keep the page for five minutes, not when GBIF could not be asked. An older name's redirect to its species is made anew each time too, your browser keeping it for a day.</li>
    <li>Species pages, the front page, the browse pages (<code>/browse</code> and the pages of a region, a genus and a family), the compare page and the not-found page load photographs from img.cultifolio.com, this site's own copies of them, so iNaturalist and GBIF do not see your internet address. Your own pages do not load them, unless you switch that on.</li>
  </ul>

  <details class="full" id="on-device"><summary>Full detail: the app kept on the device</summary>
  <ul class="rules">
    <li>The service worker is installed from the second page this device opens on the site: a page loaded in full, a reload, or a move inside the app to another address.</li>
    <li>It is installed at once on a page of your own collection (My plants, Spaces, Propagation, Today, Sync, Labels or Backup, an import among them), or as soon as the device holds a collection: a plant added, a species followed, a view pinned, a backup restored, sync set up.</li>
    <li>The install fetches, once, the app's own files that the pages working offline use: the scripts, styles and typefaces of the collection's pages, the front page and the offline page, the species page's styles, the tab's icon, the web manifest and the maps' two coastlines. It fetches the collection's pages, the offline page and the front page too.</li>
    <li>The app's other files (a species page's scripts, the maps, the large icons and the share image other sites show beside a link) are kept the first time a page asks for them.</li>
    <li>So a species page opened online, by its address or by a link inside the app, is readable offline after. When the app updates itself, it reads the last fifty species pages you opened again from the server, one request each, and each of their maps' files it does not already keep, so they stay readable offline, with their maps, in the new version. A species page read online also hands the worker its maps' files to keep. Its maps are drawn when you scroll near them, or once the lead photograph has loaded and the browser is idle, whichever comes first, so a page printed without scrolling holds them.</li>
    <li>From then on, when a page loads, the worker asks this site whether a new version is out: one conditional request for <code>/service-worker.js</code>, once each time a page is loaded in full. Moving between pages inside the app does not repeat it.</li>
    <li id="offline-fallback">Offline, a move inside the app to a page this device does not hold loads that address once in full, so the worker answers with the kept page or the "No connection" page. That page has Try again, and opens the address by itself when the connection returns.</li>
    <li>When a move between pages fails or ends on an error page, the framework asks once for <code>/_app/version.json</code>, to learn whether a new version is out, and when one is, the app asks once more for <code>/service-worker.js</code>, so the new version's worker is fetched.</li>
  </ul>
  </details>

  <details class="full"><summary>Full detail: what is sent</summary>
  <ul class="rules">
    <li>Species pages are served from a static reference. Your collection (names, numbers, notes, dates, spaces, photographs) is stored in this browser, and sent nowhere unless you turn on sync, encrypted then.</li>
    <li>What the pages about your own plants do send this site's server is this list and nothing else.</li>
    <li>When any page loads, the service worker's check for a new version: one conditional request for <code>/service-worker.js</code>, once each time a page is loaded in full. Moving between pages inside the app does not repeat it. The framework's own five-minute version poll is turned off.</li>
    <li>The worker is installed by the first of these pages a device opens, if a second page had not installed it already. Its install fetches the app's own files, the collection's pages, the offline page and the front page, nothing of yours.</li>
    <li>A page is reloaded under a new version only when an older version was serving it and the new one says it is another. The page asks the worker itself, inside the browser, so a first visit, a second copy of the same version and a worker that does not say are never reloaded under you.</li>
    <li>It is reloaded at once only in its first four seconds, with nothing typed, ticked or chosen on it and nothing being written to your collection.</li>
    <li>Otherwise it waits until your next move to another page has finished, the page it reaches reloading when nothing is typed on it and nothing is being written. A page that asks before you leave it still asks, once. So nothing you have typed is lost to it.</li>
    <li>The hash group of each species you grow, when a page needs the reference's figures. The catalogue is split into groups of at most 320 species, and of at least about 160 once it holds more than 5,120.</li>
    <li>The number of groups doubles as the catalogue grows, and <code>/api/corpus</code> announces it. So a species is narrowed to one of its group's species and no further; <a href="/about/formats#privacy">the formats page</a> gives the rule.</li>
    <li>The coordinates of your location and of any space with coordinates, when the frost watch asks for a forecast (<code>/api/forecast</code>). They go with the space's altitude if one is set, and your units, so the answer comes back in them.</li>
    <li>They are rounded on the device before they leave it: to a hundredth of a degree, about a kilometre, and to ten metres.</li>
    <li id="site-square">When you compare a species with Outdoors, or open the page of an outdoor space of yours that holds plants, the one-degree square holding your location, or the space's (its south-west corner in whole degrees, <code>/api/site-climate?sq=51,-1</code>), about 110&nbsp;km across: never the location itself. The square comes back whole and your cell in it is found on your device. No other host is asked.</li>
    <li id="climate-like">"A climate like yours" reads your town's climate the same way, by its square, and finds its region on your device. It then asks for the list (<code>/api/climate-like</code>) by three figures, the rain's season and months, the region's code and, where the year's warmth is even, the side of the equator: never the town or its position. "Native plants in flower" finds the region on your device too, and the page you open names it.</li>
    <li>Growers' guides (<code>/api/growers</code>): nothing is sent until you post a guide, press Helpful or flag one, and what each sends is set out under <a href="#privacy">What the site knows about you</a>. Once this device has posted a guide, that species' page, the plant's own page, My guides, the form a guide is written in and, once a visit, My plants and Growers ask for your own guides (your grower's id and token), to show you yours and to say when one is up or needs a line more. A device that has posted none asks nothing. Reading a guide asks for nothing of yours.</li>
    <li id="problem-sent">A problem you report with a species page (<code>/api/problem</code>), when you press Send: the page, which part, the photograph you chose by its source and its id there, what you wrote and where you read otherwise, with no name and no key. The server keeps them for the editor, with the time they came, and counts your internet address for the day's limit, {PROBLEMS_PER_DAY} a day, as it counts a flag's. The link under an opened photograph, "Is this the wrong plant? Tell us", opens this form with that photograph chosen, and sends nothing itself. The form is shown only while the editor's desk is open.</li>
    <li>A town or postal code you type for your location or a space's, for "A climate like yours", "Native plants in flower" or "Native where you live", when you press Find or Go (<code>/api/place</code>): never as you type. The server asks OpenStreetMap's Nominatim for up to five places, or twenty for a postal code, and keeps the answer in its cache for a week under the town or code asked, and nothing else of the request. A place you choose as your location is kept on this device, with its first name.</li>
    <li>Before the browser is asked for your position, the watch says why in one sentence: your location gives the forecast for your nights, it is kept on this device, and only its position, rounded to about a kilometre, goes to MET Norway and, in the US and its territories, the National Weather Service, through this site.</li>
    <li>Once a location is set, the watch asks from any page: when a page opens or is returned to, every five minutes while one is in view, and at once when your location is changed in Settings.</li>
    <li>An answer is kept half an hour on the device, in this tab's session storage, or five minutes when the National Weather Service refused or did not answer for its alerts. The same site is not asked again until its answer is that old.</li>
    <li>A refused request, or no answer within ten seconds, is not kept, and is said as a check that did not happen.</li>
    <li>The two cookies, sent over HTTPS only: your units and, once a location or a hemisphere is set, one letter for it, with a second while you have each habitat's own months chosen. The hemisphere goes only with species and compare pages, so they draw the months you chose before any script runs; with Compare only while you compare in your own months.</li>
    <li>The name you are typing in the species picker, sent twice: as typed to <code>/api/search</code>, answered from the reference's own files, and its species part to <code>/api/names</code>, which the server passes to GBIF's name service. A cross is asked about by its genus alone, and only of the name service.</li>
    <li>The names in a list you import that the hash groups do not settle, each asked of the catalogue's search as the front page asks it, never of GBIF's name service.</li>
    <li>A plant's species name, when you press "Is it an older name?" on its page (shown only where the name has no species page): sent to <code>/api/search</code> as the catalogue's search sends it.</li>
    <li>The hash group of the species a scanned plant label names, when this device holds no plant of that label, or holds its number under another name. So the page can show that species, as a plant page asks for its own; the species is never sent by name.</li>
    <li>The text you type into the search box at the top of every page or the front page's large box (one search), the results page of every species matching, or the search on the compare page. The server answers it from the reference's files (<code>/api/search</code>, and for the box's rows of genera, families, countries and regions, and of a genus or family in a region or country, <code>/api/suggest</code>), and it is the same thing a page you then open already shows.</li>
    <li>A browse view's query, to <code>/browse/data</code>, from the map picker (how many species the regions ticked give, and each region's count), from a pin (the view's species now, to count what changed), and for the names of the species a pin gained or lost (their page ids). The answer is the same for anyone who asks it.</li>
    <li>Not your plants, on a region's, a genus's or a family's page: the collection lens asks for their species by hash group only, as a plant's page does.</li>
    <li>The word you type into "Native where you live" on the Regions page, only when you press Go and no name begins so, or without scripts. Otherwise it is matched in your browser and not sent. A town or a postal code there is looked up as your location's is, and its region is found on your device. The page of the region you open is asked for like any other page.</li>
    <li>Not the text you type on "Your species", which is searched on the device. Nor anything shaped like a plant number, nor anything typed before your collection has opened.</li>
    <li>The position of the catalogue's rows you scroll or jump to by letter: a grouping and a row number, nothing of yours.</li>
    <li>A species address the reference does not answer to, which the server asks the backbone about once, in case it is an older name of a species that is here. Never an older name two species of the reference hold, which the page names without asking.</li>
    <li>A request for the reference's current version (<code>/api/corpus</code>), once per page, which carries nothing but the request.</li>
    <li>After a move between pages that fails or ends on an error page, the framework's one request for the app's version (nothing of yours), and, when it says a new version is out, one more conditional request for the service worker, as above.</li>
    <li>When you follow a link to a species page, that species, since you opened it.</li>
    <li>Links on these pages are not preloaded on hover, anywhere on the page, the top bar and the footer included, so a name goes only when you click.</li>
    <li>No page address is sent as a referrer with any request, so a plant's number or a search never rides along with one.</li>
    <li>Those pages ask no outside host for anything unless you switch the reference's photographs on for them, in Settings or where a photograph is withheld, or open the example collection, where they are on. Then the photograph is fetched from this site's copies (img.cultifolio.com), so this site sees that your internet address asked for that species' picture.</li>
    <li>One path does reach the server: the address of a plant's page (<code>/plants/2026-0001</code>), or of its guide page (<code>/plants/2026-0001/report</code>). It is fetched when that page is loaded in full before the service worker is in place on this device, and again if the browser's offline cache is cleared. After that the page is served from the device. The server does not log paths.</li>
  </ul>
  </details>

  <details class="full"><summary>Full detail: other hosts</summary>
  <ul class="rules">
    <li>Your browser loads the reference's photographs from img.cultifolio.com on species pages, the front page, the browse pages (<code>/browse</code>, <code>/region/…</code>, <code>/genus/…</code> and <code>/family/…</code>), the compare page and the not-found page. That host is this site's own bucket of photographs, and asks no one else. Photographs from Wikimedia Commons are among them: their copy was complete on 28 November 2026, Commons having made each size on request, asked two at a time.</li>
    <li>The copies are made on the site's own computer, at the sizes the pages show, from iNaturalist's image hosts (inaturalist-open-data.s3.amazonaws.com and static.inaturalist.org), Wikimedia Commons (upload.wikimedia.org) and GBIF's image cache (api.gbif.org). Each keeps its licence, and the page credits it as before. A photograph its source no longer served when it was copied has no copy, and the page says it did not load. A picture from an open-access paper is cut from the paper's figure on the same computer.</li>
    <li id="lead-q80">A species page's lead photograph, at the sizes a desktop takes, is that copy made again as JPEG at quality 80: the same photograph at the same size, under the same licence and credit, about a third of the bytes (18.5 GB of copies to 5.9 GB across 48,086 leads on 2 December 2026). Where making it again saved less than a tenth, the copy is served as it was. Since 8 December 2026 the 500-pixel size a phone takes is made again the same way, for the lead and for the lead photographs shown at that size elsewhere (the front page, Compare, a plant's own page). Every other photograph is the copy as made.</li>
    <li>Commons is asked at its 120-, 250-, 500- and 960-pixel sizes, or at a file's own size when it is narrower. A photograph that reached GBIF from another dataset is shown from GBIF's cache, not from that dataset's own server.</li>
    <li>The species picker's species part goes to this site's <code>/api/names</code>, which asks api.gbif.org from the server. So that host sees the server's address, not yours.</li>
    <li>The server waits eight seconds for GBIF's name service, and the picker ten seconds for the server. A name not answered by then is said as not checked, and the reference's own search, which the picker waits for apart, is not held up by it.</li>
    <li>The frost watch asks MET Norway (api.met.no) and, in the US and its territories (Puerto Rico, the US Virgin Islands, Guam, the Northern Mariana Islands and American Samoa, and all of Alaska, the Aleutians, St Lawrence Island and the Pribilofs included), the National Weather Service (api.weather.gov), from the server, never from your browser.</li>
    <li>The National Weather Service's are the only weather alerts read, so a place it does not cover says its forecast is clear, never "All clear.".</li>
    <li>A name the reference does not answer to is asked of GBIF (api.gbif.org) from the server too.</li>
    <li>A town typed for your location is asked of OpenStreetMap's Nominatim (nominatim.openstreetmap.org) from the server, on a press, never as you type, as its usage policy asks. The places it offers are credited to OpenStreetMap's contributors, under the Open Database Licence, where they are shown.</li>
    <li>The fifth is IndexNow (yandex.com), told the addresses of this site's pages that changed (<a href="/about/how#indexnow">above</a>). Those five are the only hosts the server asks. Your browser asks no host but this site and its photographs' copies (img.cultifolio.com). "Use my location" asks the browser for its position; how the browser finds it is the browser's own.</li>
    <li id="nel">Cloudflare's network error logging is off for the site since 3 December 2026, so its answers carry no <code>Report-To</code> or <code>NEL</code> header. A Chromium browser told by those headers on a visit before then goes on reporting a failed request to <code>a.nel.cloudflare.com</code> for up to a week after that visit.</li>
    <li>The site's three typefaces are Adobe's Source Sans 3 for the text, Source Serif 4 for the headings and, in italic, the scientific names, and Source Code Pro for identifiers such as a plant's number, under the SIL Open Font Licence, and are among the site's own files. Until they arrive, a page is set in faces the device already has, each scaled to the same average width, so the text hardly moves when they land: Segoe UI, Georgia and Consolas on Windows; Helvetica Neue, Georgia and Menlo on Apple devices; Roboto and Noto Serif on Android; Liberation and DejaVu on Linux.</li>
  </ul>
  </details>

  <details class="full"><summary>Full detail: what the server keeps</summary>
  <ul class="rules">
    <li>Of a visitor who posts nothing and does not sync, the server keeps one thing: short-lived rate counters keyed by internet address: an IPv4 address or an IPv6 /64.</li>
    <li>For vault creation, sync, searches, reference reads and the requests that call another service, the /48 around an IPv6 address is counted too. For the calls to other services, the index and sync, so is an IPv4 address's /24.</li>
    <li>Pages rendered with no copy kept are counted per address under one allowance: 1,200 per ten minutes, and four times that for an IPv6 /48. They are Compare, a species page or the front page the server cannot keep a copy of (one reached by an older name, a move inside the app, a HEAD), every browse page (<code>/browse</code>, <code>/region</code>, <code>/genus</code>, <code>/family</code> and the pages under them) and a browse page's own requests (<code>/browse/data</code>). A browse page's address with a query it does not read, or spelt another way, is moved to its one spelling first.</li>
    <li id="cloud-limit">Addresses robots.txt keeps out, asked from a cloud network and not kept, are counted per network: 300 per ten minutes, then 429. Homes and privacy relays are not, and neither are the forms for adding a plant or a batch, which robots.txt keeps from crawlers alone.</li>
    <li>A browse view's CSV is counted with the whole index: six per ten minutes for one address, and four times that for its IPv4 /24 or IPv6 /48. Its file of columns and sources is counted as a page.</li>
    <li>Requests are counted per ten minutes in KV. Calls to other services are counted per minute in the counter object's memory, never stored; without the counter object, in KV for two minutes.</li>
    <li>Bytes stored per day and vaults created per day are counted in a small counter object. The networks that took the most of a day's new-vault places are recorded once half the day's places are taken, for the operator.</li>
    <li>For each vault that takes a place, the network it was counted to is kept beside the vault's id with the day's counts. So a place given back on its day goes back to that network.</li>
    <li>Every address key is dropped within two days of the day it was written. The request windows a running Worker holds in memory are dropped as later requests arrive, each within ten minutes of its last use. None holds a page, a name or a record.</li>
    <li>The server's faults (a counter that did not answer, a lease not released) are counted by kind alone, a number a day kept for a week, with no address, path or name; Cloudflare's own request logs (Workers Logs) are off.</li>
    <li>Cloudflare's edge keeps copies of public answers, linked to no address, each under its full web address, and the server keeps its own copies of searches, figure sheets, name lookups, forecasts, town lookups and old-name checks under keys that name the app's version.</li>
    <li>The requests the app's pages make name the app's version in their address too, so a new version is never answered from an old one's copies.</li>
    <li>It keeps a forecast for a rounded site for an hour, or five minutes when the National Weather Service refused or did not answer for its alerts, keyed by the version and the rounded position and altitude.</li>
    <li>It keeps a catalogue search for a day, by the version, the reference, the number asked for and the query, its case kept. It keeps a name typed into the species picker for a day, by the version and the name in lower case, with GBIF's answer.</li>
    <li>It keeps a town looked up for a week, by the version and the words asked in lower case, with Nominatim's answer.</li>
    <li>It keeps a species address the backbone was asked about for a day, by the version and the name in lower case.</li>
    <li>It keeps a hash group's figure sheets for a day, by the version, the group and the reference, and its index entries and a window of the catalogue's rows for a day, keyed the same way. It keeps robots.txt and the maps' files (the coastlines and the regions' shapes) for a day.</li>
    <li>It keeps the sitemap's index for five minutes, and each of its files for a day under an address that names the reference's version. It keeps the whole species index and the reference's counts for five minutes.</li>
    <li>It keeps the app's own files, named by their contents, for a year. It keeps the front page and each species page as rendered for a minute, keyed by the build, the reference's version, the address, the queries the page reads, the units and (on a species page) the hemisphere and the choice of months, as the cookie above gives them.</li>
    <li>The edge keeps no error answer and no redirect to another page. A species address the reference does not hold is answered "not found", with what the old-name check found or with the species that hold it as an older name, anew each time, from the server's day-old copy of the old-name check. The redirect from an older name to its species' page is made anew each time too.</li>
    <li>Your browser keeps the "not found" for five minutes (<code>public, max-age=300</code>; not at all when GBIF could not be asked or a species' record could not be read), and the redirect for a day (<code>public, max-age=86400</code>), under the page's address alone. So for that long your browser can show the answer the version before gave.</li>
    <li>None of these holds an address, a plant or anything of a grower's own.</li>
    <li>With sync on, the server also keeps each vault's stored size, beside the vault and in the counter object, for the storage allowance. A note of each removed object is kept for two days, so its size is given back once.</li>
    <li>It keeps how many log batches and how many photographs it stored, and how many pages of its log were listed, in each of the last sixty-one minutes (a minute and a number), for the hourly limits. A listing under way is kept (a random id, when it was asked, its pages) until it ends or a minute passes.</li>
    <li>It keeps when each photograph's name was last claimed by an upload, for two days, so a removal asked for before a newer upload leaves that upload alone.</li>
    <li>It keeps the count of vaults that hold something, with each one's id (the random name your key derives, which the server holds anyway) and the day of its last upload. So a vault is counted once, and a place left unused for 90 days is given back. Without the counter object, KV keeps the same as <code>vaultplace:&lt;id&gt;</code>.</li>
    <li>It keeps a small pointer beside the vault for each photograph removed, stored again after a removal, or uploaded again while already there. After a removal, it holds the removal's receipt (its proof, its time and the generation it removes), so the removal stands and one cut off partway is finished when the device asks again.</li>
    <li>For a vault whose place was given back after 90 days, it keeps when that was, until an upload takes a place again. While a removal is deleting, it keeps a note of it in the counter object for up to ten minutes, so the vault's size is not put right from a listing made halfway.</li>
    <li>For each photograph a removal, or a storing after a removal, has touched, it keeps a mark (the photograph's id and when), until the midnight sweep finds nothing of it left unnamed or has failed to read it on seven nights.</li>
    <li>For a moment while its midnight sweep is cut short, it keeps the name of the last key it read (<code>s:&lt;prefix&gt;</code>), deleted once the sweep finishes.</li>
    <li>A write to a vault from a page on another site is refused. Every sync request carries the header <code>X-Cultifolio-Sync: 1</code>, which a page on another site cannot send. So this site's own sync writes from a browser that does not say which site a request came from (Safari before 16.4, which sends <code>Origin: null</code>) are still let through.</li>
    <li>A photograph you remove is removed from the server too. Once the removal is ten minutes old (past any Undo), a device asks the server to drop the sealed bytes, with a proof only a holder of the sync key can make. So the bearer token alone, which can add to a vault, can never destroy in it.</li>
    <li>If another device's upload of that photograph lands after the removal, the server keeps it for up to two days, and the device asks again later, at most hourly. The bytes go once that claim has lapsed, unless the photograph was brought back.</li>
    <li>A photograph brought back after the server removed its bytes is stored again only by a device with the sync key.</li>
  </ul>
  </details>

  <details class="full"><summary>Full detail: the calls this site makes for everyone</summary>
  <ul class="rules">
    <li>The server also caps how often it asks the weather services and GBIF: each of MET Norway, the National Weather Service and GBIF has a share of 600 calls a minute for every visitor together.</li>
    <li>OpenStreetMap's Nominatim, asked for a town, has a share of 30 calls a minute, since its usage policy allows a site one search a second, every visitor together.</li>
    <li>One address (an IPv4 address or an IPv6 /64) may take a tenth of a share in a minute, and an IPv4 /24 or an IPv6 /48 four tenths. A US forecast takes from both MET Norway's share and the NWS's, both or neither.</li>
    <li>The last quarter of each share is kept, every minute, for networks that have not yet called that service in it. Once three quarters are used, a network that has made two calls that minute is held back, and one that has made fewer may make up to two.</li>
    <li>So ten addresses can no longer spend a share; it takes at least 77 different networks in one minute. That is the limit that remains, since a share is 600 calls by design.</li>
    <li>The reserve is felt sooner than that. Two networks at their parts use up the open three quarters, and until the minute ends every other network gets two calls to that service. A grower typing a name can see the name service held back from the third name the edge has not kept that minute.</li>
    <li>Past the cap a forecast or a name is not asked, and the page says the site held the call back, not that the service did not answer: "this site's calls are used up for this minute" when the share is spent.</li>
    <li>"The rest of this site's calls for this minute are kept for visitors on networks that have not called yet" when only the reserve is left and this network has had its two calls. "This address has used its part" or "this network has used its part" for an address or a network past its part.</li>
    <li>The species page's line about GBIF says only that this site held its call back for this minute, which covers all four.</li>
    <li>A network here is a block of addresses (an IPv4 /24 or an IPv6 /48), which a mobile carrier, a university or a shared building may give to many people at once. A grower on such a network can be held back for calls others on it made, and is told so.</li>
    <li>The same holds for uploads: the 12 GB a day an IPv6 /48 may store is shared by every household its provider numbers inside it.</li>
    <li>The reserve is kept by the server's counter object. If that does not answer, each server process counts the shares and the parts itself, sharing its counts through KV once a second, and keeps no reserve.</li>
  </ul>
  </details>

  <details class="full" id="keys-kept"><summary>Full detail: every key kept on the device</summary>
  <p>What the device keeps outside the collection, every key:</p>
  <p class="store">in the browser's local storage:</p>
  <ul class="rules">
    <li><code>cultifolio.keepSheetShownAt</code>: when the "keep your plants" sheet last showed on an iPhone or iPad, so it shows again only a week later; once there is a backup, only when it is more than seven days old with changes since.</li>
    <li><code>cultifolio.frost.site</code>: your location's coordinates and name, as you set them, and for a town found by name its region and country. "Use my location" keeps three decimals; they are rounded further only when a forecast is asked for.</li>
    <li><code>cultifolio.hemisphere</code>: the hemisphere you chose with no location, "n" or "s"; the hemisphere cookie above carries its letter while no location is set.</li>
    <li><code>cultifolio.prefs</code>: your settings, and whether you chose "Keep a log without reminders" on Today and "Lead with the number" in My plants. <code>cultifolio.theme</code>: light or dark.</li>
    <li><code>cultifolio.compare</code>: the species in your comparison; in the example collection, that tab's own copy.</li>
    <li><code>cultifolio.corpus</code>: the reference's version last seen. <code>cultifolio.labels</code>: the label sheet's choices. <code>cultifolio.report</code>: the collection report's choices.</li>
    <li><code>cultifolio.lock</code>: the app lock's passcode, as a salted hash, and how long the app may be out of sight before it asks again; and, once this device stopped syncing while locked, a SHA-256 hash of the sync key it synced with, made with the prefix <code>cultifolio-lock-key:</code>, so that key still opens the lock.</li>
    <li><code>cultifolio.lock.tries</code>: how many wrong passcodes in a row, and until when the lock screen waits after five, so a reload or another tab does not start them again.</li>
    <li><code>cultifolio.lastLocation</code> and <code>cultifolio.lastSowLocation</code>: the space last used on the Add and sowing forms. <code>cultifolio.lastMedium</code>: the medium last set, with its plant's number, offered for the next plant. <code>cultifolio.desk</code>: on the editor's own device alone, the key that opens the desk where growers' guides are read. <code>cultifolio.countMode</code>: how a batch page last took its counts.</li>
    <li><code>cultifolio.visits</code>, <code>cultifolio.lastVisit</code> and <code>cultifolio.installSnoozedUntil</code>: when to offer installing the app.</li>
    <li><code>cultifolio.plantsView</code>: how My plants lists your plants on this device, as photographs, rows or a table.</li>
    <li><code>cultifolio.browseView</code>: whether you last chose Tiles or List for a list of species.</li>
    <li><code>cultifolio.plantsCols</code>: the columns you added to My plants' table on this device.</li>
    <li><code>cultifolio.months</code>: whose months you last chose, on a species page's year or on Compare: "mine" or "habitat". Once a hemisphere is set, the hemisphere cookie above carries the choice to species pages; it goes with Compare only while the choice is "mine".</li>
    <li><code>cultifolio.lensView</code>: the view you last chose to compare a species with, in the year or in “Set it beside where you grow”, on this device. The figures you give there are saved as a space of yours, in your collection, and your location as the one in Settings.</li>
    <li><code>cultifolio.views</code>: 1 or 2, whether this device has opened a page of the site before, so the service worker is installed from the second.</li>
    <li><code>cultifolio.recentSearches</code>: the last eight searches you opened from the search box at the top of every page (the words typed, the row's name and its address), shown when the box is empty and forgotten by its "Clear recent searches". Never sent.</li>
    <li id="looked-at"><code>cultifolio.lookedAt</code>: the last eight species pages opened on this device (each one's name, English name and address), shown when the search box is empty and forgotten by its "Clear plants looked at". Never sent.</li>
    <li><code>cultifolio.welcomed</code>: the front page's welcome dismissed. <code>cultifolio.hasMine</code>: that this device has species of its own, so the front page opens on them; never written from the example collection.</li>
    <li><code>cultifolio.growing</code>: that this device's collection holds a plant growing, so a region's, a genus's or a family's page holds the collection lens's room from its first paint and its results do not move when the lens fills; never written from the example collection, which holds the room while it is open.</li>
    <li><code>cultifolio.plants2</code>: that this device's collection holds two plants or more, so on a wide screen My plants draws its two columns from the first paint and its buttons do not move when the collection opens; never written from the example collection.</li>
    <li><code>cultifolio.growingN</code>: how many of this device's plants are growing, 1 to 9 (9 for more than eight), so the growers page holds the room of its list of your plants from the first paint and nothing under it moves when the collection opens; cleared once none grows, never written from the example collection.</li>
    <li><code>cultifolio.syncLink</code>: that the header shows Sync on this device (sync is on, or there are plants to sync), so the link's room is held from the first paint and the search box beside it does not move when the collection opens.</li>
    <li><code>cultifolio.grows</code>: the species pages this device grows a plant of, by their addresses, as each page last found them (at most 500), so on a phone the line saying "You grow" is held from the first paint and the buttons under it do not move; never written from the example collection.</li>
    <li><code>cultifolio.sampleGen</code>: the example collection's generation, a random value written anew by every Leave and every deletion of the example. A tab that was in the example while another tab left it opens your own collection on its next load.</li>
    <li><code>cultifolio.backupNudgeDone</code>: that the line suggesting a backup, shown once at the tenth plant while there is no backup and no sync, was put away with Not now, and when; it comes back after 30 days with changes since and no sync.</li>
    <li>On an iPhone or iPad, Safari can delete what a website has stored after seven days of use in which you do not tap or type on it, and an app added to the Home Screen keeps a collection of its own, apart from Safari's; a label's code scanned with the Camera opens Safari. So, once there is a plant and no sync or backup, a sheet says so and offers three ways to keep the collection: sync (which keeps Safari, the Home Screen app and other devices the same), the Home Screen with those two facts, and a backup. Put off, it asks again a week later. The site asks the browser to keep its storage after the first plant, on every device. With a collection, the installed app opens on Today; its shortcuts work where the system offers them (Android, desktop Chromium). Settings and the backup page say where the collection is saved and what erases it, and show the storage used, the browser's allowance, and what the browser answered: that it will try not to clear this site's data, or that it has not said so. That answer is no guarantee: clearing the site's data yourself, or closing a private window, erases the collection whatever it was.</li>
    <li><code>cultifolio.persistAfterFirst</code>: that the browser's answer to whether it will keep this site's storage was said (once there was a plant to keep, whichever page asked).</li>
    <li><code>cultifolio.persistAskedAt</code>: when a page last asked the browser that question, written before it asks. Every ask, the one after your first plant included, waits a month from the last, and a page asks once at most. The installed app asks again when it is installed, and on its first load each day while the browser has not said it will try not to clear this site's data.</li>
    <li><code>cultifolio.persistAskedDay</code>: the day the installed app last asked the browser to keep this site's storage.</li>
    <li><code>cultifolio.view</code>: that you chose Full on a species page, every section open; Brief takes it out. Never synced or in a backup.</li>
    <li><code>cultifolio.beside</code>: which kind of answer “Set it beside where you grow” last showed on this device (a coldest night, a light reading, your location), whether it had a second figure and whether the space's name was long, so a species page keeps that answer's room as it opens. It holds no figure and no name. Never synced or in a backup.</li>
    <li><code>cultifolio.stanceSeen</code>: that you pressed Got it on the lines that say what the site is, so a species page does not show them again. Never synced or in a backup.</li>
    <li><code>cultifolio.openSections</code>: the sections of a species page you opened on a phone, “Set it beside where you grow” among them, by name, so they are open on the next species page; closing one takes it out. Never synced or in a backup.</li>
    <li><code>cultifolio.todaySkips</code>: the plants skipped on Today, and the day; let go the next day, never synced or in a backup.</li>
    <li><code>cultifolio.lastImport</code>: the plants and spaces the last import made, and when, with which fields it filled and which dates it recorded on plants you had (never what they say), so My plants can offer to undo it for a day; removed by the undo or by Keep, and not read once the day has passed.</li>
    <li><code>cultifolio.importOpen</code>: while an import is adding plants, the sheet's file name, how many plants it has and how many are in, a code for each of its lines, which of them give a watering, a repotting or a mother plant, the ids of the spaces and plants it made, and which fields and dates it wrote on plants you had. If the page is closed first, your next visit reads from these how many plants are in, and Undo takes back that and nothing else. Removed when the import ends, when you undo it or put the note away, or a day after for one whose plants are all in.</li>
    <li><code>cultifolio.sizesLeft</code>: the sizes of your plants, by the ids of their log lines, that My plants listed as perhaps changed by an error of ours and that you left as they are, so they are not listed again. Never synced or in a backup.</li>
    <li><code>cultifolio.lastUpdate</code>: when a corrected sheet last updated your plants, and how many, so My plants can offer to undo it for a day. What they held before is in your collection's own store, below.</li>
    <li><code>cultifolio.lastRestore</code>: when this device last restored a backup, so no plant or batch asks for a grower's guide for 30 days after.</li>
    <li><code>cultifolio.frostAway</code>: the night's low the cold-night bar was put away at; it comes back for a colder night.</li>
    <li>An answer not yet said when your first plant comes within that month is read from the browser's own record, which asks nothing, and only once there is something of yours to keep, never for a visitor or in the example collection. Safari and Chrome answer by themselves, Firefox asks you, and no page waits for your answer.</li>
    <li><code>cultifolio.clockOffsetMs</code> and <code>cultifolio.clockPending</code>: a correction to the device's clock, read from the sync server's <code>Date</code> header, and one waiting for its second reading. The formats page has the rule.</li>
  </ul>
  <p class="store">in this tab's session storage:</p>
  <ul class="rules">
    <li><code>cultifolio.forecast</code>: the frost watch's answers, for half an hour, or five minutes when the National Weather Service refused or did not answer for the alerts.</li>
    <li><code>cultifolio.demo</code>: the example collection is open in this tab.</li>
    <li><code>cultifolio.demo.</code> and a setting's name: that setting, for the example's tab only, such as <code>cultifolio.demo.units</code> or <code>cultifolio.demo.compare</code>.</li>
    <li><code>cultifolio.demo.own</code>: whether this device had a collection of its own when the example was opened, so the example's bar says the right thing. <code>cultifolio.demo.gen</code>: the example's generation when this tab opened it. Both go with the example's other copies.</li>
    <li><code>cultifolio.keepDraft</code>: what an add form inside the example held when Keep it as my own was pressed, read once by the same form in your own collection and taken off.</li>
    <li><code>cultifolio.unlocked</code>: that the app lock was opened in this tab, and when the app went out of sight, so a reload stays unlocked and the time set is counted. With the collection encrypted it holds no key: a reload asks another open tab for it.</li>
    <li><code>cultifolio.labelsPicked</code>: the plants picked on the labels page, written when the page is hidden or left, forgotten when you move to another page of the app, and read back only when that page is reloaded or brought back through the browser's history.</li>
    <li><code>cultifolio.sampleLeft</code>: this tab has just left the example by Leave, so its next page deletes the example's database. An address alone never does.</li>
    <li><code>cultifolio.offlineRetry</code>: the address a move offline last loaded in full, and when, so it is loaded once and not again within ten seconds.</li>
    <li><code>cultifolio.sampleLeaving</code>: a one-use token Leave writes and its address carries (<code>?left=</code>). Only when the two match does the first page after Leave mark the example for deletion; the token is taken off as it is read.</li>
    <li><code>cultifolio.sampleEntering</code>: a one-use token the button Show the example collection writes and its address carries (<code>?enter=</code>). Only when the two match does the page it opens set <code>cultifolio.demo</code>.</li>
    <li><code>cultifolio.sampleClosed</code>: this tab was sent home because the example closed in another tab, so its next page opens outside it and says so.</li>
    <li><code>cultifolio.freshKey</code>: a sync key just made, so a reload still shows it.</li>
    <li><code>cultifolio.offline-tried</code>: the address the offline page last tried to open from the device's own copy, and when, so it tries each address once a minute and never in a loop.</li>
    <li><code>cultifolio.again</code>: the times a page last opened itself again because a script of it had not arrived, so it does so three times in a minute at most.</li>
    <li><code>cultifolio.backupNudgeHidden</code>: the line suggesting a backup put away for this tab, where the device's own storage could not keep Not now. <code>storage-notice-hidden</code>: the plants list's storage notice dismissed.</li>
    <li>Two the framework writes in every tab: <code>sveltekit:scroll</code>, how far each page of the tab's history was scrolled, so Back returns there; and <code>sveltekit:snapshot</code>, what a page keeps for Back and Forward.</li>
    <li>The front page keeps which catalogue row or species tile was at the top of the screen and how far down, with the grouping and chip it was under, so Back returns to it; nothing of yours.</li>
    <li>A species page keeps how far down it was, so Back stays there while its charts are drawn, and whether the year stood as a table and its two halves were open.</li>
    <li>My plants keeps how far down it was, so Back returns there.</li>
    <li>"A climate like yours" keeps the town you chose, its position, its three figures, the two lists and how far down you were, so Back finds the page as you left it.</li>
  </ul>
  <p class="store">in IndexedDB, the collection itself:</p>
  <ul class="rules">
    <li><code>cultifolio</code>, your collection, and <code>cultifolio-staging</code>, a copy while a backup is being restored. With the collection <a href="/about/how#sealed">encrypted</a>, its key is kept in <code>cultifolio</code> only wrapped (the record <code>seal</code>), and <code>sealing</code> while it is being encrypted or decrypted. The record <code>lastUpdate</code> holds what your plants held before a corrected sheet's update, so it can be undone for a day. The record <code>importChoices</code> holds what you chose in the review of an import that is not finished: the lines left out, names you corrected, spaces not to make, whether to fill plants you had, and how the sheet was read. It goes when the import is finished, undone or put away. The record <code>importLeft</code> holds a code for each line you left out of an import, and the day, so the same line is not offered as new again; not the line's words, and never synced or in a backup. The record <code>importDraft</code> holds a sheet or a list whose review you left with a question open: its cells or text, how it was read and what you answered. It goes when every line is answered and added or left out, or when you dismiss it. All three are encrypted with the collection, and never synced or in a backup.</li>
    <li><code>cultifolio-demo</code>, the example collection, is deleted by the first page after you leave it or, when another tab still has it open, as that tab lets it go, which the page says.</li>
    <li>One left by a tab closed without leaving is deleted by a later page when nothing in it is yours. Otherwise it is offered back on each page until you answer (open it, delete it, or not now), and deleted, answered or not, once nothing in it has changed for 30 days.</li>
    <li>A browser without Web Locks cannot tell an open example from a left one, so there one left by a tab closed without leaving is kept.</li>
  </ul>
  <p class="store">in the cache storage, once the service worker is installed:</p>
  <ul class="rules">
    <li><code>cultifolio-</code> and the build's version: the app's own files, and the species pages you have opened since, for offline use.</li>
    <li><code>cultifolio-corpus</code>, the hash groups' entries and sheets your pages asked for, kept by the reference's version, so a new build of the app does not fetch them again.</li>
  </ul>
  <p class="store">in the browser's own HTTP cache, as for any site:</p>
  <ul class="rules" id="http-cache">
    <li>This site's answers are kept under their addresses for as long as each answer says.</li>
    <li>A catalogue search, the name you typed into the species picker as typed and its species part, a hash group's entries and figure sheets, and a window of the catalogue's rows: for a day.</li>
    <li>A forecast for a rounded site: for an hour, or five minutes when the National Weather Service refused or did not answer for its alerts.</li>
    <li>A page as rendered: for a minute.</li>
    <li>The reference's counts and its whole index: for five minutes, as their answers say. The check run after every deploy and upload asks for both until Cloudflare's edge answers from its copy, and fails unless that copy says five minutes too.</li>
    <li>With sync on, each sealed batch of your log and each sealed photograph this browser fetched from the vault (encrypted, as the server holds them): for a year, since a sealed object never changes under its name.</li>
    <li>All of them are cleared with the browser's own history and cache controls.</li>
  </ul>
  <p class="store">and, while a page is open, names the browser holds for coordination and nothing else:</p>
  <ul class="rules">
    <li>The channel <code>cultifolio-vault</code> (<code>cultifolio-demo-vault</code> in the example), on which a tab tells this browser's other tabs that it wrote to the collection, so they read it again, or that it began or ended encrypting it, so they reload.</li>
    <li>The channel <code>cultifolio-key</code>, on which a reloaded tab asks the other open tabs of the app for the collection's key, when it is encrypted, and an unlocked tab answers with it. Never stored.</li>
    <li>The lock <code>cultifolio-sync:</code> and the vault id, so two tabs never sync at once. The lock <code>cultifolio-import</code>, so two tabs never write an import at once. The lock <code>cultifolio-replace</code>, so one tab at a time replaces the collection from a backup.</li>
    <li>In the example collection, the locks <code>cultifolio-sample-open</code> and <code>cultifolio-sample-seed</code> and the channel <code>cultifolio-sample</code>; <a href="/about/formats#sample">the formats page</a> says what they do.</li>
  </ul>
  </details>
  </section>
</article>

<style>
  /* A link in a sentence of a plain list still carries the underline (round 219; axe link-in-text-block). */
  a.under { text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--accent) 50%, transparent); text-underline-offset: 3px; text-decoration-thickness: 1px; }
  .prose { max-width: 720px; font-size: var(--fs-base); line-height: 1.6; color: var(--ink); font-family: var(--ui); }
  /* The brief flush with the page under a rule (round eighty-seven's look; the review of stage 2's pages, 8). Round 268
     (UX-5 2.2): the headings are the serif at 400, upright; it was the scientific names' alone before. */
  /* Round 260 (the UX hand-off's 94.4): an h2 is never lighter than the h3 under it (600, theme.css); it was 400. */
  .prose h2 { font-family: var(--serif); font-weight: 400; font-size: 1.25rem; margin: 32px 0 8px; }
  .prose p { margin: 0 0 12px; }
  /* The section's plain summary: what a grower reads first, before the rules (round eighty-four; the reviews' S5, A19). */
  .sum { font-size: var(--fs-lg); line-height: 1.55; margin: 0 0 12px; }
  .rules { padding-left: 1.1rem; margin: 0 0 12px; }
  .rules li { margin: 6px 0; }
  .full { margin: 4px 0 14px; }
  .full > summary { cursor: pointer; font-weight: 600; min-height: var(--tap); display: flex; align-items: center; } /* 44 px under a finger */
  /* The species page's "›", turned when open, so a fold reads as one that opens: display flex drops the browser's own
     triangle, and "The rules in full" read as a small heading (round eighty-six; review P's P8). */
  .full > summary::before { content: '›'; content: '›' / ''; display: inline-block; width: 1em; flex: none; color: var(--accent); font-weight: 700; transition: transform 0.15s; }
  .full[open] > summary::before { transform: rotate(90deg); }
  @media (prefers-reduced-motion: reduce) { .full > summary::before { transition: none; } }
  .store { margin: 10px 0 4px; font-weight: 600; }
  /* An anchor, /privacy among them, lands 16 px under the top bar, whatever the bar's height: the page's own scroll
     padding is the bar's measured height (--bar-h, theme.css) and 12 px, and this adds 4. Until round eighty-seven it
     added 44 + 16 px, a bar of 44 px counted twice; the bar is 52 to 57 px now, and --bar-h follows it. */
  .prose [id] { scroll-margin-top: 4px; }
  /* The repository's address breaks rather than pushing the page sideways at 320 px and 200% text. */
  .prose a, .prose code { overflow-wrap: anywhere; }
</style>
