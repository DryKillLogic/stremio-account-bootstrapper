<script setup lang="ts">
import draggable from 'vuedraggable';
import AddonItem from './AddonItem.vue';
import type { AddonEntry } from '../types/addon';

defineProps<{
  addons: AddonEntry[];
}>();

const emit = defineEmits<{
  remove: [idx: number];
  edit: [idx: number];
}>();

function getNestedObjectProperty(
  obj: unknown,
  path: string,
  defaultValue: unknown = null
): unknown {
  try {
    return path.split('.').reduce<any>((acc, part) => acc?.[part], obj);
  } catch (e) {
    return defaultValue;
  }
}
</script>

<template>
  <fieldset class="bg-base-100 p-6 rounded-lg border border-base-300">
    <legend class="text-sm">
      {{ $t('step9_customize_addons') }}
    </legend>
    <draggable
      :list="addons"
      item-key="transportUrl"
      class="space-y-2"
      ghost-class="opacity-50"
    >
      <template #item="{ element, index }">
        <AddonItem
          :name="element.manifest.name"
          :idx="index"
          :manifestURL="element.transportUrl"
          :logoURL="element.manifest.logo"
          :isDeletable="
            !getNestedObjectProperty(element, 'flags.protected', false)
          "
          :isConfigurable="
            getNestedObjectProperty(
              element,
              'manifest.behaviorHints.configurable',
              false
            )
          "
          @delete-addon="(idx: number) => emit('remove', idx)"
          @edit-manifest="(idx: number) => emit('edit', idx)"
        />
      </template>
    </draggable>
  </fieldset>
</template>
