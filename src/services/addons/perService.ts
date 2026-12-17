import { cloneDeep } from 'lodash-es';
import { debridServicesInfo } from '../../utils/debrid';
import type { AddonEntry, DebridEntry, PresetConfig } from './types';

/** What configures one addon for one debrid service; returning false leaves that copy out. */
export type ConfigureForService = (
  addon: AddonEntry,
  debrid: DebridEntry
) => boolean | void | Promise<boolean | void>;

/**
 * Configures an addon once per debrid service, each named after its service in the
 * addon's name. With one service the preset's entry is configured in place; with more,
 * each service gets a copy keyed `<key>_<service>`, and the copies take the entry's
 * place in the preset's order. With no service, or no such entry, nothing changes.
 */
export async function configurePerService(
  presetConfig: PresetConfig,
  key: string,
  debridEntries: DebridEntry[],
  configure: ConfigureForService
): Promise<void> {
  const base = presetConfig[key];
  if (!base || debridEntries.length === 0) return;

  const configureOne = async (addon: AddonEntry, debrid: DebridEntry) => {
    if (addon.manifest?.name) {
      addon.manifest.name += ` | ${debridServicesInfo[debrid.service]?.name || debrid.service}`;
    }
    return (await configure(addon, debrid)) !== false;
  };

  if (debridEntries.length === 1) {
    if (!(await configureOne(base, debridEntries[0]!)))
      delete presetConfig[key];
    return;
  }

  const copies: PresetConfig = {};
  for (const debrid of debridEntries) {
    const addon = cloneDeep(base);
    if (await configureOne(addon, debrid))
      copies[`${key}_${debrid.service}`] = addon;
  }
  replaceEntry(presetConfig, key, copies);
}

/** Replaces the entry at key by the given entries, keeping the other keys' order. */
function replaceEntry(
  config: PresetConfig,
  key: string,
  entries: PresetConfig
): void {
  const all = Object.entries(config);
  for (const [k] of all) delete config[k];
  for (const [k, value] of all) {
    if (k === key) Object.assign(config, entries);
    else config[k] = value;
  }
}
