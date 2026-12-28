/**
 * The words a report is chosen from: its settings, how a plant was raised, its water, sun and causes of loss. Apart from
 * the document's reader and its checks (round 406, as round 368 set the two lists apart): a species page draws the cards
 * and never checks a report, and it loaded the whole of report.ts for these.
 */
export type Setting = 'outdoors' | 'greenhouse' | 'coldframe' | 'windowsill' | 'lights' | 'indoors' | 'seasons';
export type Raised = 'seed' | 'spore' | 'cutting' | 'offset' | 'division' | 'graft' | 'bought';
export type Cause = 'rot' | 'pests' | 'cold' | 'heat' | 'dry' | 'rooted' | 'scorch' | 'unsure';
export type Water = 'rain' | 'ro' | 'tap' | 'well';
export type Sun = 'full' | 'part' | 'shade';

export const SETTINGS: ReadonlyArray<{ k: Setting; label: string; outside: boolean }> = [
  { k: 'outdoors', label: 'outdoors', outside: true },
  { k: 'greenhouse', label: 'in a greenhouse', outside: true },
  { k: 'coldframe', label: 'in a cold frame', outside: true },
  { k: 'windowsill', label: 'on a windowsill', outside: false },
  { k: 'lights', label: 'under lights', outside: false },
  { k: 'indoors', label: 'indoors', outside: false },
  // Round 411: a plant carried out in summer and in for the winter had no answer. Neither always outside nor always in.
  { k: 'seasons', label: 'indoors in winter, outside in summer', outside: false }
];
/**
 * The settings whose report may carry the sun (round 187): outdoors and under glass. Before round 187 these were also the
 * only settings that could carry the climate; the climate is now the grower's statement of their site's zone or class,
 * which tells a reader of a windowsill about winter light and heating too (65.2), so every setting may carry it.
 */
export const CLIMATE_SETTINGS: ReadonlySet<Setting> = new Set(SETTINGS.filter((s) => s.outside).map((s) => s.k));
/** Round 411: and the plant that stands outside in summer: its sun is the summer's. */
export const SUN_SETTINGS: ReadonlySet<Setting> = new Set([...CLIMATE_SETTINGS, 'seasons']);
export const WATERS: ReadonlyArray<{ k: Water; label: string }> = [
  { k: 'rain', label: 'rainwater' },
  { k: 'ro', label: 'RO or distilled' },
  { k: 'tap', label: 'tap water' },
  { k: 'well', label: 'well or borehole water' }
];
export const SUNS: ReadonlyArray<{ k: Sun; label: string }> = [
  { k: 'full', label: 'full sun' },
  { k: 'part', label: 'part shade' },
  { k: 'shade', label: 'under shade cloth' }
];
export const RAISED: ReadonlyArray<{ k: Raised; label: string }> = [
  { k: 'seed', label: 'from seed' },
  { k: 'spore', label: 'from spores' },
  { k: 'cutting', label: 'from a cutting' },
  { k: 'offset', label: 'from an offset' },
  { k: 'division', label: 'from a division' },
  { k: 'graft', label: 'grafted' },
  { k: 'bought', label: 'bought as a plant' }
];
export const CAUSES: ReadonlyArray<{ k: Cause; label: string }> = [
  { k: 'rot', label: 'Rot' },
  { k: 'pests', label: 'Pests' },
  { k: 'cold', label: 'Cold' },
  { k: 'heat', label: 'Heat' },
  { k: 'dry', label: 'Too dry' },
  { k: 'rooted', label: 'Never rooted' },
  { k: 'scorch', label: 'Sun scorch' },
  { k: 'unsure', label: 'Not sure' }
];
