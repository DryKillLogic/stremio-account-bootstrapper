import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import presetJson from '../../public/preset.json';
import { buildPresetService } from './buildPresetService';
import type { DebridEntry } from './addons';
import { getDataTransportUrl } from '../utils/transportUrl';

// The remote services are mocked: each mock records what it was sent so the
// snapshots also cover the payloads, and the tests never touch the network.
const calls = vi.hoisted(() => ({
  aiometadata: [] as any[],
  mediafusion: [] as any[],
  aiostreams: [] as any[],
  stremthru: [] as any[]
}));

// What StremThru answers next, one item per call: a manifest, null (no manifest) or an
// error. When the list is empty it answers with a manifest.
const stremthruAnswers = vi.hoisted(() => [] as (object | null | Error)[]);

// The services set here fail on their next call.
const failing = vi.hoisted(() => new Set<string>());

vi.mock('../api/aioMetadataApi', () => ({
  getAddonConfig: async (payload: any) => {
    calls.aiometadata.push(payload);
    if (failing.delete('aiometadata')) throw new Error('AIOMetadata is down');
    return {
      transportUrl: 'https://aiometadata.test/manifest.json',
      manifest: { id: 'aiometadata', name: 'from-server' }
    };
  }
}));

vi.mock('../api/mediafusionApi', () => ({
  getAddonConfig: async (config: any) => {
    calls.mediafusion.push(config);
    if (failing.delete('mediafusion')) throw new Error('MediaFusion is down');
    return 'https://mediafusion.test/encrypted/manifest.json';
  }
}));

vi.mock('../api/aioStreamsApi', () => ({
  getTemplate: async () => ({
    metadata: { inputs: [] },
    config: {
      presets: [
        { type: 'mediafusion', instanceId: 'mf', enabled: false },
        { type: 'webstreamr', instanceId: 'old', enabled: true }
      ]
    }
  }),
  getAddonConfig: async (template: any) => {
    calls.aiostreams.push(template);
    return {
      transportUrl: 'https://aiostreams.test/manifest.json',
      manifest: { id: 'aiostreams', name: 'from-server' }
    };
  }
}));

vi.mock('../api/stremthruApi', () => ({
  getAddonConfig: async (transportUrl: string) => {
    calls.stremthru.push(transportUrl);
    const answer = stremthruAnswers.length
      ? stremthruAnswers.shift()
      : { id: 'stremthru.store', name: 'StremThru Store' };
    if (answer instanceof Error) throw answer;
    return answer;
  }
}));

const PRESETS = Object.keys(presetJson.presets);
const LANGUAGES = Object.keys(presetJson.languages);

const DEBRID: Record<string, DebridEntry[]> = {
  none: [],
  realdebrid: [{ service: 'realdebrid', key: 'A'.repeat(52) }],
  torbox: [{ service: 'torbox', key: '0f1e2d3c-aaaa-bbbb-cccc-1234567890ab' }],
  'torbox+premiumize': [
    { service: 'torbox', key: '0f1e2d3c-aaaa-bbbb-cccc-1234567890ab' },
    { service: 'premiumize', key: 'abcdef0123456789' }
  ],
  offcloud: [{ service: 'offcloud', key: 'ABCdef0123456789' }]
};

function build(overrides: Record<string, any> = {}) {
  return buildPresetService({
    preset: 'standard',
    language: 'en',
    extras: [],
    customAddons: [],
    options: [],
    maxSize: '',
    debridEntries: DEBRID.torbox,
    password: 'test-password',
    platform: 'stremio',
    ...overrides
  });
}

/** What a user ends up with: each addon's key, URL and name, in order. */
function summarize(result: Awaited<ReturnType<typeof build>>) {
  return {
    addons: Object.entries(result.presetConfig).map(
      ([key, addon]: [string, any]) => ({
        key,
        url: addon.transportUrl,
        name: addon.manifest?.name
      })
    ),
    debridServiceName: result.debridServiceName,
    collections: result.collections.map((c: any) => c.title),
    errors: result.errors,
    sent: {
      aiometadata: calls.aiometadata.map((p) => ({
        language: p.config.language,
        ageRating: p.config.ageRating,
        apiKeys: p.config.apiKeys,
        catalogs: p.config.catalogs?.length
      })),
      mediafusion: calls.mediafusion.map((c) => ({
        language_sorting: c.language_sorting?.slice(0, 3),
        selected_resolutions: c.selected_resolutions,
        max_size: c.max_size,
        streaming_providers: c.streaming_providers?.map((p: any) => [
          p.service,
          p.token,
          p.only_show_cached_streams
        ])
      })),
      aiostreams: calls.aiostreams.map((t) => ({
        presets: t.config.presets.map((p: any) => [
          p.type,
          p.instanceId,
          p.enabled,
          p.options?.name,
          p.options?.manifestUrl ?? p.options?.url,
          p.options?.providers
        ]),
        services: t.config.services,
        size: t.config.size,
        excludeUncached: t.config.excludeUncached,
        tmdbApiKey: t.config.tmdbApiKey,
        titleMatching: t.config.titleMatching
      })),
      stremthru: calls.stremthru
    }
  };
}

beforeEach(() => {
  for (const list of Object.values(calls)) list.length = 0;
  stremthruAnswers.length = 0;
  failing.clear();
  vi.stubGlobal('fetch', async (url: string) => {
    if (url === '/preset.json') {
      return new Response(JSON.stringify(presetJson));
    }
    if (url === 'https://custom.example/manifest.json') {
      return new Response(JSON.stringify({ id: 'custom', name: 'Custom' }));
    }
    throw new Error(`unexpected request: ${url}`);
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('buildPresetService', () => {
  describe.each(PRESETS)('preset %s', (preset) => {
    it.each(LANGUAGES)('language %s with TorBox', async (language) => {
      expect(summarize(await build({ preset, language }))).toMatchSnapshot();
    });

    it.each(Object.keys(DEBRID))('English with %s', async (debrid) => {
      const debridEntries = DEBRID[debrid];
      expect(
        summarize(await build({ preset, debridEntries }))
      ).toMatchSnapshot();
    });
  });

  it.each(['standard', 'full', 'allinone'])(
    '%s with every option, a size limit and advanced keys',
    async (preset) => {
      const result = await build({
        preset,
        language: 'es-MX',
        options: ['no4k', 'cached'],
        maxSize: 15,
        advanced: { rpdbKey: 'rpdb-key', tmdbKey: 'tmdb-key' },
        debridEntries: DEBRID['torbox+premiumize']
      });
      expect(summarize(result)).toMatchSnapshot();
    }
  );

  describe.each(['standard', 'allinone'])(
    'preset %s region addons',
    (preset) => {
      it.each(
        ['es-ES', 'es-MX', 'pt-BR'].flatMap((language) =>
          ['none', 'realdebrid'].map((debrid) => [language, debrid])
        )
      )('%s with %s', async (language, debrid) => {
        const debridEntries = DEBRID[debrid];
        expect(
          summarize(await build({ preset, language, debridEntries }))
        ).toMatchSnapshot();
      });
    }
  );

  it.each(['standard', 'allinone'])('%s in kids mode', async (preset) => {
    expect(
      summarize(await build({ preset, options: ['kids'] }))
    ).toMatchSnapshot();
  });

  it.each(['standard', 'allinone'])('%s with Easynews', async (preset) => {
    const result = await build({
      preset,
      easynewsEntry: { username: 'user', password: 'pass' }
    });
    expect(summarize(result)).toMatchSnapshot();
  });

  it('Nuvio drops Cinemeta and Streailer and adds the TMDB collections', async () => {
    const result = await build({
      platform: 'nuvio',
      advanced: { tmdbKey: 'tmdb-key' }
    });
    expect(summarize(result)).toMatchSnapshot();
  });

  it('adds extras and custom addons, and reports a bad custom URL', async () => {
    const result = await build({
      extras: ['kitsu', 'stremthrustore'],
      customAddons: ['https://custom.example/manifest.json', 'not a url', '']
    });
    expect(summarize(result)).toMatchSnapshot();
  });

  const catalogCases: [string, string[]][] = [
    ...LANGUAGES.map((language): [string, string[]] => [language, []]),
    ['en', ['kids']]
  ];
  it.each(catalogCases)(
    'AIOMetadata catalog names for %s %j',
    async (language, options) => {
      await build({ language, options });
      expect(
        calls.aiometadata[0].config.catalogs.map((c: any) => c.name)
      ).toMatchSnapshot();
    }
  );

  it('ignores a debrid key with the wrong format', async () => {
    const result = await build({
      debridEntries: [{ service: 'torbox', key: 'not-a-torbox-key' }]
    });
    expect(result.debridServiceName).toBe('');
    expect(Object.keys(result.presetConfig)).not.toContain('jackettio');
  });

  it.each(['aiometadata', 'mediafusion'])(
    'a failing %s is dropped and reported',
    async (service) => {
      failing.add(service);
      const result = await build({ preset: 'full' });
      expect({
        kept: service in result.presetConfig,
        errors: result.errors
      }).toMatchSnapshot();
    }
  );

  it.each([
    ['', 0],
    [2, 2],
    [15, 15],
    [30, 30],
    ['25', 25]
  ])('Meteor gets the size limit %j as %j GB', async (maxSize, expected) => {
    const result = await build({ maxSize });
    const meteor = getDataTransportUrl(
      result.presetConfig.meteor!.transportUrl
    );
    expect((meteor.data as any).maxSize).toBe(expected);
  });

  describe('StremThru Store when StremThru fails', () => {
    const storeKeys = (result: Awaited<ReturnType<typeof build>>) =>
      Object.keys(result.presetConfig).filter((key) =>
        key.startsWith('stremthrustore')
      );

    it.each([
      ['no manifest', null],
      ['an error', new Error('StremThru is down')]
    ])(
      'one service and %s: the addon is dropped and reported',
      async (_, answer) => {
        stremthruAnswers.push(answer);
        const result = await build({ extras: ['stremthrustore'] });
        expect({
          keys: storeKeys(result),
          errors: result.errors
        }).toMatchSnapshot();
      }
    );

    it('two services and one failure: only the working copy is kept', async () => {
      stremthruAnswers.push(new Error('StremThru is down'));
      const result = await build({
        extras: ['stremthrustore'],
        debridEntries: DEBRID['torbox+premiumize']
      });
      expect({
        keys: storeKeys(result),
        errors: result.errors
      }).toMatchSnapshot();
    });

    it('two services and both failing: the addon is dropped and reported', async () => {
      stremthruAnswers.push(null, new Error('StremThru is down'));
      const result = await build({
        extras: ['stremthrustore'],
        debridEntries: DEBRID['torbox+premiumize']
      });
      expect({
        keys: storeKeys(result),
        errors: result.errors
      }).toMatchSnapshot();
    });
  });
});
