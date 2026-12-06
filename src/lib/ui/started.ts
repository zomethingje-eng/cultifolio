/** Round 214, fixed after merge7's gate b: whether the app has started on this page. The root layout's onMount sets it,
 *  after every component of the first page has mounted, so a control drawn in the server's first paint starts as its
 *  fallback (a link or a form) and swaps to its button once mounted, as round 214 wants; a control drawn on a client-side
 *  navigation, long after the start, is the button from its first frame. Swapping on every navigation laid the species
 *  page out twice in the frame its charts measure, and WebKit threw "ResizeObserver loop completed with undelivered
 *  notifications" (r86m, 5 of 10 in webkit and phone-webkit). */
export const app = { started: false };
