/**
 * The backup file: one zip.
 *
 *   manifest.json        what this is, when, from which device, and counts
 *   changes.json         the whole change log (the collection IS this)
 *   photos/<id>.jpg      full-size pixels for each photo record
 *   photos/<id>.t.jpg    its thumbnail
 *   papers/<number> <name> <file name>  each paper kept with a plant, again, under its own name and type, unless that would take the file past 300 MB (round 393)
 *   photos.csv           which photograph is whose: file, number, species, date (round 393)
 *   plants.csv           the plants as a spreadsheet, for people, not for import
 *   device.json          the exporting device's settings { site, units, labels, prefs, hemisphere, appearance }, applied on restore only where the device has none
 *
 * The manifest also lists the stamps of the changes the exporting device had parked (`parked`), so a restore parks them too.
 *
 * The change log is the truth; a backup restored on any device merges by the
 * same rule sync uses (per field, latest HLC wins), so restoring an old backup
 * over a newer collection loses nothing, and restoring the same file twice
 * changes nothing. Photos are matched by id and only ever added. A photo
 * record whose pixels the exporting device did not hold travels without them,
 * and the manifest names it, so the count of photographs in the file is the
 * count of photographs in the file.
 */
import { KINDS } from '$core/log';
import { localDate } from '$core/dates';
import * as v from 'valibot';

export const BACKUP_FORMAT = 'cultifolio-backup';
/**
 * The newest backup format this build reads. 2 is written when the log holds a marked stamp (`isPastStamp`), 1 otherwise: a
 * round-sixty reader refuses a 2 with a sentence rather than park what every later build folds (round sixty-two; outside
 * review B8). 3 is written when a change carries its recorded time (`w`, round sixty-three): a round-sixty-two reader
 * reads each row through `ChangeRow` without it, so it would restore the changes and drop their times, silently; it
 * refuses a 3 with the same sentence instead, and says to update. Sync needs no new version: a round-sixty-two build
 * passes a change's other fields through untouched, on the wire, into its log and into its own backups.
 */
export const BACKUP_V = 3;
export const EXT = '.cultifolio.zip';

export const Manifest = v.object({
  format: v.literal(BACKUP_FORMAT),
  v: v.number(),
  app: v.optional(v.string()),
  exported: v.string(),
  device: v.optional(v.string()),
  counts: v.object({
    changes: v.number(),
    accessions: v.number(),
    events: v.number(),
    locations: v.number(),
    sowings: v.number(),
    taxa: v.number(),
    /** Photographs whose pixels are in the file (not photo records: a record whose pixels this device did not hold is in `photosMissing`). */
    photos: v.number(),
    photoBytes: v.number()
  }),
  /** Photo records whose pixels were not on the exporting device; their records are in changes.json, their pixels are nowhere in the file. */
  photosMissing: v.optional(v.array(v.string())),
  /** Stamps of changes the exporting device had parked (a broken clock's, never folded on their own): parked on restore too, or a restore folded them (round fifty-eight). */
  parked: v.optional(v.array(v.string()))
});
export type Manifest = v.InferOutput<typeof Manifest>;

export const ChangeRow = v.object({
  t: v.string(),
  kind: v.picklist(KINDS), // the one list of record kinds, shared with the log's validation

  id: v.string(),
  field: v.string(),
  value: v.unknown(),
  /** The recorded time (round sixty-three): kept as it is, and read by `readChanges`, which leaves off one that is not a time. */
  w: v.optional(v.unknown())
});

export const photoPath = (id: string) => `photos/${id}.jpg`;
export const thumbPath = (id: string) => `photos/${id}.t.jpg`;
export const backupName = (d = new Date()) => `cultifolio-${localDate(d)}${EXT}`;
