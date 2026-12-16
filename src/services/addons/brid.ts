import { debridServicesInfo } from '../../utils/debrid';
import { encodeDataFromTransportUrl } from '../../utils/transportUrl';
import type { AddonConfigContext, DebridEntry, PresetConfig } from './types';

/** A Latinobrid-family addon: same server and config, one per Spanish pool. */
export interface BridAddon {
  key: 'latinobrid' | 'castellanobrid';
  name: string;
  baseUrl: string;
}

export const LATINOBRID: BridAddon = {
  key: 'latinobrid',
  name: 'Latinobrid',
  baseUrl: 'https://latinobrid.stremx.net'
};

export const CASTELLANOBRID: BridAddon = {
  key: 'castellanobrid',
  name: 'Castellanobrid',
  baseUrl: 'https://castellanobrid.stremx.net'
};

const BRID_SERVICES = new Set(['torbox', 'premiumize', 'offcloud']);

export function getBridDebridEntry(
  debridEntries: DebridEntry[]
): DebridEntry | undefined {
  return debridEntries.find((entry) => BRID_SERVICES.has(entry.service));
}

export function getBridName(addon: BridAddon, debrid: DebridEntry): string {
  return `${addon.name} | ${debridServicesInfo[debrid.service].name}`;
}

export function getBridManifestUrl(
  addon: BridAddon,
  debrid: DebridEntry
): string {
  const encodedConfig = encodeDataFromTransportUrl({
    service: debrid.service,
    apiKey: debrid.key,
    uncached: false,
    extraCatalogs: false
  }).replace(/=+$/, '');

  return `${addon.baseUrl}/${encodedConfig}/manifest.json`;
}

export function configureBrid(
  addon: BridAddon,
  presetConfig: PresetConfig,
  context: AddonConfigContext
): void {
  const entry = presetConfig[addon.key];
  if (!entry) return;

  const debrid = getBridDebridEntry(context.debridEntries);

  if (!debrid) {
    delete presetConfig[addon.key];
    return;
  }

  entry.transportUrl = getBridManifestUrl(addon, debrid);

  if (entry.manifest) {
    entry.manifest.name = getBridName(addon, debrid);
  }
}
