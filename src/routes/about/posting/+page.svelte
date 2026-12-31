<script lang="ts">
  import SiteHead from '$lib/ui/SiteHead.svelte';
  /**
   * The posting terms (round 143; GROWERS round 41): short, in the site's own voice. What is posted is the grower's own
   * experience, licensed CC BY 4.0; the editor may take it down for the listed reasons; the grower may change or withdraw
   * it; it is one grower's account, and a reader follows it at their own judgment. The owner has it looked at before
   * posting opens.
   */
  import PageHead from '$lib/ui/PageHead.svelte';
  import AboutNav from '../AboutNav.svelte';
  import { NEVER } from '$lib/growers/report';
  import { WITHDRAWN_TEXT_WORDS } from '$lib/growers/limits';
  import { CONTACT, CONTACT_HREF } from '$lib/ui/contact';
  import { DOWN_REASONS as REASONS } from '$lib/growers/down-reasons';
</script>

<SiteHead title="Posting terms" path="/about/posting" description="The terms for posting a guide on Cultifolio: your own experience, licensed CC BY 4.0, what the editor may take down and why, and how you change or withdraw it." />
<PageHead title="Posting terms" kick="About" places={false} sub="What you agree to when you post a grower's guide, in plain words." />

<AboutNav at="posting" />

<ol class="terms">
  <li><b>It is your own experience.</b> A guide is about plants you grow or grew, in your own words, with your tips if you like. It is yours, not advice from the site. Post nothing you did not see yourself.</li>
  <li><b>It is open to reuse with credit.</b> What you post, your words and your photograph, is licensed <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener">CC BY 4.0</a>: anyone may reuse it, crediting you as "© your name, CC BY 4.0". Post only a photograph you took.</li>
  <li><b>Only what you preview is sent,</b> and the guide's draft id, which you do not see: a keyed hash made under your grower's key so a later change replaces the guide, holding nothing of your log, your device or the time. From your plant's log, only what you put in with "Use this" goes. It may be what your log holds (how many dated lines, the months of the first and the last) and three counts: your waterings, repots and photographs of the plant; your waterings counted by month of the year, a batch's germination, the months it flowered, feeds in the last year and one measure then and now; and, only if you tick it, its cultivar or collector's field number. From your log, how long you have held a plant is said only where its log holds lines on two days or more, the day you got it not counted. With less, the guide says "from memory", and the month you got the plant is said as your own log's. From memory, it is said only if you give it. How long it has stood where it grows is said only if you answer that question. Never: {NEVER.join(', ')}. The name you sign with is shown with every guide.</li>
  <li><b>The editor may take a guide down,</b> for one of these reasons alone: {REASONS.join('; ')}. They hold for every box, the tips too. You are shown which. A guide sent back as a slip, or as saying too little, is yours to add to and post again; it then waits to be read. A first guide is read before it appears, and every photograph until the editor trusts the grower's. <span id="one-person">One person reads them, by hand, and there is no set time.</span></li>
  <li><b>You may change or withdraw it</b> from the plant's page, or from My guides (a guide written from memory has no plant), on any device that holds your collection. Its address then says it was withdrawn. <span id="withdrawn-text">{WITHDRAWN_TEXT_WORDS}</span> Withdrawing takes it off this site; copies others made under the licence keep it. If you lose your collection and have no backup, your guides stay and only the editor can take them down.</li>
  <li><b>It is one grower's account.</b> Nobody tests what a guide says. A reader follows it at their own judgment, in their own conditions. The site may change or close, and gives no warranty for what a guide says.</li>
</ol>
<!-- Round 196 (the review hand-off's 72, decision 11): the takedown route the terms promise, the site's one address. -->
<p id="posting-contact">To ask for a guide to be taken down, for one of the reasons above, use "Report a problem with this guide" under it, or mail <a href={CONTACT_HREF}>{CONTACT}</a>.</p>
<p class="small"><a href="/about/how#from-growers" class="hit">How growers' guides work, in full ›</a></p>

<style>
  .terms { display: grid; gap: 10px; padding-left: 1.3em; max-width: 42rem; }
</style>
