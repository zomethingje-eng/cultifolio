<script lang="ts">
  // Round 268's shared pieces on one page, for tests/unit/r268a-kit.test.ts (never served).
  import Sheet from '../../../src/lib/ui/kit/Sheet.svelte';
  import Chip from '../../../src/lib/ui/kit/Chip.svelte';
  import FigureTile from '../../../src/lib/ui/kit/FigureTile.svelte';
  import CompareCard from '../../../src/lib/ui/kit/CompareCard.svelte';
  import OpenRow from '../../../src/lib/ui/kit/OpenRow.svelte';
  let open = $state(false);
  let picked = $state(false);
  let closes = $state(0);
</script>

<button type="button" id="opener" onclick={() => (open = true)}>Set your location</button>
<p id="closes">{closes}</p>
<Sheet bind:open id="loc" title="Where you grow" onclose={() => closes++}>
  <label>Town <input id="town" /></label>
  {#snippet foot()}Kept on this device.{/snippet}
</Sheet>
<Chip selected={picked} onclick={() => (picked = !picked)}>Outdoors</Chip>
<Chip href="/browse?f=cold" selected filter>Frost</Chip>
<FigureTile measure="cold" name="Coldest nights" figure="4 °C" line="July, the habitat's median" />
<CompareCard heading="Your windowsill" figures={[{ label: 'Yours', value: '12 °C' }, { label: 'Coldest', value: '4 °C' }, { label: 'Warmest', value: '19 °C' }]}><p>Your nights are warmer than its coldest.</p></CompareCard>
<OpenRow id="row" heading="Where it grows wild" fact="Northern Chile, coastal fog desert"><p id="inside">The range.</p></OpenRow>
