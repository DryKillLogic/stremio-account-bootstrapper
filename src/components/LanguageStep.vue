<script setup lang="ts">
/** The language the addons are configured in. */
const language = defineModel<string>({ required: true });

const LANGUAGES = [
  { value: 'en', flag: '🇺🇸', label: 'english' },
  { value: 'es-MX', flag: '🇲🇽', label: 'spanish_latino' },
  { value: 'es-ES', flag: '🇪🇸', label: 'spanish_spain' },
  { value: 'pt-BR', flag: '🇧🇷', label: 'portuguese_brazil' },
  { value: 'pt-PT', flag: '🇵🇹', label: 'portuguese_portugal' },
  { value: 'fr', flag: '🇫🇷', label: 'french' },
  { value: 'it', flag: '🇮🇹', label: 'italian' },
  { value: 'de', flag: '🇩🇪', label: 'german' },
  { value: 'nl', flag: '🇳🇱', label: 'dutch' }
];
</script>

<template>
  <fieldset class="bg-base-100 p-6 rounded-lg border border-base-300">
    <legend class="text-sm">
      {{ $t('step2_select_language') }}
    </legend>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
      <label
        v-for="lang in LANGUAGES"
        :key="lang.value"
        class="label cursor-pointer"
      >
        <input
          type="radio"
          :value="lang.value"
          v-model="language"
          class="radio radio-primary"
        />
        <span class="label-text ml-2"
          >{{ lang.flag }} {{ $t(lang.label) }}</span
        >
      </label>
    </div>
  </fieldset>
</template>
