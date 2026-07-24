<template>
  <div
    class="blog-editor-widget"
    :class="{ 'blog-editor-widget--fullscreen': fullscreen }"
    @mousedown="onWidgetMouseDown"
  >
    <div ref="stickyHeaderRef" class="editor-sticky-header">
      <div ref="trixToolbarSlot" class="trix-toolbar-slot"></div>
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
      <div class="image-size-picker" :class="{ 'image-size-picker--active': !!selectedImageFigure }">
        <span class="size-label">{{ selectedImageFigure ? 'Selected image:' : 'New images:' }}</span>
        <button
          v-for="s in BLOG_IMG_SIZES"
          :key="s.value"
          type="button"
          class="extra-btn size-btn"
          :class="{ active: activeImgSize === s.value }"
          :title="selectedImageFigure ? `Resize selected to ${s.label}` : `Default size for next image: ${s.label}`"
          @click="onSizeButtonClick(s.value)"
        >{{ s.value[0].toUpperCase() }}</button>
        <span class="size-hint" title="Click an image to select it, then pick S/M/L/F. Double-click for full preview.">click to resize</span>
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
      @trix-initialize="mountTrixToolbar"
      @click="onEditorClick"
    />
  </div>

  <Teleport to="body">
    <div
      v-if="previewSrc"
      class="blog-editor-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
    >
      <button type="button" class="blog-editor-lightbox-backdrop" aria-label="Close" @click="closePreview" />
      <div class="blog-editor-lightbox-panel">
        <button type="button" class="blog-editor-lightbox-close" aria-label="Close" @click="closePreview">×</button>
        <img :src="previewSrc" alt="" class="blog-editor-lightbox-img" />
        <button type="button" class="blog-editor-lightbox-done" @click="closePreview">Close</button>
      </div>
    </div>
  </Teleport>
</template>

<script>
import 'trix/dist/trix.css'
import Trix from 'trix'

// Allow YouTube/Vimeo iframes in Trix (for video embeds). This plain <script>
// block runs once at module load (before any <trix-editor> mounts) — it lives
// here instead of main.js so visitors who never open the editor don't
// download Trix at all.
document.addEventListener('trix-before-initialize', () => {
  if (Trix?.config?.dompurify) {
    Trix.config.dompurify.ADD_TAGS = [...(Trix.config.dompurify.ADD_TAGS || []), 'iframe']
    Trix.config.dompurify.ADD_ATTR = [...(Trix.config.dompurify.ADD_ATTR || []), 'allow', 'allowfullscreen', 'frameborder', 'src', 'width', 'height', 'title', 'class', 'alt']
  }
})
</script>

<script setup>
import { ref, computed, watch, onMounted, onUpdated, onBeforeUnmount, nextTick } from 'vue'
import { app } from '@/firebase'
import { getStorage, ref as storageRef, uploadBytes, uploadBytesResumable, getDownloadURL } from 'firebase/storage'
import { resizeImage } from '@/utils/imageResize'
import DrivePickerBtn from '@/components/DrivePickerBtn.vue'

const storage = getStorage(app)

const props = defineProps({
  modelValue: { type: String, default: '' },
  fullscreen: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue'])

const inputId = `blog-input-${Math.random().toString(36).slice(2)}`
const hiddenInputRef = ref(null)
const selectedImgSize = ref('full')
const selectedImageFigure = ref(null)
const editorRef = ref(null)
const imageInputRef = ref(null)
const videoInputRef = ref(null)
const pdfInputRef = ref(null)
const stickyHeaderRef = ref(null)
const trixToolbarSlot = ref(null)
let cachedTrixToolbar = null
const previewSrc = ref(null)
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
const BLOG_IMG_CLASS_LIST = BLOG_IMG_SIZES.map(s => s.class)

const activeImgSize = computed(() => {
  if (selectedImageFigure.value) {
    return getSizeFromFigure(selectedImageFigure.value) || selectedImgSize.value
  }
  return selectedImgSize.value
})

function getSizeDef(value) {
  return BLOG_IMG_SIZES.find(s => s.value === value) || BLOG_IMG_SIZES[3]
}

function parseAttachmentData(figure) {
  try {
    return JSON.parse(figure.getAttribute('data-trix-attachment') || '{}')
  } catch {
    return {}
  }
}

function isImageAttachmentFigure(figure) {
  if (!figure?.matches?.('figure[data-trix-attachment]')) return false
  if (figure.querySelector('img')) return true
  const data = parseAttachmentData(figure)
  const ct = data.contentType || ''
  return ct.startsWith('image/')
}

function getSizeFromFigure(figure) {
  const wrapper = figure.querySelector(BLOG_IMG_CLASS_LIST.map(c => `.${c}`).join(', '))
  if (wrapper) {
    const match = BLOG_IMG_SIZES.find(s => wrapper.classList.contains(s.class))
    if (match) return match.value
  }
  const data = parseAttachmentData(figure)
  const found = BLOG_IMG_SIZES.find(s => (data.content || '').includes(s.class))
  return found?.value || 'full'
}

function buildContentWithSize(oldContent, sizeClass) {
  const doc = new DOMParser().parseFromString(`<body>${oldContent || ''}</body>`, 'text/html')
  let wrapper = doc.body.querySelector(BLOG_IMG_CLASS_LIST.map(c => `.${c}`).join(', '))
  if (!wrapper) {
    wrapper = doc.createElement('span')
    wrapper.className = sizeClass
    wrapper.innerHTML = doc.body.innerHTML
    doc.body.innerHTML = ''
    doc.body.appendChild(wrapper)
  } else {
    BLOG_IMG_CLASS_LIST.forEach(c => wrapper.classList.remove(c))
    wrapper.classList.add(sizeClass)
  }
  return wrapper.outerHTML
}

function clearImageSelection() {
  const editorEl = editorRef.value
  if (editorEl) {
    editorEl.querySelectorAll('figure.blog-img-selected').forEach(f => f.classList.remove('blog-img-selected'))
  }
  selectedImageFigure.value = null
}

function selectImageFigure(figure) {
  if (!isImageAttachmentFigure(figure)) return
  clearImageSelection()
  figure.classList.add('blog-img-selected')
  selectedImageFigure.value = figure
  selectedImgSize.value = getSizeFromFigure(figure)
}

function applySizeToFigure(figure, sizeValue) {
  const sizeDef = getSizeDef(sizeValue)
  const data = parseAttachmentData(figure)
  const newContent = buildContentWithSize(data.content || '', sizeDef.class)

  const attachment = figure.attachment
  if (attachment?.setAttributes) {
    attachment.setAttributes({ content: newContent })
  } else {
    data.content = newContent
    figure.setAttribute('data-trix-attachment', JSON.stringify(data))
    const wrapper = figure.querySelector(BLOG_IMG_CLASS_LIST.map(c => `.${c}`).join(', '))
      || figure.querySelector('a')?.firstElementChild
    if (wrapper?.tagName) {
      BLOG_IMG_CLASS_LIST.forEach(c => wrapper.classList.remove(c))
      wrapper.classList.add(sizeDef.class)
    }
    editorRef.value?.dispatchEvent(new Event('trix-change', { bubbles: true }))
  }

  selectedImgSize.value = sizeValue
  syncContent()
}

function onSizeButtonClick(sizeValue) {
  if (selectedImageFigure.value) {
    applySizeToFigure(selectedImageFigure.value, sizeValue)
    return
  }
  selectedImgSize.value = sizeValue
}

function onWidgetMouseDown(e) {
  if (previewSrc.value) return
  if (e.target.closest('.image-size-picker')) return
  if (e.target.closest('img') || e.target.closest('a.blog-img-link')) return
  clearImageSelection()
}
// Display version for fast page loads; full version loaded on click (BlogDetailView lightbox).
const BLOG_IMG_DISPLAY_MAX_WIDTH = 720
const BLOG_IMG_DISPLAY_QUALITY = 0.75
const BLOG_IMG_FULL_MAX_WIDTH = 1600
const BLOG_IMG_FULL_QUALITY = 0.88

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
  document.addEventListener('keydown', onPreviewKeydown)
  mountTrixToolbar()
})

function findTrixToolbar(trixEditor) {
  let el = trixEditor.previousElementSibling
  while (el) {
    if (el.tagName?.toLowerCase() === 'trix-toolbar') return el
    el = el.previousElementSibling
  }
  const toolbarId = trixEditor.getAttribute('toolbar')
  if (toolbarId) {
    const byId = document.getElementById(toolbarId)
    if (byId?.tagName?.toLowerCase() === 'trix-toolbar') return byId
  }
  return null
}

function mountTrixToolbar() {
  nextTick(() => {
    requestAnimationFrame(() => {
      const trixEditor = editorRef.value
      const slot = trixToolbarSlot.value
      if (!trixEditor || !slot) return
      if (slot.querySelector('trix-toolbar')) return

      const trixToolbar = cachedTrixToolbar || findTrixToolbar(trixEditor)
      if (trixToolbar) {
        cachedTrixToolbar = trixToolbar
        slot.prepend(trixToolbar)
      }
    })
  })
}

watch(() => props.fullscreen, () => {
  mountTrixToolbar()
}, { flush: 'post' })

onUpdated(() => {
  const slot = trixToolbarSlot.value
  if (slot && !slot.querySelector('trix-toolbar')) mountTrixToolbar()
})

onBeforeUnmount(() => {
  document.removeEventListener('trix-attachment-add', attachmentHandler)
  document.removeEventListener('trix-change', syncContent)
  document.removeEventListener('keydown', onPreviewKeydown)
  document.body.style.overflow = ''
})

watch(previewSrc, (src) => {
  document.body.style.overflow = src ? 'hidden' : ''
})

function onEditorClick(e) {
  const imgEl = e.target.closest('img')
  const link = e.target.closest('a.blog-img-link')
  const figure = (imgEl || link)?.closest('figure[data-trix-attachment]')

  if (figure && isImageAttachmentFigure(figure)) {
    if (e.detail >= 2 && link) {
      e.preventDefault()
      e.stopPropagation()
      previewSrc.value = link.getAttribute('href')
      return
    }
    e.preventDefault()
    e.stopPropagation()
    selectImageFigure(figure)
    return
  }

  if (link) {
    e.preventDefault()
    e.stopPropagation()
    previewSrc.value = link.getAttribute('href')
  }
}

function closePreview() {
  previewSrc.value = null
}

function onPreviewKeydown(e) {
  if (e.key === 'Escape') {
    if (previewSrc.value) closePreview()
    else clearImageSelection()
  }
}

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
    const [displayBlob, fullBlob] = await Promise.all([
      resizeImage(file, BLOG_IMG_DISPLAY_MAX_WIDTH, BLOG_IMG_DISPLAY_QUALITY),
      resizeImage(file, BLOG_IMG_FULL_MAX_WIDTH, BLOG_IMG_FULL_QUALITY)
    ])
    const displayRef = storageRef(storage, `blog/${imgId}/display.jpg`)
    const fullRef = storageRef(storage, `blog/${imgId}/full.jpg`)
    await Promise.all([
      uploadBytes(displayRef, displayBlob, { contentType: 'image/jpeg' }),
      uploadBytes(fullRef, fullBlob, { contentType: 'image/jpeg' })
    ])
    const [displayUrl, fullUrl] = await Promise.all([
      getDownloadURL(displayRef),
      getDownloadURL(fullRef)
    ])
    const safeDisplay = displayUrl.replace(/"/g, '&quot;')
    const safeFull = fullUrl.replace(/"/g, '&quot;')
    const content = `<span class="${sizeClass}"><a href="${safeFull}" class="blog-img-link" title="View full image"><img src="${safeDisplay}" alt="" loading="lazy" decoding="async"></a></span>`
    attachment.setAttributes({
      url: displayUrl,
      href: fullUrl,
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
  max-height: min(78vh, 920px);
  border: 2px solid var(--color-border);
  border-radius: 8px;
  overflow-y: auto;
  overflow-x: hidden;
  background: #fff;
}

.blog-editor-widget--fullscreen {
  max-height: none;
  flex: 1;
  min-height: 0;
  overflow: visible;
}

.blog-editor-widget--fullscreen .trix-editor {
  min-height: 480px;
  max-width: 720px;        /* pick your width: 680px, 720px, 780px, etc. */
  margin-left: auto;
  margin-right: auto;
  box-sizing: border-box;
}

.trix-editor {
  min-height: 480px;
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

:deep(trix-editor .blog-img-link) {
  cursor: pointer;
  display: block;
  text-decoration: none;
}

:deep(figure.blog-img-selected) {
  outline: 3px solid var(--color-accent);
  outline-offset: 4px;
  border-radius: 8px;
}

:deep(figure.blog-img-selected img) {
  border-color: var(--color-accent);
}

.image-size-picker--active {
  padding: 0.2rem 0.35rem;
  border-radius: 6px;
  background: rgba(139, 69, 19, 0.12);
  border: 2px solid var(--color-accent);
}

.image-size-picker--active .size-label {
  color: var(--color-accent);
}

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

.size-hint {
  font-size: 0.7rem;
  color: var(--color-accent);
  opacity: 0.85;
  margin-left: 0.15rem;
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

<style>
/* Preview lightbox — teleported to body from the admin blog editor */
.blog-editor-lightbox {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.blog-editor-lightbox-backdrop {
  position: absolute;
  inset: 0;
  border: none;
  padding: 0;
  margin: 0;
  background: rgba(0, 0, 0, 0.88);
  cursor: zoom-out;
}

.blog-editor-lightbox-panel {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  max-width: min(100%, 1600px);
  max-height: calc(100vh - 2rem);
  pointer-events: none;
}

.blog-editor-lightbox-panel > * {
  pointer-events: auto;
}

.blog-editor-lightbox-close {
  position: absolute;
  top: -0.25rem;
  right: -0.25rem;
  z-index: 2;
  width: 2.75rem;
  height: 2.75rem;
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 1.6rem;
  line-height: 1;
  cursor: pointer;
}

.blog-editor-lightbox-img {
  max-width: min(100vw - 2rem, 1600px);
  max-height: calc(100vh - 8rem);
  width: auto;
  height: auto;
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  display: block;
}

.blog-editor-lightbox-done {
  padding: 0.5rem 1.5rem;
  font-family: inherit;
  font-size: 1rem;
  font-weight: 700;
  color: #fff;
  background: rgba(255, 255, 255, 0.15);
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-radius: 8px;
  cursor: pointer;
}
</style>
