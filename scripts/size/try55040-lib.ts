/**
 * TRY request 55040 (the owner's size hand-off SIZE-3, 12 December 2026; repo round 262, a trial that shows nothing): the
 * rules that read the raw TRY 7.0 rows into two kinds of statement of a plant's height, each kept apart from the "global
 * spectrum" file's mean (SIZE.md: no two sources are blended).
 *
 * A. A stated maximum: a dataset that states the species' maximum height (a flora, a handbook, a compiled database), with
 *    its minimum where the same dataset states one. A regional dataset is kept to species Kew gives as native to its region.
 * B. The tallest of the plants measured: single plants with coordinates inside the species' native range (the range test
 *    the species pages use for a wild record), not said to be grown in an experiment or juvenile; five plants or more.
 *    No mean, median or percentile is worked out from them.
 *
 * Which rows are read (SIZE-3, round 107): trait 3106 (plant height vegetative); 3107 (generative) is kept for later and
 * never shown; trait 18 is not read. A duplicate (`OrigObsDataID` filled), a row whose `ErrorRisk` is above 4 and a row
 * with no `StdValue` are never read. Dataset 540 (PalmTraits 1.0) is left out: round 104 reads its own fuller file.
 * Every figure is the file's `StdValue`, in metres as TRY standardises it, as written.
 */

/** The columns of a TRY 7.0 release, as the release notes list them (28, tab-delimited, Latin-1, with a header). */
export const TRY_COLUMNS = ['LastName', 'FirstName', 'DatasetID', 'Dataset', 'SpeciesName', 'AccSpeciesID', 'AccSpeciesName', 'ObservationID', 'ObsDataID', 'TraitID', 'TraitName', 'DataID', 'DataName', 'OriglName', 'OrigValueStr', 'OrigUnitStr', 'ValueKindName', 'OrigUncertaintyStr', 'UncertaintyName', 'Replicates', 'StdValue', 'UnitName', 'RelUncertaintyPercent', 'OrigObsDataID', 'ErrorRisk', 'Reference', 'Comment', 'StdValueStr'] as const;

export const TRAIT_VEGETATIVE = '3106';
export const TRAIT_GENERATIVE = '3107';
/** The covariates read, by `DataID`: latitude and longitude (`StdValue`), exposition and maturity (`StdValueStr`). */
export const COV = { lat: '59', lon: '60', exposition: '327', maturity: '413' } as const;
/** PalmTraits 1.0, read from its own file by round 104. */
export const LEFT_OUT_DATASETS: ReadonlyMap<string, string> = new Map([['540', 'PalmTraits 1.0: read from its own fuller file (round 104)']]);
export const ERROR_RISK_MAX = 4;

export type TryRow = {
  datasetId: string; dataset: string; speciesName: string; accName: string; obsId: string; traitId: string; dataId: string;
  dataName: string; valueKind: string; stdValue: string; origObs: string; errorRisk: string; reference: string; stdValueStr: string;
};

/** One line of the file to a row; null for a line that is not 28 columns (the trailing tab makes 29 fields). */
export function parseTryLine(line: string): TryRow | null {
  const c = line.split('\t');
  if (c.length < 28) return null;
  return {
    datasetId: c[2], dataset: c[3], speciesName: c[4], accName: c[6], obsId: c[7], traitId: c[9], dataId: c[11],
    dataName: c[12], valueKind: c[16], stdValue: c[20].trim(), origObs: c[23].trim(), errorRisk: c[24].trim(), reference: c[25], stdValueStr: c[27]
  };
}

/** Why a height row is not read, or null when it is (the three cuts and the left-out dataset). */
export function notRead(r: Pick<TryRow, 'origObs' | 'errorRisk' | 'stdValue' | 'datasetId'>): 'duplicate' | 'error risk' | 'no value' | 'dataset left out' | null {
  if (r.origObs !== '') return 'duplicate';
  if (r.errorRisk !== '' && !(Number(r.errorRisk) <= ERROR_RISK_MAX)) return 'error risk';
  if (r.stdValue === '' || !Number.isFinite(Number(r.stdValue))) return 'no value';
  if (LEFT_OUT_DATASETS.has(r.datasetId)) return 'dataset left out';
  return null;
}

/**
 * What a row states: a maximum, a minimum, a single plant, or something else (a mean, a median, a class). Decided by
 * `ValueKindName`, then by a `DataName` that names a maximum or a minimum, then "Single". A row TRY marks "Single" whose
 * `DataName` is "Plant height maximum" (Silva Sinica, Pladias, the FET database) states a maximum, not one plant; a name
 * of both ("Maximum height min", "Min of height max") states neither.
 */
const MAX_KINDS = new Set(['Maximum', 'High', 'Upper 95 percentile']);
const MIN_KINDS = new Set(['Minimum', 'Low', 'Lower 5 percentile']);
const MAX_NAME = /\bmax(imum|imal)?\b/i;
const MIN_NAME = /\bmin(imum|imal)?\b/i;
export function statedKind(r: Pick<TryRow, 'valueKind' | 'dataName'>): 'max' | 'min' | 'single' | 'other' {
  const k = r.valueKind.trim();
  if (MAX_KINDS.has(k)) return 'max';
  if (MIN_KINDS.has(k)) return 'min';
  // A DataName that names a maximum ("Plant height maximum", "Maximum height max") states one, whatever the kind field says.
  const mx = MAX_NAME.test(r.dataName), mn = MIN_NAME.test(r.dataName);
  if (mx && mn) return 'other';
  if (mx) return 'max';
  if (mn) return 'min';
  if (k === 'Single') return 'single';
  return 'other';
}

/** The covariates of one observation, as its contributor gave them; '' where unstated. */
export type Cov = { lat: string; lon: string; exposition: string; maturity: string };

/** Exposition: unstated, or a plant in its natural environment. Anything else (a garden, an experiment, a chamber) is out. */
export const natural = (e: string) => e.trim() === '' || /^natural environment$/i.test(e.trim());
/** Maturity: unstated, or mature, adult or reproductive. Juvenile, seedling, sapling are out. */
export const grownUp = (m: string) => m.trim() === '' || /^(mature|adult|reproductive)\b/i.test(m.trim());

/** Why a single plant is not one of B's, or null when it is (before the native-range test). */
export function notMeasuredPlant(r: Pick<TryRow, 'valueKind' | 'dataName'>, c: Cov): 'not a single plant' | 'no coordinates' | 'grown in an experiment or garden' | 'juvenile' | null {
  if (statedKind(r) !== 'single') return 'not a single plant';
  if (!Number.isFinite(Number(c.lat)) || !Number.isFinite(Number(c.lon)) || c.lat === '' || c.lon === '') return 'no coordinates';
  if (!natural(c.exposition)) return 'grown in an experiment or garden';
  if (!grownUp(c.maturity)) return 'juvenile';
  return null;
}

export const B_MIN_PLANTS = 5;

/** One plant of B: its height as written, its dataset and where it was measured. */
export type Plant = { value: string; datasetId: string; dataset: string; reference: string; lat: number; lon: number };

/**
 * B's row for a species: the tallest of the plants inside its native range, with how many plants and how many datasets.
 * Null under five plants. `inside` is the range test; a plant it refuses is counted out, by dataset.
 */
export function tallestOf(plants: ReadonlyArray<Plant>, inside: (lat: number, lon: number) => boolean): { row: { value: string; plants: number; datasets: number; datasetId: string; dataset: string; reference: string } | null; outside: Map<string, number> } {
  const kept: Plant[] = [];
  const outside = new Map<string, number>();
  for (const p of plants) {
    if (inside(p.lat, p.lon)) kept.push(p);
    else outside.set(p.datasetId, (outside.get(p.datasetId) ?? 0) + 1);
  }
  if (kept.length < B_MIN_PLANTS) return { row: null, outside };
  let top = kept[0];
  for (const p of kept) if (Number(p.value) > Number(top.value)) top = p;
  return { row: { value: top.value, plants: kept.length, datasets: new Set(kept.map((p) => p.datasetId)).size, datasetId: top.datasetId, dataset: top.dataset, reference: top.reference }, outside };
}

/**
 * A dataset of class A, as read from its `Reference` and its rows (SIZE-3): what it describes and of where. `region` is
 * Kew's level-3 areas or level-2 regions its species must be native to; none for a worldwide one. A dataset not in the
 * table is not used, and is listed.
 */
export type DatasetClass = { kind: 'flora' | 'handbook' | 'compiled' | 'not used'; of: string; areas?: ReadonlySet<string>; regions?: ReadonlySet<string>; why?: string };

/** Whether a species with these native places may take a figure from this dataset. */
export function regionHolds(c: DatasetClass, native: { areas: Set<string>; regions: Set<string> } | undefined): boolean {
  if (c.kind === 'not used') return false;
  if (!c.areas && !c.regions) return true;
  if (!native) return false;
  if (c.areas) for (const a of native.areas) if (c.areas.has(a)) return true;
  if (c.regions) for (const r of native.regions) if (c.regions.has(r)) return true;
  return false;
}

/**
 * A's row for a species and a dataset: its largest stated maximum, and its smallest stated minimum where it states one
 * (then "minimum and maximum"). Each figure is a `StdValue` as written. Null when the dataset states no maximum.
 */
export function statedRange(rows: ReadonlyArray<Pick<TryRow, 'valueKind' | 'dataName' | 'stdValue'>>): { what: 'maximum' | 'minimum and maximum'; max: string; min?: string; maxima: number } | null {
  let max: string | null = null, min: string | null = null, maxima = 0;
  for (const r of rows) {
    const k = statedKind(r);
    if (k === 'max') { maxima++; if (max === null || Number(r.stdValue) > Number(max)) max = r.stdValue; }
    else if (k === 'min') { if (min === null || Number(r.stdValue) < Number(min)) min = r.stdValue; }
  }
  if (max === null) return null;
  return min !== null && Number(min) <= Number(max) ? { what: 'minimum and maximum', max, min, maxima } : { what: 'maximum', max, maxima };
}

/** A source's name, cut to genus and epithet; null for a hybrid, a name below species, or a name of one word. */
const INFRA = /^(subsp|ssp|var|subvar|f|fo|forma|nothosubsp|nothovar|cv|convar|agg|aff|cf|sp|spp)\.?$/i;
export function binomial(name: string): { name: string } | { refused: string } {
  const w = name.replace(/\s+/g, ' ').trim().split(' ');
  if (w.length < 2) return { refused: 'not a species name (one word)' };
  if (w.includes('×') || w.includes('x') || /^×/.test(w[0]) || /^×/.test(w[1])) return { refused: 'a hybrid is not its parent' };
  if (!/^[A-Z][a-z-]+$/.test(w[0]) || !/^[a-z][a-z-]+$/.test(w[1]) || INFRA.test(w[1])) return { refused: 'not a species name' };
  if (w.length > 2 && INFRA.test(w[2])) return { refused: 'below species rank: a variety or subspecies does not stand for its species' };
  return { name: `${w[0]} ${w[1]}` };
}
