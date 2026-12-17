# AGENTS.md

## Overview

**Stremio Account Bootstrapper** is a Vue 3 single-page app that replaces a user's
Stremio or Nuvio addon collection with a preset: a chosen set of addons, each
configured for the user's language, debrid services and options. On Nuvio it also
syncs collections and profile settings. Running it wipes the account's existing addons.

There is no backend of our own. The browser calls the Stremio, Nuvio and addon APIs
directly. The only server code is `src/worker.ts`, a Cloudflare Worker that serves the
built `dist/` and proxies `/api/nuvio/*` to Nuvio with the `NUVIO_API_KEY` secret added.

## Commands

The package manager is pnpm.

```sh
pnpm install
pnpm run dev       # Vite dev server
pnpm run build     # vue-tsc -b type check, then vite build into dist/
pnpm run preview   # serve the built dist/
pnpm test          # Vitest: preset snapshots, utilities, the Worker, component markup and DOM tests
pnpm run deploy    # build + wrangler deploy (Cloudflare Workers)
pnpm run format       # Prettier over src (pnpm run format:check to only check)
node scripts/update-locales.cjs [--dry-run]   # copy en.json key changes into the other locales
```

A change is done when `pnpm test` and `pnpm run build` (strict TypeScript,
`noUnusedLocals`, `noUnusedParameters`) both pass. There is no ESLint config.

Tests that need a DOM (`*.dom.test.ts`) name the happy-dom environment in their first
line; the others run in Node. `components.test.ts` renders markup on the server, and
`Configuration.dom.test.ts` mounts the form and checks the controls' enabled state.
The bundle imports nothing from lodash or the `buffer` package: use the browser APIs
and named `lodash-es` imports.

`src/services/buildPresetService.test.ts` snapshots what every preset × language ×
debrid combination produces (each addon's key, URL and name, and what is sent to
AIOMetadata, MediaFusion, AIOStreams and StremThru, all mocked). A refactor must leave
the snapshots unchanged; when a change is meant to alter the output, review the
snapshot diff and update it with `pnpm test -u`.

## Layout

```
src/
├── main.ts                    # app bootstrap: i18n (language from localStorage or the browser)
├── App.vue                    # page shell; holds the selected platform and the auth key per platform
├── worker.ts                  # Cloudflare Worker: static assets, SPA fallback, /api/nuvio proxy
├── components/                # UI. Configuration.vue runs the build and load services; its steps
│                              #   (PresetStep, LanguageStep, DebridServicesStep, AdditionalAddonsStep,
│                              #   CustomAddonsStep, OptionsStep, AdvancedOptionsStep, CustomizeAddonsStep)
│                              #   and modals (PasswordModal, EditManifestModal) are separate components
├── composables/               # Vue composables: useNuvioProfiles (the Nuvio profiles of the account),
│                              #   useDebridEntries (the debrid rows and their validation),
│                              #   useNotifications, useAnalytics
├── services/
│   ├── buildPresetService.ts  # builds the addon list from public/preset.json and the user's choices
│   ├── loadPresetService.ts   # writes the addons to the account (and Nuvio collections/settings)
│   ├── nuvioSyncService.ts    # Nuvio collections and profile settings sync
│   └── addons/                # one configureX() per addon that needs per-user configuration
├── api/                       # HTTP clients: stremioApi, nuvioApi, platformApi (one interface for both
│                              #   platforms, normalized responses), aiostreams, aiometadata, mediafusion, stremthru
├── utils/                     # http (fetch with timeout, error extraction, CORS proxy URL), debrid
│                              #   (service list, API-key patterns), collections, transportUrl, templateConditionals…
├── types/addon.ts             # AddonEntry, AddonManifest, PresetConfig (preset.json's shape: services/addons/types.ts)
├── config/nuvio.ts            # Nuvio base URL and proxy prefix
└── locales/                   # en, es, fr, it, de, pt, nl JSON messages (vue-i18n)
public/
└── preset.json                # THE preset data: presets, per-language addon definitions, extras,
                               #   MediaFusion/AIOMetadata config, Nuvio collections
scripts/update-locales.cjs     # locale sync helper
```

## How a preset is built

1. `buildPresetService` fetches `/preset.json`. `presets[<preset>]` lists addon keys;
   `languages[<lang>]` holds each addon's `transportUrl` and `manifest`, deep-merged
   over `languages.en` for non-English languages.
2. Region addons (`REGION_ADDONS` in `services/addons/regions.ts`, also read by the
   AIOStreams configurator) are appended per language (`es-ES`, `es-MX`, `pt-BR`), except for the
   `allinone`, `factory`, `http_only` and `no_streams` presets. Easynews is appended when
   credentials are given (not on `allinone`). Nuvio drops `cinemeta` and `streailer`.
3. Custom manifest URLs and extras are merged in.
4. `STEPS` in `buildPresetService.ts` runs each addon's configurator in order. Every
   one has the `Configure` shape `(presetConfig, context)`, returns nothing and changes
   its entry in place: it fills in the transport URL (often a `{{it.name}}` template
   filled by `utils/template.ts`) from an `AddonConfigContext`: language, `no4k`,
   `cached`, kids mode, limit, max size, validated debrid entries, advanced keys, the
   platform and the whole `preset.json`. Addons that take one debrid service at a time
   (Torrentio, Brazuca Torrents, Peerflix, Meteor, Jackettio, StremThru Store) go
   through `configurePerService` (`services/addons/perService.ts`): one service is
   configured in place, two or more get one copy each, keyed `<key>_<service>`, in the
   addon's place in the order.
5. A step with `removeOnFailure` (the addons that call a remote service: AIOMetadata,
   MediaFusion, AIOStreams, StremThru Store) has its failure collected in `errors` and
   its addon removed; any other failure fails the build. The build also throws when
   no addon is left and there were errors.
6. `loadPresetService` sends the list through `platformApi.setAddonCollection`.

## Adding or changing an addon

- Add its definition under `languages.en` (and any language that differs) in
  `public/preset.json`, and its key to the presets that should include it.
- If it needs per-user configuration, add `src/services/addons/<name>.ts` exporting
  `configure<Name>` with the `Configure` shape, export it from
  `services/addons/index.ts`, and add it to `STEPS` in `buildPresetService.ts`. Follow
  the existing ones (`torrentio.ts`, `comet.ts`).
- A debrid-only addon removes itself when there is no valid debrid key (see
  `jackettio.ts`, `sootio.ts`).
- Debrid services and their key formats live in `src/utils/debrid.ts`.

## Conventions

- TypeScript and Vue SFCs. Prettier: single quotes, semicolons, no trailing commas,
  80 columns (`.prettierrc`).
- All user-facing text goes through vue-i18n. Add keys to `src/locales/en.json`, run
  `node scripts/update-locales.cjs` to copy them into the other locales, then translate
  them there. Keep every locale's keys in step.
- HTTP goes through `src/utils/http.ts` (`getRequest` / `postRequest`): 15 s timeout and
  readable error messages. Requests to APIs without CORS go through `PROXY_BASE_URL`.
- Never log or persist users' auth keys, debrid keys or passwords beyond what the
  existing flows already do.
- Secrets: the Worker reads `NUVIO_API_KEY`; in dev (`import.meta.env.DEV`) the app calls
  Nuvio directly with `VITE_NUVIO_API_KEY` from `.env.local`. Never commit either.
- `src/utils/templateConditionals.ts` is copied from AIOStreams (see its header); keep it
  in step with upstream rather than editing its logic.

## Commits and releases

- Conventional Commits, enforced by commitlint in the husky `commit-msg` hook
  (`feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`,
  `revert`).
- Releases use `standard-version` (`pnpm run release`), which bumps `package.json`,
  writes `CHANGELOG.md` and commits `chore(release): X.Y.Z`. Do not edit `CHANGELOG.md`
  by hand.
- The app version shown in the UI comes from `package.json` via `__APP_VERSION__`.
