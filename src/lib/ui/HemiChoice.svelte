<script lang="ts">
  /**
   * "I grow in the north / in the south", said in a sentence where the months follow the reader's hemisphere and no
   * location is set (round 225; the review hand-off's 84.13): a grower in Cape Town or Sydney was drawn northern months
   * until they gave a location, and only the hemisphere is needed. Sets the same cookie a location sets, kept on this
   * device; a location set in Settings overrides it. The choice is also in Settings, under Your location.
   */
  import { site } from '$lib/ui/site.svelte';
</script>

<span class="hemichoice" id="hemi-choice">{site.hemi === 's' ? 'Southern hemisphere, as you said:' : site.hemi === 'n' ? 'Northern hemisphere, as you said:' : 'Northern hemisphere unless you say:'}
  <button class="linkish" type="button" aria-pressed={site.hemi === 'n'} onclick={() => site.setHemi('n')}>I grow in the north</button>{' '}or
  <button class="linkish" type="button" aria-pressed={site.hemi === 's'} onclick={() => site.setHemi('s')}>in the south</button>, or
  <a href="/settings#site">set your location</a>.</span>

<style>
  .hemichoice button[aria-pressed='true'] { font-weight: 600; text-decoration: none; }
</style>
