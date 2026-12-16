import { updateTransportUrl } from '../../utils/transportUrl';
import type { AddonConfigContext, PresetConfig } from './types';
import { debridServicesInfo, isTorbox } from '../../utils/debrid';

export function configureHdHub(
  presetConfig: PresetConfig,
  context: AddonConfigContext
): void {
  if (!presetConfig.hdhub) return;

  const { debridEntries, language, limit } = context;

  const torboxEntry = isTorbox(debridEntries);

  updateTransportUrl({
    presetConfig,
    serviceKey: 'hdhub',
    manifestNameSuffix: torboxEntry
      ? debridServicesInfo.torbox.name
      : undefined,
    updateData: (data: any) => ({
      ...data,
      torbox: torboxEntry ? torboxEntry.key : 'unset',
      content: language === 'es-MX' ? 'latin' : '',
      mq: limit
    })
  });
}
