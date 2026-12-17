<script setup lang="ts">
import { QuestionMarkCircleIcon } from '@heroicons/vue/24/outline';
import { Tooltip as VTooltip } from 'floating-vue';

/** The preset the addons are built from. */
const preset = defineModel<string>({ required: true });

const PRESETS = [
  'minimal',
  'standard',
  'full',
  'allinone',
  'http_only',
  'no_streams',
  'factory'
];
</script>

<template>
  <fieldset class="bg-base-100 p-6 rounded-lg border border-base-300">
    <legend class="text-sm">
      {{ $t('step1_select_preset') }}
    </legend>
    <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
      <label v-for="value in PRESETS" :key="value" class="label cursor-pointer">
        <input
          type="radio"
          :value="value"
          v-model="preset"
          class="radio radio-primary"
        />
        <span class="label-text ml-2 flex items-center gap-1">
          {{ $t(value) }}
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
                {{ $t(`preset_${value}_details`) }}
              </div>
            </template>
          </VTooltip>
        </span>
      </label>
    </div>
  </fieldset>
</template>
