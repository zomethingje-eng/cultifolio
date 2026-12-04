<script lang="ts">
  /**
   * "Install" where the browser offers its own prompt (round 177; the review hand-off's 70.7): on My plants' storage line,
   * on /backup, in Settings and in More. Nothing where it offers none, or inside the installed app; `how` then says the
   * two lines of instruction where they are true (a browser menu), never on an iPhone, where the Home Screen app keeps a
   * collection of its own (round 116).
   */
  import { install, promptInstall, standalone } from './install.svelte';
  import { iosInBrowser } from './grow/ios';
  let { label = 'Install the app', cls = 'btn small', how = false, id }: { label?: string; cls?: string; how?: boolean; id?: string } = $props();
  let inApp = $state(true);
  let ios = $state(true);
  $effect(() => { inApp = standalone(); ios = iosInBrowser(); });
</script>

{#if !inApp && install.available}
  <button class={cls} type="button" {id} onclick={() => void promptInstall()}>{label}</button>
{:else if how && !inApp && !ios}
  <span class="small muted" {id}>To install it, use your browser's menu: "Install app" or "Add to home screen", where it has one.</span>
{/if}
