import _ from 'lodash';
import { updateAddonTransportUrl } from '../../utils/transportUrl';
import type { AddonConfigContext, PresetConfig, AddonEntry } from './types';
import { configurePerService } from './perService';

/** Configures Meteor's encoded settings: no service, or one copy per debrid service. */
export async function configureMeteor(
  presetConfig: PresetConfig,
  context: AddonConfigContext
): Promise<void> {
  if (!presetConfig.meteor) return;

  const { debridEntries, cached, limit, size, no4k, language } = context;

  const sizeRange = size
    ? (() => {
        const sizeNum = Number(size);
        if (sizeNum <= 10) return 10;
        if (sizeNum < 20) return 20;
        if (sizeNum <= 30) return 50;
        return '';
      })()
    : '';

  const languageCode = language.slice(0, 2) || 'en';

  const prepareConfig = (data: any) => {
    const clonedData = _.cloneDeep(data);

    clonedData.languages = {
      preferred: [languageCode, 'multi'],
      ...clonedData.languages
    };
    clonedData.cachedOnly = cached;
    clonedData.maxResultsPerRes = limit;
    clonedData.maxSize = size ? sizeRange : 0;
    clonedData.resolutions = no4k
      ? (clonedData.resolutions ?? []).filter((res: string) => res !== '4k')
      : (clonedData.resolutions ?? []);

    return clonedData;
  };

  const configure = (addon: AddonEntry, debridService: string, debridApiKey: string) =>
    updateAddonTransportUrl(addon, (data: any) => {
      const clonedData = prepareConfig(data);
      clonedData.debridApiKey = debridApiKey;
      clonedData.debridService = debridService;
      return clonedData;
    });

  if (debridEntries.length === 0) {
    configure(presetConfig.meteor, 'torrent', '');
    return;
  }

  await configurePerService(presetConfig, 'meteor', debridEntries, (addon, debrid) =>
    configure(addon, debrid.service, debrid.key)
  );
}
