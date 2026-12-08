// The browser tests' stand-in for the internet (round 243; playwright.config.ts, OFFLINE). Every browser under test sends
// every address but the test server's here as its proxy, and every request is answered at once with 502 and closed, a
// CONNECT for an https address too: a page under test never waits on a real host. A closed port did the same in Chromium
// and Firefox, but WebKit on Windows took about 2 s to give up on each refused connection, one after another (nine
// photographs, 18.5 s). Usage: node scripts/dev/no-internet.mjs <port>
import { createServer } from 'node:http';

const port = Number(process.argv[2]);
if (!Number.isInteger(port) || port <= 0) { console.error('no-internet: give a port'); process.exit(2); }

const server = createServer((req, res) => {
  // Its own front page (the run waits for it to answer, as for the test servers): asked directly, by a path.
  if (req.url?.startsWith('/')) { res.writeHead(200, { 'content-type': 'text/plain', connection: 'close' }); res.end('no-internet'); return; }
  // Through it as a proxy, an absolute address: refused at once.
  res.writeHead(502, { 'content-type': 'text/plain', 'content-length': '0', connection: 'close' });
  res.end();
});
server.on('connect', (_req, socket) => {
  socket.on('error', () => {});
  socket.end('HTTP/1.1 502 Bad Gateway\r\ncontent-length: 0\r\nconnection: close\r\n\r\n');
});
server.on('clientError', (_e, socket) => { socket.destroy(); });
server.listen(port, '127.0.0.1', () => console.log(`no-internet: every outside address answered 502 on 127.0.0.1:${port}`));
