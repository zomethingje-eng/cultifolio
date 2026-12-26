/**
 * The six cards' figures as a species' record gives them (round 194; the review hand-off's 72, decision 5): one reading,
 * so the front page's six for its lead species and that species' own page draw the same cards from the same record
 * (`HabitatLine`). Only for a record whose habitat climate is read; null otherwise, and no card is drawn.
 */
import type { Dossier } from '$dossier/schema';
import { fewRecords } from '$core/few-records';

export function sixPropsOf(d: Pick<Dossier, 'climate' | 'upstream'>) {
  const c = d.climate;
  if (c.status !== 'ok') return null;
  return {
    months: c.months,
    p10: c.p10 ?? null,
    p90: c.p90 ?? null,
    elevation: c.src.elevation ?? null,
    elevationRange: c.elevationRange ?? null,
    extremes: c.extremes ?? null,
    /** Round 374: what the other places as typical read. */
    alike: c.extremes?.lows ? (c.alike ?? null) : null,
    landFraction: c.landFraction ?? null,
    spotPlace: c.place ?? null,
    annualRain: c.annualRain ?? null,
    /** Round 414: what weather stations say of that rain (`$climate/rain-gauges`). */
    gauges: c.gauges ?? null,
    records: c.records,
    cells: c.cells,
    few: fewRecords(c as { status: string; records?: number; cells?: number }),
    coarse: c.coarse ?? null,
    src: { ...c.src, climateDay: d.upstream['climate']?.at ?? null, extremesDay: d.upstream['climate.extremes']?.at ?? d.upstream['climate']?.at ?? null }
  };
}
export type SixProps = NonNullable<ReturnType<typeof sixPropsOf>>;
