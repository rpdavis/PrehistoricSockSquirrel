<template>
  <button
    type="button"
    class="drive-picker-btn"
    :disabled="loading"
    :title="loading ? 'Loading...' : 'Pick from Google Drive'"
    @click="handlePick"
  >
    <svg class="drive-icon" viewBox="0 0 87.3 78" width="16" height="14">
      <path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5z" fill="#0066DA"/>
      <path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0-1.2 4.5h27.5z" fill="#00AC47"/>
      <path d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.85 9.75z" fill="#EA4335"/>
      <path d="M43.65 25 57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2z" fill="#00832D"/>
      <path d="M59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h22.9c1.6 0 3.15-.45 4.5-1.2z" fill="#2684FC"/>
      <path d="M73.4 26.5 60.65 3.3c-.8-1.4-1.95-2.5-3.3-3.3L43.6 25l16.15 28h27.5c0-1.55-.4-3.1-1.2-4.5z" fill="#FFBA00"/>
    </svg>
    {{ loading ? 'Opening...' : label }}
  </button>
</template>

<script setup>
import { ref } from 'vue'
import { pickFromDrive } from '@/composables/useGoogleDrivePicker'

const props = defineProps({
  multiple: { type: Boolean, default: false },
  mimeTypes: { type: Array, default: () => ['image/*'] },
  label: { type: String, default: 'Google Drive' },
  // Optional ViewId name: 'DOCS_IMAGES', 'DOCS_VIDEOS', 'PDFS', 'DOCS', etc.
  // When set, the Picker shows that file category natively (no MIME wildcards needed).
  viewId: { type: String, default: null }
})

const emit = defineEmits(['picked', 'error'])

const loading = ref(false)

async function handlePick() {
  loading.value = true
  try {
    const files = await pickFromDrive({
      multiple: props.multiple,
      mimeTypes: props.mimeTypes,
      viewId: props.viewId
    })
    if (files.length > 0) {
      emit('picked', files)
    }
  } catch (err) {
    console.error('Google Drive picker error:', err)
    emit('error', err)
    alert('Google Drive picker failed: ' + (err.message || 'Unknown error'))
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.drive-picker-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.35rem 0.65rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.85rem;
  background: var(--color-paper, #fff);
  border: 2px solid var(--color-border, #ddd);
  border-radius: 5px;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.2s, background 0.2s;
}

.drive-picker-btn:hover:not(:disabled) {
  border-color: #4285f4;
  background: #f0f6ff;
}

.drive-picker-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.drive-icon {
  flex-shrink: 0;
}
</style>
