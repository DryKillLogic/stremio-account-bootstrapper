<script setup lang="ts">
defineProps<{
  password: string;
}>();

const emit = defineEmits<{
  close: [];
  copy: [];
}>();
</script>

<template>
  <dialog class="modal modal-open">
    <div class="modal-box">
      <button
        class="btn btn-sm btn-circle btn-ghost absolute right-2 top-2"
        @click="emit('close')"
      >
        ✕
      </button>
      <h3 class="font-bold text-lg mb-4">{{ $t('password_title') }}</h3>
      <p class="mb-4">{{ $t('password_message') }}</p>
      <div
        class="bg-base-200 p-4 rounded-lg mb-4 font-mono text-center text-lg"
      >
        {{ password }}
      </div>
      <div class="modal-action">
        <button class="btn btn-primary" @click="emit('copy')">
          {{ $t('password_copy') }}
        </button>
        <button class="btn" @click="emit('close')">
          {{ $t('close') }}
        </button>
      </div>
    </div>
  </dialog>
</template>
