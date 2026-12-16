import { updateTransportUrl } from '../../utils/transportUrl';
import { debridServicesInfo } from '../../utils/debrid';
import type { AddonConfigContext, PresetConfig } from './types';

export function configureSootio(
  presetConfig: PresetConfig,
  context: AddonConfigContext,
  variantName?: string
): void {
  const serviceKey = variantName === 'http' ? 'sootiohttp' : 'sootio';
  if (!presetConfig[serviceKey]) return;

  const { debridEntries, debridServiceName, size } = context;

  const sootioDebridEntries = debridEntries.filter(
    (debrid) => debrid.service !== 'debridlink'
  );

  const isSootioHttp = variantName === 'http';

  if (sootioDebridEntries.length === 0 && !isSootioHttp) {
    delete presetConfig[serviceKey];
  } else {
    updateTransportUrl({
      presetConfig,
      serviceKey,
      manifestNameSuffix: !isSootioHttp ? debridServiceName : '',
      updateData: (data: any) => {
        const updatedData = {
          ...data,
          maxSize: size ? size : 200
        };

        if (!isSootioHttp) {
          updatedData.DebridServices = sootioDebridEntries.map((e) => ({
            provider: debridServicesInfo[e.service]?.label || e.service,
            apiKey: e.key
          }));
        }

        return updatedData;
      },
      base64: false
    });
  }
}
