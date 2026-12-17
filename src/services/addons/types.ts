import { debridServicesInfo } from '../../utils/debrid';
import type { AddonEntry, PresetConfig } from '../../types/addon';

export type {
  AddonEntry,
  AddonManifest,
  PresetConfig
} from '../../types/addon';

export interface DebridEntry {
  service: keyof typeof debridServicesInfo;
  key: string;
  password?: string;
  username?: string;
}

export interface AddonConfigContext {
  language: string;
  no4k: boolean;
  cached: boolean;
  limit: number;
  size: string | number;
  debridEntries: DebridEntry[];
  debridServiceName: string;
  preset: string;
  password: string;
  kids: boolean;
  platform: string;
  advanced?: AdvancedOptions;
  easynewsEntry?: { username: string; password: string };
  /** The whole preset.json, for the settings it carries (AIOMetadata, MediaFusion). */
  presetFile: PresetFile;
}

/** Configures one addon of the preset in place; every configurator has this shape. */
export type Configure = (
  presetConfig: PresetConfig,
  context: AddonConfigContext
) => void | Promise<void>;

export interface AdvancedOptions {
  rpdbKey?: string;
  tmdbKey?: string;
}

/** The shape of public/preset.json. */
export interface PresetFile {
  /** Each preset's addon keys. */
  presets: Record<string, string[]>;
  /** Addons by language; a language other than `en` only lists what differs from `en`. */
  languages: Record<string, Record<string, Partial<AddonEntry>>>;
  extras: PresetConfig;
  mediafusionConfig: any;
  aioMetadataConfig: any;
  nuvioCollectionsConfig?: any[];
  nuvioFranchisesCollectionConfig?: any;
}
