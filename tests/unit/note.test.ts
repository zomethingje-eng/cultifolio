import { describe, it, expect } from 'vitest';
import { generatedNote, careLine, span3 } from '$core/note';
import { cultivationSheet } from '$core/sheet';

const mk = (tmax: number[], tmin: number[], pr: number[], dli?: number[]) => tmax.map((t, i) => ({ tmax: t, tmin: tmin[i], tmean: (t + tmin[i]) / 2, precipMm: pr[i], dli: dli?.[i], rh: 55 }));
const namaqua = mk([26, 26, 25, 23, 20, 18, 17, 18, 20, 22, 24, 26], [14, 14, 13, 11, 9, 7, 6, 7, 8, 10, 12, 13], [3, 4, 8, 15, 28, 40, 38, 30, 14, 7, 4, 3], [55, 50, 42, 32, 24, 20, 22, 28, 36, 45, 52, 58]);
const equatorial = mk([28, 28, 28, 27, 27, 26, 26, 27, 27, 27, 27, 28], [18, 18, 18, 18, 17, 17, 16, 16, 17, 17, 18, 18], [20, 30, 120, 160, 90, 20, 10, 15, 60, 140, 110, 30]);
const ex = { minAbs: 1.2, minP01: 4.1, maxP99: 38, frostDaysPerYear: 0, years: 44 };

describe('the generated note', () => {
  it('condenses the sheet into one paragraph, shifted to the reader, every sentence traceable', () => {
    // The reader's latitude given since round 380 (the reviewer's reply 91): with none the north was assumed; r380a holds what is said now.
    const n = generatedNote({ scientific: 'Tylecodon pearsonii', family: 'Crassulaceae', months: namaqua, lat: -30, extremes: ex, kew: { lifeform: 'succulent shrub', climate: 'desert or dry shrubland' } }, { readerLat: 51 })!;
    expect(n.text).toContain('Grouped as a cactus or succulent, listed under the genus Tylecodon in the reference\'s list of growers\' groups, and Kew describes it as “succulent shrub”.'); // round sixty-two: what the table lists (A4); round eighty-one: and Kew's lifeform agreeing
    expect(n.text).toContain('Rain rule: wet winters, November to February in the northern hemisphere (May to August at the habitat, southern).'); // round 257 (OUTSIDE 99): no growing season named
    expect(n.text).toMatch(/Habitat rain 194\u00a0mm in the median year/);
    expect(n.text).toContain('Cold floor (1 night in 100) 4.1\u00a0°C, at a typical spot in the range (NASA POWER).'); // round sixty-two: named as the glance card names it
    expect(n.text).toContain('Open sky over the habitat: 20 to 58\u00a0mol/m²/day (CHELSA shortwave).');
    expect(n.from).toEqual(['Its year', 'Rain', 'Light', 'Temperature']);
    expect(n.hab).toBe(true);
    expect(n.text.length).toBeLessThan(700);
    // line by line in a grower's words, one hemisphere per line, the rule apart (round fifty-eight)
    expect(n.items).toEqual([
      { lead: 'A cactus or succulent, by its genus.', rule: "growers' groups" },
      { lead: 'Wet winters: the rain comes November to February (May to August at the habitat), cooler than the year.', closed: 'Wet winters, November to February', rule: 'rain rule, CHELSA' }, // round 257 (OUTSIDE 99); round 265: the closed row's phrase, the reader's months, no figure
      { lead: '194\u00a0mm of rain in the median year, 4 months under 5\u00a0mm.', rule: 'CHELSA' },
      { lead: 'Open-sky light of 20 to 58 DLI across the year.', rule: 'CHELSA shortwave' },
      { lead: 'Cold floor 4.1\u00a0°C: one night in a hundred at a typical spot in the range is colder.', rule: 'NASA POWER, 44 years' }
    ]);
  });
  it('a southern reader gets habitat months unshifted, and the hemisphere is named', () => {
    const n = generatedNote({ scientific: 'Tylecodon pearsonii', family: 'Crassulaceae', months: namaqua, lat: -30 }, { readerLat: -34 })!;
    expect(n.text).toContain('May to August in the southern hemisphere');
  });
  it('with no climate there is no note, whatever the group: the archetype figure is gone (round eighty-one)', () => {
    expect(generatedNote({ scientific: 'Monstera deliciosa', family: 'Araceae', kew: { lifeform: 'climber', climate: 'wet tropical' } })).toBeNull();
    expect(generatedNote({ scientific: 'Stephania erecta', family: 'Menispermaceae' })).toBeNull();
  });
  it("every sentence of the note is a row's own short, so the note cannot contradict its card", () => {
    const input = { scientific: 'Aglaonema commutatum', family: 'Araceae', months: equatorial, lat: 1 };
    const { rows } = cultivationSheet(input);
    const n = generatedNote(input)!;
    for (const k of n.from) expect(n.text).toContain(rows.find((r) => r.k === k)!.short!);
    expect(n.text).toContain('the temperature curve is flat');
  });
  it('with nothing to go on there is no note', () => {
    expect(generatedNote({ scientific: 'Nobodia knowsii', family: 'Asparagaceae' })).toBeNull();
  });
});

describe('the label line', () => {
  it('season in the reader\'s hemisphere, floor and open-sky light in a few words, from the same rules as the sheet', () => {
    // A northern reader is said as one since round 380 (the reviewer's reply 91); until then no latitude was read as the north.
    expect(careLine({ scientific: 'Tylecodon pearsonii', family: 'Crassulaceae', months: namaqua, lat: -30, extremes: ex }, { readerLat: 51 })).toBe('winter rain Nov–Feb · floor 4.1\u00a0°C (1\u00a0in\u00a0100, NASA POWER) · open sky 20–58 DLI (CHELSA)');
    // no extremes on file: the CHELSA mean night is printed, named as the habitat night; with the extremes source refused it is not,
    // since it is a warmer and different quantity and the label cannot say so (round seventeen, 7)
    // No extremes at all: the mean night is not the night either, on a label that stays in the pot for years (round thirty-eight, R1-2).
    expect(careLine({ scientific: 'Tylecodon pearsonii', family: 'Crassulaceae', months: namaqua, lat: -30, extremes: null, extremesStatus: 'none' }, { readerLat: 51 })).toBe('winter rain Nov–Feb · open sky 20–58 DLI (CHELSA)');
    expect(careLine({ scientific: 'Tylecodon pearsonii', family: 'Crassulaceae', months: namaqua, lat: -30 }, { readerLat: 51 })).toBe('winter rain Nov–Feb · open sky 20–58 DLI (CHELSA)');
    expect(careLine({ scientific: 'Tylecodon pearsonii', family: 'Crassulaceae', months: namaqua, lat: -30, extremes: null, extremesStatus: 'refused' }, { readerLat: 51 })).toBe('winter rain Nov–Feb · open sky 20–58 DLI (CHELSA)');
    // Extremes read at a sea cell and set aside: the mean night is not printed as the habitat night either (round thirty-seven, R1-2).
    expect(careLine({ scientific: 'Tylecodon pearsonii', family: 'Crassulaceae', months: namaqua, lat: -30, extremes: null, extremesStatus: 'sea' }, { readerLat: 51 })).toBe('winter rain Nov–Feb · open sky 20–58 DLI (CHELSA)');
    expect(careLine({ scientific: 'Tylecodon pearsonii', family: 'Crassulaceae', months: namaqua, lat: -30, extremes: ex }, { readerLat: -34 })).toBe('winter rain May–Aug · floor 4.1\u00a0°C (1\u00a0in\u00a0100, NASA POWER) · open sky 20–58 DLI (CHELSA)');
    expect(careLine({ scientific: 'Aglaonema commutatum', family: 'Araceae', months: equatorial, lat: 1 })).toBe('rain Mar–May, Oct–Nov (hab.), flat T'); // marked since round 380: no reader's side is assumed; no extremes: no night on the label (round thirty-eight, R1-2)
    expect(careLine({ scientific: 'Monstera deliciosa', family: 'Araceae', kew: { lifeform: 'climber', climate: 'wet tropical' } })).toBe(''); // no group minimum since round eighty-one (the owner's decision)
    // The table's convention never stands beside or over a habitat night: no floor is raised (round sixty; self-review 3).
    expect(careLine({ scientific: 'Monstera deliciosa', family: 'Araceae', months: namaqua, lat: -30, extremes: ex }, { readerLat: 51 })).toBe('winter rain Nov–Feb · floor 4.1\u00a0°C (1\u00a0in\u00a0100, NASA POWER) · open sky 20–58 DLI (CHELSA)');
    expect(careLine({ scientific: 'Nobodia knowsii', family: 'Asparagaceae' })).toBe('');
  });
  it('month spans wrap the year and list a bimodal season as two runs', () => {
    expect(span3([11, 12, 1, 2])).toBe('Nov–Feb');
    expect(span3([5, 6, 7, 8])).toBe('May–Aug');
    expect(span3([6])).toBe('Jun');
    expect(span3([3, 4, 9, 10])).toBe('Mar–Apr, Sep–Oct');
  });
});
