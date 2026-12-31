<script lang="ts">
  import SiteHead from '$lib/ui/SiteHead.svelte';
  /**
   * A guide the editor added, a file of the site (guides/<name>/; round 141; GROWERS round 37): its tag and title, by whom and when, four facts in a row, the line that says
   * whose account it is, the body (plain Markdown read by the site's own reader: no HTML runs), "Where I depart from the
   * habitat, and why" set apart, the credit and licence, and "Report a problem".
   */
  import PageHead from '$lib/ui/PageHead.svelte';
  import { settingWords } from '$lib/growers/card';
  import Helpful from '$lib/growers/Helpful.svelte';
  import type { GuideHead } from '$lib/growers/guide';
  let { data }: { data: { helpful: number; head: GuideHead; name: string; html: string; species: { slug: string; name: string } | null } } = $props();
  const h = $derived(data.head);
</script>

<SiteHead title={`${h.title} · Guide`} path="/guides/{data.name}" type="article" description={`A guide by ${h.by}, written ${h.written}${h.updated ? `, updated ${h.updated}` : ''}. What a grower says is the grower's, signed and dated with its basis.`} />
<p class="pill">Guide</p>
<PageHead title={h.title} sub={`By ${h.by} · written ${h.written}${h.updated ? ` · updated ${h.updated}` : ''}`} />
{#if h.source}<p class="small muted" id="guide-source">First published in {h.source.replace(/^first published in\s+/i, '')}; republished here with the rights holder's leave.</p>{/if}
<dl class="gfacts">
  <div><dt>Covers</dt><dd>{h.covers.map((c) => `${c.rank === 'species' ? '' : `${c.rank} `}${c.name}`).join('; ')}</dd></div>
  <div><dt>Grown</dt><dd>{h.years} year{h.years === 1 ? '' : 's'}</dd></div>
  <div><dt>Where</dt><dd>{settingWords(h.setting)}, {h.hemisphere}ern hemisphere{h.climate?.koppen ? `, ${h.climate.koppen}` : ''}{h.climate?.usda ? `, zone ${h.climate.usda}` : ''}</dd></div>
  <div><dt>By</dt><dd>{#if h.grower}<a href="/growers/{h.grower}">{h.by}</a>{:else}{h.by}{/if}</dd></div>
</dl>
<p class="small muted">One grower's account, in their own conditions. The site does not test what it says.{#if data.species}{' '}The habitat's figures are on <a href="/species/{data.species.slug}"><i>{data.species.name}</i>'s page</a>.{/if}</p>
<article class="gbody">{@html data.html}</article>
<p class="small muted">© {h.by}, <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener">CC BY 4.0</a>: open to reuse with credit.</p>
<p class="small"><Helpful guide={data.name} count={data.helpful} growerId={h.grower ?? null} /></p>

<style>
  .gfacts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(10rem, 100%), 1fr)); gap: 10px; margin: 10px 0; }
  .gfacts div { border-top: 1px solid var(--rule); padding-top: 6px; }
  .gfacts dt { font-size: var(--fs-xs); text-transform: uppercase; letter-spacing: 0.05em; color: var(--ink3); }
  .gfacts dd { margin: 3px 0 0; }
  .gbody { max-width: 42rem; }
  .gbody :global(.depart) { border-left: 4px solid var(--accent); background: var(--accent-soft); padding: 4px 14px; border-radius: 0 var(--r-sm) var(--r-sm) 0; margin: 14px 0; }
  .gbody :global(img) { max-width: 100%; border-radius: var(--r-card); }
</style>
