<template>
  <div class="blog-detail">
    <div v-if="loading" class="loading">Loading post...</div>
    <div v-else-if="!post" class="not-found">
      <p>Post not found.</p>
      <router-link to="/blog">Back to Blog</router-link>
    </div>
    <article v-else class="post-article">
      <router-link to="/blog" class="back-link">← Back to Blog</router-link>
      <h1 class="post-title">{{ post.title }}</h1>
      <div class="post-meta">
        <span v-if="post.createdAt" class="post-date">{{ formatDate(post.createdAt) }}</span>
        <span v-if="readTime" class="post-read-time">~{{ readTime }} min read</span>
      </div>
      <div v-if="post.tags?.length" class="post-tags">
        <router-link
          v-for="tag in post.tags"
          :key="tag"
          :to="`/blog?tag=${encodeURIComponent(tag)}`"
          class="tag-link"
        >{{ tag }}</router-link>
      </div>
      <div class="post-content" v-html="renderedContent" @click="onContentClick"></div>

      <nav class="post-nav">
        <router-link v-if="prevPost" :to="`/blog/${prevPost.slug || prevPost.id}`" class="nav-btn">← Previous Post</router-link>
        <span v-else></span>
        <router-link v-if="nextPost" :to="`/blog/${nextPost.slug || nextPost.id}`" class="nav-btn">Next Post →</router-link>
        <span v-else></span>
      </nav>

      <CommentsSection v-if="post.id" collection-name="posts" :doc-id="post.id" />
    </article>
  </div>

  <Teleport to="body">
    <div
      v-if="lightboxSrc"
      class="blog-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="Full size image"
    >
      <button type="button" class="blog-lightbox-backdrop" aria-label="Close" @click="closeLightbox" />
      <div class="blog-lightbox-panel">
        <button type="button" class="blog-lightbox-close" aria-label="Close" @click="closeLightbox">×</button>
        <img :src="lightboxSrc" alt="" class="blog-lightbox-img" />
        <button type="button" class="blog-lightbox-done" @click="closeLightbox">Close</button>
        <p class="blog-lightbox-hint">Tap outside, press Esc, or use Close</p>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'
import CommentsSection from '@/components/CommentsSection.vue'
import { db } from '@/firebase'
import { collection, query, where, getDocs, doc as firestoreDoc, getDoc, orderBy, limit } from 'firebase/firestore'
import { estimateReadTime } from '@/utils/blogUtils'

const route = useRoute()
const post = ref(null)
const prevPost = ref(null)
const nextPost = ref(null)
const loading = ref(true)
const lightboxSrc = ref(null)

const readTime = computed(() => {
  if (!post.value?.content) return 0
  return estimateReadTime(post.value.content)
})

onMounted(() => {
  loadPost()
  document.addEventListener('keydown', onLightboxKeydown)
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onLightboxKeydown)
  document.body.style.overflow = ''
})
watch(() => route.params.slug, () => loadPost())
watch(lightboxSrc, (src) => {
  document.body.style.overflow = src ? 'hidden' : ''
})

function onContentClick(e) {
  const link = e.target.closest('a.blog-img-link')
  if (!link) return
  e.preventDefault()
  lightboxSrc.value = link.getAttribute('href')
}

function closeLightbox() {
  lightboxSrc.value = null
}

function onLightboxKeydown(e) {
  if (e.key === 'Escape' && lightboxSrc.value) closeLightbox()
}

const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogv|mkv|m3u8)(\?|$)/i
const PDF_EXT_RE = /\.pdf(\?|$)/i

/**
 * Computed-time HTML transform: rewrites video and PDF file attachments
 * (plus bare video-/PDF-URL anchors) into real, playable embeds before
 * v-html runs.
 *
 * Why this exists: Trix renders a file attachment as
 *   <figure data-trix-attachment="{...,url,contentType}">
 *     <a href="firebase-url"><our content></a>
 *   </figure>
 * — the wrapping <a> turns any click into a download. Trix's HTML sanitizer
 * also strips media attributes like `controls`/`preload` from <video> and
 * blocks <iframe> entirely. So we rewrite each attachment figure into a
 * clean playable element here.
 */
const renderedContent = computed(() => upgradePostEmbeds(post.value?.content || ''))

function upgradePostEmbeds(html) {
  if (!html) return ''
  // Use a detached document so we don't run scripts or fetch resources.
  const doc = new DOMParser().parseFromString(`<!doctype html><body>${html}`, 'text/html')

  // Pass 1: Trix attachment figures (covers PDFs, videos, etc.).
  doc.body.querySelectorAll('figure[data-trix-attachment]').forEach((figure) => {
    let data
    try {
      data = JSON.parse(figure.getAttribute('data-trix-attachment') || '{}')
    } catch {
      return
    }
    const url = data?.url || data?.href
    if (!url) return
    const contentType = data?.contentType || ''
    const filename = data?.filename || ''
    if (contentType.startsWith('video/') || VIDEO_EXT_RE.test(url)) {
      figure.replaceWith(buildVideoEmbed(doc, url, contentType))
      return
    }
    if (contentType === 'application/pdf' || PDF_EXT_RE.test(url) || PDF_EXT_RE.test(filename)) {
      figure.replaceWith(buildPdfEmbed(doc, url, filename))
      return
    }
  })

  // Pass 2: bare anchors that point at a video/PDF file (or are explicitly
  // tagged via class / data-mime). We deliberately skip anchors that wrap
  // non-text content (e.g. images hyperlinked elsewhere) so we don't break
  // captioned-image links.
  doc.body.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href') || ''
    const explicitMime = a.getAttribute('data-mime') || ''
    const isVideo = explicitMime.startsWith('video/') ||
      a.classList.contains('blog-video-embed') ||
      VIDEO_EXT_RE.test(href)
    if (isVideo) {
      if (a.children.length > 0 && !a.classList.contains('blog-video-embed')) return
      a.replaceWith(buildVideoEmbed(doc, href, explicitMime))
      return
    }
    const isPdf = explicitMime === 'application/pdf' ||
      a.classList.contains('blog-pdf-link') ||
      PDF_EXT_RE.test(href)
    if (isPdf) {
      // For PDF links, only convert if they're inside our pdf-embed wrapper
      // or are bare text links; never replace links the author put around
      // other content.
      const insideEmbedWrapper = a.closest('.pdf-embed')
      const isBareTextLink = a.children.length === 0
      if (!insideEmbedWrapper && !isBareTextLink && !a.classList.contains('blog-pdf-link')) return
      const wrapper = insideEmbedWrapper || a
      const filename = a.getAttribute('data-name') || decodeFilenameFromUrl(href) || ''
      wrapper.replaceWith(buildPdfEmbed(doc, href, filename))
    }
  })

  // Pass 3: lazy-load all content images (new + existing posts).
  doc.body.querySelectorAll('img').forEach((img) => {
    img.setAttribute('loading', 'lazy')
    img.setAttribute('decoding', 'async')
  })

  return doc.body.innerHTML
}

function decodeFilenameFromUrl(url) {
  try {
    const u = new URL(url)
    const last = decodeURIComponent(u.pathname.split('/').pop() || '')
    return last
  } catch {
    return ''
  }
}

function buildVideoEmbed(doc, url, mime) {
  const wrap = doc.createElement('div')
  wrap.className = 'video-embed video-embed-file'
  const video = doc.createElement('video')
  video.setAttribute('controls', '')
  video.setAttribute('preload', 'metadata')
  video.setAttribute('playsinline', '')
  video.setAttribute('src', url)
  if (mime) video.setAttribute('type', mime)
  wrap.appendChild(video)
  return wrap
}

function buildPdfEmbed(doc, url, filename) {
  const wrap = doc.createElement('div')
  wrap.className = 'pdf-embed pdf-embed-file'

  const iframe = doc.createElement('iframe')
  iframe.setAttribute('src', url)
  iframe.setAttribute('loading', 'lazy')
  iframe.setAttribute('title', filename || 'PDF document')
  wrap.appendChild(iframe)

  // Download link below the iframe — graceful fallback if iframe can't render
  // (rare modern browsers, mobile Safari with large PDFs, etc.).
  const link = doc.createElement('a')
  link.className = 'pdf-embed-link'
  link.setAttribute('href', url)
  link.setAttribute('target', '_blank')
  link.setAttribute('rel', 'noopener')
  link.textContent = filename ? `Open PDF: ${filename}` : 'Open PDF in new tab'
  wrap.appendChild(link)

  return wrap
}

async function loadPost() {
  const slug = route.params.slug
  if (!slug) return
  loading.value = true
  post.value = null
  prevPost.value = null
  nextPost.value = null
  try {
    const q = query(collection(db, 'posts'), where('slug', '==', slug))
    const snapshot = await getDocs(q)
    if (!snapshot.empty) {
      const d = snapshot.docs[0]
      const data = d.data()
      const isDraft = data.status === 'draft'
      const scheduled = data.scheduledFor?.toDate?.() ?? data.scheduledFor
      const isFuture = scheduled && new Date(scheduled) > new Date()
      if (isDraft || isFuture || data.deletedAt) {
        post.value = null
      } else {
        post.value = { id: d.id, ...data }
      }
    } else {
      const docRef = firestoreDoc(db, 'posts', slug)
      const docSnap = await getDoc(docRef)
      if (docSnap.exists()) {
        const data = docSnap.data()
        const isDraft2 = data.status === 'draft'
        const scheduled2 = data.scheduledFor?.toDate?.() ?? data.scheduledFor
        const isFuture2 = scheduled2 && new Date(scheduled2) > new Date()
        if (isDraft2 || isFuture2 || data.deletedAt) {
          post.value = null
        } else {
          post.value = { id: docSnap.id, ...data }
        }
      }
    }
    if (post.value) await loadAdjacentPosts()
  } catch (err) {
    console.error('Error loading post:', err)
  } finally {
    loading.value = false
  }
}

async function loadAdjacentPosts() {
  // The list view sorts by createdAt desc, so:
  //   prevPost = the immediately-newer post (createdAt > current)
  //   nextPost = the immediately-older post (createdAt < current)
  // We fetch a small buffer (limit 10) so we can skip drafts, future-
  // scheduled posts, and soft-deleted ones in JS — much cheaper than the
  // previous full-collection scan, but still doesn't need a composite index.
  try {
    const current = post.value
    if (!current?.createdAt) return
    const [newerSnap, olderSnap] = await Promise.all([
      getDocs(query(
        collection(db, 'posts'),
        where('createdAt', '>', current.createdAt),
        orderBy('createdAt', 'asc'),
        limit(10)
      )),
      getDocs(query(
        collection(db, 'posts'),
        where('createdAt', '<', current.createdAt),
        orderBy('createdAt', 'desc'),
        limit(10)
      ))
    ])
    const now = new Date()
    const isVisible = (data) => {
      if (data.deletedAt) return false
      if (data.status === 'draft') return false
      const s = data.scheduledFor?.toDate?.() ?? data.scheduledFor
      return !s || new Date(s) <= now
    }
    const firstVisible = (snap) => {
      for (const d of snap.docs) {
        const data = d.data()
        if (isVisible(data)) return { id: d.id, ...data }
      }
      return null
    }
    prevPost.value = firstVisible(newerSnap)
    nextPost.value = firstVisible(olderSnap)
  } catch (err) {
    console.error('Error loading adjacent posts:', err)
  }
}

function formatDate(timestamp) {
  if (!timestamp) return ''
  const d = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}
</script>

<style scoped>
.loading, .not-found {
  text-align: center;
  padding: 3rem;
  color: var(--color-accent);
}

.not-found a {
  color: var(--color-accent);
}

.post-article {
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 8px;
  padding: 2rem;
}

.back-link {
  display: inline-block;
  margin-bottom: 1rem;
  color: var(--color-accent);
  text-decoration: none;
  font-weight: 700;
}

.back-link:hover {
  text-decoration: underline;
}

.post-title {
  font-family: var(--font-display);
  font-size: 2rem;
  letter-spacing: 2px;
  margin: 0 0 0.25rem;
}

.post-meta {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 0.5rem;
}

.post-date, .post-read-time {
  font-size: 0.9rem;
  color: var(--color-border);
}

.post-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
}

.tag-link {
  padding: 0.2rem 0.6rem;
  font-size: 0.8rem;
  background: var(--color-bg);
  border: 2px solid var(--color-border);
  border-radius: 999px;
  color: var(--color-accent);
  text-decoration: none;
  font-weight: 700;
}

.tag-link:hover {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-paper);
}

.post-cover {
  width: 100%;
  height: auto;
  border-radius: 6px;
  border: 2px solid var(--color-border);
  margin-bottom: 1.5rem;
}

.post-content {
  font-size: 1.1rem;
  line-height: 1.5;
}

.post-content :deep(img),
.post-content :deep(figure) {
  max-width: 100%;
  margin: 1rem 0;
  display: block;
}

.post-content :deep(img) {
  height: auto;
  border-radius: 6px;
  border: 2px solid var(--color-border);
}

.post-content :deep(figure) {
  margin-left: 0;
  margin-right: 0;
}

/* Display size classes for blog images */
.post-content :deep(.blog-img-small img),
.post-content :deep(.blog-img-small figure) { max-width: 400px; margin-left: auto; margin-right: auto; }
.post-content :deep(.blog-img-medium img),
.post-content :deep(.blog-img-medium figure) { max-width: 600px; margin-left: auto; margin-right: auto; }
.post-content :deep(.blog-img-large img),
.post-content :deep(.blog-img-large figure) { max-width: 900px; margin-left: auto; margin-right: auto; }
.post-content :deep(.blog-img-full img),
.post-content :deep(.blog-img-full figure) { max-width: 100%; }

.post-content :deep(a.blog-img-link) {
  cursor: zoom-in;
  display: block;
  text-decoration: none;
}

.post-content :deep(a.blog-img-link:hover img) {
  border-color: var(--color-accent);
}

.post-content :deep(p) {
  margin: 0 0 1rem;
}

.post-content :deep(h2),
.post-content :deep(h3) {
  font-family: var(--font-display);
  letter-spacing: 1px;
  margin: 1.5rem 0 0.75rem;
}

/* Dialogue/script formatting – use Quote button in editor */
.post-content :deep(blockquote) {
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

/* Trix uses div for blocks, not p */
/* Add space before each new speaker (bold label like "Mom:", "Me:") */
.post-content :deep(blockquote strong::before),
.post-content :deep(blockquote b::before) {
  content: "";
  display: block;
  margin-top: 1em;
}

.post-content :deep(blockquote strong:first-child::before),
.post-content :deep(blockquote b:first-child::before) {
  margin-top: 0;
}

/* Image captions */
.post-content :deep(figcaption),
.post-content :deep(.blog-caption) {
  font-size: 0.9rem;
  color: var(--color-accent);
  text-align: center;
  margin-top: -0.5rem;
  margin-bottom: 1rem;
}

/* Video embeds */
.post-content :deep(.video-embed) {
  margin: 1.5rem 0;
  position: relative;
  width: 100%;
  max-width: 560px;
  padding-bottom: 56.25%;
}

.post-content :deep(.video-embed iframe) {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border-radius: 8px;
}

.post-content :deep(.video-embed-file) {
  position: static;
  padding-bottom: 0;
  max-width: 720px;
  margin: 1.5rem auto;
}

.post-content :deep(.video-embed-file video) {
  position: static;
  width: 100%;
  height: auto;
  display: block;
  border-radius: 8px;
  border: 2px solid var(--color-border);
  background: #000;
}

/* PDF embeds */
.post-content :deep(.pdf-embed-file) {
  margin: 1.5rem auto;
  max-width: 720px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.post-content :deep(.pdf-embed-file iframe) {
  width: 100%;
  height: 80vh;
  max-height: 900px;
  min-height: 480px;
  border: 2px solid var(--color-border);
  border-radius: 8px;
  background: #fff;
  display: block;
}

.post-content :deep(.pdf-embed-file .pdf-embed-link) {
  align-self: flex-end;
  font-size: 0.9rem;
  color: var(--color-accent);
  font-weight: 700;
  text-decoration: none;
}

.post-content :deep(.pdf-embed-file .pdf-embed-link:hover) {
  text-decoration: underline;
}

.post-nav {
  display: flex;
  justify-content: space-between;
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 2px dashed var(--color-border);
}

.nav-btn {
  color: var(--color-accent);
  text-decoration: none;
  font-weight: 700;
}

.nav-btn:hover {
  text-decoration: underline;
}
</style>

<!-- Teleported to body — global styles so close controls always render on top -->
<style>
.blog-lightbox {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.blog-lightbox-backdrop {
  position: absolute;
  inset: 0;
  border: none;
  padding: 0;
  margin: 0;
  background: rgba(0, 0, 0, 0.88);
  cursor: zoom-out;
}

.blog-lightbox-panel {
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

.blog-lightbox-panel > * {
  pointer-events: auto;
}

.blog-lightbox-close {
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

.blog-lightbox-close:hover {
  background: rgba(255, 255, 255, 0.2);
  border-color: #fff;
}

.blog-lightbox-img {
  max-width: min(100vw - 2rem, 1600px);
  max-height: calc(100vh - 8rem);
  width: auto;
  height: auto;
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  display: block;
}

.blog-lightbox-done {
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

.blog-lightbox-done:hover {
  background: rgba(255, 255, 255, 0.28);
  border-color: #fff;
}

.blog-lightbox-hint {
  margin: 0;
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.75);
  text-align: center;
}
</style>
