/**
 * A species' climate card: one 1200×630 picture with the name, the four
 * figures a grower reads first, the climograph, and the sources and the URL
 * baked in, so a card passed around a forum still says where its numbers
 * came from. Pure: builds an SVG string from the same climograph geometry
 * the page draws; the browser rasterises it. Fonts are the viewer's serif and
 * sans, not the site's web fonts, because a data-URL SVG cannot load them and
 * the card must render the same everywhere.
 */
import { climograph, type ClimoInput } from '$climate/climograph';
import { temp, rain, ruleRain, tempUnit, rainUnit, METRIC, type Units, dryLabel } from '$core/units';
import { tiedMonths, monthNames, extremesWhyTag } from '$core/sheet';
import { yearRain } from '$climate/year-rain';
import { lapseCause } from '$core/lapse';
import { lowNoteOf } from '$core/low-note';
import { isHigh, rainTail } from '$core/rain-note';

export interface CardInput {
  units?: Units;
  name: string;
  family?: string;
  origin: string[];
  slug: string;
  climate: ClimoInput & { extremes?: { minAbs: number; minP01: number; maxP99: number; years: number; frostDaysPerYear: number; frostNights?: number } | null };
  cells: number;
  /** Round 395: the records behind the figures, said beside the lows where they are few (`fromRecords`). */
  records?: number;
  /** Round 436: some of them may be of planted ones: spots, not wild spots. */
  planted?: boolean;
  /** Round 398: the weather cell's share of land; part sea, the lows are said to read warm. */
  landFraction?: number | null;
  /** Round 108 (`$core/coarse`): the cells are areas around records placed only to within 30 km. */
  areas?: boolean;
  /** The habitat's hemisphere, so the chart can say whose months it draws (round sixty; visitor 3). */
  south?: boolean;
  /** Why there is no floor, said as the glance row says it (round sixty-two; visitor-words 11, rule 2). */
  extremesStatus?: string | null;
  /** The extremes set aside, when `extremesStatus` is 'lapse': the card names the cause that applied, as the page does (round eighty-four; A3). */
  extremesLapse?: { minAbs: number; minP01?: number; lapseAppliedM?: number } | null;
  /** The dossier's per-cell yearly totals; with their median the card shows it (round sixty-three). */
  annualRain?: { p50?: number | null } | null;
  /** Round 414: what stations say of that rain. */
  gauges?: string | null;
}

/** The widest line of a card's small print, in characters of 12 px type in its 400 px (about 6.6 px each, generously). */
export const CARD_SUB_CHARS = 60;
/** A card's small print as one line, or two broken after a clause ("; ") or a word, never mid-word. */
export function subLines(t: string, n = CARD_SUB_CHARS): string[] {
  if (t.length <= n) return [t];
  const at = t.lastIndexOf('; ', n);
  const cut = at > 0 && t.length - at - 2 <= n ? at + 1 : t.lastIndexOf(' ', n);
  return [t.slice(0, cut).trim(), t.slice(cut).trim()];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function climateCardSvg(c: CardInput): string {
  const W = 1200, H = 630;
  const m = c.climate.months;
  const hot = m.reduce((b, x, i) => (x.tmax > m[b].tmax ? i : b), 0);
  const cold = m.reduce((b, x, i) => (x.tmin < m[b].tmin ? i : b), 0);
  const yr = yearRain(m, c.annualRain);
  const rainYear = yr.mm;
  const wetMonths = m.filter((x) => x.precipMm >= 25).length;
  const dlis = m.map((x) => x.dli).filter((x): x is number => x != null);
  const ex = c.climate.extremes ?? null;
  const u = c.units ?? METRIC;
  // The habitat's own figures, as the page's glance row prints them: the archetype table's convention is never on the card
  // and never over a habitat night (round sixty; self-review 3). The months are the median year's, and say so beside the
  // range's median (round sixty-seven; triage-66 N11, R45-10). The rule's own wording: "of 25 mm or more", counted as
  // `>= 25`, with no "(1 in)" on a metric card; "lowest to highest month", since the darkest month is not always winter
  // (round sixty; visitor 8, words 13).
  // Each label is the figure's own name, as on the page's glance row, with the record low beside the floor; every month that
  // ties as printed is named (round sixty-one; visitor 1, 5). One cell is "cell", not "cells" (visitor 22).
  const hotAt = monthNames(tiedMonths(m.map((x) => x.tmax), true, (v) => temp(v, u)), 'short');
  const coldAt = monthNames(tiedMonths(m.map((x) => x.tmin), false, (v) => temp(v, u, 1)), 'short');
  const figs: Array<[string, string, string]> = [
    // "typical spot" and the figures' own names, as on the glance row; with no floor, the glance row's reason (round
    // sixty-two; outside review A3, visitor-words 3 and 11).
    ex ? ['Cold floor (1 night in 100)', temp(ex.minP01, u, 1), `record low ${temp(ex.minAbs, u, 1)} in ${ex.years} years at a typical spot${lowNoteOf(c) ? `, ${lowNoteOf(c)}` : ''} · NASA POWER`] : ['Coldest month, mean nightly low', temp(m[cold].tmin, u, 1), `${coldAt}, not a floor; ${extremesWhyTag(c.extremesStatus, c.extremesStatus === 'lapse' && c.extremesLapse ? lapseCause({ months: m, extremes: c.extremesLapse }) : null, u)} · CHELSA`],
    ['Warmest month, mean daily high', temp(m[hot].tmax, u), `${hotAt} · CHELSA`],
    [yr.cells ? 'Rain a year (median across the range)' : 'Rain a year (sum of monthly medians)', `${rain(rainYear, u)}${rainTail(isHigh(c))}`, `${wetMonths === 0 ? 'no month' : `${wetMonths} month${wetMonths === 1 ? '' : 's'}`} of ${ruleRain(25, u)} or more in the median year · CHELSA`],
    dlis.length ? ['Open-sky light', `${Math.min(...dlis).toFixed(0)}–${Math.max(...dlis).toFixed(0)} DLI`, 'mol/m²/day, lowest to highest month · CHELSA'] : ['Cells', String(c.cells), `habitat grid cell${c.cells === 1 ? '' : 's'} read`]
  ];
  const g = climograph({ ...c.climate, extremes: ex ? { minAbs: ex.minAbs, maxP99: ex.maxP99, years: ex.years } : null }, 640, u);
  const gx = 520, gy = 96, scale = Math.min(1, 500 / g.height);
  const ink = '#1b2420', ink2 = '#4a5650', ink3 = '#7d8883', warm = '#b8692a', cool = '#3a6f9e', accent = '#1e6f4f', bg = '#f6f7f6', card = '#ffffff', rule = '#dfe4e1';
  const tick = (t: { y: number; label: string }) => `<line x1="${g.left}" x2="${g.left + g.plotW}" y1="${t.y}" y2="${t.y}" stroke="${rule}" stroke-width="1"/><text x="${g.left - 6}" y="${t.y + 3.5}" text-anchor="end" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="10" fill="${ink3}">${esc(t.label)}</text>`;
  const chart = `
  <g transform="translate(${gx} ${gy}) scale(${scale})">
    <rect x="${g.temp.coldQuarter.x}" y="${g.temp.top}" width="${g.temp.coldQuarter.w}" height="${g.temp.height}" fill="${ink}" opacity="0.045"/>
    ${g.temp.coldQuarter.wraps ? `<rect x="${g.temp.coldQuarter.x2}" y="${g.temp.top}" width="${g.temp.coldQuarter.w2}" height="${g.temp.height}" fill="${ink}" opacity="0.045"/>` : ''}
    ${g.temp.ticks.map(tick).join('')}
    ${g.temp.zeroY != null ? `<line x1="${g.left}" x2="${g.left + g.plotW}" y1="${g.temp.zeroY}" y2="${g.temp.zeroY}" stroke="#b3261e" stroke-width="1" stroke-dasharray="4 3" opacity="0.75"/>` : ''}
    ${g.temp.dayBand ? `<path d="${g.temp.dayBand}" fill="${warm}" opacity="0.18"/>` : ''}
    ${g.temp.nightBand ? `<path d="${g.temp.nightBand}" fill="${cool}" opacity="0.18"/>` : ''}
    <path d="${g.temp.dayLine}" fill="none" stroke="${warm}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="${g.temp.nightLine}" fill="none" stroke="${cool}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    ${g.temp.minAbs ? `<line x1="${g.left + g.plotW - 10}" x2="${g.left + g.plotW}" y1="${g.temp.minAbs.y}" y2="${g.temp.minAbs.y}" stroke="${ink}" stroke-width="1.4"/><text x="${g.left + g.plotW - 14}" y="${g.temp.minAbs.y + 3.5}" text-anchor="end" font-family="system-ui, sans-serif" font-size="10" fill="${ink2}">${esc(g.temp.minAbs.label)}</text>` : ''}
    ${g.temp.maxP99 ? `<line x1="${g.left + g.plotW - 10}" x2="${g.left + g.plotW}" y1="${g.temp.maxP99.y}" y2="${g.temp.maxP99.y}" stroke="${ink}" stroke-width="1.4"/><text x="${g.left + g.plotW - 14}" y="${g.temp.maxP99.y + 3.5}" text-anchor="end" font-family="system-ui, sans-serif" font-size="10" fill="${ink2}">${esc(g.temp.maxP99.label)}</text>` : ''}
    <text x="${g.left + 2}" y="${g.temp.top - 2}" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700" letter-spacing="0.09em" fill="${ink3}">${tempUnit(u)} · DAY AND NIGHT</text>
    ${g.rain.ticks.map(tick).join('')}
    ${g.rain.bars.map((b) => (b.h > 0 ? `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="1.5" fill="${cool}" opacity="0.55"/>` : '') + (b.lo != null && b.hi != null ? `<line x1="${b.x + b.w / 2}" x2="${b.x + b.w / 2}" y1="${b.hi}" y2="${b.lo}" stroke="${cool}" stroke-width="1.2"/>` : '')).join('')}
    ${g.rain.dry ? `<text x="${g.left + g.plotW / 2}" y="${g.rain.top + g.rain.height / 2 + 4}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-style="italic" fill="${ink3}">${dryLabel(u)}</text>` : ''}
    <text x="${g.left + 2}" y="${g.rain.top - 2}" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700" letter-spacing="0.09em" fill="${ink3}">${rainUnit(u).toUpperCase()} RAIN</text>
    ${g.strip?.dli ? `<path d="${g.strip.dli.path}" fill="none" stroke="${accent}" stroke-width="1.6"/>` : ''}
    ${g.strip?.rh ? `<path d="${g.strip.rh.path}" fill="none" stroke="${ink3}" stroke-width="1.6" stroke-dasharray="3 3"/>` : ''}
    ${g.months.map((mo, i) => `<text x="${g.monthX[i]}" y="${g.height - 6}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" fill="${ink2}">${mo}</text>`).join('')}
  </g>`;
  // A line of small print longer than the card is two lines, broken between clauses: the set-aside extremes' cause ran
  // past the card's edge into the chart (round eighty-four).
  const figsSvg = figs
    .map(([lab, val, sub], i) => {
      const y = 150 + i * 96;
      const lines = subLines(sub);
      return `<rect x="40" y="${y}" width="440" height="${lines.length > 1 ? 88 : 80}" rx="12" fill="${card}"/><text x="58" y="${y + 24}" font-family="system-ui, sans-serif" font-size="11" font-weight="700" letter-spacing="0.09em" fill="${ink3}">${esc(lab.toUpperCase())}</text><text x="58" y="${y + 52}" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="26" fill="${ink}">${esc(val)}</text>${lines.map((t, j) => `<text x="58" y="${y + 70 + j * 14}" font-family="system-ui, sans-serif" font-size="12" fill="${ink2}">${esc(t)}</text>`).join('')}`;
    })
    .join('');
  const origin = c.origin.slice(0, 3).join(', ') + (c.origin.length > 3 ? ` +${c.origin.length - 3}` : '');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${bg}"/>
  <text x="40" y="52" font-family="system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="0.16em" fill="${ink3}">CULTIFOLIO · HABITAT CLIMATE</text>
  <text x="40" y="100" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="40" font-weight="600" fill="${ink}">${esc(c.name)}</text>
  <text x="40" y="126" font-family="system-ui, sans-serif" font-size="14" fill="${ink2}">${esc([c.family, origin].filter(Boolean).join(' · '))}</text>
  ${figsSvg}
  <rect x="${gx - 12}" y="${gy - 12}" width="${g.width * scale + 24}" height="${g.height * scale + 24}" rx="12" fill="${card}"/>
  ${chart}
  <!-- Two lines, so the last item ends inside the card: on one line "RH, own scales" ran off its right edge (round sixty; visitor 8). -->
  <g transform="translate(${gx} ${gy + g.height * scale + 30})" font-family="system-ui, sans-serif" font-size="11.5" fill="${ink2}">
    <line x1="0" x2="16" y1="-4" y2="-4" stroke="${warm}" stroke-width="2.5"/><text x="22" y="0">day</text>
    <line x1="60" x2="76" y1="-4" y2="-4" stroke="${cool}" stroke-width="2.5"/><text x="82" y="0">night</text>
    <rect x="128" y="-11" width="10" height="10" fill="${cool}" opacity="0.55"/><text x="144" y="0">rain</text>
    ${g.hasBand ? `<rect x="186" y="-11" width="16" height="10" fill="${warm}" opacity="0.25"/><text x="208" y="0">10th–90th percentile across ${c.areas ? 'areas' : 'cells'}</text>` : `<text x="186" y="0">${c.cells > 1 ? `the ${c.areas ? 'areas' : 'cells'} agree within rounding` : 'one cell, so no spread'}</text>`}
    <rect x="0" y="9" width="16" height="10" fill="${ink}" opacity="0.06"/><text x="22" y="18">cold quarter</text>
    ${g.strip ? `<line x1="110" x2="126" y1="14" y2="14" stroke="${accent}" stroke-width="2"/><text x="132" y="18">DLI</text><line x1="170" x2="186" y1="14" y2="14" stroke="${ink3}" stroke-width="2" stroke-dasharray="3 3"/><text x="192" y="18">RH, each on its own scale</text>` : ''}
    <text x="${g.strip ? 360 : 110}" y="18">habitat months${c.south == null ? '' : `, ${c.south ? 'southern' : 'northern'} hemisphere`}</text>
  </g>
  <text x="40" y="${H - 40}" font-family="system-ui, sans-serif" font-size="12" fill="${ink2}">Median year across ${c.cells} ${c.areas ? `area${c.cells === 1 ? '' : 's'} around records placed to 30\u00a0km` : `habitat cell${c.cells === 1 ? '' : 's'}`}${g.hasBand ? ' (band: 10th–90th percentile)' : ''}. CHELSA V2.1 1981–2010 (CC0)${ex ? ` · NASA POWER, ${ex.years} years` : ''} · records: GBIF · range: WCVP, RBG Kew (CC BY 3.0).</text>
  <text x="40" y="${H - 20}" font-family="system-ui, sans-serif" font-size="12" fill="${ink2}">Figures derived by rule. Every figure and its source: <tspan fill="${accent}" font-weight="700">cultifolio.com/species/${esc(c.slug)}</tspan></text>
</svg>`;
}

/** Rasterise the SVG to a PNG blob in the browser at 2× for a crisp card. */
export async function svgToPng(svg: string, width = 1200, height = 630, scale = 2): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('the card could not be drawn'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no canvas');
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('the card could not be encoded'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}
