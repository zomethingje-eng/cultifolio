// The browser tests' stand-in for the internet (round 243; playwright.config.ts, OFFLINE). Every browser under test sends
// every address but the test server's here as its proxy, and every request is answered at once with 502 and closed, a
// CONNECT for an https address too: a page under test never waits on a real host. A closed port did the same in Chromium
// and Firefox, but WebKit on Windows took about 2 s to give up on each refused connection, one after another (nine
// photographs, 18.5 s). Usage: node scripts/dev/no-internet.mjs <port>
//
// Round 319 (the guard GATE-FAILURES owed since 17 December, the coordinator's yes of 18 December): the photograph hosts
// are answered, not refused. A refusal, at once or by a route's 404, still lands before or after the page's first paint as
// the run's timing has it, and a failed photograph is drawn otherwise than a loaded one, so a test's outcome hung on the
// timing (r305c, r67v V10). Every request to a photograph host (PHOTO_HOSTS) now has one answer, the same in every run: the
// fixed 4:3 photograph tests/e2e/fixtures/photograph-4x3.jpg (800 × 600), whatever the address asks. An https address is
// answered through its CONNECT tunnel under a certificate made here at start (a throwaway P-256 key, never written to disk);
// the browsers take it because the suite sets `ignoreHTTPSErrors` (playwright.config.ts). Every other address is refused
// as before. A spec's own page.route answers before the proxy is asked, so a spec that wants a failure routes it.
import { createServer } from 'node:http';
import { TLSSocket, createSecureContext } from 'node:tls';
import { generateKeyPairSync, sign, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';

const port = Number(process.argv[2]);
if (!Number.isInteger(port) || port <= 0) { console.error('no-internet: give a port'); process.exit(2); }

/** The hosts whose every address is a photograph the pages draw: the site's copies, iNaturalist's open data and Commons. */
const PHOTO_HOSTS = ['img.cultifolio.com', 'inaturalist-open-data.s3.amazonaws.com', 'static.inaturalist.org', 'upload.wikimedia.org'];
const PHOTO = readFileSync(new URL('../../tests/e2e/fixtures/photograph-4x3.jpg', import.meta.url));

// A self-signed certificate for the photograph hosts, written as DER here (node makes keys and signatures, not certificates).
const der = (tag, ...parts) => {
  const body = Buffer.concat(parts);
  const n = body.length;
  const len = n < 0x80 ? Buffer.from([n]) : n < 0x100 ? Buffer.from([0x81, n]) : Buffer.from([0x82, n >> 8, n & 0xff]);
  return Buffer.concat([Buffer.from([tag]), len, body]);
};
const seq = (...p) => der(0x30, ...p);
const oid = (s) => {
  const [a, b, ...rest] = s.split('.').map(Number);
  const out = [40 * a + b];
  for (const v of rest) { const bytes = [v & 0x7f]; let x = v >> 7; while (x) { bytes.unshift((x & 0x7f) | 0x80); x >>= 7; } out.push(...bytes); }
  return der(0x06, Buffer.from(out));
};
const utc = (d) => der(0x17, Buffer.from(d.toISOString().replace(/[-:T]/g, '').slice(2, 14) + 'Z'));
function certificate() {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const ecdsaSha256 = seq(oid('1.2.840.10045.4.3.2'));
  const name = seq(der(0x31, seq(oid('2.5.4.3'), der(0x0c, Buffer.from('cultifolio test photographs')))));
  const now = Date.now();
  const san = seq(oid('2.5.29.17'), der(0x04, seq(...PHOTO_HOSTS.map((h) => der(0x82, Buffer.from(h))))));
  // A DER INTEGER is minimal: positive (the top bit clear) and, past one byte, never a leading zero byte before a byte
  // under 0x80. Clearing the top bit alone left a 0x00 first byte about one start in 256, which OpenSSL refuses
  // ("illegal padding", ERR_OSSL_ASN1_ILLEGAL_PADDING): the server did not start, and the gate's shard failed (round 344's
  // gate, 00119609, files 1/1). The first byte is now 0x40 to 0x7f.
  const serial = randomBytes(8); serial[0] = (serial[0] & 0x3f) | 0x40;
  const tbs = seq(der(0xa0, der(0x02, Buffer.from([2]))), der(0x02, serial), ecdsaSha256, name, seq(utc(new Date(now - 86_400_000)), utc(new Date(now + 30 * 86_400_000))), name, publicKey.export({ type: 'spki', format: 'der' }), der(0xa3, seq(san)));
  const sig = sign('sha256', tbs, { key: privateKey, dsaEncoding: 'der' });
  const cert = seq(tbs, ecdsaSha256, der(0x03, Buffer.from([0]), sig));
  return { key: privateKey.export({ type: 'pkcs8', format: 'pem' }), cert: `-----BEGIN CERTIFICATE-----\n${cert.toString('base64').replace(/.{64}/g, '$&\n')}\n-----END CERTIFICATE-----\n` };
}
const context = createSecureContext(certificate());

const photoHost = (host) => PHOTO_HOSTS.includes(String(host).toLowerCase().replace(/:\d+$/, ''));
const answerPhoto = (res) => { res.writeHead(200, { 'content-type': 'image/jpeg', 'content-length': PHOTO.length, 'cache-control': 'no-store', 'access-control-allow-origin': '*', connection: 'close' }); res.end(PHOTO); };
const refuse = (res) => { res.writeHead(502, { 'content-type': 'text/plain', 'content-length': '0', connection: 'close' }); res.end(); };
/** The photographs' own server, behind each CONNECT tunnel to a photograph host. */
const photos = createServer((_req, res) => answerPhoto(res));
photos.on('clientError', (_e, socket) => { socket.destroy(); });

const server = createServer((req, res) => {
  // Its own front page (the run waits for it to answer, as for the test servers): asked directly, by a path.
  if (req.url?.startsWith('/')) { res.writeHead(200, { 'content-type': 'text/plain', connection: 'close' }); res.end('no-internet'); return; }
  // Through it as a proxy, an absolute address: a photograph host's answered, any other refused at once.
  let host = '';
  try { host = new URL(req.url ?? '').host; } catch { /* not an address */ }
  if (photoHost(host)) answerPhoto(res); else refuse(res);
});
server.on('connect', (req, socket) => {
  socket.on('error', () => {});
  if (!photoHost(req.url)) { socket.end('HTTP/1.1 502 Bad Gateway\r\ncontent-length: 0\r\nconnection: close\r\n\r\n'); return; }
  socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
  const tls = new TLSSocket(socket, { isServer: true, secureContext: context, ALPNProtocols: ['http/1.1'] });
  tls.on('error', () => socket.destroy());
  photos.emit('connection', tls);
});
server.on('clientError', (_e, socket) => { socket.destroy(); });
server.listen(port, '127.0.0.1', () => console.log(`no-internet: every outside address answered 502 on 127.0.0.1:${port}, but the photograph hosts' (${PHOTO_HOSTS.join(', ')}), answered with one fixed photograph`));
