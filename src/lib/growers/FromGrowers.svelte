<script lang="ts">
  /**
   * "From growers" on a species page (round 141; GROWERS round 36), after Related and before Names, always on the page.
   * Its three states: nothing yet (one slim card, most pages); one or two live reports (a sentence, the cards, the guide's
   * card and "How this works"); three growers or more (the cards, then the tiles; round 411: the reports first). Drawn by the server with the page, as "Habitat in
   * brief" is; what is the reader's own (their waiting report, the nearest-first order) is added on the device, and the
   * reader's conditions are sent nowhere for it. The figures here are growers'; the rest of the page is the habitat's and
   * nothing here changes it (the proposed seventh rule).
   */
  import { onMount } from 'svelte';
  import ReportCard from './ReportCard.svelte';
  import { counts, SHOW_FROM } from './counts';
  import { nearness } from './near';
  import { growerTurns, orderReports, sortItems, type SortBy } from './sort';
  import { settingWords, ageWords, plainDegrees, guidesCounted, lostAmong, guideRows, quoted, logSaid } from './card';
  import GuideLine from '$lib/published/GuideLine.svelte';
  import type { Report } from './report';
  import { collection } from '$lib/db/open';
  import { lossAnswered } from './loss-answered';
  // Round 218 (room on the species page): the device's own readings, loaded after the page has mounted, as they run only
  // then (the reader's spaces, their own waiting report, a loss already answered): the grower's key and its crypto
  // (./client), the setting along a space's path (./from-record) and the moments (./moments) leave its first download.

  type C = { rid: string; report: unknown; grower: { id: string; name: string; reports: number; recognised: string | null }; photo: string | null; posted: string; updated: string | null; helpful: number };
  let { heading = true, cards, guide, speciesKey, speciesName, slug, temp, tallies = {}, habitat = null, relatives = null, gbifKey = null, holds = $bindable(false) }: {
    /**
     * Round 270: whether the section holds anything for this reader that only the device knows: their waiting report, or a
     * plant of it in their record (growing or lost), for which "Write a report on your plant" is theirs. The species page
     * shows its quiet line only when this is false and the server's part holds nothing either.
     */
    holds?: boolean;
    /** The species' GBIF key, sent with "Add it to my plants first" as the page's own add does (round 184, 68.11). */
    gbifKey?: number | null;
    /** Round 161 (the look hand-off's 55 d): the habitat's own figures, set beside three tiles; null on a page with no climate. */
    habitat?: { rain: string; /** Round 414: weather stations show that rain far too high. */ high?: boolean; fog: boolean; low: string | null; years: number | null; /** Round 311: the page's source line, its sources and the day read (`sourceLineText`). */ read?: string | null } | null;
    /** Round 161 (55 c): live reports on other species of the genus, pointed to, never shown or counted here (rule 7). */
    relatives?: { genus: string; n: number; href: string } | null;
    /** Round 149: each grower's Helpful marks in all, beside their name. */
    tallies?: Record<string, { total: number; readers: number }>;
    cards: C[] | null;
    /** Round 265: none where the species page's fold holds the heading. */
    heading?: boolean;
    guide: { name: string; title: string; by: string; written: string; updated?: string; years: number; setting: string } | null;
    speciesKey: string;
    speciesName: string;
    slug: string;
    temp: (c: number) => string;
  } = $props();

  type Order = 'record' | 'newest' | 'oldest' | 'helpful' | 'losses' | 'nearest';
  // Newest first until the reader's conditions are read on the device (round 462; the reviewer's reply 157), then nearest them (below).
  let order = $state<Order>('newest');
  const SHOWN = 4;
  let all = $state(false);
  const n = (x: number, one: string) => `${x} ${one}${x === 1 ? '' : 's'}`;
  let asking = $state(false);
  let mounted = $state(false);
  /** The reader's own plants of this species, growing, by name: the button opens the one, asks among several, offers two ways for none. */
  const minePlants = $derived(mounted && collection.ready ? collection.accessions.filter((a) => a.status === 'growing' && a.taxonName.toLowerCase() === speciesName.toLowerCase()) : []);
  /**
   * Round 189 (65.16): the reader's plants of it that died or failed, whose loss is not yet written up or put away: "no
   * plant of it in your record" was said of a plant the record holds.
   */
  const goneMine = $derived(mounted && collection.ready ? collection.accessions.filter((a) => (a.status === 'dead' || a.deacc === 'died' || a.deacc === 'failed') && a.taxonName.toLowerCase() === speciesName.toLowerCase() && !lossAnswered(collection.settingRecord(`report-${a.id}`))) : []);
  const goneOn = (a: { id: string; deaccOn?: string | null }) => collection.events(a.id).filter((e) => e.t === 'death').sort((x, y) => (x.d < y.d ? 1 : -1))[0]?.d ?? a.deaccOn ?? null;
  let own = $state<C | null>(null);
  $effect(() => { holds = !!own || minePlants.length > 0 || goneMine.length > 0; });
  let mine = $state<{ setting: string | null; hemisphere: 'north' | 'south' | null; usda?: string | null }>({ setting: null, hemisphere: null });

  const list = $derived(cards ?? []);
  const tally = $derived(counts(list.map((c) => ({ report: c.report as Report, grower: c.grower.id, rid: c.rid }))));
  /** Round 187 (65.9): under each tile, how many of the reports it counts are from records and how many from memory. */
  const basisLine = (x: { basis: { record: number; memory: number } }) => [x.basis.record ? `${x.basis.record} from logs` : '', x.basis.memory ? `${x.basis.memory} from memory` : ''].filter(Boolean).join(', ');
  const lostReports = $derived(list.map((c) => c.report as Report).filter((r) => r.kind === 'loss'));
  const losses = $derived(lostReports.length);
  /** Round 458 (the reviewer's reply 153): "6 growers' guides, 1 of a plant that died". */
  const counted = $derived(guidesCounted(list.length, lostAmong(list.map((c) => c.report))));
  const tile = (k: string) => tally.tiles.find((x) => x.name === k)!;
  const ts = $derived(tile('Setting'));
  const tm = $derived(tile('Medium'));
  const tw = $derived(tile('Watered'));
  const tl = $derived(tile('Longest held'));
  const tc = $derived(tile('Coldest nights come through'));
  const NIGHTS = 10;
  const tg = $derived(tile('Germination'));
  const tf = $derived(tile('First flowered'));
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  /** Round 424: the tiles that hold a figure two growers give; with none, the one line of what there is stands alone. */
  const anyTile = $derived(tally.tiles.some((x) => x.drawn));
  const deg = $derived(plainDegrees(temp));
  /** The part most of the reports holding a medium name, with how many name it. */
  const topPart = $derived(tile('Medium').under.find((u) => u.label.endsWith(' named')) ?? null);

  const ordered = $derived.by(() => {
    const near = (c: C) => nearness(c.report as Report, mine).points;
    if (order === 'losses') return sortItems(list.filter((c) => (c.report as Report).kind === 'loss'), 'newest');
    // Round 424: in the two orders the site itself chooses, each grower has one report here before anyone has a second.
    if (order === 'nearest') return growerTurns(sortItems(list, 'record').sort((a, b) => near(b) - near(a))); // a tie as the records-first order has it
    return orderReports(list, order);
  });
  /** Round 424: the whole list opens in the order it was pressed in; losses and nearest are this section's alone, so from records first. */
  const allHref = $derived.by(() => { const by: SortBy = order === 'losses' || order === 'nearest' ? 'record' : order; return `/guides?species=${speciesKey}${by === 'newest' ? '' : `&sort=${by}`}`; });
  const shown = $derived(all ? ordered : ordered.slice(0, SHOWN));
  /** The one drawn open: the first, or, where that plant died, the first after it that did not. */
  const openOne = $derived(order === 'losses' ? shown[0] : (shown.find((c) => (c.report as Report).kind !== 'loss') ?? shown[0]));
  /** A closed line's mix and water, the grower's words in quotation marks. */
  const briefs = (r: Report) => guideRows(r, temp).filter((x) => x.k === 'mix' || x.k === 'water').sort((a) => (a.k === 'mix' ? -1 : 1)).map((x) => ({ label: x.k === 'mix' ? 'Mix' : 'Water', text: x.facts.length ? x.facts.join(', ') : x.text ? quoted(x.text) : logSaid(x) }));
  const yearOf = (c: C) => (c.updated ?? c.posted).slice(0, 4);
  const canNear = $derived(!!(mine.setting || mine.hemisphere || mine.usda));
  // Round 149 (the owner's decision): nearest the reader's conditions is this section's default once they are read on the
  // device. A reader's own choice is kept.
  let picked = false;
  const pickOrder = (o: Order) => { picked = true; order = o; };
  $effect(() => { if (canNear && !picked) order = 'nearest'; });

  onMount(() => {
    mounted = true;
    // The reader's conditions, read here and kept here: the kind of space their own plant of this species is in, else the
    // kind most of their plants are in; their hemisphere from their site or a space's position.
    let settingAlong: typeof import('./from-record').settingAlong | null = null;
    const read = () => {
      if (!collection.ready || !settingAlong) return;
      const along = settingAlong;
      const plants = collection.accessions.filter((a) => a.status === 'growing');
      const ownPlant = plants.find((a) => a.taxonKey != null && a.taxonName.toLowerCase() === speciesName.toLowerCase());
      // Round 173 (64.1): the setting read along the space's path, as a report reads it (`settingAlong`).
      const kindOf = (id: string | null | undefined) => (id ? along([...collection.locationPath(id)].reverse()) : null);
      let setting: string | null = ownPlant ? kindOf(ownPlant.locationId) : null;
      if (!setting) {
        const n = new Map<string, number>();
        for (const a of plants) { const k = kindOf(a.locationId); if (k) n.set(k, (n.get(k) ?? 0) + 1); }
        setting = [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
      }
      const lat = collection.locations.find((l) => l.lat != null)?.lat ?? null;
      mine = { setting, hemisphere: lat == null ? null : lat < 0 ? 'south' : 'north', usda: collection.growerClimate.usda };
    };
    // The reader's own report waiting here, shown to them alone and in no count. Asked once the collection is open (round
    // 172; the review hand-off's 63.5): on a full load it is not yet open when this mounts, the grower's key read as none,
    // and the author's waiting report was shown only when the page was reached by a link inside the app.
    let askedOwn = false;
    const ownReport = async () => {
      if (askedOwn || !collection.ready) return;
      askedOwn = true;
      // Round 173 (64.5): asked only where this device has posted a report on this species; nothing is sent otherwise.
      const posted = collection.settingRecord('reports-posted')?.keys;
      if (!Array.isArray(posted) || !posted.includes(speciesKey)) return;
      const { growerKeys, myReports } = await import('./client');
      if (!(await growerKeys())) return;
      const r = await myReports().catch(() => null);
      const w = r?.body.reports?.find((x) => x.key === speciesKey && (x.state === 'waiting' || x.state === 'held'));
      if (!w?.report) return;
      const name = r?.body.grower?.name ?? collection.grower?.name ?? 'You';
      own = { rid: w.rid, report: w.report, grower: { id: r!.body.grower!.id, name, reports: r!.body.reports!.filter((x) => x.state === 'live').length, recognised: null }, photo: null, posted: w.posted, updated: w.updated, helpful: 0 };
    };
    void import('./from-record').then((m) => { settingAlong = m.settingAlong; read(); });
    read();
    void ownReport();
    const t = setInterval(() => { if (collection.ready) { read(); void ownReport(); clearInterval(t); } }, 300);
    return () => clearInterval(t);
  });
</script>

<section class="growers" aria-labelledby="s-growers">
  {#if heading}<h2 class="sec" id="s-growers">Growers' guides</h2>{/if}
  <div class="gtop">
    <!-- Round 161 (the look hand-off's 55 f): what the site can say truly. It writes none of the growers' words; it cannot know
         how a grower wrote them, and a card's title is put together by rule, so it does not say "nothing here is generated". -->
    <p class="ghead">Written by people who grow this plant.</p>
    {#if mounted}
      {#if minePlants.length === 1}<a class="btn pri" id="write-report" href="/plants/{encodeURIComponent(minePlants[0].id)}/report">Write a guide</a>
      {:else}<button class="btn pri" type="button" id="write-report" aria-expanded={asking} onclick={() => (asking = !asking)}>Write a guide</button>{/if}
    {/if}
  </div>
  {#if asking}
    <div class="gask" id="write-ask">
      {#if minePlants.length > 1}
        <p class="small">Which plant?</p>
        <ul class="small">{#each minePlants as p (p.id)}<li><a href="/plants/{encodeURIComponent(p.id)}/report">{p.acc ?? p.id}</a></li>{/each}</ul>
      {:else if !collection.ready}
        <p class="small" id="write-reading">Reading your record…</p>
      {:else if goneMine.length}
        <ul class="small" id="write-gone">{#each goneMine as p (p.id)}{@const on = goneOn(p)}<li>Your {p.acc ?? p.id} {p.deacc === 'failed' ? 'failed' : 'died'}{on ? ` on ${on}` : ''}. <a href="/plants/{encodeURIComponent(p.id)}/report?kind=loss">Write up what happened?</a></li>{/each}</ul>
        <p class="gways"><a class="btn" id="write-memory" href="/guides/write?species={slug}">Write from memory</a></p>
      {:else}
        <p class="small">You have no plant of it in your record.</p>
        <p class="gways"><a class="btn" href="/plants/new?species={encodeURIComponent(speciesName)}{gbifKey != null ? `&key=${gbifKey}` : ''}&then=report">Add it to my plants first</a> <a class="btn" id="write-memory" href="/guides/write?species={slug}">Write from memory</a></p>
      {/if}
    </div>
  {/if}

  {#if cards === null}
    <p class="gempty" id="growers-unread">The growers' guides could not be loaded just now. The rest of the page is unaffected. They are asked for again on the next visit.</p>
  {:else if !list.length && !guide && !own}
    <div class="gempty" id="growers-none">{#if relatives && relatives.n > 0}<p id="growers-relatives"><b>No guide to this species yet.</b> {relatives.n} guide{relatives.n === 1 ? '' : 's'} to other <i>{relatives.genus}</i>, each on its own species' page. <a href={relatives.href} class="hit">See them ›</a></p>{:else}<p><b>No guides to this species yet.</b> If you grow it, or grew it, a guide takes a few minutes. One to a plant that died is worth as much as any.</p>{/if}<p class="small"><a href="/growers" class="hit">How this works ›</a></p></div>
  {:else}
    {#if tally.growers < SHOW_FROM}
      <p class="gcount small" id="growers-count"><b>{counted}</b>, from {n(tally.growers, 'grower')}. Counts across growers appear here from the third grower.</p>
    {/if}
    {#if list.length === 1}<p class="small" id="growers-one">One grower's account. Another may do otherwise.</p>{/if}
    {#if own}<ReportCard report={own.report as Report} grower={own.grower} posted={own.posted} updated={own.updated} rid={own.rid} {temp} own="A first guide is read by the editor before it appears. Your later ones appear at once." />{/if}
    {#if list.length}
      <div class="glisthead">
        <h3 class="gh3">Guides</h3>
        {#if list.length > 3}
          <div class="seg" role="group" aria-label="Order the guides">
            <button type="button" class:on={order === 'record'} aria-pressed={order === 'record'} onclick={() => pickOrder('record')}>From logs first</button>
            <button type="button" class:on={order === 'newest'} aria-pressed={order === 'newest'} onclick={() => pickOrder('newest')}>Newest</button>
            <button type="button" class:on={order === 'oldest'} aria-pressed={order === 'oldest'} onclick={() => pickOrder('oldest')}>Oldest</button>
            <button type="button" class:on={order === 'helpful'} aria-pressed={order === 'helpful'} onclick={() => pickOrder('helpful')}>Most helpful</button>
            {#if losses}<button type="button" class:on={order === 'losses'} aria-pressed={order === 'losses'} onclick={() => pickOrder('losses')}>Losses · {losses}</button>{/if}
            {#if canNear}<button type="button" id="order-nearest" class:on={order === 'nearest'} aria-pressed={order === 'nearest'} onclick={() => pickOrder('nearest')}>Nearest your conditions</button>{/if}
          </div>
        {/if}
      </div>
      {#each shown as c (c.rid)}
        {@const why = order === 'nearest' ? nearness(c.report as Report, mine).why.join(' · ') || 'nothing in common with your conditions' : null}
        {#snippet card()}<div class="rc"><ReportCard report={c.report as Report} grower={c.grower} photo={c.photo} posted={c.posted} updated={c.updated} rid={c.rid} helpful={c.helpful} {temp} {why} tally={tallies[c.grower.id] ?? null} /></div>{/snippet}
        {#if c === openOne}{@render card()}
        {:else}<details class="gmore"><summary><GuideLine who={c.grower.name} src={yearOf(c)} mark={(c.report as Report).kind === 'loss' ? 'The plant died' : null} brief={briefs(c.report as Report)} /></summary>{@render card()}</details>{/if}
      {/each}
      {#if ordered.length > shown.length}<button type="button" class="btn" id="growers-more" onclick={() => (all = true)}>Show all {ordered.length}</button>{/if}
      {#if list.length > SHOWN || order === 'losses'}<p class="small"><a href={allHref} id="growers-all" class="hit">All {list.length} guides ›</a></p>{/if}
    {/if}

    {#if tally.growers >= SHOW_FROM}
      <div class="tiles" id="growers-tiles" role="group" aria-label="Counts across growers' guides">
        <p class="tileshead small"><span id="growers-tally"><b>{counted}</b>, from {n(tally.growers, 'grower')}</span></p>
        {#if anyTile}<div class="tilegrid">
          <!-- Round 187 (65.9): no tie and no value of one report is a headline; Watered and Medium count living plants, the
               lost apart; the coldest nights are listed, each with its setting and linked to its report (round 411);
               under each tile, how many are from records and how many from memory (rule 7). Round 424: only the tiles two
               growers or more give a figure for (`drawn`); the losses are in the line above whoever they are by. -->
          {#if ts.drawn}<div class="gtile" id="tile-setting"><span class="eyebrow">Setting</span><b>{ts.value ? cap(ts.value as string) : cap(ts.note ?? 'not said')}</b><span class="small faint">{#if ts.value}by {n(ts.leadBy ?? 0, 'grower')}, in {ts.under[0].n} of {tally.reports} guides{#each ts.under.slice(1) as u (u.label)}{' '}· {u.label} {u.n}{/each}{:else}{ts.under.map((u) => `${u.label} ${u.n}`).join(' · ')}{/if}</span><span class="small faint tbasis">{basisLine(ts)}</span></div>{/if}
          {#if tm.drawn}<div class="gtile" id="tile-medium"><span class="eyebrow">Medium, living plants</span><b>{cap((tm.value as string | null) ?? tm.note ?? 'not said')}</b><span class="small faint">{tm.value ? `by ${n(tm.leadBy ?? 0, 'grower')}, in ${tm.under[0].n} of ${tm.holding} that recorded one` : tm.under.filter((u) => !u.label.endsWith(' named')).map((u) => `${u.label} ${u.n}`).join(' · ')}{#if topPart}{tm.under.length > 1 ? ' · ' : ''}{topPart.label.replace(' named', '')} named by {topPart.n}{/if}{#if tm.lostApart}{' '}· {tm.lostApart} lost, counted apart{/if}</span><span class="small faint tbasis">{basisLine(tm)}</span></div>{/if}
          {#if tw.drawn}<div class="gtile" id="tile-watered"><span class="eyebrow">Watered, living plants</span><b>{tw.value}</b><span class="small faint">by {n(tw.growers, 'grower')}{#if tw.lostApart}{' '}· {tw.lostApart} lost, counted apart{/if}</span><span class="small faint tbasis">{basisLine(tw)}</span>{#if habitat}<span class="hab">Habitat: {habitat.rain} of rain a year{habitat.high ? ', reads high' : ''}{habitat.fog ? '; fog and dew are not measured' : ''}</span>{/if}</div>{/if}
          {#if tl.drawn}<div class="gtile" id="tile-held"><span class="eyebrow">Longest held</span><b>{cap(ageWords(tl.value as number))}</b><span class="small faint">the longest of {tl.holding}, by {n(tl.growers, 'grower')}</span><span class="small faint tbasis">{basisLine(tl)}</span></div>{/if}
          {#if tc.drawn}<div class="gtile" id="tile-coldest"><span class="eyebrow">Coldest nights come through</span><ul class="nights">{#each (tc.nights ?? []).slice(0, NIGHTS) as x, i (i)}<li><b>{deg(x.c)}</b> <span class="small faint">{x.detail}{#if x.rid}{' '}· <a href="/guides/{x.rid}">its guide</a>{/if}</span></li>{/each}</ul>{#if (tc.nights?.length ?? 0) > NIGHTS}<span class="small faint">and {(tc.nights?.length ?? 0) - NIGHTS} more, less cold, in the guides</span>{/if}<span class="small faint">by {n(tc.growers, 'grower')}</span><span class="small faint tbasis">{basisLine(tc)}</span>{#if habitat?.low && habitat.years}<span class="hab">Habitat: record low {habitat.low} in {habitat.years} years</span>{/if}</div>{/if}
          {#if tile('Lost').drawn}<div class="gtile" id="tile-lost"><span class="eyebrow">Lost</span><b>{losses} of {tally.reports}</b><span class="small faint">by {n(tile('Lost').growers, 'grower')}{tile('Lost').under.length ? ': ' : ''}{tile('Lost').under.map((u) => `${u.label.toLowerCase()} ${u.n}`).join(' · ')}</span></div>{/if}
          {#if tg.value != null}<div class="gtile" id="tile-germination"><span class="eyebrow">Germination</span><b>{tg.extra?.up} of {tg.extra?.sown} up</b><span class="small faint">across {tg.holding} sowings, by {n(tg.growers, 'grower')}{#if tg.extra?.firstMin != null}{' '}· first up at day {tg.extra.firstMin === tg.extra.firstMax ? tg.extra.firstMin : `${tg.extra.firstMin} to ${tg.extra.firstMax}`}{/if}</span><span class="small faint tbasis">{basisLine(tg)}</span></div>{/if}
          {#if tf.value != null}<div class="gtile" id="tile-flowered"><span class="eyebrow">First flowered, from seed</span><b>At {tf.value}</b><span class="small faint">by {n(tf.growers, 'grower')}</span><span class="small faint tbasis">{basisLine(tf)}</span></div>{/if}
        </div>
        <!-- Two facts side by side, and no line drawn between them (rules 3 and 7). -->
        <p class="small tilesfoot" id="growers-beside">Counts of what growers posted, each shown only where two growers or more recorded it{habitat ? ", set beside the habitat's figures. Neither changes the other." : '.'}{#if habitat?.read}{' '}<span id="growers-read">The habitat's figures: {habitat.read}.</span>{/if}</p>
        {:else}<p class="small tilesfoot" id="growers-no-figure">No figure is given by two growers yet, so none is counted here. What each grower gives is in their guide.</p>{/if}
      </div>
    {/if}

    <div class="gside">
      <div class="gcard" id="growers-guide">
        <span class="pill">Longer guide</span>
        {#if guide}
          <h3 class="gh3"><a href="/guides/{guide.name}">{guide.title}</a></h3>
          <p class="small muted">By {guide.by} · {settingWords(guide.setting)} · {guide.years} year{guide.years === 1 ? '' : 's'} growing it · {guide.updated ?? guide.written}</p>
          <p class="small"><a href="/guides/{guide.name}" class="hit">Read the guide ›</a></p>
        {:else}
          <h3 class="gh3">Longer guides</h3>
          <p class="small"><b>None covers this species.</b> A longer guide is about one species, or a group grown alike, by a named grower, and the editor adds it.</p>
          <p class="small"><a href="/guides" class="hit">All guides ›</a></p>
        {/if}
      </div>
      <div class="gcard" id="growers-how">
        <span class="pill">How this works</span>
        <h3 class="gh3">What appears here, and what does not</h3>
        <p class="small">Guides only. A grower's first guide is read by the editor before it appears. Nobody tests what a guide says. There are no comments: a grower who sees it differently writes their own.</p>
        <p class="small"><a href="/growers" class="hit">The rules in full ›</a></p>
      </div>
    </div>
  {/if}
</section>

<style>
  .growers { margin-top: 8px; }
  /* Round 186 (the review hand-off's 71.14 a): 12 px under the button; the card under it began at its foot. */
  .gtop { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: end; gap: 10px 20px; margin-bottom: 12px; }
  .ghead { max-width: 40rem; color: var(--ink2); margin: 0; }
  .gask { border: 1px solid var(--rule); border-radius: var(--r-sm); padding: 10px 14px; margin: 10px 0; background: var(--card); }
  .gask p { margin: 0 0 6px; }
  .gways { display: flex; flex-wrap: wrap; gap: 8px; }
  .gempty { border-radius: var(--r-card); padding: 14px 16px; background: var(--card-bg); box-shadow: var(--card-sh); }
  .gempty p { margin: 0 0 6px; }
  .gmore { border: 1px solid var(--rule); border-radius: var(--r-card); background: var(--card); margin: 0 0 10px; }
  .gmore > summary { position: relative; display: flex; min-height: 44px; padding: 10px 44px 10px 16px; align-items: center; cursor: pointer; list-style: none; }
  .gmore > summary::-webkit-details-marker { display: none; }
  .gmore > summary::after { content: ''; position: absolute; right: 18px; top: 16px; width: 0.5rem; height: 0.5rem; border-right: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(45deg); opacity: 0.6; }
  .gmore[open] > summary::after { transform: rotate(-135deg); top: 20px; }
  .gmore > .rc { padding: 0 10px; }
  .gcount { margin: 10px 0 12px; }
  .tiles { margin: 10px 0 16px; }
  .tileshead { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px; margin: 0 0 10px; }
  .tilegrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(9.5rem, 100%), 1fr)); gap: 12px 14px; }
  .gtile { display: grid; gap: 3px; align-content: start; padding: 12px 14px; border-radius: var(--r-card); background: var(--card-bg); box-shadow: var(--card-sh); }
  .gtile .hab { margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--rule); font-size: var(--fs-xs); color: var(--ink3); }
  .tilesfoot { margin: 10px 0 0; color: var(--ink3); }
  .gtile b { font-size: var(--fs-lg); }
  .nights { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  .nights b { font-size: inherit; }
  .glisthead { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin: 14px 0 10px; }
  .gh3 { margin: 4px 0; font-size: var(--fs-md, 1.05rem); }
  .gside { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr)); gap: 14px; margin-top: 6px; }
  .gcard { border-radius: var(--r-card); padding: 12px 14px; background: var(--card-bg); box-shadow: var(--card-sh); }
  .gcard p { margin: 4px 0; }
</style>
