import { debridServicesInfo } from '../../utils/debrid';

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
  presetFile: any;
}

/** Configures one addon of the preset in place; every configurator has this shape. */
export type Configure = (
  presetConfig: any,
  context: AddonConfigContext
) => void | Promise<void>;

export interface AdvancedOptions {
  rpdbKey?: string;
  tmdbKey?: string;
}
