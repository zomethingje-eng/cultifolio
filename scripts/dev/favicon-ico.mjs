// Round 188 (the review hand-off's 73.12): /favicon.ico answered 404, and several crawlers and Safari ask for it whatever
// the page links. This draws static/app/favicon.svg at 32 × 32 in Playwright's Chromium (no image library: package.json is
// the owner's) and writes the PNG inside an ICO container, the one image an .ico holds, to static/app/favicon.ico.
// Run again when favicon.svg changes: node scripts/dev/favicon-ico.mjs
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';

const svg = readFileSync('static/app/favicon.svg', 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 32, height: 32 }, deviceScaleFactor: 1 });
await page.setContent(`<html><body style="margin:0;background:transparent"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" width="32" height="32" style="display:block"></body></html>`);
await page.locator('img').evaluate((im) => im.decode());
const png = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: 32, height: 32 } });
await browser.close();

// ICONDIR (6 bytes) and one ICONDIRENTRY (16 bytes), then the PNG as the image.
const head = Buffer.alloc(22);
head.writeUInt16LE(0, 0); // reserved
head.writeUInt16LE(1, 2); // an icon
head.writeUInt16LE(1, 4); // one image
head.writeUInt8(32, 6); // width
head.writeUInt8(32, 7); // height
head.writeUInt8(0, 8); // no palette
head.writeUInt8(0, 9); // reserved
head.writeUInt16LE(1, 10); // colour planes
head.writeUInt16LE(32, 12); // bits a pixel
head.writeUInt32LE(png.length, 14); // the image's bytes
head.writeUInt32LE(22, 18); // where it starts
writeFileSync('static/app/favicon.ico', Buffer.concat([head, png]));
console.log(`favicon-ico: read static/app/favicon.svg; wrote static/app/favicon.ico (${22 + png.length} bytes, one 32 × 32 PNG)`);
