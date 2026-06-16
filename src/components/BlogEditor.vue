<template>
  <div class="blog-editor-widget">
    <div ref="stickyHeaderRef" class="editor-sticky-header">
    <div class="editor-toolbar-extra">
      <button type="button" class="extra-btn" @click="insertVideo" title="Insert YouTube or Vimeo video">
        Insert Video
      </button>
      <button
        type="button"
        class="extra-btn extra-btn-file"
        title="Upload a video file from your computer"
      >
        Upload Video
        <input
          type="file"
          ref="videoInputRef"
          accept="video/*"
          @change="onVideoFileChosen"
        />
      </button>
      <DrivePickerBtn
        label="Video from Drive"
        view-id="DOCS_VIDEOS"
        :mime-types="['video/*']"
        @picked="onDriveVideoPicked"
      />
      <button type="button" class="extra-btn extra-btn-file" title="Upload a PDF file from your computer">
        Upload PDF
        <input type="file" ref="pdfInputRef" accept="application/pdf" @change="onPdfFileChosen" />
      </button>
      <DrivePickerBtn
        label="PDF from Drive"
        view-id="PDFS"
        :mime-types="['application/pdf']"
        @picked="onDrivePdfPicked"
      />
      <div class="image-size-picker">
        <span class="size-label">Image size:</span>
        <button
          v-for="s in BLOG_IMG_SIZES"
          :key="s.value"
          type="button"
          class="extra-btn size-btn"
          :class="{ active: selectedImgSize === s.value }"
          :title="s.label"
          @click="selectedImgSize = s.value"
        >{{ s.value[0].toUpperCase() }}</button>
      </div>
      <button type="button" class="extra-btn extra-btn-file" title="Add image with caption">
        Add Image + Caption
        <input type="file" ref="imageInputRef" accept="image/*" @change="onImageWithCaptionChosen" />
      </button>
      <DrivePickerBtn
        label="Image from Drive"
        view-id="DOCS_IMAGES"
        :mime-types="['image/*']"
        @picked="onDriveImagePicked"
      />
    </div>
    </div>
    <input
      :id="inputId"
      ref="hiddenInputRef"
      type="hidden"
      :value="modelValue"
    />
    <trix-editor
      :input="inputId"
      ref="editorRef"
      class="trix-editor"
      placeholder="Write your post here! Press Enter for new lines. Use Quote for dialogue. Paste or drag pictures to add them."
    />
  </div>
</template>

<script setup>
import 'trix/dist/trix.css'
import Trix from 'trix'

import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { storage } from '@/firebase'
import { ref as storageRef, uploadBytes, uploadBytesResumable, getDownloadURL } from 'firebase/storage'
import { resizeImage } from '@/utils/imageResize'
import DrivePickerBtn from '@/components/DrivePickerBtn.vue'

const props = defineProps({
  modelValue: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])

const inputId = `blog-input-${Math.random().toString(36).slice(2)}`
const hiddenInputRef = ref(null)
const selectedImgSize = ref('full')
const editorRef = ref(null)
const imageInputRef = ref(null)
const videoInputRef = ref(null)
const pdfInputRef = ref(null)
const stickyHeaderRef = ref(null)
const MAX_VIDEO_BYTES = 200 * 1024 * 1024 // 200 MB cap
const MAX_PDF_BYTES = 50 * 1024 * 1024   // 50 MB cap
let attachmentHandler = null
/** Size to apply to next inserted image (from Add Image button); cleared after use. Paste/drag use 'full'. */
let pendingImageSize = null

function parseVideoUrl(url) {
  if (!url || typeof url !== 'string') return null
  const u = url.trim()
  // YouTube: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/embed/ID
  const ytWatch = u.match(/youtube\.com\/watch\?v=([a-zA-Z0-9_-]+)/)
  if (ytWatch) return { type: 'youtube', id: ytWatch[1] }
  const ytShort = u.match(/youtu\.be\/([a-zA-Z0-9_-]+)/)
  if (ytShort) return { type: 'youtube', id: ytShort[1] }
  const ytEmbed = u.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]+)/)
  if (ytEmbed) return { type: 'youtube', id: ytEmbed[1] }
  // Vimeo: vimeo.com/ID
  const vimeo = u.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vimeo) return { type: 'vimeo', id: vimeo[1] }
  return null
}

function insertVideo() {
  const url = prompt('Paste YouTube or Vimeo video URL:')
  if (!url) return
  const parsed = parseVideoUrl(url)
  if (!parsed) {
    alert('Could not recognize video URL. Use a YouTube or Vimeo link.')
    return
  }
  let embedHtml
  if (parsed.type === 'youtube') {
    embedHtml = `<div class="video-embed"><iframe width="560" height="315" src="https://www.youtube.com/embed/${parsed.id}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`
  } else {
    embedHtml = `<div class="video-embed"><iframe src="https://player.vimeo.com/video/${parsed.id}" width="560" height="315" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>`
  }
  insertEmbedAttachment(embedHtml)
}

// Inserts arbitrary HTML into Trix as a content-only attachment.
// Trix's HTML sanitizer strips raw <video> / <iframe> tags inserted via insertHTML,
// so we wrap them in a Trix.Attachment whose `content` is preserved verbatim
// when the document is serialized back to HTML.
function insertEmbedAttachment(html) {
  const editor = editorRef.value?.editor
  if (!editor) {
    alert('Editor not ready. Please click in the content area first, then try again.')
    return
  }
  const attachment = new Trix.Attachment({
    contentType: 'video/embed',
    content: html
  })
  editor.insertAttachment(attachment)
  // Leave the cursor on a fresh line below the embed
  editor.insertLineBreak()
  syncContent()
}

function onVideoFileChosen(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  if (!file.type.startsWith('video/')) {
    alert('Please choose a video file.')
    return
  }
  if (file.size > MAX_VIDEO_BYTES) {
    alert(`Video is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max is ${MAX_VIDEO_BYTES / 1024 / 1024} MB. Try compressing it or use Insert Video for a YouTube/Vimeo link.`)
    return
  }
  insertVideoFileIntoEditor(file)
}

function insertVideoFileIntoEditor(file) {
  const editor = editorRef.value?.editor
  if (!editor) {
    alert('Editor not ready. Please click in the content area first, then try again.')
    return
  }
  // Mirror the image flow: insertFile creates a file-backed Trix attachment;
  // handleAttachment uploads to Storage, drives upload progress on the
  // attachment itself, and finally calls setAttributes({url, content})
  // so the saved HTML contains the real <video> element.
  editor.insertFile(file)
  syncContent()
}

const BLOG_IMG_SIZES = [
  { value: 'small', label: 'Small (400px)', class: 'blog-img-small' },
  { value: 'medium', label: 'Medium (600px)', class: 'blog-img-medium' },
  { value: 'large', label: 'Large (900px)', class: 'blog-img-large' },
  { value: 'full', label: 'Full width', class: 'blog-img-full' }
]
const BLOG_IMG_MAX_WIDTH = 1024
const BLOG_IMG_QUALITY = 0.8

function onImageWithCaptionChosen(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file || !file.type.startsWith('image/')) return
  const editorEl = editorRef.value
  const editor = editorEl?.editor
  if (!editor) {
    alert('Editor not ready. Please click in the content area first, then try again.')
    return
  }
  // Use Trix's native insertFile – same path as paste/drag; trix-attachment-add handler will upload
  pendingImageSize = selectedImgSize.value
  editor.insertFile(file)
  const caption = prompt('Caption for this image (optional):') || ''
  if (caption) {
    const escaped = caption.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    editor.insertHTML(`<p class="blog-caption">${escaped}</p>`)
  }
  syncContent()
}

function onDriveVideoPicked(files) {
  if (!files?.length) return
  const file = files[0]
  if (!file.type.startsWith('video/')) {
    alert('That file is not a video.')
    return
  }
  if (file.size > MAX_VIDEO_BYTES) {
    alert(`Video is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max is ${MAX_VIDEO_BYTES / 1024 / 1024} MB. Try compressing it or use Insert Video for a YouTube/Vimeo link.`)
    return
  }
  insertVideoFileIntoEditor(file)
}

function onPdfFileChosen(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    alert('Please choose a PDF file.')
    return
  }
  if (file.size > MAX_PDF_BYTES) {
    alert(`PDF is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max is ${MAX_PDF_BYTES / 1024 / 1024} MB.`)
    return
  }
  insertPdfFileIntoEditor(file)
}

function onDrivePdfPicked(files) {
  if (!files?.length) return
  const file = files[0]
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    alert('That file is not a PDF.')
    return
  }
  if (file.size > MAX_PDF_BYTES) {
    alert(`PDF is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max is ${MAX_PDF_BYTES / 1024 / 1024} MB.`)
    return
  }
  insertPdfFileIntoEditor(file)
}

function insertPdfFileIntoEditor(file) {
  const editor = editorRef.value?.editor
  if (!editor) {
    alert('Editor not ready. Please click in the content area first, then try again.')
    return
  }
  // Force file.type so handleAttachment can route PDFs even if the browser/Drive
  // didn't supply a MIME (occasionally happens with files renamed from .pdf).
  const typed = file.type === 'application/pdf'
    ? file
    : new File([file], file.name, { type: 'application/pdf' })
  editor.insertFile(typed)
  syncContent()
}

function onDriveImagePicked(files) {
  if (!files.length) return
  const file = files[0]
  const editorEl = editorRef.value
  const editor = editorEl?.editor
  if (!editor) {
    alert('Editor not ready. Please click in the content area first, then try again.')
    return
  }
  pendingImageSize = selectedImgSize.value
  editor.insertFile(file)
  const caption = prompt('Caption for this image (optional):') || ''
  if (caption) {
    const escaped = caption.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    editor.insertHTML(`<p class="blog-caption">${escaped}</p>`)
  }
  syncContent()
}

onMounted(() => {
  if (hiddenInputRef.value && props.modelValue) {
    hiddenInputRef.value.value = props.modelValue
  }
  attachmentHandler = (e) => handleAttachment(e)
  document.addEventListener('trix-attachment-add', attachmentHandler)
  document.addEventListener('trix-change', syncContent)
  // Move trix-toolbar into sticky header so both stick together (after Trix initializes)
  nextTick(() => {
    const trixEditor = editorRef.value
    if (trixEditor && stickyHeaderRef.value) {
      const trixToolbar = trixEditor.previousElementSibling
      if (trixToolbar?.tagName?.toLowerCase() === 'trix-toolbar') {
        stickyHeaderRef.value.appendChild(trixToolbar)
      }
    }
  })
})

onBeforeUnmount(() => {
  document.removeEventListener('trix-attachment-add', attachmentHandler)
  document.removeEventListener('trix-change', syncContent)
})

watch(() => props.modelValue, (val) => {
  if (hiddenInputRef.value && hiddenInputRef.value.value !== val) {
    hiddenInputRef.value.value = val || ''
  }
})

function syncContent() {
  const val = hiddenInputRef.value?.value || ''
  if (val !== props.modelValue) {
    emit('update:modelValue', val)
  }
}

async function handleAttachment(e) {
  const attachment = e.attachment
  const file = attachment.file
  // Content-only attachments (e.g. YouTube/Vimeo iframe embeds) have no file —
  // their HTML is already set via the `content` option, so leave them alone.
  if (!file) return
  if (file.type.startsWith('image/')) {
    await uploadImageAttachment(attachment, file)
    return
  }
  if (file.type.startsWith('video/')) {
    await uploadVideoAttachment(attachment, file)
    return
  }
  if (file.type === 'application/pdf' || (file.name && file.name.toLowerCase().endsWith('.pdf'))) {
    await uploadPdfAttachment(attachment, file)
    return
  }
  attachment.remove()
}

async function uploadImageAttachment(attachment, file) {
  const size = pendingImageSize || 'full'
  pendingImageSize = null
  const sizeDef = BLOG_IMG_SIZES.find(s => s.value === size) || BLOG_IMG_SIZES[3]
  const sizeClass = sizeDef.class
  try {
    const imgId = `blog_img_${Date.now()}`
    const sRef = storageRef(storage, `blog/${imgId}/${file.name}`)
    const resized = await resizeImage(file, BLOG_IMG_MAX_WIDTH, BLOG_IMG_QUALITY)
    await uploadBytes(sRef, resized)
    const url = await getDownloadURL(sRef)
    // content with size wrapper so it persists in saved HTML; BlogDetailView styles apply
    const content = `<span class="${sizeClass}"><img src="${url.replace(/"/g, '&quot;')}" alt=""></span>`
    attachment.setAttributes({
      url,
      href: url,
      content
    })
  } catch (err) {
    console.error('Image upload failed:', err)
    attachment.remove()
  }
}

function uploadPdfAttachment(attachment, file) {
  if (file.size > MAX_PDF_BYTES) {
    alert(`PDF is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max is ${MAX_PDF_BYTES / 1024 / 1024} MB.`)
    attachment.remove()
    return Promise.resolve()
  }
  const safeName = (file.name || 'document.pdf').replace(/[^a-zA-Z0-9_.-]+/g, '_')
  const pdfId = `blog_pdf_${Date.now()}`
  const sRef = storageRef(storage, `blog/pdfs/${pdfId}/${safeName}`)
  // contentDisposition: 'inline' so the URL renders in <iframe> instead of
  // being forced as a download.
  const metadata = {
    contentType: 'application/pdf',
    contentDisposition: `inline; filename="${safeName}"`
  }
  const task = uploadBytesResumable(sRef, file, metadata)
  return new Promise((resolve) => {
    task.on(
      'state_changed',
      (snap) => {
        const pct = snap.totalBytes
          ? Math.round((snap.bytesTransferred / snap.totalBytes) * 100)
          : 0
        attachment.setUploadProgress(pct)
      },
      (err) => {
        console.error('PDF upload failed:', err)
        attachment.remove()
        resolve()
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref)
          const safeUrl = url.replace(/"/g, '&quot;')
          const niceName = (file.name || 'document.pdf').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
          // We use a placeholder card in the saved HTML; BlogDetailView upgrades
          // it to a real <iframe> embed at render time. Trix's sanitizer strips
          // raw <iframe> tags, so we can't store one directly.
          const content = `<div class="pdf-embed" data-pdf-url="${safeUrl}" data-pdf-name="${niceName}"><a class="blog-pdf-link" href="${safeUrl}" target="_blank" rel="noopener" data-mime="application/pdf">📄 ${niceName}</a></div>`
          attachment.setAttributes({ url, href: url, content })
        } catch (err) {
          console.error('Error finalizing PDF upload:', err)
          attachment.remove()
        } finally {
          resolve()
        }
      }
    )
  })
}

function uploadVideoAttachment(attachment, file) {
  if (file.size > MAX_VIDEO_BYTES) {
    alert(`Video is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max is ${MAX_VIDEO_BYTES / 1024 / 1024} MB.`)
    attachment.remove()
    return Promise.resolve()
  }
  const safeName = (file.name || 'video').replace(/[^a-zA-Z0-9_.-]+/g, '_')
  const videoId = `blog_video_${Date.now()}`
  const sRef = storageRef(storage, `blog/videos/${videoId}/${safeName}`)
  const task = uploadBytesResumable(sRef, file, { contentType: file.type || 'video/mp4' })
  return new Promise((resolve) => {
    task.on(
      'state_changed',
      (snap) => {
        const pct = snap.totalBytes
          ? Math.round((snap.bytesTransferred / snap.totalBytes) * 100)
          : 0
        // Drives Trix's built-in upload progress overlay on the attachment
        attachment.setUploadProgress(pct)
      },
      (err) => {
        console.error('Video upload failed:', err)
        attachment.remove()
        resolve()
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref)
          const safeUrl = url.replace(/"/g, '&quot;')
          const safeType = (file.type || 'video/mp4').replace(/"/g, '&quot;')
          const content = `<div class="video-embed video-embed-file"><video controls preload="metadata" playsinline src="${safeUrl}" type="${safeType}"></video></div>`
          attachment.setAttributes({ url, href: url, content })
        } catch (err) {
          console.error('Error finalizing video upload:', err)
          attachment.remove()
        } finally {
          resolve()
        }
      }
    )
  })
}
</script>

<style scoped>
.blog-editor-widget {
  width: 100%;
  max-height: 60vh;
  border: 2px solid var(--color-border);
  border-radius: 8px;
  overflow-y: auto;
  overflow-x: hidden;
  background: #fff;
}

.trix-editor {
  min-height: 280px;
  padding: 1rem;
  font-family: var(--font-body);
  font-size: 1.1rem;
  line-height: 1.5;
  border: none;
  outline: none;
}

:deep(trix-toolbar) {
  border-bottom: 2px solid var(--color-border);
  background: var(--color-bg);
}

:deep(trix-toolbar .trix-button-group) {
  border-color: var(--color-border);
}

:deep(trix-toolbar .trix-button) {
  border-color: var(--color-border);
}

:deep(trix-toolbar .trix-button:hover) {
  background: var(--color-border);
}

:deep(trix-editor img) {
  max-width: 100%;
  height: auto;
  border-radius: 6px;
  border: 2px solid var(--color-border);
  margin: 0.5rem 0;
  display: block;
}

:deep(trix-editor [data-trix-attachment]) {
  max-width: 100%;
}

:deep(trix-editor blockquote) {
  margin: 1.25rem 0;
  padding: 1.25rem 1.5rem;
  border-left: 4px solid var(--color-accent);
  background: rgba(0, 0, 0, 0.08);
  border-radius: 12px;
  font-family: var(--font-body);
  font-weight: 600;
  font-style: italic;
  font-size: 1.05em;
  line-height: 1.3;
  letter-spacing: 0.4px;
  color: rgba(0, 0, 0, 0.85);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

/* Add space before each new speaker (bold label like "Mom:", "Me:") */
:deep(trix-editor blockquote strong::before),
:deep(trix-editor blockquote b::before) {
  content: "";
  display: block;
  margin-top: 1.8em;
}

:deep(trix-editor blockquote strong:first-child::before),
:deep(trix-editor blockquote b:first-child::before) {
  margin-top: 0;
}

/* Display size classes for blog images (matches BlogDetailView) */
:deep(.blog-img-small img),
:deep(.blog-img-small) { max-width: 400px; margin-left: auto; margin-right: auto; display: block; }
:deep(.blog-img-medium img),
:deep(.blog-img-medium) { max-width: 600px; margin-left: auto; margin-right: auto; display: block; }
:deep(.blog-img-large img),
:deep(.blog-img-large) { max-width: 900px; margin-left: auto; margin-right: auto; display: block; }
:deep(.blog-img-full img),
:deep(.blog-img-full) { max-width: 100%; }

:deep(trix-editor .video-embed-file) {
  max-width: 720px;
  margin: 1rem auto;
}

:deep(trix-editor .video-embed-file video) {
  width: 100%;
  height: auto;
  display: block;
  border-radius: 8px;
  border: 2px solid var(--color-border);
  background: #000;
}

:deep(trix-editor .pdf-embed) {
  max-width: 720px;
  margin: 1rem auto;
  padding: 0.75rem 1rem;
  background: var(--color-bg);
  border: 2px solid var(--color-border);
  border-radius: 8px;
}

:deep(trix-editor .pdf-embed .blog-pdf-link) {
  color: var(--color-accent);
  font-weight: 700;
  text-decoration: none;
}

:deep(trix-editor .blog-caption) {
  font-size: 0.9rem;
  color: var(--color-accent);
  text-align: center;
  margin-top: -0.5rem;
}

.editor-sticky-header {
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--color-bg);
}

.editor-toolbar-extra {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-bg);
}

.image-size-picker {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.size-label {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--color-accent);
  margin-right: 0.25rem;
}

.size-btn {
  min-width: 1.75rem;
  padding: 0.35rem 0.4rem;
}

.size-btn.active {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-paper);
}

.extra-btn {
  padding: 0.35rem 0.65rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.85rem;
  background: var(--color-paper);
  border: 2px solid var(--color-border);
  border-radius: 5px;
  cursor: pointer;
}

.extra-btn:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.extra-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  border-color: var(--color-border);
  color: inherit;
}

/* Overlay file input on button so click always opens picker */
.extra-btn-file {
  position: relative;
}
.extra-btn-file input[type="file"] {
  position: absolute;
  inset: 0;
  opacity: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
  font-size: 0;
  z-index: 1;
}
</style>
