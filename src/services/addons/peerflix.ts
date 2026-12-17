import type { AddonConfigContext, PresetConfig, AddonEntry } from './types';
import { configurePerService } from './perService';
import { renderTemplate } from '../../utils/template';

/** Fills Peerflix's URL template: no service, or one copy per debrid service. */
export async function configurePeerflix(
  presetConfig: PresetConfig,
  context: AddonConfigContext
): Promise<void> {
  if (!presetConfig.peerflix) return;

  const { debridEntries, no4k, cached } = context;
  const render = (addon: AddonEntry, transportUrl: string, sort: string) => {
    addon.transportUrl = renderTemplate(addon.transportUrl, {
      transportUrl,
      no4k: no4k ? ',remux4k,4k,micro4k' : '',
      sort
    });
  };

  if (debridEntries.length === 0) {
    render(presetConfig.peerflix, '', ',seed-desc');
    return;
  }

  await configurePerService(
    presetConfig,
    'peerflix',
    debridEntries,
    (addon, debrid) =>
      render(
        addon,
        `%7Cdebridoptions=nocatalog${cached ? ',nodownloadlinks' : ''}%7C${debrid.service}=${debrid.key}`,
        ',size-desc'
      )
  );
}
