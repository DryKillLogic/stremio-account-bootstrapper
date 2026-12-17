import type { DebridService } from '../utils/debrid';

/** A Stremio addon manifest; only the fields this app reads are named. */
export interface AddonManifest {
  id?: string;
  name?: string;
  [field: string]: unknown;
}

/** An addon as an account stores it: the URL of its manifest, and the manifest. */
export interface AddonEntry {
  transportUrl: string;
  transportName?: string;
  manifest: AddonManifest;
  flags?: Record<string, unknown>;
}

/** A preset's addons by preset.json key, in install order. */
export type PresetConfig = Record<string, AddonEntry>;

/** One debrid row of the form; `service` is '' until the user picks one. */
export interface DebridFormEntry {
  service: DebridService | '';
  key: string;
  username?: string;
  password?: string;
}
