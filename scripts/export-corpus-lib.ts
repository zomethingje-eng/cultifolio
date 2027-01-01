/**
 * The dataset bundle: a built corpus packaged so it can be published and used
 * without the app. One zip holding the species JSON as built, two flat CSVs
 * for people who want a spreadsheet, the index, and a README and LICENSE that
 * say what the numbers are, how they were derived and under what terms each
 * part may be reused.
 *
 * Nothing is recomputed here except the growing year, which the app derives
 * on the fly from the climate months and is worth having in the CSV.
 */
import { growingYear, span } from '../src/lib/core/sheet';
import { asServed } from '../src/lib/core/cites-points';
import { withoutSeaClimate } from '../src/lib/core/seagrass';
import { mended } from '../src/lib/dossier/served-mends';
import { quoteNames } from '../src/lib/core/names-rule';
import { habitatLatOf } from '../src/lib/core/hemisphere';

interface IndexRow {
  /** The page's id (round seventy-eight): `k<Kew plant_name_id>`, or `g<GBIF key>`. */
  key: string;
  slug: string;
  name: string;
  family: string;
  origin: string[];
  photos: number;
  open: number;
  climate: string;
}

export interface Corpus {
  index: IndexRow[];
  /** page id → dossier JSON as built (written back verbatim); a Map, or anything that reads one as it is asked (round 456) */
  dossiers: { get(key: string): Record<string, unknown> | undefined };
  /** report.txt from the build, if present */
  report?: string;
}

export interface Bundle {
  files: Record<string, string>;
  species: number;
  withClimate: number;
}

const csvCell = (v: unknown): string => {
  if (v == null) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const row = (cells: unknown[]) => cells.map(csvCell).join(',') + '\n';

function get<T = unknown>(o: unknown, path: string): T | undefined {
  let cur: unknown = o;
  for (const k of path.split('.')) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[k];
  }
  return cur as T;
}

/** Build every file of the bundle from a loaded corpus. Pure; the caller writes the zip. */
/**
 * The derived figures' licence, once the owner has answered in writing (round 217; the review hand-off's 83.1). Those
 * figures rest partly on records under CC BY-NC, so whether they may be released under an open licence is the owner's
 * question, open in docs/DEPOSIT.md. Until the answer is a file in the repository, the bundle states no licence for them.
 */
export type DerivedTerms = { licence: string; answer: string };

/**
 * The terms the command line asks for, or why it may not: a licence needs `--answer`, the repository path of the owner's
 * written answer, and that file must be there. No licence asked: null, and the bundle states none.
 */
export function derivedTermsFrom(licence: string | undefined, answer: string | undefined, exists: (path: string) => boolean): DerivedTerms | null | { refused: string } {
  if (!licence && !answer) return null;
  if (!licence) return { refused: "--answer names the owner's answer, and needs --licence with the licence it gives" };
  if (!/^[A-Za-z0-9.+-]+$/.test(licence)) return { refused: `--licence ${licence} is not an SPDX identifier (such as CC-BY-4.0)` };
  if (!answer) return { refused: `--licence ${licence} needs --answer <file>: the owner's written answer, in the repository (docs/DEPOSIT.md)` };
  if (!exists(answer)) return { refused: `--answer ${answer}: no such file; the owner's written answer must be in the repository first (docs/DEPOSIT.md)` };
  return { licence, answer };
}

export function buildBundle(c: Corpus, opts: { version: string; homepage: string; repo: string; today?: string; derived?: DerivedTerms | null; /** Round 456: takes each species file as it is made, and `files` holds the others alone. */ each?: (name: string, text: string) => void }): Bundle {
  const files: Record<string, string> = {};
  const each = opts.each ?? ((name: string, text: string) => { files[name] = text; });
  const today = opts.today ?? new Date().toISOString().slice(0, 10);
  const rows = [...c.index].sort((a, b) => a.name.localeCompare(b.name));

  let speciesCsv = row(['key', 'gbif_id', 'inat_id', 'wikidata', 'scientific_name', 'authorship', 'family', 'genus', 'order', 'status', 'native_regions', 'introduced_regions', 'marker_lat', 'marker_lon', 'marker_records', 'marker_share', 'climate_status', 'climate_cells', 'climate_records', 'annual_precip_mm', 'growing_season', 'growing_months', 'coldest_month_tmin_c', 'extreme_min_p01_c', 'frost_days_per_year', 'in_range_records', 'photos', 'literature', 'built', 'annual_precip_cells_p10_mm', 'annual_precip_cells_median_mm', 'annual_precip_cells_p90_mm']);
  let climateCsv = row(['key', 'scientific_name', 'month', 'tmax_c', 'tmin_c', 'tmean_c', 'precip_mm', 'dli_mol_m2_day', 'rh_pct', 'tmin_p10_c', 'tmin_p90_c', 'tmax_p10_c', 'tmax_p90_c', 'precip_p10_mm', 'precip_p90_mm']);
  let withClimate = 0;
  const builds: string[] = [];

  for (const r of rows) {
    const stored = c.dossiers.get(r.key);
    if (!stored) continue;
    // Round 180 (the review hand-off's 82.1): a CITES Appendix I or II species' points rounded to 0.1 degree, as served.
    // Round 375: every file and column below is of the copy served.
    const d = mended(asServed(withoutSeaClimate(stored)));
    // Round 439: a name the names rule leaves out is not in the quotation here either.
    const q = (d as { summary?: { text: string } }).summary;
    if (q?.text) (d as { summary?: object }).summary = { ...q, text: quoteNames(q.text).text };
    each(`species/${r.slug}.json`, JSON.stringify(d));
    const built = get<string>(d, 'built');
    if (built) builds.push(built);
    type M = { tmax: number; tmin: number; tmean: number; precipMm: number; dli?: number; rh?: number };
    const months = get<M[]>(d, 'climate.months');
    const p10 = get<M[]>(d, 'climate.p10'), p90 = get<M[]>(d, 'climate.p90');
    // Hemisphere for the growing year: the typical climate cell's latitude first, then the map marker's (round 180;
    // `$core/hemisphere`), the same precedence as the species page, so the export and the page agree.
    const lat = habitatLatOf(d as never); // round 180 (68): the climate's typical cell first, as the species page
    const year = months && months.length === 12 ? growingYear(months, lat) : null;
    if (months && months.length === 12) {
      withClimate++;
      months.forEach((m, i) => {
        climateCsv += row([r.key, r.name, i + 1, m.tmax, m.tmin, m.tmean, m.precipMm, m.dli, m.rh, p10?.[i]?.tmin, p90?.[i]?.tmin, p10?.[i]?.tmax, p90?.[i]?.tmax, p10?.[i]?.precipMm, p90?.[i]?.precipMm]);
      });
    }
    const native = (get<Array<{ name: string }>>(d, 'distribution.native') ?? []).map((x) => x.name).join('; ');
    const introduced = (get<Array<{ name: string }>>(d, 'distribution.introduced') ?? []).map((x) => x.name).join('; ');
    // Extremes read at a POWER cell that is mostly sea are set aside, as the pages set them aside (round thirty-seven, R1-3).
    const land = get<number>(d, 'climate.landFraction');
    const ex = land != null && land < 0.5 ? undefined : get<{ minP01?: number; frostDaysPerYear?: number }>(d, 'climate.extremes');
    speciesCsv += row([
      r.key,
      get(d, 'ids.gbif'),
      get(d, 'ids.inat'),
      get(d, 'ids.wikidata'),
      get(d, 'name.scientific') ?? r.name,
      get(d, 'name.authorship'),
      get(d, 'name.family') ?? r.family,
      get(d, 'name.genus'),
      get(d, 'name.order'),
      get(d, 'name.status'),
      native,
      introduced,
      get(d, 'centroid.lat'),
      get(d, 'centroid.lon'),
      get(d, 'centroid.n'),
      get(d, 'centroid.share'),
      get(d, 'climate.status') ?? r.climate,
      get(d, 'climate.cells'),
      get(d, 'climate.records'),
      year ? Math.round(year.annualMm) : '',
      year ? year.grow : '',
      year ? span(year.growMonths) : '',
      months && months.length === 12 ? Math.min(...months.map((m) => m.tmin)) : '',
      ex?.minP01,
      ex?.frostDaysPerYear,
      get<boolean>(d, 'occurrences.rangeTested') === false ? '' : (get<number>(d, 'occurrences.nOpenInRange') ?? 0) + (get<number>(d, 'occurrences.nRestrictedInRange') ?? 0), // blank when no range was tested: the count would not be in-range records (round seventeen, 5)
      (get<unknown[]>(d, 'photos') ?? []).length,
      (get<unknown[]>(d, 'literature') ?? []).length,
      built,
      // Each grid cell's own year, then its percentiles and median, after `built` so no column moves (round sixty-three;
      // REVIEW-TRIAGE-61). Blank for a dossier built before the median was kept.
      get(d, 'climate.annualRain.p10'),
      get(d, 'climate.annualRain.p50'),
      get(d, 'climate.annualRain.p90')
    ]);
  }

  files['index.json'] = JSON.stringify(rows, null, 1);
  files['species.csv'] = '﻿' + speciesCsv;
  files['climate.csv'] = '﻿' + climateCsv;
  if (c.report) files['build-report.txt'] = c.report;
  builds.sort();
  const built = builds.length ? `${builds[0].slice(0, 10)} to ${builds[builds.length - 1].slice(0, 10)}` : 'unknown';

  files['README.md'] = `# Cultifolio species reference, dataset ${opts.version}

${rows.length} species, ${withClimate} with a habitat climate. Built ${built}; packaged ${today}.

This is the reference data behind ${opts.homepage}, packaged so it can be read, checked and reused without the app. Every figure in it was derived by the open-source build at ${opts.repo} from the public sources listed in LICENSE.md. Nothing in it was written for it by a person or a language model: its one piece of prose is each species' Wikipedia summary, quoted from the article it names, under that article's licence. No figure the build could not derive was filled in: where a value is missing it is missing.

## What is here

\`species/<slug>.json\`
One file per species, as the site serves it, which is as the build wrote it but for two things. Every position of a plant CITES lists in Appendix I, II or III, or whose listing is not decided, or whose genus CITES lists for other populations where it is not settled that no record of it stands there, or that this reference holds only a few wild places for, or that a published source says is taken from the wild, is rounded to a tenth of a degree, here and in the CSV files. One written out in its Wikipedia summary is left out, marked "[…]". The words iNaturalist gives for where a photograph was taken are left out. Each file holds the accepted name and its synonyms (GBIF Backbone), native and introduced regions at TDWG level 3 (WCVP), the sampled in-range occurrence records, the map marker and how it was placed, the climate envelope (CHELSA V2.1 normals read at every distinct grid cell holding an in-range record: the median year and the 10th–90th percentile range; daily extremes from NASA POWER at the typical cell where they were usable), photo references with their licence and credit (links only; no image files are redistributed), literature references (OpenAlex), a Wikipedia summary, and an \`upstream\` section recording every request the build made, with its status, so a refusal can be told from an absence.

\`species.csv\`
One row per species: identifiers, name, family, regions, the map marker (the densest population of in-range records: latitude, longitude, how many records and what share), the climate status and how many distinct grid cells and records the climate envelope rests on, annual precipitation of the median year, the growing season read from the rain and temperature curves (\`summer\`, \`winter\`, \`even\`, \`rainy\` in the tropics where the wet months are on average cooler than the dry ones and yet the coldest month is a dry one, or \`cool\` where under 120 mm a year the temperature rule named the cooler six months instead; \`even\` also covers a flat year with nothing to name; the months given in habitat time), the coldest month's mean minimum, the 1st-percentile daily minimum and frost days per year where extremes were usable, counts, and the build date; then the year's rain taken cell by cell (each grid cell's own yearly total, then their 10th percentile, median and 90th percentile across the cells, the median being the "Rain a year" the species page shows; blank for a species built before round sixty-three kept them). \`annual_precip_mm\` is the median year's total, the twelve monthly medians added, which the growing-season rules read. Empty cells are values the build could not derive. In both files \`key\` is the page's id, as in \`index.json\`; \`gbif_id\` in \`species.csv\` is its GBIF key.

\`climate.csv\`
Twelve rows per species with climate: the median year across every grid cell holding an in-range record (mean daily maximum, minimum and mean temperature in °C, precipitation in mm, daily light integral in mol/m²/day, relative humidity in %), and the 10th and 90th percentiles across those cells for night and day temperature and rainfall, month by month.

\`index.json\`
The list the app serves: key (the page's id: \`k\` and Kew's plant_name_id, or \`g\` and GBIF's key where Kew's file gives no one taxon that is the page's alone), its GBIF key, slug, name, family, origin, photo count, count of open records and climate status.

\`build-report.txt\`
The build's own log for this corpus, when it was kept: which species were built, which sources refused and why.

## How the numbers were derived

The method is written up at ${opts.homepage}/about/how and is what the build implements. In short: names are matched to the GBIF Backbone; the native range comes from WCVP; occurrence records inside the native range, placed to within 10 km, are read against CHELSA V2.1 one grid cell each (a cell holding many records counts once), and the climate is the median and 10th–90th percentile of each month across those cells, requiring at least three cells; the map marker is the densest population's middle and decides nothing; the growing season is read from the median year: the wet season is the smallest set of months carrying 70% of annual rain (or, under 120 mm a year, the cooler six months, where they are cooler). Restricted-licence (CC BY-NC) records may inform the clustering but are never redistributed; every coordinate in \`species/*.json\` carries its own licence code.

## Citing

Cite the sources, not only this bundle: the figures are theirs. Each species file names the GBIF occurrence download it drew on (a DOI, under \`upstream\`), and the CHELSA, WCVP and NASA POWER citations are in LICENSE.md. For the derivation itself, cite the repository at ${opts.repo} and this dataset version.
`;

  files['LICENSE.md'] = `# Licence

## The derived figures

${derivedLicence(opts.repo, opts.derived ?? null)}

## The parts that keep their own licence

The bundle carries data from the sources below unchanged or lightly reshaped. Each keeps the licence it came under, and that licence governs reuse of that part.

| Part of the bundle | Source | Licence |
|---|---|---|
| \`name\`, \`ids\`, synonyms, vernacular names | GBIF Backbone Taxonomy | CC BY 4.0 |
| vernacular names whose \`source\` is \`Wikidata\` (a page's Wikidata item, P1843; round eighty) | Wikidata | CC0 1.0 |
| \`occurrences.open\` (coordinates; each row's last field is its own licence code: \`cc0\`, \`by\` or \`by-sa\`) | GBIF occurrence records, dataset-by-dataset; the download DOI is under \`upstream\` | CC0 1.0, CC BY 4.0 or CC BY-SA 4.0 per record, as coded. CC BY-NC records were used to find the marker and the envelope and are not included. |
| \`name.kew\` (and the name and authors at the head of \`name\` where \`name.gbif\` stands beside them), \`infra\`, \`parents\`, \`elsewhere.published\` (Kew's names, what it accepts within a species, a hybrid's parents, where a name was published) and \`distribution\` (regions, boxes) | World Checklist of Vascular Plants, Royal Botanic Gardens, Kew (Govaerts et al.) | CC BY 3.0 |
| \`climate.months\`, \`climate.p10\`, \`climate.p90\`, \`climate.annualRain\` and \`climate.csv\` | CHELSA V2.1 (Karger et al.), read at every cell holding an in-range record | CC0 1.0 |
| \`climate.snowDays\`, \`climate.freezeThaw\` | CHELSA V2.1, as above | CC0 1.0 |
| \`climate.elevationRange\` | ETOPO 2022 (NOAA) | Public domain (United States Government) |
| \`climate.ecoregions\` | RESOLVE Ecoregions 2017 (Dinerstein et al. 2017) | CC BY 4.0 |
| \`climate.place\` | Natural Earth | Public domain |
| \`climate.extremes\` | NASA POWER daily data | Public domain (United States Government) |
| \`summary.text\` | Wikipedia, the article named in \`summary.url\` | CC BY-SA 4.0. Reuse of the text carries share-alike. Delete the \`summary\` field for a bundle free of it. |
| \`photos\` (URL, credit, licence; no image files) | iNaturalist, GBIF, Wikimedia Commons and open-access papers, per photo; \`paper\` names the paper and the figure a picture is from | The licence named on each record: CC0, public domain (\`pd\`, not a CC0 waiver), CC BY or CC BY-SA. The image itself is the photographer's and is not redistributed here. |
| \`literature\`, \`literatureCounts\` | OpenAlex | CC0 1.0 |
| \`risk\` (a model's prediction, never an assessment) | Bachman et al. 2024, Royal Botanic Gardens, Kew, on Zenodo (https://doi.org/10.5281/zenodo.10605228) | CC BY 4.0 |
| \`cites\` | The CITES Appendices, transcribed by hand; \`cites.validFrom\` gives their day | The Convention's text; no Species+ data |
| \`chromosomes\` | ChromoDB, IAPT/IOPB chromosome data, version 3.1 (https://doi.org/10.5281/zenodo.24057855) | CC BY 4.0 |
| \`nameAgreement\` | WFO Plant List, release 2026-06 (https://doi.org/10.5281/zenodo.20782718) | CC0 1.0 |
| \`elsewhere.wikidata\` (the item's identifiers in other registers) | Wikidata | CC0 1.0 |
| \`type\` (a type specimen's herbarium, year and record) | GBIF type specimens (https://doi.org/10.15468/dl.mmhn4x) | CC0 1.0 or CC BY 4.0 per record |
| \`flowering\` (counts by month; no observation is copied) | iNaturalist's research-grade observations, from the GBIF download \`flowering.doi\` names or, where it names none, iNaturalist's API | Counts only; the observations keep their observers' CC0, CC BY and CC BY-NC |
| \`listed\` (counts alone) | iNaturalist's open data, on the days it names | Counts only; no observation is copied |

\`centroid\`, \`hardiness\` and \`koppen\` are worked out from the parts above. \`links\`, \`upstream\`, \`key\`, \`slug\`, \`v\`, \`built\`, \`builtBy\` and \`changed\` are the build's own.

The IUCN Red List categories that ${opts.homepage} shows are not in this bundle: they are shown there with IUCN's written permission, which does not cover reuse.

## Citations

GBIF.org. GBIF Backbone Taxonomy and occurrence downloads; each species file names its download DOI under \`upstream\`.

Govaerts R, Nic Lughadha E, Black N, Turner R, Paton A. The World Checklist of Vascular Plants, a continuously updated resource for exploring global plant diversity. Scientific Data 8, 215 (2021). Royal Botanic Gardens, Kew.

Bachman SP, Brown MJM, Leão TCC, Nic Lughadha E, Walker BE. Extinction risk predictions for the world's flowering plants to support their conservation. New Phytologist 242, 797 (2024). Data: https://doi.org/10.5281/zenodo.10605228.

Dinerstein E, Olson D, Joshi A, et al. An ecoregion-based approach to protecting half the terrestrial realm. BioScience 67, 534 (2017).

Karger DN, Conrad O, Böhner J, et al. Climatologies at high resolution for the earth's land surface areas. Scientific Data 4, 170122 (2017). CHELSA V2.1.

NASA POWER Project. Prediction Of Worldwide Energy Resources, daily data. NASA Langley Research Center.

Wikipedia contributors; iNaturalist contributors; Wikimedia Commons contributors; OpenAlex (Priem J, Piwowar H, Orr R, 2022).

## Warranty

None. The figures are derived from records of where plants have been found and what the climate is there; they are not tested horticultural limits, and the bundle says so wherever a figure could be mistaken for one.
`;

  files['CITATION.cff'] = bundleCitation(opts, today, opts.derived ?? null);

  return { files, species: rows.length, withClimate };
}

/** The derived figures' terms, as LICENSE.md states them: none until the owner's written answer is in the repository. */
export function derivedLicence(repo: string, d: DerivedTerms | null): string {
  if (!d) {
    return `No licence is stated for the habitat centres, rainy seasons, cold floors, the CSV files, the index and the arrangement of this bundle. Some of these figures rest partly on GBIF records published under CC BY-NC, which the build reads but never publishes. Whether figures derived partly from them may be released under an open licence has not yet been answered in writing by the author (docs/DEPOSIT.md at ${repo}). Until it is, this bundle grants no licence for them. The parts below keep their own licences.`;
  }
  return `The habitat centres, rainy seasons, cold floors, the CSV files, the index and the arrangement of this bundle are released under ${d.licence}, as the author decided in writing (${d.answer} at ${repo}). Attribute "Cultifolio species reference, ${repo}" and keep the source attributions below, which the figures rest on.`;
}

/** The bundle's CITATION.cff (Citation File Format 1.2.0): a dataset, its version and day; a licence only once decided. */
export function bundleCitation(opts: { version: string; homepage: string; repo: string }, today: string, d: DerivedTerms | null): string {
  return [
    'cff-version: 1.2.0',
    'message: "Cite this dataset with its version, and cite the sources its figures rest on (README.md, LICENSE.md)."',
    'type: dataset',
    `title: "Cultifolio species reference, dataset ${opts.version}"`,
    'authors:',
    '  - name: "Cultifolio"',
    `version: "${opts.version}"`,
    `date-released: "${today}"`,
    `url: "${opts.homepage}"`,
    `repository-code: "${opts.repo}"`,
    ...(d ? [`license: ${d.licence}`] : []),
    ''
  ].join('\n');
}
