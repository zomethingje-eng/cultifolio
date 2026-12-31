# Round 452

**Plants looked at lately.** The owner's yes of 31 December 2026 (UTC). The empty search box lists the last eight species pages opened on this device, the latest first, over the recent searches.

- Kept in the browser's own storage (`cultifolio.lookedAt`): name, English name, address. Never sent. /about/privacy lists it.
- The page the reader is on is not listed. A plant looked at is not listed a second time as a search.
- "Clear plants looked at" empties it; "Clear recent searches" leaves it as it is.
- A browser that refuses storage keeps none, and the page is as it was.

**Room.** "How it is made" had 832 bytes left. The part of the layout that acts only on an open collection (`GrowLate`: the backup line, the browser's promise to keep the data, the iPhone sheet) is now asked for when a collection opens. Its scripts, and those of the layout's other late parts, are not announced to the browser first (`vite.config.ts`): Safari's engine warned of them as not used (docs/GATE-FAILURES.md).

**Tests.** r452a, browser: 1 and 2 FAILED on round 450's commit (no such list); 3, on a broken or refused storage, passes there too.
