<script setup lang="ts">
import { QuestionMarkCircleIcon } from '@heroicons/vue/24/outline';
import type { AdvancedOptions } from '../services/addons/types';

/** The keys the user entered for RPDB and TMDB. */
const advanced = defineModel<AdvancedOptions>({ required: true });
</script>

<template>
  <fieldset class="bg-base-100 p-6 rounded-lg border border-base-300">
    <legend class="text-sm">
      {{ $t('step7_advanced_options') }}
    </legend>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
      <div class="flex items-center gap-2">
        <input
          v-model="advanced.rpdbKey"
          class="input input-bordered w-full"
          :placeholder="$t('enter_rpdb_key')"
        />
        <a
          target="_blank"
          href="https://ratingposterdb.com"
          class="inline-block align-middle"
        >
          <QuestionMarkCircleIcon class="h-5 w-5 text-primary" />
        </a>
      </div>
      <div class="flex items-center gap-2">
        <input
          v-model="advanced.tmdbKey"
          class="input input-bordered w-full"
          :placeholder="$t('enter_tmdb_key')"
        />
        <a
          target="_blank"
          href="https://www.themoviedb.org/settings/api"
          class="inline-block align-middle"
        >
          <QuestionMarkCircleIcon class="h-5 w-5 text-primary" />
        </a>
      </div>
    </div>
  </fieldset>
</template>
