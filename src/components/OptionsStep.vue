<script setup lang="ts">
import { QuestionMarkCircleIcon } from '@heroicons/vue/24/outline';
import { Tooltip as VTooltip } from 'floating-vue';
import type { Platform } from '../api/platformApi';
import type { NuvioProfile } from '../composables/useNuvioProfiles';

defineProps<{
  debridValid: boolean;
  platform: Platform;
  profiles: NuvioProfile[];
  profilesLoading: boolean;
}>();

/** The option keys the user ticked (no4k, cached, kids). */
const options = defineModel<string[]>('options', { required: true });
/** The size limit in GB, or '' for none. */
const maxSize = defineModel<string | number>('maxSize', { required: true });
/** The Nuvio profile the addons are written to. */
const profileId = defineModel<number>('profileId', { required: true });
</script>

<template>
  <fieldset class="bg-base-100 p-6 rounded-lg border border-base-300">
    <legend class="text-sm">
      {{ $t('step6_additional_options') }}
    </legend>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
      <label class="label cursor-pointer">
        <input
          type="checkbox"
          value="no4k"
          v-model="options"
          class="checkbox checkbox-primary"
        />
        <span class="label-text ml-2">{{ $t('no_4k') }}</span>
      </label>
      <label class="label cursor-pointer">
        <input
          type="checkbox"
          value="cached"
          v-model="options"
          :disabled="!debridValid"
          class="checkbox checkbox-primary"
        />
        <span class="label-text ml-2">{{ $t('cached_only_debrid') }}</span>
      </label>
      <label class="label cursor-pointer">
        <span class="label-text">{{ $t('max_size') }}</span>
        <select v-model="maxSize" class="select select-bordered w-32">
          <option :value="''">{{ $t('no_size_limit') }}</option>
          <option
            v-for="size in [2, 5, 10, 15, 20, 25, 30]"
            :key="size"
            :value="size"
          >
            {{ size }} GB
          </option>
        </select>
      </label>
      <label class="label cursor-pointer">
        <input
          type="checkbox"
          value="kids"
          v-model="options"
          class="checkbox checkbox-primary"
        />
        <span class="label-text ml-2 flex items-center gap-1">
          {{ $t('kids') }}
          <VTooltip
            placement="auto"
            :triggers="['hover', 'click', 'touch']"
            :auto-hide="true"
            @click.stop
          >
            <QuestionMarkCircleIcon
              class="h-5 w-5 text-primary shrink-0 cursor-pointer"
            />
            <template #popper>
              <div class="text-sm max-w-xs">
                {{ $t('kids_option_details') }}
              </div>
            </template>
          </VTooltip>
        </span>
      </label>
      <label v-if="platform === 'nuvio'" class="label cursor-pointer">
        <span class="label-text">{{ $t('profile_label') }}</span>
        <select
          v-model.number="profileId"
          class="select select-bordered w-40"
          :disabled="profilesLoading || profiles.length === 0"
        >
          <option v-if="profilesLoading" :value="1">
            {{ $t('profile_loading') }}
          </option>
          <option
            v-for="profile in profiles"
            :key="profile.id"
            :value="profile.id"
          >
            {{ profile.name }}
          </option>
        </select>
      </label>
    </div>
  </fieldset>
</template>
