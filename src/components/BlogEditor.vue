<template>
  <div class="blog-editor-widget">
    <div class="editor-toolbar-extra">
      <button type="button" class="extra-btn" @click="insertVideo" title="Insert YouTube or Vimeo video">
        Insert Video
      </button>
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
      <button type="button" class="extra-btn" @click="insertImageWithCaption" title="Add image with caption">
        Add Image + Caption
      </button>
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
    <input type="file" ref="imageInputRef" accept="image/*" style="display:none" @change="onImageWithCaptionChosen" />
  </div>
</template>

<script setup>
import 'trix/dist/trix.css'
import Trix from 'trix'

import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { storage } from '@/firebase'
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage'
import { resizeImage } from '@/utils/imageResize'

const props = defineProps({
  modelValue: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])

const inputId = `blog-input-${Math.random().toString(36).slice(2)}`
const hiddenInputRef = ref(null)
const selectedImgSize = ref('full')
const editorRef = ref(null)
const imageInputRef = ref(null)
let attachmentHandler = null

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
  const editor = editorRef.value?.editor
  if (editor) {
    editor.insertHTML(embedHtml)
    syncContent()
  }
}

function insertImageWithCaption() {
  imageInputRef.value?.click()
}

const BLOG_IMG_SIZES = [
  { value: 'small', label: 'Small (400px)', class: 'blog-img-small' },
  { value: 'medium', label: 'Medium (600px)', class: 'blog-img-medium' },
  { value: 'large', label: 'Large (900px)', class: 'blog-img-large' },
  { value: 'full', label: 'Full width', class: 'blog-img-full' }
]
const BLOG_IMG_MAX_WIDTH = 1024
const BLOG_IMG_QUALITY = 0.8

async function onImageWithCaptionChosen(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file || !file.type.startsWith('image/')) return
  try {
    const imgId = `blog_img_${Date.now()}`
    const isSvg = file.type === 'image/svg+xml'
    const storageName = isSvg ? file.name : file.name.replace(/\.[^.]+$/i, '.jpg')
    const sRef = storageRef(storage, `blog/${imgId}/${storageName}`)
    let blob
    if (isSvg) {
      blob = file
    } else {
      try {
        blob = await resizeImage(file, BLOG_IMG_MAX_WIDTH, BLOG_IMG_QUALITY)
      } catch (resizeErr) {
        blob = file
      }
    }
    const contentType = blob.type || 'image/jpeg'
    await uploadBytes(sRef, blob, { contentType })
    const url = await getDownloadURL(sRef)
    const caption = prompt('Caption for this image (optional):') || ''
    const size = BLOG_IMG_SIZES.find(s => s.value === selectedImgSize.value) || BLOG_IMG_SIZES[3]
    const sizeClass = size.class
    const figHtml = caption
      ? `<figure class="blog-image-with-caption ${sizeClass}"><img src="${url}" alt="${caption.replace(/"/g, '&quot;')}"><figcaption>${caption.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</figcaption></figure>`
      : `<figure class="blog-image-with-caption ${sizeClass}"><img src="${url}" alt=""></figure>`
    const editorEl = editorRef.value
    const editor = editorEl?.editor
    if (editor) {
      editorEl?.focus()
      try {
        const attachment = new Trix.Attachment({ content: figHtml })
        editor.insertAttachment(attachment)
      } catch (attachErr) {
        editor.insertHTML(figHtml)
      }
      syncContent()
    } else {
      alert('Editor not ready. Please click in the content area and try again.')
    }
  } catch (err) {
    console.error('Image upload failed:', err)
    alert('Image upload failed: ' + (err.message || 'Please try again.'))
  }
}

onMounted(() => {
  if (hiddenInputRef.value && props.modelValue) {
    hiddenInputRef.value.value = props.modelValue
  }
  attachmentHandler = (e) => handleAttachment(e)
  document.addEventListener('trix-attachment-add', attachmentHandler)
  document.addEventListener('trix-change', syncContent)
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
  if (!file || !file.type.startsWith('image/')) {
    attachment.remove()
    return
  }
  try {
    const imgId = `blog_img_${Date.now()}`
    const sRef = storageRef(storage, `blog/${imgId}/${file.name}`)
    const resized = await resizeImage(file, BLOG_IMG_MAX_WIDTH, BLOG_IMG_QUALITY)
    await uploadBytes(sRef, resized)
    const url = await getDownloadURL(sRef)
    attachment.setAttributes({
      url,
      href: url
    })
  } catch (err) {
    console.error('Image upload failed:', err)
    attachment.remove()
  }
}
</script>

<style scoped>
.blog-editor-widget {
  width: 100%;
  border: 2px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
}

.trix-editor {
  min-height: 280px;
  padding: 1rem;
  font-family: var(--font-body);
  font-size: 1.3rem;
  line-height: 1.7;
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
  margin: 1rem 0;
  padding: 1rem 1.25rem;
  border-left: 2px solid rgba(0, 0, 0, 0.12);
  background: rgba(0, 0, 0, 0.04);
  border-radius: 12px;
  font-family: var(--font-body);
  font-weight: 400;
  font-style: italic;
  line-height: 1.2;
  letter-spacing: 0.3px;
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

/* Display size classes for blog images */
:deep(.blog-img-small img),
:deep(.blog-img-small [data-trix-attachment]) { max-width: 400px; margin-left: auto; margin-right: auto; }
:deep(.blog-img-medium img),
:deep(.blog-img-medium [data-trix-attachment]) { max-width: 600px; margin-left: auto; margin-right: auto; }
:deep(.blog-img-large img),
:deep(.blog-img-large [data-trix-attachment]) { max-width: 900px; margin-left: auto; margin-right: auto; }
:deep(.blog-img-full img),
:deep(.blog-img-full [data-trix-attachment]) { max-width: 100%; }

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
</style>
