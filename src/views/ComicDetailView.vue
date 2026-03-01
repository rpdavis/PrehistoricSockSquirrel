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
        <img
          v-for="(url, i) in comic.imageUrls"
          :key="i"
          :src="url"
          :alt="`Page ${i + 1}`"
          class="comic-page"
          loading="lazy"
        />
      </div>

      <nav class="comic-nav">
        <router-link v-if="prevComic" :to="`/comics/${prevComic.slug || prevComic.id}`" class="nav-btn">← Previous Comic</router-link>
        <span v-else></span>
        <router-link v-if="nextComic" :to="`/comics/${nextComic.slug || nextComic.id}`" class="nav-btn">Next Comic →</router-link>
        <span v-else></span>
      </nav>

      <p v-if="comic.createdAt" class="comic-date">
        Published {{ formatDate(comic.createdAt) }}
      </p>
    </article>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { db } from '@/firebase'
import { collection, query, where, getDocs, doc as firestoreDoc, getDoc, orderBy } from 'firebase/firestore'

const route = useRoute()
const comic = ref(null)
const prevComic = ref(null)
const nextComic = ref(null)
const loading = ref(true)
const copied = ref(false)

onMounted(() => loadComic())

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
      comic.value = { id: d.id, ...d.data() }
    } else {
      // Fallback: try loading by document ID
      const docRef = firestoreDoc(db, 'comics', slug)
      const docSnap = await getDoc(docRef)
      if (docSnap.exists()) {
        comic.value = { id: docSnap.id, ...docSnap.data() }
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
  try {
    const allQ = query(collection(db, 'comics'), orderBy('createdAt', 'desc'))
    const allSnap = await getDocs(allQ)
    const all = allSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    const idx = all.findIndex(c => c.id === comic.value.id)
    prevComic.value = idx > 0 ? all[idx - 1] : null
    nextComic.value = idx < all.length - 1 ? all[idx + 1] : null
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

.comic-page {
  width: 100%;
  height: auto;
  border-radius: 4px;
  border: 2px solid var(--color-border);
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
</style>
