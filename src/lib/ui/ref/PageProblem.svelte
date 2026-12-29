<script lang="ts">
  /**
   * "Report a problem with this page" (round 145; GROWERS 44 b), beside "Cite this page": which part, what is wrong (500
   * characters) and where the reader read otherwise (shown to the editor as text, never as a link). No key and no name;
   * counted per address a day, as a flag is. It goes to the editor's desk and is a lead, never data: nothing a reader sends
   * changes a figure until the editor has checked it against the source, and a correction is listed on /about/corrections.
   * Shown only while the editor's desk is open, so nothing is sent that nobody reads. With "A photograph", which one,
   * from the page's own list, so the problem reaches the desk with its source and id as the hand list keys it (round
   * 185; track B's request from round 176): "Not one in particular" sends none.
   */
  import { onMount, tick, untrack } from 'svelte';
  import { imgUrl } from '$core/img';
  import { PHOTO_SOURCE_WORDS, type ProblemPhoto } from '$lib/growers/problem-photo';

  type PagePhoto = ProblemPhoto & { credit: string; thumb: string; /** Round 442: its number in the sheet it was told of from. */ n: number };
  let { slug, name, photos = [], tell = null }: { slug: string; name: string; photos?: PagePhoto[]; /** Round 440: a photograph the reader says is the wrong plant (PhotoSheet's link): the form opens with it picked. */ tell?: { src: string; id: string } | null } = $props();
  let pick = $state('');
  const PARTS = [['name', 'The name'], ['climate', 'The climate'], ['map', 'The map'], ['photograph', 'A photograph'], ['literature', 'The literature'], ['other', 'Something else']] as const;
  let open = $state(false);
  let shown = $state(false);
  let part = $state<string | null>(null);
  let what = $state('');
  let where = $state('');
  let busy = $state(false);
  let msg = $state('');
  let sent = $state(false);
  const picked = $derived(part === 'photograph' && pick !== '' ? photos[Number(pick)] ?? null : null);
  // Loaded on demand (round 218): $lib/growers/client and the grower's crypto leave the species page's first download.
  onMount(() => { void import('$lib/growers/client').then(({ postingOpen }) => postingOpen()).then((o) => { open = o.open; }); });

  /** Round 442: once in a test's run (r440a 1, a phone) the form was drawn and stood off the screen after the sheet had closed; its closing
   *  steps the history back, which is thought to have put the page where it was. Looked at twice after, and brought back only where the title is off the screen. */
  const land = () => {
    const b = document.getElementById('problem-h')?.getBoundingClientRect();
    if (b && (b.top < 0 || b.bottom > innerHeight)) document.getElementById('page-problem')?.scrollIntoView();
  };
  $effect(() => {
    const t = tell;
    if (!t) return;
    const again = [250, 800].map((ms) => setTimeout(land, ms));
    untrack(() => {
      const i = photos.findIndex((p) => p.src === t.src && p.id === t.id);
      shown = true; sent = false; msg = ''; part = 'photograph'; pick = i < 0 ? '' : String(i);
    });
    return () => again.forEach(clearTimeout);
  });

  async function show() {
    shown = true; sent = false; msg = '';
    await tick();
    document.getElementById('problem-part-name')?.focus();
  }
  async function send(e: SubmitEvent) {
    e.preventDefault();
    if (!part) { msg = 'Choose the part of the page.'; return; }
    if (!what.trim()) { msg = 'Say what is wrong.'; return; }
    busy = true; msg = '';
    try {
      const r = await fetch('/api/problem', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slug, part, what: what.trim(), where: where.trim(), ...(picked ? { photo: { src: picked.src, id: picked.id } } : {}) }) });
      const b = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!r.ok || !b.ok) { msg = `Not sent: ${b.error ?? `the server answered ${r.status}`}.`; return; }
      sent = true; shown = false; part = null; what = ''; where = ''; pick = '';
    } catch {
      msg = 'Not sent: no connection. What you wrote is still here.';
    } finally {
      busy = false;
    }
  }
</script>

{#if open}
  <div class="pageproblem" id="page-problem">
    {#if sent}
      <p class="small" id="problem-sent" role="status">Sent to the editor, who checks it against the source. Nothing on this page changes until then. What was wrong and what was done are listed on <a href="/about/corrections">Corrections</a>.</p>
    {:else if !shown}
      <p class="small"><button type="button" class="linkish" id="problem-open" onclick={show}>Report a problem with this page</button></p>
    {:else}
      <form class="pform" onsubmit={send} aria-labelledby="problem-h">
        <h3 id="problem-h">Report a problem with the page on <i>{name}</i></h3>
        <fieldset>
          <legend>Which part</legend>
          <div class="chips">{#each PARTS as [k, label] (k)}<label class="chip" class:on={part === k}><input type="radio" name="problem-part" id="problem-part-{k}" value={k} bind:group={part} />{label}</label>{/each}</div>
        </fieldset>
        {#if part === 'photograph' && photos.length}
          <div class="whichph">
            <label class="field"><span>Which photograph</span>
              <select id="problem-photo" bind:value={pick}>
                <option value="">Not one in particular</option>
                {#each photos as p, i (p.src + p.id)}<option value={String(i)}>{p.n}. {p.credit} ({PHOTO_SOURCE_WORDS[p.src]})</option>{/each}
              </select>
            </label>
            {#if picked}<img class="phthumb" src={imgUrl(picked.thumb)} alt="The photograph chosen, number {picked.n}" width="64" height="64" loading="lazy" />{/if}
          </div>
        {/if}
        <label class="field"><span>What is wrong</span><textarea id="problem-what" rows="4" maxlength="500" bind:value={what} aria-describedby="problem-what-left"></textarea></label>
        <p class="faint small left" id="problem-what-left">{500 - what.length} characters left</p>
        <label class="field"><span>Where you read otherwise</span><input id="problem-where" maxlength="200" bind:value={where} aria-describedby="problem-where-hint" /></label>
        <p class="faint small hint" id="problem-where-hint">Optional: a book, a flora or an address. The editor sees it as text, never as a link.</p>
        <p class="faint small">No name and no key. It goes to the editor, who checks it against the source. Nothing you send changes a figure by itself.</p>
        {#if msg}<p class="bad small" role="alert">{msg}</p>{/if}
        <div class="pbtns"><button class="btn" type="button" onclick={() => { shown = false; msg = ''; }}>Cancel</button><button class="btn pri" type="submit" id="problem-send" disabled={busy}>Send to the editor</button></div>
      </form>
    {/if}
  </div>
{/if}

<style>
  .pageproblem { margin: 6px 0 0; scroll-margin-top: 64px; } /* round 442: clear of the row of sections, which hid the form's title */
  .pform { display: grid; gap: 10px; border: 1px solid var(--rule); border-radius: var(--r-sm); padding: 12px 14px; max-width: 40rem; }
  .pform h3 { margin: 0; font-size: var(--fs-md, 1.1rem); }
  fieldset { border: 0; margin: 0; padding: 0; }
  legend { font-size: var(--fs-sm); font-weight: 600; margin-bottom: 6px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { display: inline-flex; align-items: center; min-height: 36px; padding: 0 12px; border: 1px solid var(--rule); border-radius: 999px; cursor: pointer; font-size: var(--fs-sm); }
  .chip input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .chip.on { border-color: var(--accent); background: var(--accent); color: var(--on-accent); }
  .chip:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .field { display: grid; gap: 4px; }
  .whichph { display: flex; gap: 10px; align-items: end; }
  .whichph .field { flex: 1 1 auto; min-width: 0; }
  .whichph select { font: inherit; min-height: 44px; max-width: 100%; }
  .phthumb { width: 64px; height: 64px; object-fit: cover; border-radius: 4px; flex: none; }
  .left { text-align: right; margin-top: -6px; }
  .hint { margin-top: -6px; }
  textarea, input:not([type='radio']) { font: inherit; }
  .pbtns { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; }
  .pbtns .btn { min-height: 44px; }
  .linkish { min-height: 32px; }
  p { margin: 0; }
</style>
