/** Domain shapes as stored in the change log (all fields flat, JSON values). */

/** The synced record that holds the accession numbering scheme: kind 'setting', id 'numbering', field 'scheme' (a NumberingScheme). */
export const NUMBERING_SETTING = 'numbering';
/**
 * The numbers a Replace kept from being given again (round eighty-four; outside review B5): kind 'setting', an id that
 * starts with this (one record per Replace, so two never overwrite each other), fields 'accession' and 'sowing', each a
 * list of numbers. A Replace makes the device the file, and numbers given here after the file was taken are in no record
 * of it: they were remembered only in `meta['issued:…']`, which the log's promise says may be dropped. Written into the
 * replacement's log, they are read back from it like any record.
 */
export const KEPT_NUMBERS = 'numbers-kept';
/** The numbers of one kind a setting record keeps, when it is a kept-numbers record; none otherwise. */
export function keptNumbers(r: { kind: string; id: string; _deleted?: boolean; [k: string]: unknown }, kind: 'accession' | 'sowing'): string[] {
  if (r.kind !== 'setting' || r._deleted || !r.id.startsWith(KEPT_NUMBERS)) return [];
  const v = r[kind];
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

import type { NameKind } from '$core/names';
export type { NameKind };
/** Where a photograph's date came from: the file's EXIF, or the day it was added. */
export type PhotoDateFrom = 'exif' | 'added';
export type Provenance = 'wild' | 'f1' | 'fn' | 'veg' | 'unknown';
/** Round 209: the provenances in the order a form offers them, and their words as the plant page says them. */
export const PROVENANCES: readonly Provenance[] = ['unknown', 'wild', 'f1', 'fn', 'veg'];
export const PROV_LABEL: Record<Provenance, string> = { unknown: 'not stated', wild: 'wild-collected', f1: 'F1, raised from wild-collected seed', fn: 'cultivated seed (Fn)', veg: 'vegetative' };
export type AccStatus = 'growing' | 'archived' | 'dead';

export interface Accession {
  /**
   * The record's identity: opaque, minted once, never shown. Records made
   * before numbers and identities were separated used the accession number
   * itself as the id; `accNo()` reads either shape.
   */
  id: string;
  /** The accession number people see and print, e.g. 2026-0001. Unique among live and dead plants alike; never reused. */
  acc?: string | null;
  taxonName: string; // as accepted by the backbone, or as typed if unresolved
  taxonKey?: number | null; // GBIF key, when resolved
  nameAsReceived?: string | null;
  /**
   * The name the grower uses for it (round 368): the everyday name picked on the add form, or typed there under "Just call
   * it", or set in Edit. It leads on the grower's own screens, with the botanical name under it; a label, an export and a
   * report keep the botanical name. Unset on every plant added before, and on one added by its botanical name.
   */
  knownAs?: string | null;
  cultivar?: string | null;
  /**
   * species: a wild taxon (taxonName is a binomial, cultivar empty).
   * cultivar: a selected form of a known species (taxonName binomial + cultivar).
   * hybrid: a cross; taxonName is the genus or nothogenus, parentage holds what is known of the parents.
   * Unset on records made before this field existed: read as species, or cultivar when a cultivar is set.
   */
  nameKind?: NameKind | null;
  /** For a hybrid: "Ariocarpus retusus × Ariocarpus trigonus", or null when the parents are not stated. */
  parentage?: string | null;
  fieldNumber?: string | null;
  provenance?: Provenance | null;
  status: AccStatus;
  locationId?: string | null; // a Location record id
  acquired?: string | null; // YYYY-MM-DD
  sourceFrom?: string | null;
  sourceRef?: string | null;
  sourceForm?: string | null; // seed, seedling, plant, cutting
  price?: string | null;
  notes?: string | null;
  /** The stamp (HLC) of the `notes` value this record's latest notes edit was based on: how a device tells an edit made in sight of its text from one made blind to it (round twenty-five, 2). */
  notesBase?: string | null;
  sowingId?: string | null;
  /** The photo shown as this plant's face; the newest photo when unset. */
  cover?: string | null;
  /** This plant's own watering rhythm, in days, over its place's (round fifty-eight); null follows the place. */
  waterDays?: number | null;
  /**
   * The sheet line an import filed this plant from: a hash of the line's cells, then the plant's place among the plants
   * that line and its identical lines make ("i1a2b3c4d#2"), so running the same sheet again adds only what is not here
   * (round sixty-two; the records review, 1, the grower review, 3, A18, B6). Never shown; null for a plant not imported.
   */
  importKey?: string | null;
  /**
   * On a plant whose sheet line had columns no field takes: the same key read without them, so a run of the sheet that has
   * lost those columns finds the plant (round seventy; triage-69 R7, R47-16). Never shown; absent otherwise.
   */
  importKeyBare?: string | null;
  /**
   * The keys of the sheet lines the grower said are this plant ("Same plant" in an import's review; round 442), so the
   * same sheet does not ask again and offers it what it lacks. Never shown; absent otherwise.
   */
  importKeySame?: string[] | null;
  /** The fields a later sheet wrote on this plant, each with a hash of the value it wrote, so a value typed since is told from the sheet's (round 403; `$lib/import/sheet-set`). Never shown. */
  sheetSet?: Record<string, string> | null;
  /**
   * The reference's page the add form or the import found this plant's name to be an older name of (or the name of a page
   * merged into it), by that page's name, when the grower kept the name as typed (round eighty-five; outside review A16a):
   * the plant's page says so at once and shows that page's habitat, as the form said. Null or absent otherwise; cleared
   * when the name is changed.
   */
  olderOf?: string | null;
  /**
   * Which kind of name that is, as the add form or the import read it when they filed the plant (round eighty-seven,
   * the deeper fix of round eighty-six's U3): `gbif`, GBIF's name for that page's own key; `older`, one of its older
   * names. Absent on a plant filed before, or where the form could not tell (the reference not reached). Read only
   * through `recordedKind` ($lib/ui/ref/older-kind), which takes any other word as not known; set and cleared with
   * `olderOf`.
   */
  olderKind?: string | null;
  /**
   * The `olderOf` the kind was recorded for (round eighty-seven, the review of stage 1, M1): the kind is read only while
   * `olderOf` is still that name, since the live code of round eighty-six moves `olderOf` and leaves the kind. Set with
   * the kind (`withKindOf`, for every new plant) and cleared with it.
   */
  olderKindOf?: string | null;
  /*
   * Round eighty-seven (t1): identity and provenance, read and validated by $core/identity. Each is a plain field, so a
   * version that does not know it keeps it as an unknown field.
   */
  /** An item's letter ("A" in 2026-0012/A): an offset, division or bulb split of the accession, a plant of its own (F1). */
  item?: string | null;
  /** On an item: the record id of the plant that holds the accession's bare number. */
  itemOf?: string | null;
  /** Why the plant is no longer held; the record is kept (F1). */
  deacc?: DeaccReason | null;
  /** The day it stopped being held: YYYY-MM-DD, YYYY-MM or YYYY. */
  deaccOn?: string | null;
  deaccNote?: string | null;
  /** ITF2 E.1, Provenance Type (F2). */
  provType?: ProvType | null;
  /** ITF2 E.2, Propagation History. */
  propHistory?: PropHistory | null;
  /** ITF2 F.24, the primary collector's name; the collector's number is `fieldNumber`. */
  collector?: string | null;
  /** ITF2 F.27, the collection date: YYYY-MM-DD, YYYY-MM or YYYY. */
  collected?: string | null;
  /** Round 205 (85.3): where it, or its seed, was collected, as written ($core/collected-at). */
  locality?: string | null;
  /** The collection point in decimal degrees, north and east positive; kept only as a pair. */
  collLat?: number | null;
  collLon?: number | null;
  /** The collection altitude in metres. */
  collAltM?: number | null;
  /** Round 207 (85.2): the values of the grower's own fields, named in the setting records own-field-1 to 5 ($core/own-fields). */
  own1?: string | null;
  own2?: string | null;
  own3?: string | null;
  own4?: string | null;
  own5?: string | null;
  /** ITF2 D.1, Verification Level, and who identified it (D.2) and when (D.3, a partial date). */
  idLevel?: IdLevel | null;
  idBy?: string | null;
  idOn?: string | null;
  /** Earlier holders, the most recent first: "ex Devon, ex Mesa Garden" (F6). */
  exChain?: string[] | null;
  /** A clone's name ("clone A"), apart from a cultivar. */
  clone?: string | null;
  /** The names the plant had before, with the day each stopped (F6). */
  idHistory?: Array<{ name: string; until: string; idLevel?: string; idBy?: string; idOn?: string }> | null;
  /**
   * The plant this one was taken from, by its record id, when it was added as one (round eighty-seven, F4): an offset, a
   * cutting, a division, a leaf or a bulbil of one of the grower's own plants, added without a batch. A plant potted up
   * from a batch knows its parent through the batch (`sowingId`, then the batch's `parentAcc`). Read through
   * `$lib/db/lineage`, which takes an id that is not one (a list, a text past 64 characters, the plant's own) as none.
   */
  motherAcc?: string | null;
  /** How it was taken from `motherAcc`: one of `MOTHER_HOW` (a word a newer version writes is shown as it is). */
  motherHow?: string | null;
  /**
   * The plant's growing season, as the grower set or confirmed it (round eighty-seven, t3; plan F7): winter, summer, or
   * none (no rest). Read only through `seasonOf` ($core/season), which takes any other word as not set. Absent on a
   * plant whose season was never set: it follows its space's dry months as before.
   */
  season?: string | null;
  /** The months, 1 to 12, the plant rests in by its season: Today does not count it as due then. Read through `seasonOf`. */
  restMonths?: number[] | null;
  /** What the season was confirmed from: the species page's rain rule, its temperature rule, its spread rain, or the grower alone. */
  seasonFrom?: string | null;
  /** Round 138 (GROWERS 32 a): the medium it is in now, flat ($core/medium): the mineral share's step and exact share, the parts, a part not on the list, the pot, and why. Unset reads "not recorded". */
  medStep?: string | null;
  medPct?: number | null;
  medParts?: string[] | null;
  medOther?: string | null;
  medPot?: string | null;
  medWhy?: string | null;
}
/** Why a plant is no longer held ($core/identity's DEACC_REASONS). */
export type DeaccReason = 'died' | 'given' | 'lost' | 'failed' | 'stolen' | 'reaccessioned';
/** ITF2's codes ($core/identity). */
export type ProvType = 'W' | 'Z' | 'G' | 'U';
export type PropHistory = 'I' | 'S' | 'SA' | 'SB' | 'SC' | 'V' | 'VA' | 'VB' | 'U';
export type IdLevel = 'U' | '0' | '1' | '2' | '3' | '4';

/**
 * A photograph of one of your plants (or a sowing). The record here is the
 * metadata, in the change log like everything else, so it syncs and sits on
 * the timeline; the pixels live in the vault's photo store under the same id,
 * full-size (long edge 1600 px) and a 320 px thumbnail, both JPEG.
 */
export interface Photo {
  id: string;
  acc?: string | null;
  sowing?: string | null;
  /** The day it was taken (EXIF DateTimeOriginal), else the day it was added. */
  d: string;
  /** Whether `d` came from the camera or from the clock when it was added. */
  dFrom?: PhotoDateFrom | null;
  caption?: string | null;
  w: number;
  h: number;
  bytes: number;
  /** SHA-256 of the full-size JPEG, hex; what sync will use to know a blob is already there. */
  sha?: string | null;
  /**
   * On an attachment, not a photograph (round eighty-seven, t3; plan F9): the file's type (a PDF, a JPEG or a PNG). An
   * attachment is a photo record with no `w` and `h`, so a version that does not know attachments keeps it as a record
   * waiting for fields it does not have, syncs and backs up its bytes, and never shows it as a photograph. Read only
   * through `attachmentOf` ($lib/attach/attach).
   */
  mime?: string | null;
  /** The attachment's file name as it was added, cut to 120 characters. */
  fileName?: string | null;
  /** What the attachment is: a CITES permit or certificate, a phytosanitary certificate, an invoice, or other. */
  doc?: string | null;
}

export type EventType = 'acquire' | 'repot' | 'water' | 'dry' | 'feed' | 'treat' | 'prune' | 'flower' | 'pollinate' | 'fruit' | 'seed' | 'graft' | 'measure' | 'move' | 'note' | 'death' | 'propagate' | 'audit' | 'germinate' | 'potup' | 'loss' | 'cold';

export interface PlantEvent {
  id: string;
  acc: string; // accession id
  d: string; // YYYY-MM-DD
  t: EventType;
  note?: string | null;
  cause?: string | null; // for death
  used?: string | null; // for treat/feed: product used
  followUp?: number | null; // days until follow-up
  measures?: Record<string, number> | null;
  /** A count, for sowing events: seedlings up so far (germinate, cumulative), plants potted (potup), plants lost (loss). */
  n?: number | null;
  /** Written by the app (a place removed, a rename) or by a place-wide action (Water all), not by the grower looking at this plant: it never counts as the plant being seen (round twenty-four, 3). */
  auto?: boolean | null;
  /** The plants a pot-up made, by id: the line names them by their current numbers, so a renumbering after a merge does not leave it naming the wrong plant (round fifty-two, 4). */
  plants?: string[] | null;
  /**
   * On a pollinate line, the pollen parent by its record id (round eighty-seven, F4): the line's own plant (`acc`) is the
   * seed parent, so the line is a cross, seed parent first, dated by `d`. The cross is the seed lot a batch is sown from
   * (the batch's `cross`).
   */
  pollen?: string | null;
  /** On a graft line, the plant the scion was taken from, by its record id; the line's plant is the grafted plant (round eighty-seven, F4). */
  scion?: string | null;
  /** On a graft line, the plant the stock was, by its record id. */
  stock?: string | null;
  /** Round 138 (GROWERS 32 a): on a repot line, the medium it was repotted into ($core/medium), the line's day its date. */
  medStep?: string | null;
  medPct?: number | null;
  medParts?: string[] | null;
  medOther?: string | null;
  medPot?: string | null;
  medWhy?: string | null;
  /** Round 138 (GROWERS 32 b): on a cold line ($core/cold), the lowest temperature at the plant in °C, the roots then (dry, damp, wet) and the outcome (unharmed, marked, diedback, died); unset outcome reads "not said". */
  lowC?: number | null;
  roots?: string | null;
  outcome?: string | null;
  /** Round 394: on a repot line that set the plant's medium and on a death line, the plant's values before it of the fields it set, null where unset ($core/line-undo): removing the line puts them back. */
  was?: Record<string, unknown> | null;
}

export interface Taxon {
  id: string; // slug
  name: string;
  gbifKey?: number | null;
  myNotes?: string | null;
  /** The stamp of the `myNotes` text the latest edit was made from, as `notesBase` is for a plant's notes (round fifty-nine). */
  myNotesBase?: string | null;
  /** On the grower's species list without a plant of it yet: wanted, or worth knowing more about. */
  followed?: boolean | null;
}

/** What a plant is, for records from before `nameKind` existed too. (Named nameKind because `kind` is the log's record type.) */
export const kindOf = (a: { nameKind?: string | null; cultivar?: string | null; taxonName: string }): 'species' | 'cultivar' | 'hybrid' =>
  a.nameKind === 'hybrid' || a.nameKind === 'cultivar' || a.nameKind === 'species' ? a.nameKind : a.cultivar ? (a.taxonName.includes(' ') ? 'cultivar' : 'hybrid') : 'species';

export const EVENT_LABEL: Record<EventType, string> = {
  acquire: 'Acquired',
  repot: 'Repotted',
  water: 'Watered',
  // Round 120 (MYPLANTS 28): looked at and not watered; it does not reset "since watered" (docs/PLAN-RECORD-FORMAT.md 1).
  dry: 'Looked at, left dry',
  feed: 'Fed',
  treat: 'Treated',
  prune: 'Pruned',
  flower: 'Flowered',
  pollinate: 'Pollinated',
  fruit: 'Set fruit',
  seed: 'Set seed',
  graft: 'Grafted',
  measure: 'Measured',
  move: 'Moved',
  note: 'Note',
  death: 'Died',
  propagate: 'Propagated',
  audit: 'Seen at a stock check',
  germinate: 'Germination count',
  potup: 'Potted up',
  loss: 'Lost',
  // Round 138 (GROWERS 32 b): the lowest temperature a night brought the plant ($core/cold).
  cold: 'Cold night'
};

/**
 * A sowing is any propagation batch: seed, spores (round 432), or a set of cuttings, offsets,
 * leaves, divisions or bulbils taken from one parent plant. It has its own
 * number, a timeline (germination counts, losses, pottings), and it mints
 * accessions when seedlings are potted up, so every plant raised here knows
 * its batch and every batch knows what it produced.
 */
export type PropMethod = 'seed' | 'spore' | 'cutting' | 'offset' | 'leaf' | 'division' | 'bulbil' | 'graft';
export type SowingStatus = 'active' | 'done' | 'failed';

export interface Sowing {
  /** Opaque identity (older records: the batch number itself). */
  id: string;
  /** The batch number people see, e.g. S2026-001. */
  no?: string | null;
  taxonName: string;
  taxonKey?: number | null;
  cultivar?: string | null;
  nameKind?: NameKind | null;
  parentage?: string | null;
  method: PropMethod;
  /** For vegetative methods: the accession the material came from. */
  parentAcc?: string | null;
  sown: string; // YYYY-MM-DD
  /** Seeds sown, or cuttings/offsets started; of spores, the pots sown (`inPots`). */
  count: number;
  /** Where the seed came from, the seller's lot code, and the collector's field number; the provenance the seed carries. */
  sourceFrom?: string | null;
  sourceRef?: string | null;
  /** The field number of the seed's collection (KK 1462), carried to every plant potted up as its own; the lot is the seller's and stays the plant's `sourceRef` (round twenty-eight, 4). */
  fieldNumber?: string | null;
  provenance?: Provenance | null;
  medium?: string | null;
  container?: string | null;
  /** Round 138 (GROWERS 32 a): the medium as a group beside the free-text `medium` ($core/medium); its pot is `container`. A plant potted up takes it unless the pot-up sets its own. */
  medStep?: string | null;
  medPct?: number | null;
  medParts?: string[] | null;
  medOther?: string | null;
  medWhy?: string | null;
  /** Pre-treatment: soak, GA3, smoke, scarified, stratified… */
  treatment?: string | null;
  bottomHeatC?: number | null;
  covered?: boolean | null;
  locationId?: string | null;
  status: SowingStatus;
  notes?: string | null;
  /** As on a plant: the stamp of the notes the latest edit was based on. */
  notesBase?: string | null;
  /** The cross this seed came from: a pollinate line's id, its plant the seed parent and its `pollen` the pollen parent (round eighty-seven, F4). */
  cross?: string | null;
  /** For a graft batch: the plant the stock was, by its record id; the scion's plant is `parentAcc` (round eighty-seven, F4). */
  stockAcc?: string | null;
}

export const PROP_METHODS: Array<{ k: PropMethod; label: string; unit: string; veg: boolean }> = [
  { k: 'seed', label: 'Seed', unit: 'seeds', veg: false },
  { k: 'spore', label: 'Spores', unit: 'pots', veg: false },
  { k: 'cutting', label: 'Cuttings', unit: 'cuttings', veg: true },
  { k: 'offset', label: 'Offsets / pups', unit: 'offsets', veg: true },
  { k: 'leaf', label: 'Leaf cuttings', unit: 'leaves', veg: true },
  { k: 'division', label: 'Division', unit: 'divisions', veg: true },
  { k: 'bulbil', label: 'Bulbils / bulblets', unit: 'bulbils', veg: true },
  { k: 'graft', label: 'Grafts', unit: 'scions', veg: true }
];

/**
 * Round 432: a method whose sowing cannot be counted one by one. Spores are dust: the batch's count is the pots sown, more
 * young plants than pots can come up, and no share is worked out of them.
 */
export const inPots = (method: string | null | undefined): boolean => method === 'spore';

/** How a plant added from one of the grower's own was taken from it (`motherAcc`): the vegetative methods a batch knows, but grafting, which is a graft line (round eighty-seven, F4). */
export const MOTHER_HOW = ['offset', 'cutting', 'division', 'leaf', 'bulbil'] as const;
export type MotherHow = (typeof MOTHER_HOW)[number];
export const MOTHER_HOW_LABEL: Record<MotherHow, string> = { offset: 'an offset', cutting: 'a cutting', division: 'a division', leaf: 'a leaf cutting', bulbil: 'a bulbil' };

export const MEASURES: Array<{ k: string; label: string; unit: string }> = [
  { k: 'diam', label: 'Diameter', unit: 'mm' },
  { k: 'h', label: 'Height', unit: 'mm' },
  { k: 'spread', label: 'Spread', unit: 'mm' },
  { k: 'caudex', label: 'Caudex', unit: 'mm' },
  { k: 'heads', label: 'Heads', unit: '' },
  { k: 'leaves', label: 'Leaves', unit: '' }
];

/**
 * Locations are a tree: Laundry room → Shelf 2 → Tray B for a hobbyist,
 * Glasshouse 3 → Bench 12 for a nursery. A plant lives at one node. Conditions
 * set on a node apply to everything below it unless a child overrides them.
 */
export type LocationKind = 'room' | 'shelf' | 'bench' | 'tray' | 'windowsill' | 'greenhouse' | 'coldframe' | 'garden' | 'outdoor' | 'other';

export interface Location {
  id: string;
  name: string;
  parentId?: string | null;
  type?: LocationKind | null;
  /** Inherited when null. */
  indoor?: boolean | null;
  /** Coldest the space gets, °C: a heater's set-point (`floorHeld` true) or what the space bottoms out at (`floorHeld` false or unset). The two read differently on a cold night (round forty, own). */
  floorC?: number | null;
  /** True when `floorC` is held by a heater: outside reaching it is the heater's job, not the plants'. Inherited with the floor. */
  floorHeld?: boolean | null;
  /** True when `floorC` is the room's temperature at night, no thermometer standing at the plant (round 359): every line that shows it says "room at night". Unset, as on every space saved before, means the coldest at the plant. Inherited with the floor; a heater's set-point (`floorHeld`) is said first. */
  floorRoom?: boolean | null;
  /** Light at plant level, µmol/m²/s, and hours per day, when known. */
  ppfd?: number | null;
  lightHours?: number | null;
  /** For outdoor or unheated spaces: where the forecast is read. Inherited when null. */
  lat?: number | null;
  lon?: number | null;
  altM?: number | null;
  /** Water about every this many days (round fifty-eight): what "due" means for plants here; inherited when null, 21 when nothing sets it. */
  waterDays?: number | null;
  /** Months (1 to 12) the plants here are kept dry on purpose: not due then. Inherited when null; an empty list sets none. */
  dryMonths?: number[] | null;
  notes?: string | null;
  sort?: number | null;
}

export const LOCATION_KINDS: Array<{ k: LocationKind; label: string }> = [
  { k: 'room', label: 'Room' },
  { k: 'shelf', label: 'Shelf' },
  { k: 'bench', label: 'Bench' },
  { k: 'tray', label: 'Tray' },
  { k: 'windowsill', label: 'Windowsill' },
  { k: 'greenhouse', label: 'Greenhouse' },
  { k: 'coldframe', label: 'Cold frame' },
  { k: 'garden', label: 'Garden bed' },
  { k: 'outdoor', label: 'Outdoors' },
  { k: 'other', label: 'Other' }
];

/** The number a plant is known by: its `acc`, or, for records made before identity and number were separate, its id. */
export const accNo = (a: { id: string; acc?: string | null }): string => a.acc ?? a.id;
/** The number a sowing batch is known by. */
export const sowNo = (s: { id: string; no?: string | null }): string => s.no ?? s.id;
