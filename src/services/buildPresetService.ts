import { merge, pick } from 'lodash-es';
import { getRequest } from '../utils/http';
import { debridServicesInfo, isValidApiKey } from '../utils/debrid';
import { isValidManifestUrl } from '../utils/url.ts';
import type { Platform } from '../api/platformApi';
import type {
  DebridEntry,
  AddonConfigContext,
  AdvancedOptions,
  AddonManifest,
  Configure,
  PresetConfig,
  PresetFile
} from './addons';
import {
  configureAioMetadata,
  configureTorrentio,
  configurePeerflix,
  configureMediaFusion,
  configureJackettio,
  configureComet,
  configureTorrentsDB,
  configureStremThruTorz,
  configureStremThruStore,
  configureSootio,
  configureAioStreams,
  configureHdHub,
  configureEasynews,
  configureBrid,
  LATINOBRID,
  CASTELLANOBRID,
  configureMeteor,
  REGION_ADDONS
} from './addons';
import { translateCollections } from '../utils/collections';

interface Step {
  configure: Configure;
  /** When set, a failure removes this addon and is reported instead of failing the build. */
  removeOnFailure?: string;
}

/** The addon configurators, in the order they run on every build. */
const STEPS: Step[] = [
  { configure: configureAioMetadata, removeOnFailure: 'aiometadata' },
  { configure: configureTorrentio },
  { configure: configureMediaFusion, removeOnFailure: 'mediafusion' },
  { configure: configurePeerflix },
  { configure: configureComet },
  { configure: (p, c) => configureComet(p, c, 'cometa') },
  { configure: (p, c) => configureBrid(LATINOBRID, p, c) },
  { configure: (p, c) => configureBrid(CASTELLANOBRID, p, c) },
  { configure: configureTorrentsDB },
  { configure: configureStremThruTorz },
  { configure: configureMeteor },
  { configure: configureAioStreams, removeOnFailure: 'aiostreams' },
  { configure: (p, c) => configureTorrentio(p, c, 'brazucatorrents') },
  { configure: configureHdHub },
  { configure: configureEasynews },
  { configure: (p, c) => configureSootio(p, c, 'http') },
  // Jackettio and Sootio remove themselves when there is no debrid service.
  { configure: configureJackettio },
  { configure: configureSootio },
  { configure: configureStremThruStore, removeOnFailure: 'stremthrustore' }
];

export interface BuildPresetServiceParams {
  preset: string;
  language: string;
  extras: string[];
  customAddons: string[];
  options: string[];
  maxSize: string | number;
  advanced?: AdvancedOptions;
  debridEntries?: DebridEntry[];
  easynewsEntry?: { username: string; password: string };
  password: string;
  platform?: Platform;
}

export async function buildPresetService(params: BuildPresetServiceParams) {
  const {
    preset,
    language,
    customAddons,
    extras,
    options,
    maxSize,
    advanced = {},
    debridEntries = [],
    easynewsEntry,
    password,
    platform = 'stremio'
  } = params;

  const errors: string[] = [];

  const data = (await getRequest('/preset.json')) as PresetFile | undefined;
  if (!data) throw new Error('Failed to fetch presets');

  const no4k = options.includes('no4k');
  const cached = options.includes('cached');
  const kids = options.includes('kids');
  const limit = preset === 'minimal' ? 5 : 10;
  const size = maxSize ? maxSize : '';
  let presetKeys = data.presets[preset];
  if (!presetKeys) throw new Error(`Unknown preset: ${preset}`);

  // Every language is merged over `en`, so each entry is complete.
  const presetData = (
    language === 'en'
      ? data.languages.en
      : merge({}, data.languages.en, data.languages[language])
  ) as PresetConfig;

  // Region-specific addons
  if (
    preset !== 'allinone' &&
    preset !== 'factory' &&
    preset !== 'http_only' &&
    preset !== 'no_streams'
  ) {
    presetKeys = [...presetKeys, ...(REGION_ADDONS[language] ?? [])];
  }

  // Easynews addon
  if (
    preset !== 'allinone' &&
    easynewsEntry?.username &&
    easynewsEntry?.password
  ) {
    presetKeys = [...presetKeys, 'easynews'];
  }

  // Remove addons on Nuvio
  if (platform === 'nuvio') {
    presetKeys = presetKeys.filter(
      (key: string) => key !== 'cinemeta' && key !== 'streailer'
    );
  }

  // Preset config
  const presetConfig: PresetConfig = pick(presetData, presetKeys);

  // Custom addons
  if (customAddons.length > 0) {
    for (const [idx, addon] of customAddons.entries()) {
      try {
        if (!addon?.trim()) {
          continue;
        }

        if (!isValidManifestUrl(addon)) {
          errors.push(
            `Custom addon ${idx + 1}: Invalid manifest URL (${addon})`
          );
          continue;
        }
        const addonData = (await getRequest(addon)) as
          | AddonManifest
          | undefined;
        if (addonData) {
          presetConfig[`customAddon${idx}`] = {
            transportUrl: addon,
            manifest: addonData
          };
        } else {
          errors.push(
            `Custom addon ${idx + 1}: No data received from ${addon}`
          );
        }
      } catch (e) {
        errors.push(
          `Custom addon ${idx + 1}: ${e instanceof Error ? e.message : String(e)}`
        );
      }
    }
  }

  // Extras
  if (extras.length > 0) {
    extras.forEach((extra) => {
      merge(presetConfig, { [extra]: data.extras[extra] });
    });
  }

  // Normalize and validate debrid services
  const validatedDebridEntries: DebridEntry[] = (debridEntries || []).filter(
    (debrid) => {
      if (!debrid || !debrid.service) return false;
      return debrid.key && isValidApiKey(debrid.service, debrid.key);
    }
  );

  // Debrid service name for manifest suffixes
  const debridServiceName =
    validatedDebridEntries.length > 0
      ? validatedDebridEntries
          .map(
            (debrid) =>
              debridServicesInfo[debrid.service]?.name || debrid.service
          )
          .join(' + ')
      : '';

  const context: AddonConfigContext = {
    language,
    no4k,
    cached,
    kids,
    limit,
    size,
    debridEntries: validatedDebridEntries,
    debridServiceName,
    preset,
    password,
    platform,
    advanced,
    easynewsEntry,
    presetFile: data
  };

  for (const { configure, removeOnFailure } of STEPS) {
    if (!removeOnFailure) {
      await configure(presetConfig, context);
      continue;
    }
    try {
      await configure(presetConfig, context);
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
      delete presetConfig[removeOnFailure];
    }
  }

  const selectedAddons = Object.values(presetConfig);

  if (selectedAddons.length === 0 && errors.length > 0) {
    throw new Error(errors.join('\n'));
  }

  if (errors.length > 0) {
    const errorMessage = errors.join('\n');
    console.warn('Errors during preset configuration:', errorMessage);
  }

  let collections = kids
    ? []
    : translateCollections(data.nuvioCollectionsConfig || [], language);

  // Include franchises collection only if a TMDB API key is provided
  if (advanced?.tmdbKey && data.nuvioFranchisesCollectionConfig) {
    const franchises = translateCollections(
      [data.nuvioFranchisesCollectionConfig],
      language
    );
    collections = [...collections, ...franchises];
  }

  return {
    presetConfig,
    selectedAddons,
    debridServiceName,
    collections,
    errors
  };
}
