import type { AddonConfigContext, PresetConfig, AddonEntry } from './types';
import { configurePerService } from './perService';
import { renderTemplate } from '../../utils/template';

/** Fills a Torrentio-style URL template: no service, or one copy per debrid service. */
export async function configureTorrentio(
  presetConfig: PresetConfig,
  context: AddonConfigContext,
  variantName: string = 'torrentio'
): Promise<void> {
  if (!presetConfig[variantName]) return;

  const { debridEntries, no4k, cached, limit, size } = context;
  const render = (addon: AddonEntry, transportUrl: string) => {
    addon.transportUrl = renderTemplate(addon.transportUrl, {
      transportUrl,
      no4k: no4k ? '4k,' : '',
      limit,
      maxSize: size ? `|sizefilter=${size}GB` : ''
    });
  };

  if (debridEntries.length === 0) {
    render(presetConfig[variantName], '');
    return;
  }

  await configurePerService(
    presetConfig,
    variantName,
    debridEntries,
    (addon, debrid) =>
      render(
        addon,
        `|sort=qualitysize|debridoptions=${cached ? 'nodownloadlinks,' : ''}nocatalog|${debrid.service}=${debrid.key}`
      )
  );
}
