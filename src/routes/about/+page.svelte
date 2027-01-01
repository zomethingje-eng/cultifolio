<script lang="ts">
  import { SITE_SENTENCE } from '$lib/ui/site-words';
  import SiteHead from '$lib/ui/SiteHead.svelte';
  /**
   * The owner's page (round eighty-seven; plan D5). Built round the line the owner approved for the footer, in his voice
   * (the first paragraph, `#who`, which he may edit), and otherwise in the site's own: what the reference is, how AI was
   * used, what the site costs and keeps, and how the code is tested. The rules themselves stay on /about/how; this page
   * links them. Every sentence is held to the code (rule 5) by tests/unit/r87p-about.test.ts.
   */
  import { onMount } from 'svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import AboutNav from './AboutNav.svelte';
  import { COUNTS_ON, liveCounts, countText, type Counts } from '$lib/ui/about-counts';
  import { SOURCES } from './sources';
  import { REPO } from '$lib/changes/rounds';
  import { CONTACT, CONTACT_HREF } from '$lib/ui/contact';
  import Coverage from '$lib/ui/Coverage.svelte';
  import { GBIF_DERIVED_DOI, DEPOSIT } from './data/reference';
  // The reference's counts now, read once the page runs; until then, and offline, those of a named day, as /about/how does.
  let live = $state<Counts | null>(null);
  onMount(() => { void liveCounts().then((c) => (live = c)); });
  const shown = $derived(live ?? COUNTS_ON);
  const held = $derived(live ? 'holds' : `held, on ${COUNTS_ON.on},`);
  const list = (xs: readonly string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
</script>

<SiteHead title="About" path="/about" description="Who made Cultifolio and why, what the reference is and is not, what the site will not do, who pays for it, and how to reach its owner." />

<PageHead title="About Cultifolio" kick="About" places={false} sub={SITE_SENTENCE} />

<AboutNav at="about" />

<article class="about">
  <section aria-labelledby="who">
    <h2 id="who">Who made it, and why</h2>
    <!-- The owner's words (round eighty-seven, plan D5): the line he approved for the footer, said here whole, with one
         sentence that says only what it says. His to edit. Named by his initials, JF (round 196; his decision of
         4 December 2026, "Us JF, my initials"). -->
    <p class="owner">Made by JF, who grows cacti, succulents and rare bulbs and got tired of care advice that never said where it came from. So every figure here says where it came from. Built with Claude; it writes nothing about any one species. It finds and shortens the facts in published guides.</p>
    <!-- The owner's aim for the site, in his direction of 2 December 2026: one reference, one's own collection, and what growers
         share, each kept as itself (rule 7). His to edit. -->
    <p class="aim" id="aim">Cultifolio is built to be where a grower looks first for a species: everything the public record holds about it in the wild, its range, its habitat's climate month by month, its photographs and its literature, with every figure's source and the day it was read. Beside the reference sits your own collection: your plants, their spaces and their care, each set against its species' habitat, and kept on your device unless you sync it, encrypted with a key only you hold. And growers share how they grow. Each guide is signed and dated, and shown beside the habitat's figures, never merged into them, so what one grower learns can help the next.</p>
  </section>

  <section aria-labelledby="what">
    <h2 id="what">What the reference is</h2>
    <p>The reference {held} <b>{countText(shown.species)}</b> species pages, one for each species, named as the World Checklist of Vascular Plants of the Royal Botanic Gardens, Kew names it. <a href="/about/how#list">Which species are here</a> was decided by a stated rule, not by hand. It is for people who grow plants outdoors, in a greenhouse, on a windowsill or under lights.</p>
    <p>Each page gathers what public sources hold about its species: the native range in Kew's regions, wild records from GBIF, kept only where they lie inside that range, the habitat's climate month by month, openly licensed photographs with their credits, and the opening paragraph of its Wikipedia article, quoted. <b>{countText(shown.withClimate)}</b> of the pages have a habitat climate. A figure that could not be worked out is said to be missing, never filled in.</p>
    <p>Beside the reference is a record of your own plants: their numbers, spaces, waterings, sowings and photographs, with a plant's space set beside its species' habitat figures where the reference has them.</p>
  </section>

  <!-- Round 196 (the review hand-off's 72, decision 11): what the reference is not, read against the code and the corpus (rule 5). -->
  <section aria-labelledby="not">
    <h2 id="not">What this is not</h2>
    <p>The habitat figures are not care advice. They describe where a species is recorded growing wild, month by month; how a plant is kept at home is the grower's judgment, and each guide is one grower's experience. Published guides are short facts from gardens, societies and growers, each named and linked.</p>
    <Coverage as="sentence" />
    <p>Not measured: the soil and how it drains, the shade and shelter a plant grows in, fog and dew, and the small climate of a crevice or a slope inside a grid cell. The figures are of the habitat, not of how a plant does in cultivation.</p>
    <p>To report an error, use "Report a problem with this page" on the species page, beside "Cite this page", or mail <a href={CONTACT_HREF}>{CONTACT}</a>. What was wrong, and whose error it was, is listed on <a href="/about/corrections">Corrections</a>.</p>
  </section>

  <section aria-labelledby="will-not">
    <h2 id="will-not">What this site will not do</h2>
    <ul id="will-not-list">
      <li>No care text written by a program, and no computed watering schedule. Published guides are shortened from their sources, not written.</li>
      <li>No identifying a plant from a photograph.</li>
      <li>No comments. Helpful counts readers who found a guide useful; it is never the default order and makes no one an expert.</li>
      <li>No rankings of growers.</li>
      <li>No accounts.</li>
      <li>No marketplace, and no affiliate links.</li>
      <li>No single score of how well a plant suits you.</li>
    </ul>
  </section>

  <section aria-labelledby="ai">
    <h2 id="ai">How AI was used</h2>
    <p>Claude, an AI model made by Anthropic, helped build this site, and nothing about a plant is generated by AI: plant descriptions quote named sources, and the site's own sentences are fixed wording around figures. It also finds and shortens the facts in published guides, which are checked against their pages. The code was written with Claude under written rules, and checked in repeated rounds of review. The rules:</p>
    <ul>
      <li>Every figure has a source and a date.</li>
      <li>A source that did not answer is "not checked", never "none".</li>
      <li>A name is matched to a source only where the match is certain, never guessed.</li>
      <li>Each photograph on a species page names its author, its licence and the day its credit was read.</li>
      <li>The about pages say what the code does.</li>
    </ul>
    <p>No text about a species is generated. Every sentence on a species page is a quotation, a figure with its source, or a template filled in by a fixed rule; the templates were written once, the same for every species (<a href="/about/how#written">who writes the words</a>).</p>
    <p>Every figure comes from a named source, and the day it was read: {list(SOURCES)}. <a href="/about/how#sources">What comes from where</a> gives each source's part and licence.</p>
    <p>The <a href="/glossary">glossary</a> of the words the pages use, which a species page opens in tips, was written for this site with Claude; where a scale or a source defines its own word, its own words are quoted and linked.</p>
    <p>Each round of review is recorded in the source. <a href="/changes">Changes</a> says, round by round, what was put right.</p>
  </section>

  <section aria-labelledby="cost">
    <h2 id="cost">What it costs, and what it keeps</h2>
    <p>It is free. There is no account, no tracking, no analytics and no advertising. Your plants stay on your device unless you turn on sync, which encrypts them on the device with a key only you hold, or download a backup. <a href="/about/privacy">What the site knows about you</a> lists everything the pages send.</p>
  </section>

  <section aria-labelledby="pays">
    <h2 id="pays">Who pays, and if this site closes</h2>
    <p>The owner pays the running costs. There is no advertising and nothing is sold.</p>
    <p id="closes">If the site closes, what it holds is not lost with it. The code is open (<a href="#source">the source</a>), so anyone may run it. While it runs, the index and every species page's file can be downloaded (<a href="/about/data">the data</a>){#if GBIF_DERIVED_DOI}, and the GBIF records the pages read are registered with GBIF as a derived dataset, <a href="https://doi.org/{GBIF_DERIVED_DOI}" rel="noopener">{GBIF_DERIVED_DOI}</a>{/if}. A copy of the reference as built on 1 January 2027 is deposited in Zenodo as <a href="https://doi.org/{DEPOSIT.doi}" rel="noopener">{DEPOSIT.doi}</a>. Growers' guides are licensed CC BY 4.0, so anyone may rehost them with credit. Your own plants are on your device and in your backups, in a format <a href="/about/formats">set out in full</a>.</p>
  </section>

  <section aria-labelledby="contact">
    <h2 id="contact">Contact</h2>
    <p>Mail <a href={CONTACT_HREF} id="contact-mail">{CONTACT}</a> for a correction, to have something taken down, or for a society or a club. A problem with a species page can also be reported from the page.</p>
  </section>

  <section aria-labelledby="tests">
    <h2 id="tests">The tests</h2>
    <p>The code is checked by thousands of unit tests and browser tests, in desktop and phone browsers. Before a version may be deployed, it must pass all of them on GitHub's machines: the type check, every unit test, and the browser tests in three browser engines. A few, which read what one engine alone offers, run in that one; the phone's run in two. A test that passes only on a second try fails it, and the release script deploys only the very version that passed. A check of the live site runs every hour from GitHub too. They are in the source, under <a href={`${REPO}/tree/main/tests`} rel="noopener">tests</a>, beside the code they check.</p>
  </section>

  <section aria-labelledby="source">
    <h2 id="source">The source</h2>
    <p>Cultifolio is open source: the app under the GNU AGPL 3.0, the tooling that builds the reference under the MIT licence, at <a href={REPO} rel="noopener">github.com/zomethingje-eng/cultifolio</a>. Problems and corrections are welcome there. <a href="/about/data">The data</a> says how to download the index and cite the reference.</p>
  </section>
</article>

<style>
  .about { max-width: 68ch; }
  section { border-top: 1px solid var(--rule); padding: 6px 0 2px; }
  section:first-child { border-top: 0; }
  /* Section heads as the look sets them (round eighty-seven): small, uppercase, the muted ink. */
  h2 { margin: 14px 0 8px; font-family: var(--ui); font-size: var(--fs-head); font-weight: 600; color: var(--mut, var(--ink3)); }
  p { margin: 0 0 12px; line-height: 1.6; }
  ul { margin: 0 0 12px; padding-left: 1.1rem; }
  li { margin: 4px 0; line-height: 1.5; }
  b { font-variant-numeric: tabular-nums lining-nums; font-weight: 600; }
  .owner { font-size: var(--fs-lg); }
  a { overflow-wrap: anywhere; }
</style>
