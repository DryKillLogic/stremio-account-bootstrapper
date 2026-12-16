import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as nuvio from './nuvioApi';

// Records what each call sends; the apikey header is left out on purpose,
// since in dev mode it carries the developer's own key.
const sent: any[] = [];

beforeEach(() => {
  sent.length = 0;
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const headers = new Headers(init.headers);
    sent.push({
      method: init.method ?? 'GET',
      path: new URL(url, 'https://base.invalid').pathname,
      query: new URL(url, 'https://base.invalid').search,
      authorization: headers.get('authorization'),
      contentType: headers.get('content-type'),
      body: init.body ? JSON.parse(String(init.body)) : undefined
    });
    return new Response('[]');
  });
});

afterEach(() => vi.unstubAllGlobals());

const addons = [
  { transportUrl: 'https://a.example/manifest.json', manifest: { name: 'A' } },
  { url: 'https://b.example/manifest.json', name: 'B', enabled: false },
  { manifest: { name: 'no url' } }
];

it.each([
  ['getAddonCollection', () => nuvio.getAddonCollection('token', 2)],
  ['setAddonCollection', () => nuvio.setAddonCollection(addons, 'token', 2)],
  ['syncCollections', () => nuvio.syncCollections([{ id: 1 }], 'token', 2)],
  ['syncPullProfiles', () => nuvio.syncPullProfiles('token')],
  ['syncPullProfileSettings', () => nuvio.syncPullProfileSettings('token', 2)],
  [
    'syncPushProfileSettings',
    () => nuvio.syncPushProfileSettings({ version: 3 }, 'token', 2)
  ],
  ['loginUser', () => nuvio.loginUser('me@example.com', 'pw')],
  ['createUser', () => nuvio.createUser('me@example.com', 'pw')]
])('%s sends the expected request', async (_name, call) => {
  await call();
  expect(sent).toMatchSnapshot();
});
