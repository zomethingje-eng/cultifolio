/**
 * Round 193 (the review hand-off's 65.14): the one reason for taking a report down that its author may answer, by
 * correcting the report and posting it again, when it waits to be read. Shared by the desk, the server's list of reasons
 * (src/lib/server/growers-do.ts, DOWN_REASONS) and the author's own pages. Pure.
 */
export const SLIP = 'a slip, please correct';
/** Round 413 (the reviewer's reply 108): a report of too little is its author's to add to, as a slip is theirs to correct. */
export const TOO_LITTLE = 'it says too little to use, such as nothing of what you do or what happened';
/** Taken down for a reason its author may answer: the report opens under its draft and is posted again at the same address. */
export const sentBack = (reason: string | null | undefined): boolean => reason === SLIP || reason === TOO_LITTLE;
