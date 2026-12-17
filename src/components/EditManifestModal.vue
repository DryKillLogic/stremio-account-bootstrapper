<script setup lang="ts">
import DynamicForm from './DynamicForm.vue';
import type { AddonManifest } from '../types/addon';

defineProps<{
  manifest: AddonManifest;
}>();

const emit = defineEmits<{
  close: [];
  save: [manifest: AddonManifest];
}>();
</script>

<template>
  <dialog class="modal modal-open">
    <div class="modal-box w-11/12 max-w-5xl">
      <button
        class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2"
        @click="emit('close')"
      >
        ✕
      </button>
      <h3 class="font-bold text-lg mb-4">{{ $t('edit_manifest') }}</h3>
      <DynamicForm
        :manifest="manifest"
        @update-manifest="(updated: AddonManifest) => emit('save', updated)"
      />
      <div class="modal-action">
        <button class="btn" @click="emit('close')">{{ $t('close') }}</button>
      </div>
    </div>
  </dialog>
</template>
