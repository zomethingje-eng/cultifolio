<script lang="ts">
  import SiteHead from '$lib/ui/SiteHead.svelte';
  /**
   * /about/data (round eighty-seven; plan D6): what of the reference can be downloaded, under which licence each part is,
   * the source code, and how to cite it. The corpus id, its day and the GBIF downloads are read from the reference the
   * Worker serves (`+page.server.ts`), never written here. The derived dataset's section is drawn only once its DOI is
   * set (`GBIF_DERIVED_DOI`).
   */
  import PageHead from '$lib/ui/PageHead.svelte';
  import AboutNav from '../AboutNav.svelte';
  import { REPO } from '$lib/changes/rounds';
  import { citation, GBIF_DERIVED_DOI, GBIF_DERIVED, DEPOSIT } from './reference';
  import { countText } from '$lib/ui/about-counts';
  let { data } = $props();
  const cited = $derived(data.cite ? citation(data.cite) : null);
  import { datasetLd } from './dataset';
  const ld = $derived(datasetLd({ species: data.species ?? null, built: data.cite?.built ?? null, derivedDoi: GBIF_DERIVED_DOI, deposit: DEPOSIT.every }));
</script>

<SiteHead title="The data" path="/about/data" description="How to download the reference's index, which licence each part of it carries, where the source code is, and how to cite it." />
<svelte:head>{@html `<script type="application/ld+json">${ld}</script>`}</svelte:head>

<PageHead title="The data" kick="About" places={false} sub="The reference can be downloaded, checked and cited. Each part keeps the licence of the source it came from." />

<AboutNav at="data" />

<article class="data">
  <section aria-labelledby="download">
    <h2 id="download">What you can download</h2>
    <p><a href="/api/index" download="cultifolio-index.json">The index</a> (JSON) lists every species page{#if data.species}{' '}({countText(data.species)} now){/if}: its id and address, its name, family, English names and older names, its native regions, how many photographs and open records it has, whether it has a habitat climate, the six species of nearest climate, and its photograph's address and credit. It is a large file, and requests for it are counted per address (<a href="/about/formats#limits">the limits</a>).</p>
    <p>Each species page's own file, with every figure the page shows and a record of every source asked, is at <code>/api/dossier/&lt;id&gt;</code>, the page's id (<a href="/about/formats#dossier">its format</a>).</p>
    <!-- Round 308 (the owner's decision of 17 December 2026; the reviewer's replies 12 and 17): the names rule, said without printing its words. -->
    <p id="names-rule">A common name that holds one of a short list of slur words is neither shown nor searched, whatever source gives it, in any language; <a href="{REPO}/blob/main/src/lib/core/names-rule.ts" rel="noopener">the list</a> is in the site's code. The rule finds the names that hold these words, and is not a claim that no other name could offend. One more word, on the corrections page, only keeps a name from leading a page.</p>
  </section>

  <section aria-labelledby="licences">
    <h2 id="licences">Licences</h2>
    <p>Each part keeps the licence of the source it came from, and that licence governs its reuse.</p>
    <div class="tablewrap" role="region" aria-label="The licences, part by part" tabindex="-1">
    <table>
      <thead><tr><th scope="col">Part</th><th scope="col">Source</th><th scope="col">Licence</th></tr></thead>
      <tbody>
        <!-- Round 333: the rows, one for each source, from licences.ts by the page's load (so no browser code carries them, nor
             the modules they read their versions from); the footer's "Sources: n" counts the same rows. -->
        {#each data.licences as r (r.from)}<tr id={r.id}><td>{r.part}</td><td>{r.from}{#if r.standIn}; {r.standIn}{/if}</td><td>{#each r.licence as l, i (i)}{#if typeof l === 'string'}{l}{:else}<a href={l[1]}>{l[0]}</a>{/if}{/each}</td></tr>{/each}
        <!-- Round 291 (DATA-1's step 1): the list sources, generated from their cards. Round 333: every card the site is built to show, with its read's day where a read is served. -->
        {#each data.lists as r (r.id)}<tr id="ls-row-{r.id}"><td>{r.part}</td><td>{r.source}{data.notInDownload.rows[r.id] ?? ''}</td><td>{#if r.licenceUrl}<a href={r.licenceUrl}>{r.licence}</a>{:else}{r.licence}{/if}</td></tr>{/each}
      </tbody>
    </table>
    </div>
    <!-- Round 298: GRIN's common names in the search: the day its file was read, and the names kept out, by the two lists' own counts.
         Round 308: the names rule holds for them as for every source; the owner's two lists are said only where they hold a name. -->
    <p id="grin-names">The search reads the English common names GRIN Taxonomy gives a species, where the index did not hold them (<a href="/about/how#grin-names">how they are taken</a>).{#if data.grin.read} <span id="grin-names-read">{data.grin.read}</span>{/if} The <a href="#names-rule">names rule</a> above holds for them as for every source.{#if data.grin.lists} <span id="grin-names-out">{data.grin.excluded} {data.grin.waiting}</span> Neither list says that GRIN holds no other name a reader would object to: the names put to the owner were found by searching GRIN's English names for a fixed list of words, and a word not on that list was not looked for. A name the index holds from another source is not removed by either list. <a href="{REPO}/blob/main/src/lib/dossier/grin-names.ts" rel="noopener">Both lists, with each name's reason and day</a>, and <a href="{REPO}/blob/main/scripts/grin-names.ts" rel="noopener">the words searched for</a>, are in the source.{/if}</p>
    <!-- Round 297: the states a page can be in for a list (what the species page's "Lists asked for this page" says, once the page draws it), and each list's own notes: what is not shown from it and why, where its words come from. From the same cards as the rows above; nothing where the served read shows no list. -->
    {#if data.listsRead.length}
    <div id="lists">
    <p>Some of these are lists of plants, read whole and matched to pages by name. {#if data.listsAsked}A species page says, in "Lists asked for this page" at the foot of "The record", what each list gave it.{:else}For each list a species page is in one of five states.{/if} <b>Taken</b>: the list holds the plant and the page shows what it states. <b>No entry</b>: the list was read and holds no row of the plant's names; that is not a statement about the plant, and the page draws nothing for it. <b>Name not matched</b>: a row of the list may mean this plant, under a name the site's name rule does not take, so nothing is read from it. <b>Not shown</b>: the list holds the plant and the page draws nothing of it{#if data.listsNoHome}, for one of two kinds of reason. The list's entry is one the site does not show: the list states only what the page does not draw, or its entry holds a term the site has no words for, or the list has the plant under two names whose entries differ. Or the page lacks the section the fact would stand in: a line for "How cold it gets" on a page that draws no such section, or a flowering time where ten or more flowering observations are counted{#if data.listsAsked}; the line says which{/if}.{:else}, because the list states only what the page does not draw, or its entry holds a term the site has no words for, or the list has the plant under two names whose entries differ{#if data.listsAsked}; the line says which{/if}.{/if} <b>Not asked</b>: the page is outside what the list covers, has no Kew name to match by, or joined after the list was read.</p>
    {#if data.notInDownload.sentence}<p id="ls-nid">{data.notInDownload.sentence}</p>{/if}
    <p id="lists-name-rule">A list that writes an author beside each name, or Kew's own number of it, is matched by that. A list that writes no author may write two words Kew holds for two species. Such a name is taken only for the page whose accepted name it is, and only where every other species holds the words as an older name; the page's line then reads "taken: matched by its accepted name; the same words are also an older name of another species". Where two accepted species hold the same words the name is taken for neither.</p>
    {#each data.listsRead as r (r.id)}{#each r.notes as note, i (i)}<p id="ls-note-{r.id}-{i}"><b>{r.name}.</b> {note}</p>{/each}{/each}
    </div>
    {/if}
    <!-- Round 297: the fixed tables by which a list source's codes, or its terms in another language, are said on a species page, printed from the same cards as the rows above; none where the served read shows no such source. -->
    {#each data.listsRead as r (r.id)}{#each r.terms as t, i (t.title)}
    {#if t.closed}
    <details class="terms-closed" id="ls-terms-{r.id}-{i}-d"><summary>{t.title}</summary>
    <div class="tablewrap">
    <table class="terms" id="ls-terms-{r.id}-{i}">
      <thead><tr><th>{t.head[0]}</th><th>{t.head[1]}</th></tr></thead>
      <tbody>{#each t.rows as [term, said] (term)}<tr><td>{term}</td><td>{said}</td></tr>{/each}</tbody>
    </table>
    </div>
    {#each t.after ?? [] as line (line)}<p>{line}</p>{/each}
    </details>
    {:else}
    <div class="tablewrap">
    <table class="terms" id="ls-terms-{r.id}-{i}">
      <caption>{t.title}</caption>
      <thead><tr><th>{t.head[0]}</th><th>{t.head[1]}</th></tr></thead>
      <tbody>{#each t.rows as [term, said] (term)}<tr><td>{term}</td><td>{said}</td></tr>{/each}</tbody>
    </table>
    </div>
    {/if}
    {/each}{/each}
    <p>The habitat climates, map markers, seasons, cold floors, hardiness zones, climate classes and nearest climates are worked out by the build from these sources, by the rules on <a href="/about/how">How it is made</a>. The site states no licence of its own for them. The build's export, which packages a built reference as a dataset, releases them under CC BY-NC 4.0: they rest partly on CC BY-NC records, and the author decided so in writing on 6 December 2026. A copy is deposited in Zenodo under those terms (<a href="#deposit">How to cite it</a>). Each part above keeps its own licence.</p>
  </section>

  <section aria-labelledby="code">
    <h2 id="code">The source code</h2>
    <p>The app and the scripts that build the reference are at <a href={REPO} rel="noopener">github.com/zomethingje-eng/cultifolio</a>: the app under the GNU AGPL 3.0, the scripts under the MIT licence. Its NOTICE names every source, with its licence. Sync's Scan the code reads the code with <a href="https://github.com/cozmo/jsQR" rel="noopener">jsQR</a> (Apache-2.0) where the browser has no reader of its own.</p>
  </section>

  <section aria-labelledby="cite">
    <h2 id="cite">How to cite it</h2>
    {#if cited && data.cite}
      <p>Cite the reference by the corpus the site serves, read from it just now:</p>
      <p class="citation" id="citation">{cited}</p>
      {#if !data.cite.built}<p class="muted small">The day this corpus was built is not recorded where the site reads it.</p>{/if}
    {:else}
      <p class="citation" id="citation">The corpus the site serves could not be read just now, so its id is not given here. Cite "Cultifolio species reference, https://cultifolio.com" with the day you read it.</p>
    {/if}
    <!-- Round 238: the deposit, read back from Zenodo the day it was published (./reference.ts). -->
    <p id="deposit">The site's pages change often. A fixed copy of the reference, as built on 24 December 2026 ({DEPOSIT.species.toLocaleString('en-GB')} species), is deposited in Zenodo as version {DEPOSIT.version}, each part under the licence <a href="#licences">above</a>: <a href="https://doi.org/{DEPOSIT.doi}" rel="noopener">https://doi.org/{DEPOSIT.doi}</a>. Cite it when a figure must stay as you read it. That version still gives a hardiness zone to species whose pages show none. Leave out the zone where <code>climate.records</code> is under 12: 6,958 species. Leave it out too where the weather cell is under 80% land. That version counts the land of some coasts too high and has their older cold figures, so for coasts and islands read the site's pages: <a href="/about/corrections">the correction</a>. One DOI names every version of the deposit: <a href="https://doi.org/{DEPOSIT.every}" rel="noopener">https://doi.org/{DEPOSIT.every}</a>. The files of the first version, 2026.12, are restricted: some positions in them were given more finely than this site's own rule.</p>
    <p>Cite the sources too: the figures are theirs. Kew's checklist: Govaerts R, Nic Lughadha E, Black N, Turner R, Paton A. The World Checklist of Vascular Plants, a continuously updated resource for exploring global plant diversity. Scientific Data 8, 215 (2021). CHELSA: Karger DN et al. Climatologies at high resolution for the earth's land surface areas. Scientific Data 4, 170122 (2017). NASA POWER: NASA Langley Research Center, Prediction Of Worldwide Energy Resources, daily data. GBIF: the download each page cites, below.</p>
  </section>

  <section aria-labelledby="gbif">
    <h2 id="gbif">GBIF's records</h2>
    <p>Each species page's record of its sources names the GBIF occurrence download its wild records were read from, with its DOI and, where the record has it, the day GBIF made it; a page whose records came through GBIF's search names that instead.</p>
    {#if data.from && data.downloads}
      {#if data.downloads.length}
        <p id="doi">One page as an example, another each day: <a href="/species/{data.from.slug}"><i>{data.from.name}</i></a>, read just now, cites {#each data.downloads as d, i (d.doi)}{i ? (i === data.downloads.length - 1 ? ' and ' : ', ') : ''}<a href="https://doi.org/{d.doi}" rel="noopener">https://doi.org/{d.doi}</a>{d.day ? `, made ${d.day}` : ''}{/each}.</p>
      {:else}
        <p id="doi">One page as an example, another each day: <a href="/species/{data.from.slug}"><i>{data.from.name}</i></a>, read just now, names no GBIF download.</p>
      {/if}
    {:else}
      <p id="doi">Which download today's pages cite could not be read just now; each species page names its own.</p>
    {/if}
  </section>

  {#if GBIF_DERIVED_DOI}
    <section aria-labelledby="derived">
      <h2 id="derived">The records read through GBIF's search</h2>
      <p>The records the build read through GBIF's search, not a download, are cited together as a GBIF derived dataset: <a href="https://doi.org/{GBIF_DERIVED_DOI}" rel="noopener">https://doi.org/{GBIF_DERIVED_DOI}</a>. It names each of the {GBIF_DERIVED.datasets.toLocaleString('en-GB')} datasets those {GBIF_DERIVED.records.toLocaleString('en-GB')} records came from, counted from the pages as built on {new Date(`${GBIF_DERIVED.counted}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}.{GBIF_DERIVED.counted < '2026-12-22' ? ' Most pages were built again on 22 December 2026; a new dataset will be registered for them.' : ''}</p>
      <p id="derived-cite">{GBIF_DERIVED.citation} https://doi.org/{GBIF_DERIVED_DOI}</p>
    </section>
  {/if}
</article>

<style>
  .data { max-width: 72ch; }
  section { border-top: 1px solid var(--rule); padding: 6px 0 2px; }
  section:first-child { border-top: 0; }
  h2 { margin: 14px 0 8px; font-family: var(--ui); font-size: var(--fs-head); font-weight: 600; color: var(--mut, var(--ink3)); }
  p { margin: 0 0 12px; line-height: 1.6; }
  .citation { padding: 8px 0; border-top: 1px solid var(--rule2, var(--rule)); border-bottom: 1px solid var(--rule2, var(--rule)); }
  .tablewrap { overflow-x: auto; margin: 0 0 12px; }
  table { border-collapse: collapse; width: 100%; font-size: var(--fs-md); }
  th, td { text-align: left; vertical-align: top; padding: 6px 8px 6px 0; border-bottom: 1px solid var(--rule); }
  thead th { font-weight: 600; border-bottom: 1px solid var(--ink); }
  caption { text-align: left; font-weight: 600; padding: 4px 0; }
  @media (max-width: 520px) {
    /* A phone reads the table as stacked rows: each part a block, its source and licence under it. */
    thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    table, tbody, tr, td { display: block; width: auto; }
    tr { border-bottom: 1px solid var(--rule); padding: 6px 0; }
    td { border: 0; padding: 2px 0; }
    td:first-child { font-weight: 600; }
    /* Round 348: a block table's caption is laid out as a table's still, and a long one (GloNAF's second table) stood
       one word a line in a narrow column. */
    caption { display: block; }
  }
  a, code { overflow-wrap: anywhere; }
</style>
