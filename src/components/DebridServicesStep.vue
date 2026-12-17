<script setup lang="ts">
import { QuestionMarkCircleIcon } from '@heroicons/vue/24/outline';
import { debridServicesInfo, isValidApiKey } from '../utils/debrid.ts';
import type { DebridFormEntry } from '../types/addon';

// The rows are owned by the parent, which builds the preset from them; this step edits them in place.
defineProps<{
  entries: DebridFormEntry[];
  easynew: { username: string; password: string };
  preset: string;
  canAdd: boolean;
}>();

const emit = defineEmits<{
  add: [];
  remove: [idx: number];
  'reset-key': [idx: number];
}>();
</script>

<template>
  <fieldset class="bg-base-100 p-6 rounded-lg border border-base-300">
    <legend class="text-sm">
      {{ $t('step3_debrid_api_key') }}
      <a href="#debrid" class="inline-block align-middle">
        <QuestionMarkCircleIcon class="h-5 w-5 text-primary align-middle" />
      </a>
    </legend>

    <div class="form-control w-full space-y-3">
      <div class="space-y-2 pt-2">
        <div
          v-for="(entry, idx) in entries"
          :key="idx"
          class="flex flex-col gap-1"
        >
          <div class="flex items-center gap-2">
            <select
              v-model="entry.service"
              @change="emit('reset-key', idx)"
              class="select select-bordered w-40"
            >
              <option value="">{{ $t('none') }}</option>
              <option
                v-for="(info, key) in debridServicesInfo"
                :key="key"
                :value="key"
              >
                {{ info.label || key }}
              </option>
            </select>

            <template v-if="entry.service !== 'easynews'">
              <input
                v-model="entry.key"
                :disabled="!entry.service"
                :class="{
                  'input-error':
                    entry.key && !isValidApiKey(entry.service, entry.key)
                }"
                type="text"
                class="input input-bordered flex-1"
                :placeholder="$t('enter_api_key')"
              />
            </template>
            <template v-else>
              <input
                v-model="easynew.username"
                type="text"
                :class="{
                  'input-error': easynew.username && !easynew.username.trim()
                }"
                class="input input-bordered flex-1"
                :placeholder="$t('easynews_username')"
              />
              <input
                v-model="easynew.password"
                type="password"
                :class="{
                  'input-error': easynew.password && !easynew.password.trim()
                }"
                class="input input-bordered flex-1"
                :placeholder="$t('easynews_password')"
              />
            </template>

            <button
              type="button"
              class="btn btn-sm btn-error text-white"
              @click="emit('remove', idx)"
              :disabled="idx === 0"
              :class="{ 'opacity-50 cursor-not-allowed': idx === 0 }"
              :aria-label="$t('remove')"
            >
              −
            </button>
          </div>

          <!-- Offcloud email/password (required for all-in-one preset) -->
          <div
            v-if="entry.service === 'offcloud' && preset === 'allinone'"
            class="flex items-center gap-2 mt-1"
          >
            <div class="w-40"></div>
            <input
              v-model="entry.username"
              type="text"
              :class="{
                'input-error': entry.username && !entry.username.trim()
              }"
              class="input input-bordered flex-1"
              :placeholder="$t('offcloud_email')"
            />
            <input
              v-model="entry.password"
              type="password"
              :class="{
                'input-error': entry.password && !entry.password.trim()
              }"
              class="input input-bordered flex-1"
              :placeholder="$t('offcloud_password')"
            />
          </div>

          <div
            class="w-full grid"
            :style="{ gridTemplateColumns: '10rem 1fr' }"
          >
            <div></div>
            <div class="flex justify-between items-center w-full">
              <span
                class="label-text-alt text-error text-xs"
                :class="{
                  invisible: !(
                    entry.key && !isValidApiKey(entry.service, entry.key)
                  )
                }"
              >
                {{ $t('invalid_debrid_api_key') }}
              </span>

              <a
                :href="
                  (entry.service && debridServicesInfo[entry.service]?.url) ||
                  '#'
                "
                target="_blank"
                class="link link-primary text-sm"
                :class="{
                  invisible: !(
                    entry.service && debridServicesInfo[entry.service]?.url
                  )
                }"
                rel="noreferrer noopener"
              >
                {{ $t('get_api_key_here') }}
              </a>
            </div>
          </div>
        </div>

        <div class="flex justify-end items-center gap-2">
          <button
            type="button"
            class="btn btn-primary"
            @click="emit('add')"
            :disabled="!canAdd"
          >
            +
          </button>
        </div>
      </div>
    </div>
  </fieldset>
</template>
