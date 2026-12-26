/** What is left of day one's four things, in words (round 419): it had said "4 things left of four". */
export const leftWords = (left: number): string => (left >= 4 ? 'four things' : `${['', 'one', 'two', 'three'][left]} of four things left`);
