<script lang="ts">
  /** "Published guides" (round 462): the section's HTML as the server drew it (html.ts, every word escaped there), and its look. */
  import './published.css';
  let { html }: { html: string } = $props();
</script>

{@html html}
