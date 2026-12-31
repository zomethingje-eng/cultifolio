<script lang="ts">
  /**
   * A grower's guide as a card (round 141; GROWERS round 36; round 458, reports and guides made one thing): its tag (a plant
   * that died edged in the loss colour) and how it was on the day written, so a card never claims a plant alive today; the
   * title put together by rule; who, how many plants, the hemisphere and whether it is from their log or from memory; their
   * account of how it has gone, in quotation marks; the labelled rows in one order, an empty one left out, what came of the
   * log said to and never set as their words (Design's reply 41); the watering chart after them; what is
   * left; and the photograph where one is live. Only what the guide holds is shown; nothing says what the plant needs. The
   * grower's words are text, never run and never made into a link.
   */
  import type { Report } from './report';
  import { aboutFacts, cardTitle, factsSaid, FROM_LOG, logSaid, quoted, genusWords, guideRows, plantsWords, stateTag, basisChip, cutWords, wordParts, evidenceBeside, MON, wateringMonths, wateringsOneMonth, wateringsWords, wateringsSpan } from './card';
  import Helpful from './Helpful.svelte';
  import { utcDay } from './card';

  let { report, grower, photo = null, posted, updated = null, rid, temp, full = false, why = null, own = null, headingLevel = 3, link = true, helpful = null, tally = null }: {
    report: Report & { writtenAs?: string };
    grower: { id: string; name: string; reports: number; recognised: string | null };
    photo?: string | null;
    posted: string;
    updated?: string | null;
    rid: string;
    temp: (c: number) => string;
    full?: boolean;
    /** "same setting · same hemisphere": why the card is where it is, in the nearest-first order. */
    why?: string | null;
    /** The reader's own guide waiting: its note, shown to them alone. */
    own?: string | null;
    headingLevel?: 2 | 3;
    /** False in the preview, before there is a guide's page to read. */
    link?: boolean;
    /** Round 149: the grower's Helpful marks in all, a plain count beside their name (shown above zero); never a title. */
    tally?: { total: number; readers: number } | null;
    /** The Helpful count, with the button; null where there is no guide to mark yet (the preview). */
    helpful?: number | null;
  } = $props();

  const t = $derived(cardTitle(report));
  const about = $derived(aboutFacts(report));
  const cut = (x: string) => (full ? x : cutWords(x).text);
  const rows = $derived(guideRows(report, temp));
  const words = $derived(wordParts(report).map((p) => ({ ask: p.ask, text: cut(p.text) })));
  const share = $derived(report.medium ? (report.medium.pct ?? { all: 100, most: 80, half: 50, some: 25, none: 0 }[report.medium.step] ?? 0) : null);
  const day = (iso: string) => utcDay(iso);
  // Round 187 (65.2): the zone or class is the grower's statement of their site, said as theirs.
  const where = $derived([plantsWords(report), report.hemisphere ? `${report.hemisphere}ern hemisphere` : '', report.climate?.usda ? `their zone ${report.climate.usda}` : '', report.climate?.koppen ? `their climate ${report.climate.koppen} (Köppen)` : '', basisChip(report).toLowerCase()].filter(Boolean).join(' · '));
  /** Round 431: the months the log covers alone, each named by its three letters while there is room for them. */
  const wm = $derived(wateringMonths(report));
  const evidence = $derived(evidenceBeside(report));
  const wmax = $derived(Math.max(1, ...wm.map((x) => x.n)));
  const span = $derived(report.waterings ? wateringsSpan(report) : null);
</script>

<article class="rcard" class:loss={report.kind === 'loss'} class:withphoto={!!photo} id="report-{rid}" aria-labelledby="report-{rid}-h">
  {#if photo}{@const src = photo}<div class="rphoto"><img {src} alt="The grower's photograph of their plant" loading="lazy" decoding="async" /></div>{/if}
  <div class="rbody">
    {#if own}<p class="ownnote small" role="status"><b>Only you can see this.</b> {own}</p>{/if}
    <div class="rtop">
      <span class="pill" class:a={report.kind !== 'loss'} class:b={report.kind === 'loss'}>Guide</span>
      <span class="chip" class:lost={report.status.state === 'lost'}>{stateTag(report)}</span>
    </div>
    <svelte:element this={`h${headingLevel}`} class="rtitle" id="report-{rid}-h"><i>{t.name}</i>{t.rest ? `, ${t.rest}` : ''}</svelte:element>
    {#if report.writtenAs}<p class="small muted">Written as <i>{report.writtenAs}</i>.</p>{/if}
    <p class="rwho small">{#if link}<a href="/growers/{grower.id}">{grower.name}</a>{:else}<b>{grower.name}</b>{/if} <span class="faint">{grower.reports} guide{grower.reports === 1 ? '' : 's'}</span>{#if tally && tally.total > 0}<span class="faint gtally">{' '}· marked helpful {tally.total.toLocaleString('en-GB')} time{tally.total === 1 ? '' : 's'}</span>{/if}{#if grower.recognised}{#if link}<a class="recog" href="/growers/{grower.id}#recognised" title="Marked by the editor on {grower.recognised}: a grower the editor knows. Not a count, and no judgment of what a guide says">Known to the editor</a>{:else}<span class="recog" title="Marked by the editor on {grower.recognised}: a grower the editor knows. Not a count, and no judgment of what a guide says">Known to the editor</span>{/if}{/if} · {where} · <span title="The day in UTC">{day(updated ?? posted)}</span>{#if updated && !full}{' '}(updated){/if}</p>
    {#if report.genusOthers}<p class="small muted" id="report-{rid}-genus">{genusWords(report)}</p>{/if}
    {#each words as w}{#if w.ask}<p class="small rask"><b>{w.ask}</b></p>{/if}<p class="rwords" class:full>{quoted(w.text)}</p>{/each}
    {#if rows.length}
      <dl class="rrows" id="report-{rid}-rows">
        {#each rows as x (x.k)}
          <div data-row={x.k}><dt>{x.label}</dt><dd>{#if x.text}<p class="rtext">{quoted(cut(x.text))}</p>{/if}{#if x.facts.length}<p class="rgot">{#if x.k === 'mix' && share != null}<span class="mbar" role="img" aria-label="{share}% mineral"><i style="width: {share}%"></i></span> {/if}{factsSaid(x.facts)}</p>{/if}{#if x.log.length}<p class="rgot" data-from="log">{logSaid(x.log)}</p>{/if}</dd></div>
        {/each}
      </dl>
    {/if}
    {#if report.waterings}
      <!-- Round 187 (65.8): the waterings counted by month of the year over the whole record, as small bars, the
           span said; a count, beside the habitat's rain and never merged with it. Round 431: a bar for a month the log
           covers, none for one it does not; one month is said, and not drawn. -->
      <div class="rwater small" id="report-{rid}-waterings">{#if wm.length === 1}<span>{wateringsOneMonth(report)}.</span>{:else}<span class="eyebrow">Waterings by month</span>
        <span class="wbars" class:some={wm.length <= 6} role="img" aria-label={wateringsWords(report)}>{#each wm as x (x.m)}<span class="wb"><i style="height: {Math.round((x.n / wmax) * 100)}%"></i><b>{wm.length > 6 ? MON[x.m][0] : MON[x.m]}</b></span>{/each}</span>
        <span class="faint">{report.waterings.byMonth.reduce((a, b) => a + b, 0).toLocaleString('en-GB')} in all, {span?.span}{span?.none}</span>{/if}
      </div>
    {/if}
    {#if evidence}<p class="revid small" id="report-{rid}-evidence"><b>{FROM_LOG[0].toUpperCase()}{FROM_LOG.slice(1)}:</b> {evidence}</p>{/if}
    {#if about.length}<p class="rfacts small">{factsSaid(about)}</p>{/if}
    {#if why}<p class="faint small rwhy">{why}</p>{/if}
    {#if helpful != null || (!full && link)}<p class="small rmore">{#if helpful != null}<Helpful {rid} count={helpful} growerId={grower.id} />{/if}{#if !full && link}<a href="/guides/{rid}" class="hit">Read the whole guide ›</a>{/if}</p>{/if}
  </div>
</article>

<style>
  .rwater { display: flex; flex-wrap: wrap; align-items: end; gap: 6px 10px; margin: 0; }
  .wbars { display: inline-grid; grid-auto-flow: column; grid-auto-columns: 14px; gap: 2px; height: 44px; align-items: end; }
  .wbars.some { grid-auto-columns: 26px; }
  .wb { display: grid; grid-template-rows: 1fr auto; height: 100%; text-align: center; }
  .wb i { display: block; align-self: end; background: var(--ink2, var(--ink)); min-height: 1px; border-radius: 1px; }
  .wb b { font-weight: 400; font-size: 12px; line-height: 14px; color: var(--mut); } /* 12 px, the species page's least (r154a) */
  .rcard { border: 1px solid var(--rule); border-left: 4px solid var(--accent); border-radius: var(--r-sm); padding: 14px 16px; margin: 0 0 14px; display: grid; gap: 14px; background: var(--card); }
  .rcard.loss { border-left-color: var(--bad); }
  .rcard.withphoto { grid-template-columns: minmax(120px, 180px) 1fr; }
  .rphoto img { width: 100%; height: 100%; max-height: 240px; object-fit: cover; border-radius: var(--r-card); background: var(--sunk); display: block; }
  .rbody { display: grid; gap: 6px; min-width: 0; }
  .rbody p { margin: 0; }
  .rtop { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; align-items: center; }
  .chip { font-size: var(--fs-xs); border: 1px solid var(--rule); border-radius: 999px; padding: 2px 9px; color: var(--ink2); }
  .chip.lost { border-color: var(--bad); color: var(--bad); }
  .rtitle { margin: 2px 0 0; font-size: var(--fs-md, 1.05rem); font-weight: 600; line-height: 1.3; }
  .rtitle i { font-weight: 500; }
  .rwho a { font-weight: 600; }
  a.recog { text-decoration: none; }
  .recog { display: inline-block; margin-left: 6px; font-size: var(--fs-xs); font-weight: 700; background: var(--ink); color: var(--bg); border-radius: 3px; padding: 1px 5px; }
  .rfacts { color: var(--ink2); }
  .revid { margin: 4px 0; color: var(--ink2); } /* round 161: what stands behind a report from the record */
  /* Round 458 (Design's reply 41): each row's name small and grey, over its words on a phone, in a column of its own from
     460 px of the card's own width up; the words held to a line that can be followed. */
  .rbody { container-type: inline-size; }
  .rrows { display: grid; margin: 2px 0; font-size: var(--fs-sm); }
  .rrows > div { display: grid; gap: 1px 14px; padding: 7px 0; border-top: 1px solid var(--rule); }
  .rrows dt { font-size: var(--fs-xs); font-weight: 600; color: var(--mut); }
  .rrows dd { display: grid; gap: 2px; margin: 0; min-width: 0; max-width: 34rem; }
  .rtext { white-space: pre-wrap; overflow-wrap: anywhere; }
  .rgot { color: var(--ink2); overflow-wrap: anywhere; }
  @container (min-width: 460px) { .rrows > div { grid-template-columns: 8rem 1fr; } }
  .mbar { display: inline-block; vertical-align: middle; margin-right: 4px; width: 72px; height: 6px; border-radius: 3px; background: color-mix(in srgb, var(--warm) 38%, var(--sunk)); overflow: hidden; }
  .mbar i { display: block; height: 100%; background: var(--ink3); }
  .rmore { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; }
  .rwords { white-space: pre-wrap; overflow-wrap: anywhere; border-left: 3px solid var(--rule); padding-left: 10px; }
  .ownnote { background: var(--warm-soft); color: var(--warm-ink); border-radius: var(--r-sm); padding: 8px 10px; }
  @media (max-width: 600px) { .rcard.withphoto { grid-template-columns: 1fr; } .rphoto img { max-height: 200px; } }
</style>
