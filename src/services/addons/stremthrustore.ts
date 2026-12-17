import { updateAddonTransportUrl } from '../../utils/transportUrl';
import { getAddonConfig } from '../../api/stremthruApi';
import type { AddonConfigContext, PresetConfig } from './types';
import { configurePerService } from './perService';

/**
 * Configures StremThru Store once per debrid service, with the manifest StremThru
 * returns. A copy StremThru fails for is left out; it throws when no copy is left.
 */
export async function configureStremThruStore(
  presetConfig: PresetConfig,
  context: AddonConfigContext
): Promise<void> {
  if (!presetConfig.stremthrustore) return;

  const { debridEntries } = context;
  const single = debridEntries.length === 1;
  const errors: string[] = [];

  await configurePerService(
    presetConfig,
    'stremthrustore',
    debridEntries,
    async (addon, debrid) => {
      updateAddonTransportUrl(addon, (data: any) => ({
        ...data,
        store_name: debrid.service,
        store_token: debrid.key
      }));

      let manifest;
      try {
        manifest = await getAddonConfig(addon.transportUrl);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (single) {
          throw new Error(
            `StremThru Store configuration failed for ${debrid.service}: ${message}`
          );
        }
        errors.push(`${debrid.service}: ${message}`);
        return false;
      }

      if (!manifest) {
        const message = `No manifest data returned for ${debrid.service}`;
        if (single) {
          throw new Error(`StremThru Store: ${message}`);
        }
        errors.push(message);
        return false;
      }

      addon.manifest = manifest;
    }
  );

  if (errors.length > 0 && errors.length === debridEntries.length) {
    throw new Error(
      `StremThru Store: All configurations failed - ${errors.join('; ')}`
    );
  }
}
