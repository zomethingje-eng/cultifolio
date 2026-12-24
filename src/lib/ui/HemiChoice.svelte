<script lang="ts">
  /**
   * "I grow in the north / in the south", said in a sentence where the months follow the reader's hemisphere and no
   * location is set (round 225; the review hand-off's 84.13): a grower in Cape Town or Sydney was drawn northern months
   * until they gave a location, and only the hemisphere is needed. Sets the same cookie a location sets, kept on this
   * device; a location set in Settings overrides it. The choice is also in Settings, under Your location.
   *
   * Round 380 (the reviewer's reply 91): with nothing said it says that, where it said "Northern hemisphere unless you
   * say"; and it is what "My months" opens. The reviewer's reply 97: one sentence, then three choices; `lead` is left out
   * where the line before it has asked. `onpick` runs after a choice, for whoever opened it to take the focus back.
   */
  import { site, type Hemi } from '$lib/ui/site.svelte';
  let { id = 'hemi-choice', lead = true, onpick }: { id?: string; lead?: boolean; onpick?: (h: Hemi) => void } = $props();
  const say = (h: Hemi) => { site.setHemi(h); onpick?.(h); };
</script>

<span class="hemichoice" {id}>{site.hemi === 's' ? 'Southern hemisphere, as you said.' : site.hemi === 'n' ? 'Northern hemisphere, as you said.' : lead ? 'You have not said which hemisphere you grow in.' : ''}
  <button class="linkish" type="button" aria-label="I grow in the north" aria-pressed={site.hemi === 'n'} onclick={() => say('n')}>North</button> · <button class="linkish" type="button" aria-label="I grow in the south" aria-pressed={site.hemi === 's'} onclick={() => say('s')}>South</button> · <a href="/settings#site">Set my location</a></span>

<style>
  .hemichoice button[aria-pressed='true'] { font-weight: 600; text-decoration: none; }
</style>
