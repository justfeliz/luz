import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('@/lib/error-capture', () => ({ consumeLastCapturedError: vi.fn() }));
import server from '../server';

describe('Vercel backend forwarding', () => {
  beforeEach(() => { vi.stubEnv('VERCEL', '1'); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
  it('uses the live backend for checkout and keeps the admin bearer intact', async () => {
    const upstream = vi.fn().mockResolvedValue(new Response('ok'));
    vi.stubGlobal('fetch', upstream);
    const result = await server.fetch(new Request('https://www.oforninho.site/_serverFn/test', {
      method: 'POST', headers: { origin: 'https://www.oforninho.site', authorization: 'Bearer test-session', 'x-visitor-country': 'BR', 'x-vercel-ip-country': 'DE', 'x-real-ip': '192.0.2.1' }, body: 'serialized-rpc',
    }), {}, {});
    expect(result.status).toBe(200);
    const call = upstream.mock.calls[0];
    if (!call) throw new Error('Missing forwarded call');
    expect(call[0]).toBe('https://dingobel.lovable.app/_serverFn/test');
    const init = call[1] as RequestInit;
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer test-session');
    expect(headers.get('origin')).toBe('https://dingobel.lovable.app');
    expect(headers.get('x-visitor-country')).toBe('DE');
    expect(headers.get('x-visitor-ip')).toBe('192.0.2.1');
  });
  it('rejects cross-site calls before rewriting their origin', async () => {
    const upstream = vi.fn(); vi.stubGlobal('fetch', upstream);
    const result = await server.fetch(new Request('https://www.oforninho.site/_serverFn/test', { method: 'POST', headers: { origin: 'https://attacker.example' } }), {}, {});
    expect(result.status).toBe(403);
    expect(upstream).not.toHaveBeenCalled();
  });
  it('reports a recoverable backend failure instead of a broken page', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Unavailable')));
    const result = await server.fetch(new Request('https://www.oforninho.site/_serverFn/test'), {}, {});
    expect(result.status).toBe(503);
    expect(result.headers.get('cache-control')).toBe('no-store');
  });
  it('returns the Vercel edge country and host without caching visitor location', async () => {
    const result = await server.fetch(new Request('https://www.oforninho.site/__geo', { headers: { 'x-vercel-ip-country': 'BR' } }), {}, {});
    expect(await result.json()).toEqual({ host: 'www.oforninho.site', loc: 'BR' });
    expect(result.headers.get('cache-control')).toBe('no-store');
  });
});