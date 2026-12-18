/**
 * Round 335: the names of the files that give a page the GBIF keys it reads beside its own, in one place, so the build
 * (scripts/build-dossiers.ts, its defaults) and a download's request (scripts/read-keys.ts) read the same files.
 */
export const EXTRA_KEYS_FILE = 'scripts/extra-keys.txt';
export const KEW_EXTRA_KEYS_FILE = 'scripts/extra-keys-kew.txt';
export const INFRA_KEYS_FILE = 'scripts/extra-keys-infra.txt';
export const MERGES_FILE = 'scripts/merged-pages.txt';
/** The key files a page's keys are read from (the merges are read apart: they give keys by the merge's rule). */
export const READ_KEY_FILES = [EXTRA_KEYS_FILE, KEW_EXTRA_KEYS_FILE, INFRA_KEYS_FILE] as const;
