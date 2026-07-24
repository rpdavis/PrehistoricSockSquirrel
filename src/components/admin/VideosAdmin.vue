<template>
  <div class="videos-admin">
    <div class="videos-admin-header">
      <h2>Videos</h2>
      <button class="toolbar-btn" @click="showAdd = !showAdd">{{ showAdd ? 'Close' : 'Add Video' }}</button>
    </div>

    <!-- Add form -->
    <form v-if="showAdd" class="video-form" @submit.prevent="addVideo">
      <label>Title <input v-model="form.title" type="text" required /></label>
      <label>Description <textarea v-model="form.description" rows="2"></textarea></label>

      <div class="source-toggle">
        <button type="button" :class="{ active: form.sourceMode === 'upload' }" @click="form.sourceMode = 'upload'">Upload file</button>
        <button type="button" :class="{ active: form.sourceMode === 'link' }" @click="form.sourceMode = 'link'">YouTube / Vimeo link</button>
      </div>

      <template v-if="form.sourceMode === 'upload'">
        <label class="file-label">
          Video file (MP4, MOV, WebM) or animated GIF
          <input type="file" accept="video/*,image/gif" @change="onFileChange" />
        </label>
        <div class="drive-row">
          <DrivePickerBtn
            label="Video from Drive"
            view-id="DOCS_VIDEOS"
            :mime-types="['video/*']"
            @picked="onDriveVideoPicked"
          />
        </div>
        <p v-if="form.file" class="hint">Selected: {{ form.file.name }} ({{ mb(form.file.size) }} MB)</p>
      </template>

      <template v-else>
        <label>Video URL
          <input v-model="form.url" type="url" placeholder="https://youtube.com/watch?v=… or https://vimeo.com/…" />
        </label>
        <p v-if="form.url && !parsedUrl" class="error">Not a recognized YouTube or Vimeo link.</p>
        <p v-else-if="parsedUrl" class="hint">Recognized {{ parsedUrl.type }} video.</p>
      </template>

      <label class="file-label">
        Thumbnail image (optional{{ form.sourceMode === 'link' && parsedUrl && parsedUrl.type === 'youtube' ? ' — auto for YouTube' : '' }})
        <input type="file" accept="image/*" @change="onThumbChange" />
      </label>
      <p v-if="form.thumbFile" class="hint">Thumbnail: {{ form.thumbFile.name }}</p>

      <div v-if="uploading" class="progress-wrap">
        <div class="progress-bar" :style="{ width: progress + '%' }"></div>
        <span class="progress-label">{{ progress }}%</span>
      </div>

      <div class="edit-actions">
        <button type="submit" class="action-btn save-btn" :disabled="uploading || !canSubmit">
          {{ uploading ? 'Uploading…' : 'Add Video' }}
        </button>
        <button type="button" class="action-btn cancel-btn" :disabled="uploading" @click="resetForm">Cancel</button>
      </div>
      <p v-if="error" class="error">{{ error }}</p>
      <p v-if="success" class="success">{{ success }}</p>
    </form>

    <!-- List -->
    <div v-if="loading" class="loading">Loading...</div>
    <div v-else-if="videos.length === 0" class="empty">No videos yet.</div>
    <div v-else class="video-grid">
      <div v-for="v in videos" :key="v.id" class="video-card">
        <template v-if="editingId !== v.id">
          <div class="video-card-thumb">
            <img v-if="thumbFor(v)" :src="thumbFor(v)" loading="lazy" :alt="v.title" />
            <div v-else class="thumb-placeholder">▶</div>
            <span class="source-badge">{{ sourceLabel(v) }}</span>
          </div>
          <div class="video-card-info">
            <h3 class="video-card-title">{{ v.title }}</h3>
            <div class="video-card-actions">
              <router-link :to="`/videos/${v.slug || v.id}`" class="action-link" target="_blank">View</router-link>
              <button class="action-btn edit-btn" @click="startEdit(v)">Edit</button>
              <button class="action-btn delete-btn" @click="removeVideo(v)">Delete</button>
            </div>
          </div>
        </template>

        <template v-else>
          <form class="edit-form" @submit.prevent="saveEdit(v)">
            <label>Title <input v-model="editForm.title" type="text" required /></label>
            <label>Description <textarea v-model="editForm.description" rows="2"></textarea></label>
            <label class="file-label">
              Replace thumbnail (optional)
              <input type="file" accept="image/*" @change="onEditThumbChange" />
            </label>
            <p v-if="editForm.thumbFile" class="hint">New thumbnail: {{ editForm.thumbFile.name }}</p>
            <div class="edit-actions">
              <button type="submit" class="action-btn save-btn" :disabled="savingEdit">{{ savingEdit ? 'Saving…' : 'Save' }}</button>
              <button type="button" class="action-btn cancel-btn" :disabled="savingEdit" @click="cancelEdit">Cancel</button>
            </div>
            <p v-if="editError" class="error">{{ editError }}</p>
          </form>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { app, db } from '@/firebase'
import {
  collection, addDoc, getDocs, query, orderBy,
  doc as firestoreDoc, updateDoc, deleteDoc, serverTimestamp
} from 'firebase/firestore'
import {
  getStorage, ref as storageRef, uploadBytes, uploadBytesResumable,
  getDownloadURL, deleteObject
} from 'firebase/storage'

const storage = getStorage(app)
import { resizeImage } from '@/utils/imageResize'
import { parseVideoUrl, videoThumbnail } from '@/utils/videoEmbed'
import DrivePickerBtn from '@/components/DrivePickerBtn.vue'

const MAX_VIDEO_BYTES = 200 * 1024 * 1024 // 200 MB

const videos = ref([])
const loading = ref(true)
const showAdd = ref(false)
const uploading = ref(false)
const progress = ref(0)
const error = ref('')
const success = ref('')

const form = ref({
  title: '',
  description: '',
  sourceMode: 'upload', // 'upload' | 'link'
  file: null,
  url: '',
  thumbFile: null
})

const editingId = ref(null)
const editForm = ref({ title: '', description: '', thumbFile: null })
const savingEdit = ref(false)
const editError = ref('')

const parsedUrl = computed(() => (form.value.sourceMode === 'link' ? parseVideoUrl(form.value.url) : null))

const canSubmit = computed(() => {
  if (!form.value.title.trim()) return false
  if (form.value.sourceMode === 'upload') return !!form.value.file
  return !!parsedUrl.value
})

loadVideos()

async function loadVideos() {
  loading.value = true
  try {
    const snap = await getDocs(query(collection(db, 'videos'), orderBy('createdAt', 'desc')))
    videos.value = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((v) => !v.deletedAt)
  } catch (err) {
    console.error('Error loading videos:', err)
  } finally {
    loading.value = false
  }
}

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function mb(bytes) {
  return (bytes / 1024 / 1024).toFixed(1)
}

function thumbFor(v) {
  return v.thumbnailUrl || videoThumbnail(v) || ''
}

function sourceLabel(v) {
  if (v.source === 'youtube') return 'YouTube'
  if (v.source === 'vimeo') return 'Vimeo'
  if ((v.mimeType || '').toLowerCase() === 'image/gif') return 'GIF'
  return 'Video'
}

// Validates a chosen file (local or Drive) and stashes it on the form.
// Returns true when accepted.
function selectFile(file) {
  if (!file) return false
  const okType = file.type.startsWith('video/') || file.type === 'image/gif'
  if (!okType) {
    error.value = 'Please choose a video file or an animated GIF.'
    return false
  }
  if (file.size > MAX_VIDEO_BYTES) {
    error.value = `File is too large (${mb(file.size)} MB). Max is ${MAX_VIDEO_BYTES / 1024 / 1024} MB. Compress it or use a YouTube/Vimeo link.`
    return false
  }
  error.value = ''
  form.value.file = file
  return true
}

function onFileChange(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  selectFile(file)
}

function onDriveVideoPicked(files) {
  selectFile(files?.[0])
}

function onThumbChange(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (file) form.value.thumbFile = file
}

function onEditThumbChange(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (file) editForm.value.thumbFile = file
}

function resetForm() {
  form.value = { title: '', description: '', sourceMode: 'upload', file: null, url: '', thumbFile: null }
  uploading.value = false
  progress.value = 0
  error.value = ''
  success.value = ''
  showAdd.value = false
}

async function uploadThumb(videoId, file) {
  const resized = await resizeImage(file, 1280, 0.85)
  const path = `videos/${videoId}/thumb.jpg`
  const ref = storageRef(storage, path)
  await uploadBytes(ref, resized, { contentType: 'image/jpeg' })
  const url = await getDownloadURL(ref)
  return { url, path }
}

async function addVideo() {
  if (!canSubmit.value) return
  uploading.value = true
  error.value = ''
  success.value = ''
  progress.value = 0

  const videoId = `video_${Date.now()}`
  try {
    const data = {
      title: form.value.title.trim(),
      description: form.value.description.trim() || null,
      slug: slugify(form.value.title),
      thumbnailUrl: null,
      thumbPath: null,
      createdAt: serverTimestamp()
    }

    if (form.value.sourceMode === 'upload') {
      const file = form.value.file
      const path = `videos/${videoId}/${file.name}`
      const ref = storageRef(storage, path)
      const task = uploadBytesResumable(ref, file, { contentType: file.type })
      await new Promise((resolve, reject) => {
        task.on('state_changed',
          (snap) => { progress.value = Math.round((snap.bytesTransferred / snap.totalBytes) * 100) },
          reject,
          resolve
        )
      })
      data.source = 'upload'
      data.videoUrl = await getDownloadURL(ref)
      data.videoPath = path
      data.mimeType = file.type
      data.embedId = null
    } else {
      data.source = parsedUrl.value.type
      data.embedId = parsedUrl.value.id
      data.videoUrl = null
      data.videoPath = null
      data.mimeType = null
    }

    if (form.value.thumbFile) {
      try {
        const { url, path } = await uploadThumb(videoId, form.value.thumbFile)
        data.thumbnailUrl = url
        data.thumbPath = path
      } catch (thumbErr) {
        console.warn('Thumbnail upload failed (video still saved):', thumbErr)
      }
    }

    await addDoc(collection(db, 'videos'), data)
    success.value = 'Video added!'
    await loadVideos()
    setTimeout(resetForm, 1200)
  } catch (err) {
    console.error('Add video error:', err)
    error.value = err.message || 'Failed to add video.'
  } finally {
    uploading.value = false
  }
}

function startEdit(v) {
  editingId.value = v.id
  editForm.value = { title: v.title || '', description: v.description || '', thumbFile: null }
  editError.value = ''
}

function cancelEdit() {
  editingId.value = null
  editForm.value = { title: '', description: '', thumbFile: null }
}

async function saveEdit(v) {
  if (!editForm.value.title.trim()) return
  savingEdit.value = true
  editError.value = ''
  try {
    const patch = {
      title: editForm.value.title.trim(),
      description: editForm.value.description.trim() || null,
      slug: slugify(editForm.value.title)
    }
    if (editForm.value.thumbFile) {
      const { url, path } = await uploadThumb(v.id, editForm.value.thumbFile)
      patch.thumbnailUrl = url
      patch.thumbPath = path
    }
    await updateDoc(firestoreDoc(db, 'videos', v.id), patch)
    await loadVideos()
    cancelEdit()
  } catch (err) {
    console.error('Save video error:', err)
    editError.value = err.message || 'Failed to save.'
  } finally {
    savingEdit.value = false
  }
}

async function removeVideo(v) {
  if (!confirm(`Permanently delete "${v.title}"? This also removes the uploaded file and can't be undone.`)) return
  try {
    // Best-effort storage cleanup for uploaded files/thumbnails.
    for (const path of [v.videoPath, v.thumbPath]) {
      if (path) {
        try { await deleteObject(storageRef(storage, path)) } catch { /* ignore */ }
      }
    }
    await deleteDoc(firestoreDoc(db, 'videos', v.id))
    videos.value = videos.value.filter((x) => x.id !== v.id)
  } catch (err) {
    console.error('Delete video error:', err)
    alert('Failed to delete: ' + (err.message || err))
  }
}
</script>

<style scoped>
.videos-admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.videos-admin-header h2 {
  margin: 0;
}

.toolbar-btn {
  padding: 0.5rem 1rem;
  font-family: var(--font-body);
  font-weight: 700;
  background: var(--color-accent);
  color: var(--color-paper);
  border: 2px solid var(--color-accent);
  border-radius: 6px;
  cursor: pointer;
}

.video-form {
  background: var(--color-bg);
  border: 2px solid var(--color-border);
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.video-form label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-weight: 700;
  font-size: 0.9rem;
}

.video-form input[type='text'],
.video-form input[type='url'],
.video-form textarea {
  padding: 0.5rem 0.7rem;
  font-family: var(--font-body);
  font-size: 1rem;
  border: 2px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-paper);
  color: var(--color-ink);
}

.file-label {
  font-weight: 700;
  font-size: 0.9rem;
}

.file-label input[type='file'] {
  display: block;
  margin-top: 0.35rem;
  font-weight: 400;
}

.source-toggle {
  display: flex;
  gap: 0.5rem;
}

.source-toggle button {
  flex: 1;
  padding: 0.5rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.9rem;
  background: var(--color-paper);
  color: var(--color-ink);
  border: 2px solid var(--color-border);
  border-radius: 6px;
  cursor: pointer;
}

.source-toggle button.active {
  background: var(--color-accent);
  color: var(--color-paper);
  border-color: var(--color-accent);
}

.drive-row {
  display: flex;
  gap: 0.5rem;
}

.progress-wrap {
  position: relative;
  height: 1.5rem;
  background: var(--color-paper);
  border: 2px solid var(--color-border);
  border-radius: 6px;
  overflow: hidden;
}

.progress-bar {
  height: 100%;
  background: var(--color-accent);
  transition: width 0.2s;
}

.progress-label {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.8rem;
  font-weight: 700;
}

.hint {
  font-size: 0.85rem;
  color: var(--color-accent);
  margin: 0;
}

.edit-actions {
  display: flex;
  gap: 0.5rem;
}

.action-btn {
  padding: 0.4rem 0.8rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.85rem;
  background: var(--color-paper);
  color: var(--color-ink);
  border: 2px solid var(--color-border);
  border-radius: 6px;
  cursor: pointer;
}

.save-btn {
  background: var(--color-accent);
  color: var(--color-paper);
  border-color: var(--color-accent);
}

.delete-btn {
  color: #c0392b;
  border-color: #c0392b;
}

.action-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.loading,
.empty {
  padding: 2rem;
  text-align: center;
  color: var(--color-accent);
}

.video-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 1rem;
}

.video-card {
  background: var(--color-paper);
  border: 2px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
}

.video-card-thumb {
  position: relative;
  aspect-ratio: 16/9;
  background: var(--color-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.video-card-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumb-placeholder {
  font-size: 2.5rem;
  color: var(--color-border);
}

.source-badge {
  position: absolute;
  top: 0.4rem;
  right: 0.4rem;
  font-size: 0.7rem;
  font-weight: 700;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
  background: rgba(44, 24, 16, 0.75);
  color: #fff;
}

.video-card-info {
  padding: 0.6rem 0.75rem 0.75rem;
}

.video-card-title {
  font-family: var(--font-display);
  font-size: 1.1rem;
  margin: 0 0 0.5rem;
  letter-spacing: 0.5px;
}

.video-card-actions {
  display: flex;
  gap: 0.4rem;
  flex-wrap: wrap;
  align-items: center;
}

.action-link {
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--color-accent);
  text-decoration: none;
}

.action-link:hover {
  text-decoration: underline;
}

.edit-form {
  padding: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.edit-form label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-weight: 700;
  font-size: 0.85rem;
}

.edit-form input[type='text'],
.edit-form textarea {
  padding: 0.45rem 0.6rem;
  font-family: var(--font-body);
  border: 2px solid var(--color-border);
  border-radius: 6px;
}

.error {
  color: #c0392b;
  font-size: 0.9rem;
  margin: 0;
}

.success {
  color: #15803d;
  font-size: 0.9rem;
  margin: 0;
}
</style>
