import { Buffer } from 'buffer';
import type { AddonEntry, PresetConfig } from '../types/addon';

interface TransportUrl {
  domain: string;
  data: object;
  manifest: string;
}

const decodeDataFromTransportUrl = (data: string): unknown =>
  JSON.parse(Buffer.from(data, 'base64').toString('utf-8'));

export const encodeDataFromTransportUrl = (data: unknown): string =>
  Buffer.from(JSON.stringify(data)).toString('base64');

export const getDataTransportUrl = (
  url: string,
  base64: boolean = true
): TransportUrl => {
  const parsedUrl = url.match(
    /(https?:\/\/[^\/]+(?:\/[^\/]+)*\/)([^\/=]+={0,2})(\/manifest\.json)$/
  );
  if (!parsedUrl) throw new Error('Invalid transport URL');
  return {
    domain: parsedUrl[1]!,
    data: base64
      ? decodeDataFromTransportUrl(parsedUrl[2]!)
      : JSON.parse(decodeURIComponent(parsedUrl[2]!)),
    manifest: parsedUrl[3]!
  };
};

export const getUrlTransportUrl = (
  url: TransportUrl,
  data: unknown,
  base64: boolean = true
): string =>
  url.domain +
  (base64
    ? encodeDataFromTransportUrl(data)
    : encodeURIComponent(JSON.stringify(data))) +
  url.manifest;

interface UpdateTransportUrlParams {
  presetConfig: PresetConfig;
  serviceKey: string;
  manifestNameSuffix?: string;
  updateData: (data: any) => any;
  base64?: boolean;
}

/** Rewrites the settings encoded in an addon's transport URL, when it has one. */
export const updateAddonTransportUrl = (
  addon: AddonEntry | undefined,
  updateData: (data: any) => any,
  base64: boolean = true
) => {
  if (!addon?.transportUrl) return;
  const transportUrl = getDataTransportUrl(addon.transportUrl, base64);
  addon.transportUrl = getUrlTransportUrl(
    transportUrl,
    updateData(transportUrl.data),
    base64
  );
};

export const updateTransportUrl = ({
  presetConfig,
  serviceKey,
  manifestNameSuffix,
  updateData,
  base64 = true
}: UpdateTransportUrlParams) => {
  const service = presetConfig[serviceKey];
  if (service?.transportUrl && manifestNameSuffix && service.manifest?.name) {
    service.manifest.name += ` | ${manifestNameSuffix}`;
  }
  updateAddonTransportUrl(service, updateData, base64);
};
