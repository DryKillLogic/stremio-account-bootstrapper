<script setup lang="ts">
import { QuestionMarkCircleIcon } from '@heroicons/vue/24/outline';
import { Tooltip as VTooltip } from 'floating-vue';
import { isValidManifestUrl } from '../utils/url.ts';

defineProps<{
  urls: string[];
  canAdd: boolean;
}>();

const emit = defineEmits<{
  add: [];
  remove: [idx: number];
}>();
</script>

<template>
  <fieldset class="bg-base-100 p-6 rounded-lg border border-base-300">
    <legend class="text-sm inline-flex items-center gap-1">
      {{ $t('step5_custom_addons') }}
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
            {{ $t('custom_addons_details') }}
          </div>
        </template>
      </VTooltip>
    </legend>
    <div class="space-y-3">
      <div
        v-for="(url, idx) in urls"
        :key="idx"
        class="flex items-center gap-2"
      >
        <input
          v-model="urls[idx]"
          type="text"
          class="input input-bordered flex-1"
          :class="{
            'input-error': url && !isValidManifestUrl(url)
          }"
          :placeholder="$t('custom_addon_url')"
        />
        <button
          type="button"
          class="btn btn-sm btn-error text-white"
          @click="emit('remove', idx)"
          :aria-label="$t('remove')"
          :disabled="idx === 0"
          :class="{ 'opacity-50 cursor-not-allowed': idx === 0 }"
        >
          −
        </button>
      </div>

      <div class="flex justify-end items-center gap-2">
        <button
          type="button"
          class="btn btn-primary"
          @click="emit('add')"
          :disabled="
            !canAdd || !isValidManifestUrl(urls[urls.length - 1] ?? '')
          "
        >
          +
        </button>
      </div>
    </div>
  </fieldset>
</template>
