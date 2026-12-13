// `wrangler dev` keeps its KV and Durable Object state in .wrangler/state between runs, so the vault-creation counters
// carry over: the e2e suite creates vaults from one address and, on the third run of a day, met the per-address
// ceiling (round twenty-one, 2). The e2e web server clears that state before it starts.
import { rmSync, existsSync } from 'node:fs';
// Round 259: a folder named after it is cleared instead (WebKit's own server keeps its state in .wrangler/state-webkit).
const dir = process.argv[2] ?? '.wrangler/state';
if (!/^\.wrangler\/state(-[a-z]+)?$/.test(dir)) throw new Error(`fresh-state: ${dir} is not a test server's state folder`);
if (existsSync(dir)) rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
