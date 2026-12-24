/** Round 391: the land shares of `$climate/power-land`, read from their file once. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { landShares, type LandShare } from '../src/lib/climate/power-land';
export const POWER_LAND = 'scripts/power-land.bin.gz';
let held: LandShare | undefined;
export const landShareOfFile = (path = POWER_LAND): LandShare => (held ??= landShares(gunzipSync(readFileSync(path))));
