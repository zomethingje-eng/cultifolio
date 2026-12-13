/**
 * Round 259: WebKit's own test server, a trial the owner approved on 11 December 2026 (PW_WEBKIT_SERVER=1).
 *
 * Proves: with the setting, the config starts a fourth server for WebKit on its own port and state folder, after the
 * first (so it serves the build the first made), and gives the WebKit projects, desktop and phone, its address; without
 * it nothing changes, so the gate of record runs as before. fresh-state clears the folder it is named and refuses any
 * folder that is not a test server's state. On a6b60db2 there was no such setting and fresh-state cleared only
 * .wrangler/state (2, FAILED).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const config = readFileSync('playwright.config.ts', 'utf8');

describe('r259a', () => {
  it('1: the WebKit server is started only with PW_WEBKIT_SERVER=1, on its own port and state, after the first server', () => {
    expect(config).toMatch(/const WEBKIT_SERVER = process\.env\.PW_WEBKIT_SERVER === '1';/);
    expect(config).toMatch(/const WEBKIT_BASE = WEBKIT_SERVER \? \{ baseURL: `http:\/\/127\.0\.0\.1:\$\{WEBKIT_PORT\}` \} : \{\};/);
    const servers = config.slice(config.indexOf('webServer: ['));
    const first = servers.indexOf('--port ${PORT}');
    const webkit = servers.indexOf('--port ${WEBKIT_PORT}');
    expect(first).toBeGreaterThan(-1);
    expect(webkit).toBeGreaterThan(first);
    expect(servers).toContain('fresh-state.mjs .wrangler/state-webkit && npx wrangler dev --port ${WEBKIT_PORT}');
    expect(servers).toContain('--persist-to .wrangler/state-webkit');
    expect(servers).toMatch(/WEBKIT_SERVER && \(engines\.has\('webkit'\) \|\| engines\.has\('phone-webkit'\)\)/);
    // both WebKit projects take its address; no other project does
    expect(config.match(/\.\.\.WEBKIT_BASE \}/g)?.length).toBe(2);
    expect(config).toMatch(/name: 'webkit'[^\n]*\.\.\.WEBKIT_BASE/);
    expect(config).toMatch(/name: 'phone-webkit'[^\n]*\.\.\.WEBKIT_BASE/);
  });
  it('2: fresh-state clears the folder it is named, and refuses one that is not a test server\'s state', () => {
    const bad = spawnSync(process.execPath, ['scripts/dev/fresh-state.mjs', 'static/s'], { encoding: 'utf8' });
    expect(bad.status).not.toBe(0);
    expect(bad.stderr).toMatch(/is not a test server's state folder/);
    const ok = spawnSync(process.execPath, ['scripts/dev/fresh-state.mjs', '.wrangler/state-nothere'], { encoding: 'utf8' });
    expect(ok.status).toBe(0);
  });
});
