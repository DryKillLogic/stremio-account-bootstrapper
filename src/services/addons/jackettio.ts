import { without } from 'lodash-es';
import { updateAddonTransportUrl } from '../../utils/transportUrl';
import type { AddonConfigContext, PresetConfig } from './types';
import { configurePerService } from './perService';

/** Configures Jackettio once per debrid service, and removes it when there is none. */
export async function configureJackettio(
  presetConfig: PresetConfig,
  context: AddonConfigContext
): Promise<void> {
  if (!presetConfig.jackettio) return;

  const { debridEntries, no4k, cached } = context;

  if (debridEntries.length === 0) {
    delete presetConfig.jackettio;
    return;
  }

  await configurePerService(
    presetConfig,
    'jackettio',
    debridEntries,
    (addon, debrid) =>
      updateAddonTransportUrl(addon, (data: any) => ({
        ...data,
        debridEntries: [debrid],
        debridApiKey: debrid.key,
        debridId: debrid.service,
        hideUncached: cached,
        qualities: no4k ? without(data.qualities || [], 2160) : data.qualities
      }))
  );
}
