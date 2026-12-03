/**
 * Round 169 (the review hand-off's round 61, item 2; rule 7): the example collection's plants are nobody's, so a report
 * from its invented record cannot be posted. The client's post call refuses in the example tab before anything is sent,
 * so no door (the form, an offer, a link) reaches the server from there. The form and the offers are held by r169c.
 *
 * On fb53d01: FAILED (sendReport asked the server whatever the tab).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('posting from the example collection', () => {
  it('the post call refuses there and sends nothing', async () => {
    vi.stubGlobal('sessionStorage', { getItem: (k: string) => (k === 'cultifolio.demo' ? '1' : null), setItem() {}, removeItem() {} });
    const sent = vi.fn(async () => new Response('{}'));
    vi.stubGlobal('fetch', sent);
    vi.resetModules();
    const { sendReport, EXAMPLE_NO_POST } = await import('$lib/growers/client');
    const r = await sendReport({} as never, 'Someone', null);
    expect(r).toEqual({ status: 0, body: { ok: false, error: EXAMPLE_NO_POST } });
    expect(EXAMPLE_NO_POST).toBe("This is the example's plant. Leave the example and write from your own.");
    expect(sent).not.toHaveBeenCalled();
  });
});
