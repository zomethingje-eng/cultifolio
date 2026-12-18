/**
 * Kew's licence for the World Checklist of Vascular Plants, as the file the site read states it (round 333, the owner's
 * decision of 18 December 2026): README_WCVP.xlsx inside Kew's zip, version 16, extracted 4 June 2026, says "Licensed
 * under http://creativecommons.org/licenses/by/3.0". Kew's page about the checklist gave no licence when the owner read it
 * on 18 December 2026; GBIF's record of its own copy says CC BY 4.0, a copy the site does not read.
 *
 * The licence is re-read from the README each time a new file is taken: the loader (scripts/bulk-load.ts, wcvpFileDay)
 * stops when the README's licence line is not WCVP_LICENCE_README, so a new file with another licence cannot be built from
 * until these words are changed with it.
 */
export const WCVP_LICENCE_README = 'http://creativecommons.org/licenses/by/3.0';
export const WCVP_LICENCE = 'CC BY 3.0';
export const WCVP_LICENCE_HREF = 'https://creativecommons.org/licenses/by/3.0/';

/**
 * The README's licence: the address after "Licensed under", or undefined where the text has none. In Kew's workbook the
 * two are cells of their own ("<t>Licensed under</t></si><si><t>http://...</t>"), so the markup between them is skipped.
 */
export function wcvpReadmeLicence(readmeText: string): string | undefined {
  return /Licensed under(?:\s|<[^>]*>)*(https?:\/\/[^\s<"]+)/.exec(readmeText)?.[1];
}

/** Null when the README's licence is the one the site names; else the plain message the loader stops with. */
export function wcvpLicenceProblem(readmeText: string): string | null {
  const l = wcvpReadmeLicence(readmeText);
  if (l === WCVP_LICENCE_README) return null;
  return `Kew's README_WCVP.xlsx ${l ? `says "Licensed under ${l}"` : 'has no "Licensed under" line'}, and the site names ${WCVP_LICENCE} (${WCVP_LICENCE_README}) for WCVP: read the new file's licence, change src/lib/dossier/wcvp-licence.ts and everywhere it is named (/about/data, /about/how, NOTICE, the dataset's JSON-LD), then load again.`;
}
