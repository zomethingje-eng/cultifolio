/**
 * r368a (round 368; Design's hand-off of 22 December 2026, stage 5): the name a grower uses for a plant.
 * 1. A picker row leads with the everyday name only where that is what was typed: never for a botanical name begun.
 * 2. The lead name, and when the botanical name is said under it. 3. A label's name stays botanical.
 * On 09db0824: all FAILED (no `known`, no `leadName`).
 */
import { describe, it, expect } from 'vitest';
import { localRow, type Hit } from '$lib/ui/picker-rows';
import { leadName, knownName, botanicalUnder, plantLabel } from '$lib/ui/plant-label';

const POTHOS = { slug: 'epipremnum-aureum', name: 'Epipremnum aureum', family: 'Araceae', common: "Devil's ivy", commons: ['Golden pothos'], gbif: 2868241 } as unknown as Hit;
const ALOE = { slug: 'aloe-vera', name: 'Aloe vera', family: 'Asphodelaceae', common: 'Aloe vera', commons: ['True aloe'], gbif: 1 } as unknown as Hit;

describe('r368a', () => {
  it('1: the row leads with the everyday name typed', () => {
    expect(localRow('pothos', POTHOS, false).known).toBe('Golden pothos');
    expect(localRow('golden pothos', POTHOS, false).known).toBe('Golden pothos');
    expect(localRow("devil's ivy", POTHOS, false).known).toBe("Devil's ivy");
    expect(localRow('Epipremnum aur', POTHOS, false).known).toBeUndefined();
    expect(localRow('aloe', ALOE, false).known).toBeUndefined();
    expect(localRow('pothos', POTHOS, true).known).toBeUndefined();
  });
  it('2: the lead name, with the botanical under it only where it says more', () => {
    const p = { taxonName: 'Epipremnum aureum', knownAs: ' Golden pothos ', cultivar: 'Neon' };
    expect(leadName(p)).toBe('Golden pothos');
    expect(botanicalUnder(p)).toBe(true);
    expect(botanicalUnder({ taxonName: "Mum's lily", knownAs: "mum's lily" })).toBe(false);
    expect(leadName({ taxonName: 'Epipremnum aureum' })).toBe('Epipremnum aureum');
    expect(knownName({ knownAs: '  ' })).toBeNull();
  });
  it('3: the label keeps the botanical name', () => {
    expect(plantLabel({ taxonName: 'Epipremnum aureum', cultivar: 'Neon', knownAs: 'Golden pothos' } as never)).toBe('Epipremnum aureum ‘Neon’');
  });
});
