<template>
  <div class="layout-editor">
    <span class="layout-title">Home page sections</span>
    <p class="layout-hint">Reorder with the arrows, hide a section, set counts, or add your own text / image blocks.</p>

    <ul class="layout-list">
      <li
        v-for="(s, i) in sections"
        :key="s.id"
        class="layout-row"
        :class="{ 'layout-row--hidden': !s.visible }"
      >
        <span class="layout-move">
          <button type="button" class="lbtn" :disabled="i === 0" title="Move up" @click="move(i, -1)">↑</button>
          <button type="button" class="lbtn" :disabled="i === sections.length - 1" title="Move down" @click="move(i, 1)">↓</button>
        </span>

        <div class="layout-main">
          <div class="layout-head">
            <span class="layout-name">{{ label(s) }}</span>
            <label v-if="hasCount(s)" class="layout-inline">
              Show <input v-model.number="s.count" type="number" min="1" max="12" />
            </label>
            <label class="layout-inline">
              <input v-model="s.visible" type="checkbox" /> Visible
            </label>
            <button v-if="isCustom(s)" type="button" class="lbtn lbtn--del" @click="remove(i)">Remove</button>
          </div>

          <div v-if="s.type === 'text'" class="layout-fields">
            <input v-model="s.title" type="text" placeholder="Heading (optional)" />
            <textarea v-model="s.body" rows="3" placeholder="Paragraph text… (line breaks are kept)"></textarea>
          </div>

          <div v-else-if="s.type === 'image'" class="layout-fields">
            <div class="layout-img-row">
              <img v-if="s.imageUrl" :src="s.imageUrl" class="layout-img-thumb" alt="Block image" />
              <label class="file-label">
                {{ s.imageUrl ? 'Replace image' : 'Upload image' }}
                <input type="file" accept="image/*" @change="onImage($event, s)" />
              </label>
              <span v-if="uploadingId === s.id" class="layout-hint">Uploading…</span>
            </div>
            <input v-model="s.caption" type="text" placeholder="Caption (optional)" />
            <input v-model="s.link" type="text" placeholder="Link URL (optional)" />
          </div>
        </div>
      </li>
    </ul>

    <div class="layout-add">
      <button type="button" class="lbtn" @click="addBlock('text')">+ Text block</button>
      <button type="button" class="lbtn" @click="addBlock('image')">+ Image block</button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { app } from '@/firebase'
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage'
import { resizeImage } from '@/utils/imageResize'

const storage = getStorage(app)

const props = defineProps({
  modelValue: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:modelValue'])

// Work on a local clone and emit changes, so we never mutate the parent's
// prop directly. Plain JSON clone is fine since sections are plain data.
const clone = (v) => JSON.parse(JSON.stringify(v || []))
const sections = ref(clone(props.modelValue))

watch(
  () => props.modelValue,
  (v) => {
    if (JSON.stringify(v) !== JSON.stringify(sections.value)) sections.value = clone(v)
  },
  { deep: true }
)
watch(
  sections,
  (v) => emit('update:modelValue', clone(v)),
  { deep: true }
)

const BUILTIN_LABELS = {
  hero: 'Hero (title + subtitle)',
  comics: 'Latest Comics',
  videos: 'Videos',
  blog: 'Latest from the Blog'
}
const uploadingId = ref(null)

function isCustom(s) {
  return s.type === 'text' || s.type === 'image'
}
function hasCount(s) {
  return s.id === 'comics' || s.id === 'blog' || s.id === 'videos'
}
function label(s) {
  if (BUILTIN_LABELS[s.id]) return BUILTIN_LABELS[s.id]
  if (s.type === 'text') return 'Text block'
  if (s.type === 'image') return 'Image block'
  return s.id
}
function move(i, dir) {
  const t = i + dir
  if (t < 0 || t >= sections.value.length) return
  const next = [...sections.value]
  ;[next[i], next[t]] = [next[t], next[i]]
  sections.value = next
}
function remove(i) {
  const next = [...sections.value]
  next.splice(i, 1)
  sections.value = next
}
function addBlock(type) {
  const id = `block_${Date.now()}`
  const block =
    type === 'text'
      ? { id, type: 'text', visible: true, title: '', body: '' }
      : { id, type: 'image', visible: true, imageUrl: '', caption: '', link: '' }
  sections.value = [...sections.value, block]
}
async function onImage(e, s) {
  const file = e.target.files?.[0]
  if (!file) return
  uploadingId.value = s.id
  try {
    const resized = await resizeImage(file, 1600, 0.85)
    const sRef = storageRef(storage, `home/${s.id}/image`)
    await uploadBytes(sRef, resized, { contentType: 'image/jpeg' })
    s.imageUrl = await getDownloadURL(sRef)
  } catch (err) {
    console.error('Home image upload failed:', err)
    alert('Image upload failed: ' + (err.message || err))
  } finally {
    uploadingId.value = null
    e.target.value = ''
  }
}
</script>

<style scoped>
.layout-editor {
  margin: 0.5rem 0 1.25rem;
}

.layout-title {
  display: block;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-accent);
  margin-bottom: 0.3rem;
}

.layout-hint {
  font-size: 0.85rem;
  color: var(--color-accent);
  margin: 0 0 0.6rem;
}

.layout-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.layout-row {
  display: flex;
  gap: 0.75rem;
  padding: 0.6rem 0.75rem;
  margin-bottom: 0.5rem;
  background: var(--color-bg);
  border: 2px solid var(--color-border);
  border-radius: 8px;
}

.layout-row--hidden {
  opacity: 0.55;
}

.layout-move {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.layout-main {
  flex: 1;
  min-width: 0;
}

.layout-head {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.layout-name {
  flex: 1;
  font-weight: 700;
}

.layout-inline {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.85rem;
  font-weight: 700;
}

.layout-inline input[type='number'] {
  width: 56px;
  padding: 0.3rem 0.4rem;
  border: 2px solid var(--color-border);
  border-radius: 5px;
  font-family: var(--font-body);
}

.layout-fields {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 0.6rem;
}

.layout-fields input[type='text'],
.layout-fields textarea {
  width: 100%;
  padding: 0.45rem 0.6rem;
  font-family: var(--font-body);
  border: 2px solid var(--color-border);
  border-radius: 6px;
}

.layout-img-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.layout-img-thumb {
  width: 64px;
  height: 48px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid var(--color-border);
}

.file-label {
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;
}

.file-label input[type='file'] {
  display: block;
  margin-top: 0.25rem;
  font-size: 0.8rem;
}

.layout-add {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.lbtn {
  padding: 0.3rem 0.6rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.85rem;
  color: var(--color-accent);
  background: var(--color-paper);
  border: 2px solid var(--color-border);
  border-radius: 5px;
  cursor: pointer;
}

.lbtn:hover:not(:disabled) {
  border-color: var(--color-accent);
}

.lbtn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.lbtn--del {
  color: #c0392b;
  border-color: #c0392b;
}

.lbtn--del:hover {
  background: #c0392b;
  color: #fff;
}
</style>
