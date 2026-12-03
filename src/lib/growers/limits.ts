/**
 * Growers' reports (round 140; GROWERS round 34 d), counted in the object named "growers" as sync's are in theirs: a
 * refusal says which limit, and that it lifts at midnight UTC. Addresses are kept for counting only, two days at most.
 */
/** Reports a grower may post or change in a UTC day. */
export const GROWER_POSTS_PER_DAY = 10;
/** New growers from one address in a day (a /48 or IPv4 /24 counts NET_FACTOR times), as new vaults are. */
export const NEW_GROWERS_PER_ADDRESS = 5;
/** Reports in all: a ceiling, as vaults have, so the store cannot be filled. */
export const GROWER_REPORTS_MAX = 50_000;
/** Helpful marks and flags from one address in a day. */
export const GROWER_HELPFUL_PER_DAY = 60;
export const GROWER_FLAGS_PER_DAY = 10;
/** "Report a problem with this page" (round 145; GROWERS 44 b): reports from one address in a day, as flags are, and those
 * waiting for the editor at most, so the store cannot be filled. */
export const PROBLEMS_PER_DAY = 10;
export const PROBLEMS_WAITING_MAX = 5_000;
/** Flags from growers with an accepted report that hide a report until the editor looks. */
export const FLAGS_TO_HIDE = 3;
/** A report's document and its photograph, at most. */
export const GROWER_DOC_BYTES = 16_000;
export const GROWER_PHOTO_BYTES = 1_500_000;
/** Round 173 (the review hand-off's 64.8): a withdrawn report's text is kept this many days, then deleted; its address still says "withdrawn". */
export const WITHDRAWN_TEXT_DAYS = 30;
/** Round 173: the earlier texts a report keeps, the newest; an older one goes when a change would keep more. */
export const REVISIONS_KEPT = 20;
