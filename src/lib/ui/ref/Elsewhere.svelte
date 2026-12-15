<script lang="ts">
  /**
   * Elsewhere and the first publication (round eighty-seven, stage 2; links agent), for Names and registers: the other
   * registers and floras the page's own Wikidata item names (`$dossier/elsewhere-links`, `--fill elsewhere`; CC0), one
   * line of links, a register the page already links never twice; and where the name was published, as Kew's World
   * Checklist gives it (WCVP), linked to BHL only where BHL's resolver gave one page for exactly that citation (`--fill
   * bhl`), else the citation as text. "Not asked" until the fill reads the item, "not checked" where it did not answer.
   * Species+ is linked only once the CITES table is checked for the page (`elsewhereView`; the review of stage 2's pages, 7).
   * Round 276 (UX-4's 111): where the record's Red List line links the assessment, IUCN's link is left out here: the page
   * links a register once.
   * Round 278 (UX-4's 113): where the name was published and the type specimen under it come drawn by the page's server
   * (`head`: `publishedHtml`, `typeHtml`, every word escaped there), so the page's script carries neither their words nor
   * their markup.
   */
  import type { Dossier } from '$dossier/schema';
  import { elsewhereView } from './links-words';
  let { dossier, redListLinked = false, head = '' }: { dossier: Pick<Dossier, 'ids' | 'links' | 'elsewhere'> & { cites?: Dossier['cites'] | null }; redListLinked?: boolean; head?: string } = $props();
  const v = $derived(elsewhereView(dossier, { redListLinked }));
</script>

{@html head}
<p class="small muted names elsewhere" id="elsewhere">
  <b>Elsewhere</b>
  {#if v.wikidata.state === 'not-asked'}not asked: {v.wikidata.why}.{:else if v.wikidata.state === 'not-checked'}not checked: Wikidata's item {v.wikidata.item} was asked on {v.wikidata.read} and not answered ({v.wikidata.why}).{:else if v.links.length}{#each v.links as l, i (l.p)}{i ? ' ' : ''}<a href={l.url} rel="noopener">{l.label}</a>{/each} <span class="faint">(identifiers from Wikidata's item {v.wikidata.item}, read {v.wikidata.read}, CC0)</span>{:else}Wikidata's item {v.wikidata.item} names no other register <span class="faint">(read {v.wikidata.read}, CC0)</span>{/if}
</p>

<style>
  .names { margin: 0 0 6px; }
  /* Round 278: the server-drawn head (where the name was published, the type specimen), and the type line's word of
     art, as Term draws it before the page starts (Term.svelte's .tw). */
  :global(#first-published), :global(#type-specimen) { margin: 0 0 6px; }
  :global(#type-specimen a.tw) { color: inherit; text-decoration: underline dotted; text-decoration-thickness: 1px; text-underline-offset: 3px; }
  .elsewhere a { white-space: nowrap; }
  /* Round 260 (the UX hand-off's 94.3): the links spaced by the link rows' gap (.linkrow, theme.css), no "·" between them to strand at a line's end. */
  .elsewhere a { margin-right: 12px; }
  /* On a touch screen each link takes a tap of 44 px; the paragraph's every line is that height too, so its lines stand
     evenly apart (round 241: a 44 px link on a line of the text's own height opened uneven gaps). */
  @media (pointer: coarse) {
    .elsewhere { line-height: var(--tap, 44px); }
    .elsewhere a { display: inline-block; min-height: var(--tap, 44px); line-height: var(--tap, 44px); vertical-align: top; }
  }
</style>
