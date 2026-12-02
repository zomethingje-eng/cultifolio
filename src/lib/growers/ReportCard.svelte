<script lang="ts">
  /**
   * A grower's report as a card (round 141; GROWERS round 36): its tag (a loss report edged in the loss colour), its two
   * chips (its basis, and its state with the age on the day written, so a card never claims a plant alive today), the
   * title put together by rule, the line of who and where, the record's facts, the medium's bar, the grower's words cut
   * at a sentence end, and the photograph where one is live. Only what the report holds is shown; nothing says what the
   * plant needs. The grower's words are text, never run and never made into a link.
   */
  import type { Report } from './report';
  import { cardTitle, factsLine, stateChip, basisChip, kindTag, causeWords, cutWords, stepWords, settingWords, evidenceLine } from './card';
  import { partLabel } from '$core/medium';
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
    /** The reader's own report waiting: its note, shown to them alone. */
    own?: string | null;
    headingLevel?: 2 | 3;
    /** False in the preview, before there is a report's page to read. */
    link?: boolean;
    /** Round 149: the grower's Helpful marks in all, a plain count beside their name (shown above zero); never a title. */
    tally?: { total: number; readers: number } | null;
    /** The Helpful count, with the button; null where there is no report to mark yet (the preview). */
    helpful?: number | null;
  } = $props();

  const t = $derived(cardTitle(report));
  const facts = $derived(factsLine(report, temp));
  const words = $derived(report.words ? (full ? { text: report.words, cut: false } : cutWords(report.words)) : null);
  const share = $derived(report.medium ? (report.medium.pct ?? { all: 100, most: 80, half: 50, some: 25, none: 0 }[report.medium.step] ?? 0) : null);
  const day = (iso: string) => utcDay(iso);
  const where = $derived([settingWords(report.setting), `${report.hemisphere}ern hemisphere`, report.climate?.koppen, report.climate?.usda ? `zone ${report.climate.usda}` : ''].filter(Boolean).join(' · '));
</script>

<article class="rcard" class:loss={report.kind === 'loss'} class:withphoto={!!photo} id="report-{rid}" aria-labelledby="report-{rid}-h">
  {#if photo}{@const src = photo}<div class="rphoto"><img {src} alt="The grower's photograph of their plant" loading="lazy" decoding="async" /></div>{/if}
  <div class="rbody">
    {#if own}<p class="ownnote small" role="status"><b>Only you can see this.</b> {own}</p>{/if}
    <div class="rtop">
      <span class="pill" class:a={report.kind !== 'loss'} class:b={report.kind === 'loss'}>{kindTag(report)}</span>
      <span class="chips"><span class="chip">{basisChip(report)}</span><span class="chip" class:lost={report.status.state === 'lost'}>{stateChip(report)}</span></span>
    </div>
    <svelte:element this={`h${headingLevel}`} class="rtitle" id="report-{rid}-h"><i>{t.name}</i>{t.rest ? `, ${t.rest}` : ''}</svelte:element>
    {#if report.writtenAs}<p class="small muted">Written as <i>{report.writtenAs}</i>.</p>{/if}
    <p class="rwho small"><a href="/growers/{grower.id}">{grower.name}</a> <span class="faint">{grower.reports} report{grower.reports === 1 ? '' : 's'}</span>{#if tally && tally.total > 0}<span class="faint gtally">{' '}· marked helpful {tally.total.toLocaleString('en-GB')} time{tally.total === 1 ? '' : 's'}</span>{/if}{#if grower.recognised}<span class="recog" title="Recognised by the editor on {grower.recognised}: the editor's own judgment of a grower he knows, not a count">Recognised</span>{/if} · {where} · {day(updated ?? posted)}{#if updated && !full} (updated){/if}</p>
    {#if evidenceLine(report)}<p class="revid small" id="report-{rid}-evidence"><b>From their record:</b> {evidenceLine(report)}</p>{/if}
    {#if facts.length}<p class="rfacts small">{#each facts as f, i (i)}{i ? ' · ' : ''}{f}{/each}</p>{/if}
    {#if report.medium}
      <p class="rmed small"><span class="eyebrow">Medium</span> <span class="mbar" role="img" aria-label="{share}% mineral"><i style="width: {share}%"></i></span> {stepWords(report.medium.step)}{report.medium.pct != null ? ` (${report.medium.pct}%)` : ''}{#if report.medium.parts?.length || report.medium.other}{' · '}{[...(report.medium.parts ?? []).map(partLabel), ...(report.medium.other ? [report.medium.other] : [])].join(', ')}{/if}{#if report.medium.pot}{' · '}pot {report.medium.pot}{/if}</p>
      {#if full && report.medium.why}<p class="small muted">Why this medium: {report.medium.why}</p>{/if}
    {/if}
    {#if causeWords(report)}<p class="small"><b>What they think killed it:</b> {causeWords(report)}</p>{/if}
    {#if words}<p class="rwords" class:full>{words.text}</p>{/if}
    {#if why}<p class="faint small rwhy">{why}</p>{/if}
    {#if helpful != null || (!full && link)}<p class="small rmore">{#if helpful != null}<Helpful {rid} count={helpful} growerId={grower.id} />{/if}{#if !full && link}<a href="/growers/report/{rid}">Read the whole report ›</a>{/if}</p>{/if}
  </div>
</article>

<style>
  .rcard { border: 1px solid var(--rule); border-left: 4px solid var(--accent); border-radius: var(--r-sm); padding: 14px 16px; margin: 0 0 14px; display: grid; gap: 14px; background: var(--card); }
  .rcard.loss { border-left-color: var(--bad); }
  .rcard.withphoto { grid-template-columns: minmax(120px, 180px) 1fr; }
  .rphoto img { width: 100%; height: 100%; max-height: 240px; object-fit: cover; border-radius: var(--r-sm); background: var(--sunk); display: block; }
  .rbody { display: grid; gap: 6px; min-width: 0; }
  .rbody p { margin: 0; }
  .rtop { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; align-items: center; }
  .chips { display: inline-flex; flex-wrap: wrap; gap: 6px; }
  .chip { font-size: var(--fs-xs); border: 1px solid var(--rule); border-radius: 999px; padding: 2px 9px; color: var(--ink2); }
  .chip.lost { border-color: var(--bad); color: var(--bad); }
  .rtitle { margin: 2px 0 0; font-size: var(--fs-md, 1.05rem); font-weight: 600; line-height: 1.3; }
  .rtitle i { font-weight: 500; }
  .rwho a { font-weight: 600; }
  .recog { display: inline-block; margin-left: 6px; font-size: var(--fs-xs); font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; background: var(--ink); color: var(--bg); border-radius: 3px; padding: 1px 5px; }
  .rfacts { color: var(--ink2); }
  .revid { margin: 4px 0; color: var(--ink2); } /* round 161: what stands behind a report from the record */
  .rmed { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; color: var(--ink2); }
  .mbar { display: inline-block; width: 72px; height: 6px; border-radius: 3px; background: color-mix(in srgb, var(--warm) 38%, var(--sunk)); overflow: hidden; }
  .mbar i { display: block; height: 100%; background: var(--ink3); }
  .rmore { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; }
  .rwords { white-space: pre-wrap; overflow-wrap: anywhere; border-left: 3px solid var(--rule); padding-left: 10px; }
  .ownnote { background: var(--warm-soft); color: var(--warm-ink); border-radius: var(--r-sm); padding: 8px 10px; }
  @media (max-width: 600px) { .rcard.withphoto { grid-template-columns: 1fr; } .rphoto img { max-height: 200px; } }
</style>
