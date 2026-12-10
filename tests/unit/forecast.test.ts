import { describe, it, expect } from 'vitest';
import { reduceMet, reduceNws, frostRisk, metUrl, isUS } from '$lib/weather/forecast';

function metFixture(startIso: string, hours: number, tempAt: (h: number) => number) {
  const timeseries = [];
  const t0 = new Date(startIso).getTime();
  for (let h = 0; h < hours; h++) {
    const step = h < 48 ? 1 : 6;
    if (h >= 48 && (h - 48) % 6) continue;
    const time = new Date(t0 + h * 3600_000).toISOString();
    const T = tempAt(h);
    timeseries.push({
      time,
      data: {
        instant: { details: { air_temperature: T } },
        ...(step === 1 ? { next_1_hours: { details: { precipitation_amount: h % 10 === 0 ? 0.5 : 0 } } } : {}),
        next_6_hours: { details: { air_temperature_max: T + 1.5, air_temperature_min: T - 1.5, precipitation_amount: 0 } }
      }
    });
  }
  return { properties: { timeseries } };
}

describe('MET reducer', () => {
  it('folds the series into local days and finds the first frost night', () => {
    // Pittsburgh (lon -80 → UTC-5ish); cold snap on night 3
    const f = reduceMet(metFixture('2026-10-10T12:00:00Z', 216, (h) => (h >= 60 && h < 72 ? -1.2 : 8 + 6 * Math.sin(((h - 6) / 24) * 2 * Math.PI))), -80, '2026-10-10T12:00:00Z');
    expect(f.days.length).toBeGreaterThanOrEqual(8);
    expect(f.days[0].date).toBe('2026-10-10');
    expect(f.firstFrost).toBe('2026-10-12');
    expect(f.firstCold).toBe('2026-10-10'); // the sine's nightly low of 0.5 °C already counts as cold
    const frostDay = f.days.find((d) => d.date === f.firstFrost)!;
    expect(frostDay.tmin).toBeCloseTo(-2.7, 1); // -1.2 instant, -1.5 from the 6-hour min
    expect(f.days[0].precipMm).toBeGreaterThan(0);
  });
  it('builds a MET URL with 4 decimals and altitude', () => {
    expect(metUrl(40.3846, -80.0512, 350.6)).toBe('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=40.3846&lon=-80.0512&altitude=351');
  });
});

describe('NWS reducer and risk', () => {
  it('keeps only frost and cold products', () => {
    const alerts = reduceNws({ features: [{ properties: { event: 'Frost Advisory', headline: 'Frost Advisory issued', ends: '2026-10-12T14:00:00-04:00' } }, { properties: { event: 'Wind Advisory' } }] });
    expect(alerts).toHaveLength(1);
    expect(alerts[0].event).toBe('Frost Advisory');
  });
  it('ranks warnings above forecast frost above cold above clear', () => {
    const mild = reduceMet(metFixture('2026-06-01T00:00:00Z', 200, () => 18), -80);
    expect(frostRisk(mild, []).level).toBe('none');
    const cold = reduceMet(metFixture('2026-06-01T00:00:00Z', 200, (h) => (h === 30 ? 2.5 : 15)), -80);
    expect(frostRisk(cold, []).level).toBe('cold');
    const frost = reduceMet(metFixture('2026-06-01T00:00:00Z', 200, (h) => (h === 30 ? -0.5 : 15)), -80);
    expect(frostRisk(frost, []).level).toBe('frost');
    expect(frostRisk(mild, [{ event: 'Freeze Warning', ends: '2026-06-02T12:00:00Z' }]).level).toBe('warning');
  });
  it('knows roughly where the NWS applies', () => {
    expect(isUS(40.38, -80.05)).toBe(true);
    expect(isUS(-24.9, -70.4)).toBe(false);
  });
});

describe('precipitation accounting', () => {
  const step = (isoTime: string, p6: number, p1?: number) => ({ time: isoTime, data: { instant: { details: { air_temperature: 10 } }, ...(p1 != null ? { next_1_hours: { details: { precipitation_amount: p1 } } } : {}), next_6_hours: { details: { air_temperature_max: 11, air_temperature_min: 9, precipitation_amount: p6 } } } });
  it('counts each six-hourly interval once: four intervals of 6\u00a0mm are 24\u00a0mm, not 4', () => {
    const ts = [0, 6, 12, 18].map((h) => step(`2026-03-10T${String(h).padStart(2, '0')}:00:00Z`, 6));
    const f = reduceMet({ properties: { timeseries: ts } } as never, 0);
    expect(f.days.find((d) => d.date === '2026-03-10')!.precipMm).toBe(24);
  });
  it('uses the hourly amount while the series is hourly, and does not double count the overlapping six-hour window', () => {
    const ts = [...Array(6).keys()].map((h) => step(`2026-03-10T0${h}:00:00Z`, 6, 1));
    const f = reduceMet({ properties: { timeseries: ts } } as never, 0);
    expect(f.days.find((d) => d.date === '2026-03-10')!.precipMm).toBe(6);
  });
  it('splits an interval that crosses local midnight between the two dates', () => {
    // one six-hour interval 21:00–03:00 UTC at longitude 0 with 6 mm: 3 mm to each day
    const ts = [step('2026-03-10T21:00:00Z', 6), step('2026-03-11T03:00:00Z', 0)];
    const f = reduceMet({ properties: { timeseries: ts } } as never, 0);
    expect(f.days.find((d) => d.date === '2026-03-10')!.precipMm).toBe(3);
    expect(f.days.find((d) => d.date === '2026-03-11')!.precipMm).toBe(3);
  });
});

describe('what "no frost" is a statement about', () => {
  const step = (isoTime: string, T: number, six?: { min: number; max: number }) => ({ time: isoTime, data: { instant: { details: { air_temperature: T } }, ...(six ? { next_6_hours: { details: { air_temperature_max: six.max, air_temperature_min: six.min, precipitation_amount: 0 } } } : { next_1_hours: { details: { precipitation_amount: 0 } } }) } });
  it('names the hours covered and when the coldest reading falls, in local time', () => {
    // 36 hours of hourly steps at longitude 0, coldest at 05:00 on the second day (a Thursday).
    const ts = [...Array(36).keys()].map((h) => step(new Date(Date.UTC(2026, 9, 14, h)).toISOString(), h === 29 ? 4 : 10));
    const f = reduceMet({ properties: { timeseries: ts } } as never, 0);
    expect(f.hoursCovered).toBe(36);
    const r = frostRisk(f, []);
    expect(r.level).toBe('none');
    expect(r.text).toBe('No frost in the next 36 hours of forecast; coldest 4.0\u00a0°C around 05:00 Thursday solar time (MET Norway).');
  });
  it('a six-hour minimum across local midnight belongs to the later night and is reported with its interval', () => {
    // At longitude 0: an interval 21:00 Wed – 03:00 Thu whose minimum is -1 °C; the instant readings are mild.
    const ts = [step('2026-10-14T15:00:00Z', 8, { min: 6, max: 10 }), step('2026-10-14T21:00:00Z', 5, { min: -1, max: 6 }), step('2026-10-15T03:00:00Z', 2, { min: 1, max: 5 }), step('2026-10-15T09:00:00Z', 6, { min: 4, max: 9 })];
    const f = reduceMet({ properties: { timeseries: ts } } as never, 0);
    expect(f.firstFrost).toBe('2026-10-15');
    expect(f.days.find((d) => d.date === '2026-10-14')!.tmin).toBe(5);
    expect(frostRisk(f, []).text).toBe('Frost forecast: −1.0\u00a0°C between 21:00 Wednesday and 03:00 Thursday solar time (2026-10-15, MET Norway).');
    expect(f.hoursCovered).toBe(24);
  });
});

describe('the frost line in clock time on the device (improvements, 6)', () => {
  const step = (isoTime: string, T: number, six?: { min: number; max: number }) => ({ time: isoTime, data: { instant: { details: { air_temperature: T } }, ...(six ? { next_6_hours: { details: { air_temperature_max: six.max, air_temperature_min: six.min, precipitation_amount: 0 } } } : { next_1_hours: { details: { precipitation_amount: 0 } } }) } });
  it('a browser in a zone within two hours of the site says the clock, weekday included; one far away keeps the solar wording; the cache is untouched', async () => {
    const { clockTime } = await import('$lib/weather/client');
    // Mendoza, 68.8° W: solar offset -5, the clock is UTC-3 (America/Argentina/Mendoza). Coldest at 08:00 UTC = 03:00 solar = 05:00 clock, a Thursday.
    const ts = [...Array(36).keys()].map((h) => step(new Date(Date.UTC(2026, 9, 14, h)).toISOString(), h === 32 ? 4 : 10));
    const f = reduceMet({ properties: { timeseries: ts } } as never, -68.8);
    expect(f.offsetH).toBe(-5);
    const body = { forecast: f, risk: frostRisk(f, []) };
    expect(body.risk.text).toContain('around 03:00 Thursday solar time');
    const local = clockTime(body, 'America/Argentina/Mendoza');
    expect(local.risk.text).toBe('No frost in the next 36 hours of forecast; coldest 4.0\u00a0°C around 05:00 Thursday, your time (MET Norway).');
    expect(body.risk.text).toContain('solar time'); // the server's answer, as cached, is not rewritten in place
    expect(clockTime(body, 'Europe/London').risk.text).toBe(body.risk.text); // five hours off: the reader is not there
    // a six-hour minimum keeps its span, and a span across the reader's midnight names both days
    const ts2 = [step('2026-10-14T15:00:00Z', 8, { min: 6, max: 10 }), step('2026-10-15T00:00:00Z', 5, { min: -1, max: 6 }), step('2026-10-15T06:00:00Z', 2, { min: 1, max: 5 }), step('2026-10-15T12:00:00Z', 6, { min: 4, max: 9 })];
    const f2 = reduceMet({ properties: { timeseries: ts2 } } as never, -68.8);
    const b2 = { forecast: f2, risk: frostRisk(f2, []) };
    expect(b2.risk.text).toContain('between 19:00 Wednesday and 01:00 Thursday solar time');
    expect(clockTime(b2, 'America/Argentina/Mendoza').risk.text).toContain('between 21:00 Wednesday and 03:00 Thursday, your time (2026-10-14 in the table,');
    // the bracketed date stays the frost table's solar day, marked as the night it is: solar 23:00 Wednesday the 14th at Mendoza is 01:00 Thursday on the clock, and the line points at the table's row for the 14th (round twenty, 7; round twenty-one, 11)
    const ts3 = [...Array(36).keys()].map((h) => step(new Date(Date.UTC(2026, 9, 14, h)).toISOString(), h === 28 ? -1 : 10)); // 04:00 UTC on the 15th = 23:00 solar on the 14th
    const f3 = reduceMet({ properties: { timeseries: ts3 } } as never, -68.8);
    const b3 = { forecast: f3, risk: frostRisk(f3, []) };
    expect(b3.risk.text).toContain('around 23:00 Wednesday solar time (2026-10-14,');
    expect(clockTime(b3, 'America/Argentina/Mendoza').risk.text).toContain('around 01:00 Thursday, your time (2026-10-14 in the table,');
    // Apia: solar -11 by longitude, the clock +13; the same hour on the clock a day apart, so the line is said in clock time,
    // with the reader's weekday and the table's solar date, which differ there (round twenty-two, 13; round twenty-three, 13)
    const ts4 = [...Array(36).keys()].map((h) => step(new Date(Date.UTC(2026, 9, 14, h)).toISOString(), h === 16 ? -1 : 10)); // 16:00 UTC = 05:00 solar Wednesday the 14th = 05:00 Thursday the 15th on an Apia clock
    const f4 = reduceMet({ properties: { timeseries: ts4 } } as never, -171.8);
    expect(f4.offsetH).toBe(-11);
    const apia = clockTime({ forecast: f4, risk: frostRisk(f4, []) }, 'Pacific/Apia').risk.text;
    expect(apia).toContain('around 05:00 Thursday, your time (2026-10-14 in the table,');
    expect(frostRisk(f4, []).text).toContain('around 05:00 Wednesday solar time (2026-10-14,');
    // a body without a solar phrase (a warning in force, a refusal) passes through
    const w = { forecast: f, risk: { level: 'warning', text: 'Freeze Warning in force (NOAA/NWS).' } };
    expect(clockTime(w, 'America/Argentina/Mendoza')).toBe(w);
  });
});
