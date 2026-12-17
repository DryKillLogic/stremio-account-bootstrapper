<script setup lang="ts">
defineProps<{ debridValid: boolean }>();

/** The extra addons the user picked, as preset keys. */
const extras = defineModel<string[]>({ required: true });
</script>

<template>
  <fieldset class="bg-base-100 p-6 rounded-lg border border-base-300">
    <legend class="text-sm">
      {{ $t('step4_additional_addons') }}
    </legend>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
      <label class="label cursor-pointer">
        <input
          type="checkbox"
          value="kitsu"
          v-model="extras"
          class="checkbox checkbox-primary"
        />
        <span class="label-text ml-2">Anime Kitsu</span>
      </label>
      <label class="label cursor-pointer">
        <input
          type="checkbox"
          value="stremthrustore"
          :disabled="!debridValid"
          v-model="extras"
          class="checkbox checkbox-primary"
        />
        <span class="label-text ml-2">StremThru Store</span>
      </label>
    </div>
  </fieldset>
</template>
