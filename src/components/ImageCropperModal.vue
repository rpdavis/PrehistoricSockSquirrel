<template>
  <Teleport to="body">
    <div class="crop-overlay" role="dialog" aria-modal="true" @click.self="onCancel">
      <div class="crop-modal" :class="{ 'crop-modal--multi': isMulti }">
        <header class="crop-header">
          <h2 class="crop-title">{{ headingText }}</h2>
          <button type="button" class="crop-close" aria-label="Close" @click="onCancel">&times;</button>
        </header>

        <div class="crop-instructions">
          <template v-if="isMulti">
            Drag a box around the first panel/page, click <strong>Add page</strong>, then keep going for each
            page in the image. When you're done, click <strong>Save N pages</strong>.
          </template>
          <template v-else>
            Drag the corners of the box to choose the area to keep, then click <strong>Save</strong>.
          </template>
        </div>

        <div class="crop-body">
          <div class="crop-stage">
            <div v-if="loading" class="crop-loading">Loading image…</div>
            <div v-else-if="loadError" class="crop-error">{{ loadError }}</div>
            <img
              v-if="sourceUrl"
              v-show="!loading && !loadError"
              ref="imgRef"
              :src="sourceUrl"
              :crossorigin="useCrossOrigin ? 'anonymous' : null"
              class="crop-image"
              alt=""
              @load="onImageLoaded"
              @error="onImageError"
            />
          </div>

          <aside v-if="isMulti" class="crop-aside">
            <h3 class="crop-aside-title">Pages ({{ pages.length }})</h3>
            <div v-if="pages.length === 0" class="crop-aside-empty">
              No pages added yet.
            </div>
            <ol v-else class="page-list">
              <li v-for="(p, i) in pages" :key="p.id" class="page-item">
                <img :src="p.thumb" :alt="`Page ${i + 1}`" class="page-item-thumb" />
                <span class="page-item-num">Page {{ i + 1 }}</span>
                <div class="page-item-actions">
                  <button type="button" class="page-item-btn" :disabled="i === 0" @click="movePage(i, -1)" title="Move up">↑</button>
                  <button type="button" class="page-item-btn" :disabled="i === pages.length - 1" @click="movePage(i, 1)" title="Move down">↓</button>
                  <button type="button" class="page-item-btn page-item-btn--danger" @click="removePage(i)" title="Remove">×</button>
                </div>
              </li>
            </ol>
          </aside>
        </div>

        <footer class="crop-actions">
          <button type="button" class="btn btn-secondary" :disabled="busy" @click="onCancel">Cancel</button>
          <button
            v-if="isMulti"
            type="button"
            class="btn"
            :disabled="!cropper || busy"
            @click="addPage"
          >Add page</button>
          <button
            v-if="isMulti"
            type="button"
            class="btn btn-primary"
            :disabled="!pages.length || busy"
            @click="onSaveMulti"
          >{{ busy ? 'Saving…' : `Save ${pages.length} page${pages.length === 1 ? '' : 's'}` }}</button>
          <button
            v-else
            type="button"
            class="btn btn-primary"
            :disabled="!cropper || busy"
            @click="onSaveSingle"
          >{{ busy ? 'Saving…' : 'Save' }}</button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import 'cropperjs/dist/cropper.css'
import Cropper from 'cropperjs'

const props = defineProps({
  source: { type: [File, Blob, String], required: true },
  mode: { type: String, default: 'single' },
  title: { type: String, default: '' },
  originalFilename: { type: String, default: 'image.jpg' },
  outputType: { type: String, default: 'image/jpeg' },
  outputQuality: { type: Number, default: 0.9 }
})

const emit = defineEmits(['save', 'cancel'])

const isMulti = computed(() => props.mode === 'multi')
const headingText = computed(() => {
  if (props.title) return props.title
  return isMulti.value ? 'Split image into pages' : 'Crop image'
})

const imgRef = ref(null)
const cropper = ref(null)
const sourceUrl = ref('')
const useCrossOrigin = ref(false)
const loading = ref(true)
const loadError = ref('')
const busy = ref(false)

// { id, thumb (data URL), blob }
const pages = ref([])

let objectUrl = null
let escHandler = null

onMounted(async () => {
  escHandler = (e) => { if (e.key === 'Escape') onCancel() }
  document.addEventListener('keydown', escHandler)
  document.body.style.overflow = 'hidden'

  await prepareSource()
})

onBeforeUnmount(() => {
  cropper.value?.destroy()
  cropper.value = null
  if (objectUrl) URL.revokeObjectURL(objectUrl)
  if (escHandler) document.removeEventListener('keydown', escHandler)
  document.body.style.overflow = ''
})

async function prepareSource() {
  loading.value = true
  loadError.value = ''
  try {
    if (props.source instanceof Blob) {
      objectUrl = URL.createObjectURL(props.source)
      sourceUrl.value = objectUrl
    } else if (typeof props.source === 'string') {
      // Fetch remote URLs as blob first. This sidesteps canvas-tainting if
      // the Storage bucket happens to return non-CORS-friendly headers when
      // <img> requests it directly — the blob URL is same-origin from the
      // browser's perspective, so toBlob() always works.
      try {
        const res = await fetch(props.source, { mode: 'cors' })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const blob = await res.blob()
        objectUrl = URL.createObjectURL(blob)
        sourceUrl.value = objectUrl
      } catch (err) {
        // Fall back to a direct CORS <img> load and hope Storage's CORS
        // config returns the right headers (most do).
        console.warn('Fetch-as-blob failed, falling back to direct image:', err)
        sourceUrl.value = props.source
        useCrossOrigin.value = true
      }
    } else {
      throw new Error('Unsupported source type')
    }
  } catch (err) {
    loadError.value = err.message || 'Could not load image'
    loading.value = false
  }
}

async function onImageLoaded() {
  // Clear any stale error from a previous failed src (e.g. browser fired
  // `error` for an empty src before sourceUrl was populated).
  loadError.value = ''
  loading.value = false
  await nextTick()
  initCropper()
}

function onImageError() {
  // Ignore phantom error events fired before we set a real source — only
  // surface the error UI when an actual URL failed to load.
  const el = imgRef.value
  const currentSrc = el?.currentSrc || el?.src || ''
  if (!currentSrc || currentSrc === window.location.href) return
  loading.value = false
  loadError.value = 'Could not load image (possible CORS issue or invalid URL).'
}

function initCropper() {
  if (!imgRef.value) return
  if (cropper.value) {
    cropper.value.destroy()
    cropper.value = null
  }
  cropper.value = new Cropper(imgRef.value, {
    viewMode: 1,
    dragMode: 'move',
    autoCrop: true,
    autoCropArea: isMulti.value ? 0.4 : 0.9,
    movable: true,
    zoomable: true,
    zoomOnTouch: true,
    zoomOnWheel: true,
    rotatable: false,
    scalable: false,
    background: true,
    responsive: true,
    restore: false,
    checkOrientation: false,
    checkCrossOrigin: true,
    minContainerWidth: 200,
    minContainerHeight: 200
  })
}

function getCroppedCanvas() {
  if (!cropper.value) return null
  return cropper.value.getCroppedCanvas({
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high'
  })
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Canvas could not be encoded'))),
      props.outputType,
      props.outputQuality
    )
  })
}

function makeThumbnail(canvas, maxSide = 120) {
  const c = document.createElement('canvas')
  const ratio = Math.min(maxSide / canvas.width, maxSide / canvas.height, 1)
  c.width = Math.max(1, Math.round(canvas.width * ratio))
  c.height = Math.max(1, Math.round(canvas.height * ratio))
  const ctx = c.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(canvas, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.7)
}

async function addPage() {
  if (!cropper.value) return
  const cropData = cropper.value.getData()
  if (!cropData || cropData.width < 4 || cropData.height < 4) {
    alert('Please draw a crop box first.')
    return
  }
  const canvas = getCroppedCanvas()
  if (!canvas) return
  try {
    const blob = await canvasToBlob(canvas)
    const thumb = makeThumbnail(canvas)
    pages.value.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      thumb,
      blob
    })
    // Re-arm the cropper for the next selection: clear the box and re-create
    // a fresh small selection so the user can drag it to the next page.
    cropper.value.clear()
    cropper.value.crop()
  } catch (err) {
    console.error('Failed to add page:', err)
    alert('Could not capture that crop. Try a slightly larger area.')
  }
}

function removePage(i) {
  pages.value.splice(i, 1)
}

function movePage(i, delta) {
  const target = i + delta
  if (target < 0 || target >= pages.value.length) return
  const [moved] = pages.value.splice(i, 1)
  pages.value.splice(target, 0, moved)
}

function deriveName(idx) {
  const orig = props.originalFilename || 'page'
  const base = orig.replace(/\.[^.]+$/, '') || 'page'
  const ext = props.outputType === 'image/png' ? '.png' : '.jpg'
  return isMulti.value ? `${base}_${idx + 1}${ext}` : `${base}${ext}`
}

async function onSaveSingle() {
  if (!cropper.value) return
  busy.value = true
  try {
    const canvas = getCroppedCanvas()
    if (!canvas) throw new Error('No crop selection')
    const blob = await canvasToBlob(canvas)
    const file = new File([blob], deriveName(0), { type: props.outputType })
    emit('save', [file])
  } catch (err) {
    console.error('Crop failed:', err)
    alert('Crop failed: ' + (err.message || 'unknown error'))
  } finally {
    busy.value = false
  }
}

async function onSaveMulti() {
  if (!pages.value.length) return
  busy.value = true
  try {
    const files = pages.value.map((p, i) =>
      new File([p.blob], deriveName(i), { type: props.outputType })
    )
    emit('save', files)
  } finally {
    busy.value = false
  }
}

function onCancel() {
  if (busy.value) return
  emit('cancel')
}
</script>

<style scoped>
.crop-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.crop-modal {
  background: var(--color-paper, #fff);
  border: 3px solid var(--color-border, #2a2a2a);
  border-radius: 10px;
  width: 100%;
  max-width: 900px;
  max-height: 95vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.crop-modal--multi {
  max-width: 1200px;
}

.crop-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1rem;
  border-bottom: 2px solid var(--color-border, #2a2a2a);
  background: var(--color-bg, #f7f1e6);
}

.crop-title {
  margin: 0;
  font-family: var(--font-display, inherit);
  font-size: 1.2rem;
  letter-spacing: 1px;
}

.crop-close {
  background: transparent;
  border: none;
  font-size: 1.8rem;
  line-height: 1;
  cursor: pointer;
  padding: 0 0.25rem;
}

.crop-instructions {
  padding: 0.6rem 1rem;
  font-size: 0.9rem;
  background: var(--color-bg, #f7f1e6);
  border-bottom: 1px solid var(--color-border, #ddd);
}

.crop-body {
  flex: 1 1 auto;
  display: flex;
  min-height: 0;
}

.crop-stage {
  flex: 1 1 auto;
  background: #1a1a1a;
  min-height: 400px;
  max-height: 70vh;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  position: relative;
}

.crop-image {
  display: block;
  max-width: 100%;
}

.crop-loading,
.crop-error {
  color: #fff;
  font-size: 0.95rem;
  padding: 1rem;
  text-align: center;
}

.crop-aside {
  width: 280px;
  flex: 0 0 280px;
  border-left: 2px solid var(--color-border, #2a2a2a);
  background: var(--color-bg, #f7f1e6);
  overflow-y: auto;
  padding: 0.75rem;
}

.crop-aside-title {
  margin: 0 0 0.5rem;
  font-family: var(--font-display, inherit);
  font-size: 1rem;
  letter-spacing: 1px;
}

.crop-aside-empty {
  font-size: 0.85rem;
  color: var(--color-accent, #888);
  font-style: italic;
}

.page-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.page-item {
  display: grid;
  grid-template-columns: 60px 1fr auto;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem;
  background: var(--color-paper, #fff);
  border: 2px solid var(--color-border, #ddd);
  border-radius: 6px;
}

.page-item-thumb {
  width: 60px;
  height: 60px;
  object-fit: contain;
  background: #fafafa;
  border-radius: 4px;
}

.page-item-num {
  font-weight: 700;
  font-size: 0.85rem;
}

.page-item-actions {
  display: flex;
  gap: 0.2rem;
}

.page-item-btn {
  width: 1.75rem;
  height: 1.75rem;
  padding: 0;
  font-size: 0.9rem;
  background: var(--color-paper, #fff);
  border: 2px solid var(--color-border, #ddd);
  border-radius: 4px;
  cursor: pointer;
}

.page-item-btn:hover:not(:disabled) {
  border-color: var(--color-accent);
}

.page-item-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.page-item-btn--danger:hover:not(:disabled) {
  border-color: #b91c1c;
  background: #fee2e2;
}

.crop-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  border-top: 2px solid var(--color-border, #2a2a2a);
  background: var(--color-bg, #f7f1e6);
}

.btn {
  padding: 0.5rem 1rem;
  font-family: var(--font-body, inherit);
  font-weight: 700;
  font-size: 0.9rem;
  background: var(--color-paper, #fff);
  border: 2px solid var(--color-border, #2a2a2a);
  border-radius: 6px;
  color: var(--color-ink, #2a2a2a);
  cursor: pointer;
}

.btn:hover:not(:disabled) {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--color-accent, #2a2a2a);
  border-color: var(--color-accent, #2a2a2a);
  color: var(--color-paper, #fff);
}

.btn-primary:hover:not(:disabled) {
  filter: brightness(0.9);
  color: var(--color-paper, #fff);
}

@media (max-width: 720px) {
  .crop-body {
    flex-direction: column;
  }
  .crop-aside {
    width: 100%;
    flex: 0 0 auto;
    border-left: none;
    border-top: 2px solid var(--color-border);
    max-height: 30vh;
  }
}
</style>
