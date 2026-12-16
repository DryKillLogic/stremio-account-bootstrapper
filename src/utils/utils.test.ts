import { describe, expect, it } from 'vitest';
import { renderTemplate } from './template';
import {
  encodeDataFromTransportUrl,
  getDataTransportUrl,
  getUrlTransportUrl,
  updateTransportUrl
} from './transportUrl';
import { isValidApiKey } from './debrid';
import { translateCollections } from './collections';

describe('renderTemplate', () => {
  it('fills each placeholder and leaves a missing value empty', () => {
    expect(
      renderTemplate('https://x/{{it.a}}|{{ it.b }}{{it.c}}/manifest.json', {
        a: 'one',
        b: 2
      })
    ).toBe('https://x/one|2/manifest.json');
  });

  it('inserts values without HTML-escaping them', () => {
    expect(renderTemplate('{{it.v}}', { v: 'a&b<c>"d"' })).toBe('a&b<c>"d"');
  });
});

describe('transport URLs', () => {
  const data = { service: 'torbox', apiKey: 'k', list: [1, 2] };

  it('decodes what it encodes, as base64 and as a URI component', () => {
    for (const base64 of [true, false]) {
      const encoded = base64
        ? encodeDataFromTransportUrl(data).replace(/=+$/, '')
        : encodeURIComponent(JSON.stringify(data));
      const url = `https://addon.example/${encoded}/manifest.json`;
      const parsed = getDataTransportUrl(url, base64);
      expect(parsed.domain).toBe('https://addon.example/');
      expect(parsed.data).toEqual(data);
      expect(
        getDataTransportUrl(getUrlTransportUrl(parsed, data, base64), base64)
          .data
      ).toEqual(data);
    }
  });

  it('rejects a URL that is not a manifest URL', () => {
    expect(() => getDataTransportUrl('https://addon.example/x')).toThrow();
  });

  it('updates the data and suffixes the manifest name', () => {
    const presetConfig: any = {
      addon: {
        transportUrl: `https://addon.example/${encodeDataFromTransportUrl({ a: 1 })}/manifest.json`,
        manifest: { name: 'Addon' }
      }
    };
    updateTransportUrl({
      presetConfig,
      serviceKey: 'addon',
      manifestNameSuffix: 'TB',
      updateData: (d) => ({ ...d, b: 2 })
    });
    expect(presetConfig.addon.manifest.name).toBe('Addon | TB');
    expect(getDataTransportUrl(presetConfig.addon.transportUrl).data).toEqual({
      a: 1,
      b: 2
    });
  });
});

describe('isValidApiKey', () => {
  it.each([
    ['torbox', '0f1e2d3c-aaaa-bbbb-cccc-1234567890ab', true],
    ['torbox', 'not-a-key', false],
    ['realdebrid', 'A'.repeat(52), true],
    ['realdebrid', 'a'.repeat(52), false],
    ['premiumize', 'abcdef0123456789', true],
    ['alldebrid', 'abcDEF0123456789abcd', true],
    ['debridlink', 'ABC123-DEF456-GHI789-JKL01', true],
    ['offcloud', 'short', false],
    ['torbox', '', false]
  ] as const)('%s %s → %s', (service, key, valid) => {
    expect(isValidApiKey(service, key)).toBe(valid);
  });
});

describe('translateCollections', () => {
  const collections = [
    {
      title: 'Genres',
      folders: [{ title: 'Action', sources: [{ title: 'x' }] }]
    }
  ];

  it('names each source after its translated folder', () => {
    const [genres] = translateCollections(collections, 'en');
    expect(genres.title).toBe('Genres');
    expect(genres.folders[0].sources[0].title).toBe('Action Collection');
  });

  it('falls back to English for an unknown language', () => {
    expect(translateCollections(collections, 'xx')[0].title).toBe('Genres');
  });

  it('does not change the collections it is given', () => {
    const copy = structuredClone(collections);
    translateCollections(collections, 'es-MX');
    expect(collections).toEqual(copy);
  });
});
