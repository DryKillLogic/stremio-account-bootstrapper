<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import PresetStep from './PresetStep.vue';
import LanguageStep from './LanguageStep.vue';
import DebridServicesStep from './DebridServicesStep.vue';
import AdditionalAddonsStep from './AdditionalAddonsStep.vue';
import OptionsStep from './OptionsStep.vue';
import AdvancedOptionsStep from './AdvancedOptionsStep.vue';
import CustomizeAddonsStep from './CustomizeAddonsStep.vue';
import EditManifestModal from './EditManifestModal.vue';
import PasswordModal from './PasswordModal.vue';
import CustomAddonsStep from './CustomAddonsStep.vue';
import { addNotification } from '../composables/useNotifications';
import { useAnalytics } from '../composables/useAnalytics';
import { useNuvioProfiles } from '../composables/useNuvioProfiles';
import { useDebridEntries } from '../composables/useDebridEntries';
import type { Platform } from '../api/platformApi';
import {
  buildPresetService,
  loadPresetService
} from '../services/presetService.ts';
import { generatePassword } from '../utils/password.ts';
import type { AddonEntry, AddonManifest } from '../types/addon';
import type { AdvancedOptions, DebridEntry } from '../services/addons/types';
import 'floating-vue/dist/style.css';

const { t } = useI18n();

const props = withDefaults(
  defineProps<{
    authKey?: string;
    authSource?: string;
    platform?: Platform;
  }>(),
  { authSource: '', platform: 'stremio' }
);

const emit = defineEmits<{ 'profile-change': [profileId: number] }>();

const platformLabel = computed(() =>
  props.platform === 'nuvio' ? 'Nuvio' : 'Stremio'
);

const addons = ref<AddonEntry[]>([]);
const customAddons = ref<string[]>(['']);
const extras = ref<string[]>([]);
const options = ref<string[]>([]);
const maxSize = ref<string | number>('');
const isSyncButtonEnabled = ref(false);
const isLoadingPreset = ref(false);
const isSyncAddons = ref(false);
const language = ref('en');
const preset = ref('standard');

const {
  entries: debridEntries,
  easynews: easynewsEntry,
  canAdd: canAddDebridEntry,
  isComplete: isDebridComplete,
  hasDebrid,
  hasSelected: hasDebridSelected,
  add: addDebridEntry,
  remove: removeDebridEntry,
  resetKey: resetEntryKey
} = useDebridEntries(() => preset.value);

// The choices that need a debrid service are dropped when the form loses it.
const DEBRID_EXTRAS = ['stremthrustore'];
const DEBRID_OPTIONS = ['cached'];
watch(hasDebrid, (valid) => {
  if (valid) return;
  extras.value = extras.value.filter((e) => !DEBRID_EXTRAS.includes(e));
  options.value = options.value.filter((o) => !DEBRID_OPTIONS.includes(o));
});
let collections: unknown[] = [];

const isPasswordModalVisible = ref(false);
const generatedPassword = ref(generatePassword());

const MAX_CUSTOM_ADDONS = 10;

const canAddCustom = computed(
  () => customAddons.value.length < MAX_CUSTOM_ADDONS
);

const isEditModalVisible = ref(false);
const currentManifest = ref<AddonManifest>({});
const currentEditIdx = ref<number | null>(null);

const advancedOptions = ref<AdvancedOptions>({
  rpdbKey: '',
  tmdbKey: ''
});

async function loadUserAddons() {
  const key = props.authKey;

  if (!key) {
    console.error('No auth key provided');
    return;
  }

  isLoadingPreset.value = true;
  isSyncButtonEnabled.value = false;

  try {
    const {
      selectedAddons,
      collections: builtCollections = [],
      errors: presetErrors = []
    } = await buildPresetService({
      preset: preset.value,
      language: language.value,
      extras: extras.value,
      customAddons: customAddons.value,
      options: options.value,
      maxSize: maxSize.value,
      advanced: {
        rpdbKey: advancedOptions.value.rpdbKey,
        tmdbKey: advancedOptions.value.tmdbKey
      },
      // buildPresetService drops the rows without a service or a valid key.
      debridEntries: debridEntries.value as DebridEntry[],
      easynewsEntry: easynewsEntry.value,
      password: generatedPassword.value,
      platform: props.platform
    });

    addons.value = selectedAddons;
    collections = builtCollections;

    if (presetErrors.length > 0) {
      addNotification(presetErrors.join('\n'), 'warning');
    }
  } catch (error) {
    console.error('Error fetching preset config', error);
    const errorMessage =
      error instanceof Error ? error.message : t('failed_fetching_presets');
    addNotification(errorMessage, 'error');
  } finally {
    isSyncButtonEnabled.value = true;
    isLoadingPreset.value = false;
  }
}

async function syncUserAddons() {
  const { track } = useAnalytics();
  const key = props.authKey;
  if (!key) {
    console.error('No auth key provided');
    return;
  }

  isSyncAddons.value = true;

  try {
    await loadPresetService({
      addons: addons.value,
      key,
      platform: props.platform,
      collections,
      profileId: selectedNuvioProfileId.value || 1,
      tmdbKey: advancedOptions.value.tmdbKey
    });
    addNotification(t('sync_complete'), 'success');
    track('sync_stremio_click', {
      title: `Sync to ${platformLabel.value}`,
      vars: {
        platform: props.platform,
        language: language.value,
        preset: preset.value,
        debrid: debridEntries.value
          .map((entry) => entry.service)
          .filter(Boolean)
          .join(',')
      }
    });
    isPasswordModalVisible.value = preset.value !== 'factory';
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : t('failed_syncing_addons');
    addNotification(errorMessage, 'error');
    console.error('Sync failed', error);
  } finally {
    isSyncAddons.value = false;
  }
}

function closePasswordModal() {
  isPasswordModalVisible.value = false;
  document.body.classList.remove('modal-open');
}

function copyPassword() {
  navigator.clipboard.writeText(generatedPassword.value);
  addNotification(t('password_copied'), 'success');
}

function removeAddon(idx: number) {
  addons.value.splice(idx, 1);
}

// functions to manage dynamic custom inputs
function addCustomAddon() {
  if (!canAddCustom.value) return;
  customAddons.value.push('');
}

function removeCustomAddon(idx: number) {
  if (idx === 0) return;
  customAddons.value.splice(idx, 1);
}

function openEditModal(idx: number) {
  isEditModalVisible.value = true;
  currentEditIdx.value = idx;
  currentManifest.value = { ...addons.value[idx]!.manifest };
  document.body.classList.add('modal-open');
}

function closeEditModal() {
  isEditModalVisible.value = false;
  currentManifest.value = {};
  currentEditIdx.value = null;
  document.body.classList.remove('modal-open');
}

function saveManifestEdit(updatedManifest: AddonManifest) {
  try {
    const idx = currentEditIdx.value;
    if (idx === null || !addons.value[idx]) {
      throw new Error('No addon is being edited');
    }
    addons.value[idx].manifest = updatedManifest;
    closeEditModal();
  } catch (e) {
    addNotification(t('failed_update_manifest'), 'error');
  }
}

const {
  profiles: nuvioProfiles,
  selectedProfileId: selectedNuvioProfileId,
  isLoading: isLoadingNuvioProfiles
} = useNuvioProfiles({
  platform: () => props.platform,
  authKey: () => props.authKey,
  authSource: () => props.authSource,
  onProfileChange: (profileId) => emit('profile-change', profileId)
});
</script>

<template>
  <section id="configure" class="max-w-4xl mx-auto p-4">
    <h3 class="text-2xl font-bold mb-6">
      {{ $t('configure') }}
    </h3>

    <form class="space-y-4" onsubmit="return false;">
      <!-- Step 1: Select Preset -->
      <PresetStep v-model="preset" />

      <!-- Step 2: Select Language -->
      <LanguageStep v-model="language" />

      <!-- Step 3: Debrid API Key -->
      <DebridServicesStep
        :entries="debridEntries"
        :easynew="easynewsEntry"
        :preset="preset"
        :can-add="canAddDebridEntry"
        @add="addDebridEntry"
        @remove="removeDebridEntry"
        @reset-key="resetEntryKey"
      />

      <!-- Step 4: Additional Addons -->
      <AdditionalAddonsStep v-model="extras" :debrid-valid="hasDebrid" />

      <!-- Step 5: Custom Addons -->
      <CustomAddonsStep
        :urls="customAddons"
        :can-add="canAddCustom"
        @add="addCustomAddon"
        @remove="removeCustomAddon"
      />

      <!-- Step 6: Additional Options -->
      <OptionsStep
        v-model:options="options"
        v-model:max-size="maxSize"
        v-model:profile-id="selectedNuvioProfileId"
        :debrid-valid="hasDebrid"
        :platform="props.platform"
        :profiles="nuvioProfiles"
        :profiles-loading="isLoadingNuvioProfiles"
      />

      <!-- Step 7: Advanced Options -->
      <AdvancedOptionsStep v-model="advancedOptions" />

      <!-- Step 8: Load Preset -->
      <fieldset class="bg-base-100 p-6 rounded-lg border border-base-300">
        <legend class="text-sm">
          {{ $t('step8_load_preset') }}
        </legend>
        <button
          class="btn btn-primary"
          @click="loadUserAddons"
          :disabled="
            !props.authKey ||
            (hasDebridSelected && !isDebridComplete) ||
            isLoadingPreset
          "
        >
          <span
            v-if="isLoadingPreset"
            class="loading loading-spinner loading-sm"
          ></span>
          {{
            isLoadingPreset ? $t('loading_addons') : $t('load_addons_preset')
          }}
        </button>
      </fieldset>

      <!-- Step 9: Customize Addons -->
      <CustomizeAddonsStep
        :addons="addons"
        @remove="removeAddon"
        @edit="openEditModal"
      />

      <!-- Step 10: Bootstrap Account -->
      <fieldset class="bg-base-100 p-6 rounded-lg border border-base-300">
        <legend class="text-sm">
          {{ $t('step10_bootstrap_account') }}
        </legend>
        <button
          type="button"
          class="btn btn-primary"
          :disabled="!isSyncButtonEnabled || isLoadingPreset || isSyncAddons"
          @click="syncUserAddons"
        >
          <span
            v-if="isSyncAddons"
            class="loading loading-spinner loading-sm"
          ></span>
          {{
            isSyncAddons
              ? $t('sync_addons')
              : $t('sync_to_stremio', { platform: platformLabel })
          }}
        </button>
      </fieldset>
    </form>
  </section>

  <!-- Password Modal -->
  <PasswordModal
    v-if="isPasswordModalVisible"
    :password="generatedPassword"
    @close="closePasswordModal"
    @copy="copyPassword"
  />

  <!-- Edit Modal -->
  <EditManifestModal
    v-if="isEditModalVisible"
    :manifest="currentManifest"
    @close="closeEditModal"
    @save="saveManifestEdit"
  />
</template>
