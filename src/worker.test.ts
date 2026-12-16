import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from './worker';

const upstream: { url: string; method: string; headers: Headers }[] = [];

const env = {
  NUVIO_API_KEY: 'server-key',
  ASSETS: {
    fetch: async (input: RequestInfo | URL) =>
      new URL(input instanceof Request ? input.url : String(input)).pathname ===
      '/index.html'
        ? new Response('index')
        : new Response('missing', { status: 404 })
  }
};

const call = (method: string, path: string, headers: HeadersInit = {}) =>
  worker.fetch(
    new Request(`https://app.example${path}`, {
      method,
      headers,
      body: method === 'POST' ? '{}' : undefined
    }),
    env
  );

beforeEach(() => {
  upstream.length = 0;
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    upstream.push({
      url,
      method: init.method!,
      headers: new Headers(init.headers)
    });
    return new Response('{}', {
      headers: { 'content-type': 'application/json', 'set-cookie': 'sid=1' }
    });
  });
});

afterEach(() => vi.unstubAllGlobals());

describe('Nuvio proxy', () => {
  it.each([
    ['GET', '/rest/v1/addons?select=*&profile_id=eq.2&order=sort_order'],
    ['POST', '/auth/v1/token?grant_type=password'],
    ['POST', '/auth/v1/signup'],
    ['POST', '/rest/v1/rpc/sync_push_addons'],
    ['POST', '/rest/v1/rpc/sync_push_collections'],
    ['POST', '/rest/v1/rpc/sync_pull_profiles'],
    ['POST', '/rest/v1/rpc/sync_pull_profile_settings_blob'],
    ['POST', '/rest/v1/rpc/sync_push_profile_settings_blob']
  ])('forwards %s %s with the server key', async (method, path) => {
    const res = await call(method, `/api/nuvio${path}`);
    expect(res.status).toBe(200);
    expect(upstream).toHaveLength(1);
    expect(upstream[0]!.url).toBe(`https://api.nuvio.tv${path}`);
    expect(upstream[0]!.headers.get('apikey')).toBe('server-key');
  });

  it.each([
    ['DELETE', '/rest/v1/addons'],
    ['GET', '/rest/v1/profiles'],
    ['POST', '/rest/v1/rpc/anything_else'],
    ['GET', '/auth/v1/admin/users'],
    ['POST', '/rest/v1/rpc/sync_push_addons/../../admin']
  ])('refuses %s %s without calling Nuvio', async (method, path) => {
    const res = await call(method, `/api/nuvio${path}`);
    expect(res.status).toBe(404);
    expect(upstream).toHaveLength(0);
  });

  it('forwards only the needed headers and drops set-cookie', async () => {
    const res = await call('POST', '/api/nuvio/rest/v1/rpc/sync_push_addons', {
      authorization: 'Bearer user',
      'content-type': 'application/json',
      cookie: 'session=1',
      'x-forwarded-for': '1.2.3.4'
    });
    const sent = Object.fromEntries(upstream[0]!.headers);
    expect(sent).toEqual({
      apikey: 'server-key',
      authorization: 'Bearer user',
      'content-type': 'application/json'
    });
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('answers 500 when the server key is not configured', async () => {
    const res = await worker.fetch(
      new Request('https://app.example/api/nuvio/auth/v1/signup', {
        method: 'POST'
      }),
      { ...env, NUVIO_API_KEY: undefined }
    );
    expect(res.status).toBe(500);
  });
});

describe('static assets', () => {
  it('serves index.html for an unknown page route', async () => {
    const res = await call('GET', '/some/page', { accept: 'text/html' });
    expect(await res.text()).toBe('index');
  });

  it('keeps a 404 for a missing file', async () => {
    const res = await call('GET', '/missing.js', { accept: 'text/html' });
    expect(res.status).toBe(404);
  });
});
