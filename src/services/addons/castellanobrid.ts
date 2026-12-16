import { debridServicesInfo } from '../../utils/debrid';
import { encodeDataFromTransportUrl } from '../../utils/transportUrl';
import type { AddonConfigContext, DebridEntry } from './types';

const CASTELLANOBRID_BASE_URL = 'https://castellanobrid.stremx.net';
const CASTELLANOBRID_SERVICES = new Set(['torbox', 'premiumize', 'offcloud']);

export function getCastellanobridDebridEntry(
  debridEntries: DebridEntry[]
): DebridEntry | undefined {
  return debridEntries.find((entry) =>
    CASTELLANOBRID_SERVICES.has(entry.service)
  );
}

export function getCastellanobridName(debrid: DebridEntry): string {
  return `Castellanobrid | ${debridServicesInfo[debrid.service].name}`;
}

export function getCastellanobridManifestUrl(debrid: DebridEntry): string {
  const encodedConfig = encodeDataFromTransportUrl({
    service: debrid.service,
    apiKey: debrid.key,
    uncached: false,
    extraCatalogs: false
  }).replace(/=+$/, '');

  return `${CASTELLANOBRID_BASE_URL}/${encodedConfig}/manifest.json`;
}

export function configureCastellanobrid(
  presetConfig: any,
  context: AddonConfigContext
): void {
  if (!presetConfig.castellanobrid) return;

  const debrid = getCastellanobridDebridEntry(context.debridEntries);

  if (!debrid) {
    delete presetConfig.castellanobrid;
    return;
  }

  presetConfig.castellanobrid.transportUrl =
    getCastellanobridManifestUrl(debrid);

  if (presetConfig.castellanobrid.manifest) {
    presetConfig.castellanobrid.manifest.name = getCastellanobridName(debrid);
  }
}
