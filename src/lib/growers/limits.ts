/**
 * Growers' reports (round 140; GROWERS round 34 d), counted in the object named "growers" as sync's are in theirs: a
 * refusal says which limit, and that it lifts at midnight UTC. Addresses are kept for counting only, two days at most.
 */
/** Reports a grower may post or change in a UTC day. */
export const GROWER_POSTS_PER_DAY = 10;
/** New growers from one address in a day (a /48 or IPv4 /24 counts NET_FACTOR times), as new vaults are. */
export const NEW_GROWERS_PER_ADDRESS = 5;
/** Reports in all: a ceiling, as vaults have, so the store cannot be filled. Since round 193 (the review hand-off's 65.6)
 *  it counts the reports waiting, held or live, so a report withdrawn or taken down gives its place back. */
export const GROWER_REPORTS_MAX = 50_000;
/** Round 193 (65.6): reports a grower with none accepted may have waiting for the editor; the next waits until one is read. */
export const NEW_GROWER_WAITING = 3;
/** Round 193 (65.6): reports waiting or held for the editor in all; a post that would wait beyond it is refused for now. */
export const WAITING_MAX = 2_000;
/** Round 193 (65.6, 65.14): the desk's lists, a page at a time. */
export const DESK_PAGE = 50;
/** Round 193 (65.14): a grower's photographs accepted before the desk offers to trust the next ones (the editor decides). */
export const TRUST_OFFER_AFTER = 3;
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
/**
 * When a withdrawn report's photograph and text go, in one sentence the posting terms and /about/how both print
 * (round 257; OUTSIDE 101, 2): the text goes on the first post, withdrawal or visit to the editor's desk of a day past
 * the thirty, which on a quiet site is later than thirty days (there is no scheduled sweep: it would need a cron in
 * wrangler.jsonc).
 */
export const WITHDRAWN_TEXT_WORDS = `Its photograph is deleted at once; its text on the first post, withdrawal or editor's visit once ${WITHDRAWN_TEXT_DAYS} days have passed, so on a quiet site a little later.`;
/** Round 173: the earlier texts a report keeps, the newest; an older one goes when a change would keep more. */
export const REVISIONS_KEPT = 20;
/** Round 411: how many of the newest first reports the front page chooses its one card among; each is one read of its species' reports. */
export const FRONT_FROM = 8;
