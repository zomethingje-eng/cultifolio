<script lang="ts">
  /**
   * The medium's group of fields (round 138; GROWERS round 32 a), the same on Add a plant, a plant's Edit, a Repot line,
   * a batch and a pot-up: the mineral share in five steps (an exact share optional, which the step then follows), the
   * parts (the six most named, then "More…"), a part not on the list, the pot and one line on why. A step that disagrees
   * with a part is asked, never fixed: the grower chooses which is right.
   */
  import { STEPS, STEP_NOTE, PARTS, FIRST_PARTS, LIMITS, partLabel, stepOf, problem, shareOf, type Medium, type MedStep } from '$core/medium';

  let { value = $bindable(), id, pot = true, potLabel = 'Pot', potHint = 'e.g. 30\u00a0cm deep, clay' }: { value: Medium; id: string; pot?: boolean; potLabel?: string; potHint?: string } = $props();

  let more = $state(value.parts.some((p) => !FIRST_PARTS.includes(p)) || !!value.other);
  let pctText = $state(value.pct != null ? String(value.pct) : '');
  const shown = $derived(more ? PARTS : PARTS.filter((p) => FIRST_PARTS.includes(p.k) || value.parts.includes(p.k)));
  const ask = $derived(problem(value));
  const share = $derived(shareOf(value));
  const step = $derived(value.pct != null ? stepOf(value.pct) : value.step);

  function setStep(k: MedStep) {
    // A step chosen by hand where an exact share disagrees: the share is the grower's figure, so it goes and the step stays.
    if (value.pct != null && stepOf(value.pct) !== k) { value.pct = null; pctText = ''; }
    value.step = k;
  }
  function setPct(t: string) {
    pctText = t;
    const n = t.trim() === '' ? null : Number(t);
    value.pct = n == null || !Number.isFinite(n) ? null : n;
    if (value.pct != null && Number.isInteger(value.pct) && value.pct >= 0 && value.pct <= 100) value.step = stepOf(value.pct);
  }
  function toggle(k: string) {
    value.parts = value.parts.includes(k) ? value.parts.filter((p) => p !== k) : [...value.parts, k];
  }
  // The two answers to a mismatch: the step the parts suggest, or the parts out.
  const fixStep = $derived(ask?.kind === 'mismatch' ? (step === 'all' ? 'most' : 'some') as MedStep : null);
</script>

<div class="medium" id={id}>
  <fieldset class="steps-row">
    <legend class="eyebrow">How much is mineral <span class="faint">(by volume)</span></legend>
    <div class="msteps" role="radiogroup" aria-label="How much of the medium is mineral">
      {#each STEPS as s (s.k)}
        <label class="mstep" class:on={step === s.k} title={STEP_NOTE[s.k]}>
          <input type="radio" name="{id}-step" value={s.k} checked={step === s.k} onchange={() => setStep(s.k)} />
          <span class="mbar" aria-hidden="true"><i style="width: {s.share}%"></i></span>
          <span class="mlabel">{s.label}</span>
        </label>
      {/each}
    </div>
    <div class="mrow">
      <label class="mpct"><span class="faint small">Exact share <span class="faint">(optional)</span></span><span class="pctbox"><input id="{id}-pct" type="number" inputmode="numeric" min="0" max="100" step="1" value={pctText} oninput={(e) => setPct(e.currentTarget.value)} aria-describedby="{id}-share" /><span aria-hidden="true">%</span></span></label>
      <p class="faint small" id="{id}-share">{#if step}{STEP_NOTE[step][0].toUpperCase() + STEP_NOTE[step].slice(1)}{#if value.pct != null && share != null}, {share}% exactly{/if}.{:else}Not recorded until you choose one.{/if}</p>
    </div>
  </fieldset>

  <fieldset class="parts-row">
    <legend class="eyebrow">What is in it</legend>
    <div class="mparts">
      {#each shown as p (p.k)}
        <button type="button" class="mpart" class:on={value.parts.includes(p.k)} class:org={!p.mineral} aria-pressed={value.parts.includes(p.k)} onclick={() => toggle(p.k)}>{p.label}</button>
      {/each}
      {#if !more}<button type="button" class="mpart more" id="{id}-more" onclick={() => (more = true)}>More…</button>{/if}
    </div>
    {#if more}<label class="field mother"><span class="faint small">Another part <span class="faint">(not on the list)</span></span><input id="{id}-other" type="text" maxlength={LIMITS.other} bind:value={value.other} placeholder="e.g. crushed brick" /></label>{/if}
  </fieldset>

  {#if ask}
    <div class="mask" role="alert" id="{id}-ask">
      <p class="small">{ask.text}</p>
      {#if ask.kind === 'mismatch' && fixStep}
        <div class="maskbtns">
          <button type="button" class="btn sm" onclick={() => setStep(fixStep)}>{STEPS.find((s) => s.k === fixStep)!.label}</button>
          <button type="button" class="btn sm" onclick={() => (value.parts = value.parts.filter((p) => !ask.parts?.includes(p)))}>Take out {ask.parts?.map(partLabel).join(', ')}</button>
        </div>
      {/if}
    </div>
  {/if}

  <div class="two">
    {#if pot}<label class="field"><span>{potLabel} <span class="faint">(optional)</span></span><input id="{id}-pot" type="text" maxlength={LIMITS.pot} bind:value={value.pot} placeholder={potHint} /></label>{/if}
    <label class="field"><span>Why this medium <span class="faint">(optional)</span></span><input id="{id}-why" type="text" maxlength={LIMITS.why} bind:value={value.why} placeholder="one line" /></label>
  </div>
</div>

<style>
  .medium { display: grid; gap: 12px; }
  fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
  legend { margin-bottom: 6px; }
  .msteps { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
  .mstep { position: relative; display: grid; gap: 6px; align-content: start; padding: 9px 8px 8px; border: 1px solid var(--rule); border-radius: var(--r-sm); cursor: pointer; min-height: var(--tap); font-size: var(--fs-sm); line-height: 1.2; }
  .mstep:hover { border-color: var(--ink3); }
  .mstep.on { border-color: var(--accent); background: var(--accent-soft); font-weight: 600; }
  .mstep input { position: absolute; opacity: 0; inset: 0; margin: 0; cursor: pointer; }
  .mstep:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .mbar { display: block; height: 5px; border-radius: 3px; background: color-mix(in srgb, var(--warm) 38%, var(--sunk)); overflow: hidden; }
  .mbar i { display: block; height: 100%; background: var(--ink3); }
  .mstep.on .mbar i { background: var(--accent); }
  .mrow { display: flex; flex-wrap: wrap; align-items: end; gap: 6px 14px; margin-top: 8px; }
  .mpct { display: grid; gap: 3px; }
  .pctbox { display: inline-flex; align-items: center; gap: 6px; }
  .pctbox input { width: 5.5em; }
  .mrow p { margin: 0 0 8px; }
  .mparts { display: flex; flex-wrap: wrap; gap: 6px; }
  .mpart { min-height: 36px; padding: 0 13px; border: 1px solid var(--rule); border-radius: 999px; background: var(--card); color: var(--ink2); font: inherit; font-size: var(--fs-sm); cursor: pointer; }
  .mpart:hover { border-color: var(--ink3); }
  .mpart.on { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); font-weight: 600; }
  .mpart.on.org { border-color: var(--warm); background: var(--warm-soft); color: var(--warm-ink); }
  .mpart.more { border-style: dashed; color: var(--ink3); }
  .mother { margin-top: 8px; }
  .mask { border-left: 3px solid var(--warm); background: var(--warm-soft); padding: 8px 12px; border-radius: 0 var(--r-sm) var(--r-sm) 0; }
  .mask p { margin: 0; color: var(--warm-ink); }
  .maskbtns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  @media (max-width: 520px) {
    .msteps { grid-template-columns: repeat(5, minmax(56px, 1fr)); overflow-x: auto; }
    .mlabel { font-size: var(--fs-xs); }
  }
</style>
