<script lang="ts">
  import SiteHead from '$lib/ui/SiteHead.svelte';
  /**
   * Questions (round 196; the review hand-off's 72): the questions a grower asks first, each answered in two sentences
   * taken from the about pages' own words, with a link to where the page says it in full. Nothing here is said only here
   * (rule 5): tests/e2e/r196b-about.spec.ts reads each answer's sentences on the page it names.
   */
  import PageHead from '$lib/ui/PageHead.svelte';
  import AboutNav from '../AboutNav.svelte';
  import { setCrumb } from '$lib/ui/crumb.svelte';
  import { QUESTIONS } from './questions';
  $effect(() => {
    setCrumb([{ label: 'About', href: '/about' }, { label: 'Questions' }]);
    return () => setCrumb([]);
  });
</script>

<SiteHead title="Questions" path="/about/questions" description="Is my data private, where the figures come from, whether to trust the zone, why a plant has no climate: the questions growers ask first, each with its answer and where it is said in full." />
<PageHead title="Questions" kick="About" places={false} sub="The questions growers ask first, each answered in two sentences, with where the answer is said in full." />
<AboutNav at="questions" />

<dl class="qs" id="questions">
  {#each QUESTIONS as q (q.id)}
    <dt id={q.id}>{q.q}</dt>
    <dd>{q.a.join(' ')} <a href={q.href}>{q.more}</a></dd>
  {/each}
</dl>

<style>
  .qs { max-width: 42rem; margin: 0; }
  dt { font-weight: 600; margin: 18px 0 4px; }
  dt:first-child { margin-top: 0; }
  dd { margin: 0; line-height: 1.6; }
</style>
