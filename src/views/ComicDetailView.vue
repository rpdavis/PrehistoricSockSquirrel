<template>
  <div class="comic-detail">
    <div v-if="loading" class="loading">Loading comic...</div>
    <div v-else-if="!comic" class="not-found">
      <p>Comic not found.</p>
      <router-link to="/comics">Back to Comics</router-link>
    </div>
    <article v-else class="comic-article">
      <h1 class="comic-title">{{ comic.title }}</h1>
      <p v-if="comic.description" class="comic-desc">{{ comic.description }}</p>

      <div class="share-bar">
        <button class="share-btn" @click="copyLink">{{ copied ? 'Copied!' : 'Share: Copy Link' }}</button>
      </div>

      <div class="comic-pages">
        <div
          v-for="(url, i) in comic.imageUrls"
          :key="i"
          class="comic-page-block"
        >
          <img
            :src="url"
            :alt="`Page ${i + 1}`"
            class="comic-page"
            loading="lazy"
            role="button"
            tabindex="0"
            @click="openLightbox(url)"
            @keydown.enter="openLightbox(url)"
          />
          <p v-if="(comic.pageTexts || [])[i]" class="comic-page-text">{{ (comic.pageTexts || [])[i] }}</p>
        </div>
      </div>

      <!-- Lightbox for enlarged view -->
      <Teleport to="body">
        <div
          v-if="lightboxUrl"
          class="lightbox-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged comic page"
          @click.self="closeLightbox"
        >
          <button ref="lightboxCloseRef" class="lightbox-close" aria-label="Close" @click="closeLightbox">&times;</button>
          <div class="lightbox-img-wrap">
            <img :src="lightboxUrl" :alt="lightboxUrl ? 'Enlarged page' : ''" class="lightbox-img" />
          </div>
        </div>
      </Teleport>

      <nav class="comic-nav">
        <router-link v-if="prevComic" :to="`/comics/${prevComic.slug || prevComic.id}`" class="nav-btn">← Previous Comic</router-link>
        <span v-else></span>
        <router-link v-if="nextComic" :to="`/comics/${nextComic.slug || nextComic.id}`" class="nav-btn">Next Comic →</router-link>
        <span v-else></span>
      </nav>

      <p v-if="comic.createdAt || comic.scheduledFor" class="comic-date">
        Published {{ formatDate(comic.scheduledFor || comic.createdAt) }}
      </p>

      <CommentsSection v-if="comic.id" collection-name="comics" :doc-id="comic.id" />
    </article>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import CommentsSection from '@/components/CommentsSection.vue'
import { db } from '@/firebase'
import { collection, query, where, getDocs, doc as firestoreDoc, getDoc, orderBy, limit } from 'firebase/firestore'
import { isPubliclyVisible } from '@/utils/publishAt'

const route = useRoute()
const comic = ref(null)
const prevComic = ref(null)
const nextComic = ref(null)
const loading = ref(true)
const copied = ref(false)
const lightboxUrl = ref(null)
const lightboxCloseRef = ref(null)

onMounted(() => loadComic())

watch(lightboxUrl, (url, _oldUrl, onCleanup) => {
  if (url) {
    const onEscape = (e) => {
      if (e.key === 'Escape') closeLightbox()
    }
    document.addEventListener('keydown', onEscape)
    // onCleanup runs before the next trigger and when the component unmounts,
    // so the listener can't accumulate (returning a function from a watch
    // callback does nothing — that was the old bug here).
    onCleanup(() => document.removeEventListener('keydown', onEscape))
  }
})

function openLightbox(url) {
  lightboxUrl.value = url
  nextTick(() => lightboxCloseRef.value?.focus())
}

function closeLightbox() {
  lightboxUrl.value = null
}

watch(() => route.params.slug, () => loadComic())

async function loadComic() {
  const slug = route.params.slug
  if (!slug) return
  loading.value = true
  comic.value = null
  try {
    // Try slug query first
    const q = query(
      collection(db, 'comics'),
      where('slug', '==', slug)
    )
    const snapshot = await getDocs(q)
    if (!snapshot.empty) {
      const d = snapshot.docs[0]
      const data = d.data()
      if (isPubliclyVisible({ ...data })) comic.value = { id: d.id, ...data }
    } else {
      const docRef = firestoreDoc(db, 'comics', slug)
      const docSnap = await getDoc(docRef)
      if (docSnap.exists()) {
        const data = docSnap.data()
        if (isPubliclyVisible({ ...data })) comic.value = { id: docSnap.id, ...data }
      }
    }
    // Load prev/next comics
    if (comic.value && comic.value.createdAt) {
      await loadAdjacentComics()
    }
  } catch (err) {
    console.error('Error loading comic:', err)
  } finally {
    loading.value = false
  }
}

async function loadAdjacentComics() {
  // The list view sorts by createdAt desc, so:
  //   prevComic = the immediately-newer comic (createdAt > current)
  //   nextComic = the immediately-older comic (createdAt < current)
  // We fetch a small buffer (limit 10) so we can skip soft-deleted and
  // still-scheduled ones in JS without a composite index.
  try {
    const current = comic.value
    if (!current?.createdAt) return
    const [newerSnap, olderSnap] = await Promise.all([
      getDocs(query(
        collection(db, 'comics'),
        where('createdAt', '>', current.createdAt),
        orderBy('createdAt', 'asc'),
        limit(10)
      )),
      getDocs(query(
        collection(db, 'comics'),
        where('createdAt', '<', current.createdAt),
        orderBy('createdAt', 'desc'),
        limit(10)
      ))
    ])
    const firstLive = (snap) => {
      for (const d of snap.docs) {
        const data = d.data()
        if (isPubliclyVisible(data)) return { id: d.id, ...data }
      }
      return null
    }
    prevComic.value = firstLive(newerSnap)
    nextComic.value = firstLive(olderSnap)
  } catch (err) {
    console.error('Error loading adjacent comics:', err)
  }
}

function copyLink() {
  navigator.clipboard.writeText(window.location.href)
  copied.value = true
  setTimeout(() => (copied.value = false), 2000)
}

function formatDate(timestamp) {
  if (!timestamp) return ''
  const d = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}
</script>

<style scoped>
.loading,
.not-found {
  text-align: center;
  padding: 3rem;
  color: var(--color-accent);
}

.not-found a {
  color: var(--color-accent);
}

.comic-article {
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

.comic-title {
  font-family: var(--font-display);
  font-size: 2rem;
  letter-spacing: 2px;
  margin: 0 0 0.5rem;
}

.comic-desc {
  margin: 0 0 1.5rem;
  font-size: 1.1rem;
  color: var(--color-accent);
}

.comic-pages {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.comic-page-block {
  margin-bottom: 1rem;
}

.comic-page {
  width: 100%;
  height: auto;
  border-radius: 4px;
  border: 2px solid var(--color-border);
  cursor: zoom-in;
}

.comic-page-text {
  margin: 0.5rem 0 0;
  font-size: 1rem;
  line-height: 1.5;
  color: var(--color-accent);
  font-style: italic;
}

.share-bar {
  margin-bottom: 1.5rem;
}

.share-btn {
  padding: 0.4rem 0.8rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.9rem;
  background: transparent;
  border: 2px solid var(--color-border);
  border-radius: 6px;
  color: var(--color-accent);
  cursor: pointer;
}

.share-btn:hover {
  border-color: var(--color-accent);
}

.comic-nav {
  display: flex;
  justify-content: space-between;
  margin-bottom: 1.5rem;
  padding-top: 1.5rem;
  border-top: 2px dashed var(--color-border);
}

.nav-btn {
  color: var(--color-accent);
  text-decoration: none;
  font-weight: 700;
  font-size: 1rem;
}

.nav-btn:hover {
  text-decoration: underline;
}

.comic-date {
  font-size: 0.9rem;
  color: var(--color-border);
}

/* Lightbox overlay */
.lightbox-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(70, 45, 25, 0.96);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  cursor: zoom-out;
}

.lightbox-close {
  position: absolute;
  top: 1rem;
  right: 1rem;
  width: 2.5rem;
  height: 2.5rem;
  font-size: 2rem;
  line-height: 1;
  background: var(--color-paper);
  border: 2px solid var(--color-border);
  border-radius: 50%;
  color: var(--color-ink);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  transition: border-color 0.2s, background 0.2s;
}

.lightbox-close:hover {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-paper);
}

.lightbox-img-wrap {
  max-width: min(1400px, 95vw);
  width: 95vw;
  max-height: 95vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Force image to scale up to fill viewport – much bigger than inline view */
.lightbox-img {
  width: 100%;
  height: auto;
  max-height: 95vh;
  object-fit: contain;
  border-radius: 4px;
  border: 2px solid var(--color-border);
  cursor: default;
}
</style>
