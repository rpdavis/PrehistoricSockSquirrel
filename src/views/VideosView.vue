<template>
  <div class="videos-page">
    <h1 class="page-title">Videos</h1>

    <div class="search-bar">
      <input
        v-model="searchQuery"
        type="text"
        placeholder="Search videos..."
        class="search-input"
      />
    </div>

    <div v-if="loading" class="loading">Loading videos...</div>
    <div v-else-if="filtered.length === 0" class="empty">
      <p v-if="searchQuery">No videos match "{{ searchQuery }}".</p>
      <p v-else>No videos yet. Check back soon!</p>
    </div>
    <template v-else>
      <div class="video-grid">
        <router-link
          v-for="video in paged"
          :key="video.id"
          :to="`/videos/${video.slug || video.id}`"
          class="video-card"
        >
          <div class="video-thumb">
            <img
              v-if="thumbFor(video)"
              :src="thumbFor(video)"
              :alt="video.title"
              loading="lazy"
            />
            <div v-else class="video-placeholder">▶</div>
            <span class="video-play-badge">▶</span>
          </div>
          <h3 class="video-title">{{ video.title }}</h3>
          <p v-if="video.description" class="video-desc">{{ truncate(video.description, 80) }}</p>
          <span class="video-date">{{ formatDate(video.createdAt) }}</span>
        </router-link>
      </div>

      <nav v-if="totalPages > 1" class="pagination">
        <button class="page-btn" :disabled="currentPage === 1" @click="currentPage--">← Prev</button>
        <button
          v-for="p in pageNumbers"
          :key="p"
          class="page-btn"
          :class="{ active: p === currentPage }"
          @click="currentPage = p"
        >{{ p }}</button>
        <button class="page-btn" :disabled="currentPage === totalPages" @click="currentPage++">Next →</button>
      </nav>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { db } from '@/firebase'
import { collection, query, orderBy, getDocs } from 'firebase/firestore'
import { videoThumbnail } from '@/utils/videoEmbed'

const PER_PAGE = 12
const videos = ref([])
const loading = ref(true)
const searchQuery = ref('')
const debouncedQuery = ref('')
const currentPage = ref(1)
let debounceTimer = null

watch(searchQuery, (val) => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    debouncedQuery.value = val
    currentPage.value = 1
  }, 300)
})

onBeforeUnmount(() => clearTimeout(debounceTimer))

onMounted(async () => {
  try {
    const q = query(collection(db, 'videos'), orderBy('createdAt', 'desc'))
    const snapshot = await getDocs(q)
    videos.value = snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .filter((v) => !v.deletedAt)
  } catch (err) {
    console.error('Error loading videos:', err)
  } finally {
    loading.value = false
  }
})

function thumbFor(video) {
  return video.thumbnailUrl || videoThumbnail(video) || ''
}

const filtered = computed(() => {
  const q = debouncedQuery.value.trim().toLowerCase()
  if (!q) return videos.value
  return videos.value.filter((v) =>
    (v.title || '').toLowerCase().includes(q) ||
    (v.description || '').toLowerCase().includes(q)
  )
})

const totalPages = computed(() => Math.ceil(filtered.value.length / PER_PAGE))

const paged = computed(() => {
  const start = (currentPage.value - 1) * PER_PAGE
  return filtered.value.slice(start, start + PER_PAGE)
})

const pageNumbers = computed(() => {
  const total = totalPages.value
  const cur = currentPage.value
  const pages = []
  const range = 2
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= cur - range && i <= cur + range)) {
      pages.push(i)
    }
  }
  return pages
})

function truncate(str, len) {
  if (!str) return ''
  return str.length > len ? str.slice(0, len) + '...' : str
}

function formatDate(timestamp) {
  if (!timestamp) return ''
  const d = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}
</script>

<style scoped>
.page-title {
  font-family: var(--font-display);
  font-size: 2rem;
  letter-spacing: 2px;
  margin: 0 0 1.5rem;
}

.search-bar {
  margin-bottom: 1.5rem;
}

.search-input {
  width: 100%;
  max-width: 400px;
  padding: 0.6rem 1rem;
  font-family: var(--font-body);
  font-size: 1rem;
  border: 2px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-paper);
  color: var(--color-ink);
  outline: none;
}

.search-input:focus {
  border-color: var(--color-accent);
}

.loading,
.empty {
  text-align: center;
  padding: 3rem;
  color: var(--color-accent);
}

.video-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1.5rem;
}

.video-card {
  text-decoration: none;
  color: inherit;
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}

.video-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
}

.video-thumb {
  position: relative;
  aspect-ratio: 16/9;
  background: var(--color-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.video-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.video-placeholder {
  font-size: 3rem;
  color: var(--color-border);
}

.video-play-badge {
  position: absolute;
  inset: 0;
  margin: auto;
  width: 3.25rem;
  height: 3.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.4rem;
  color: #fff;
  background: rgba(44, 24, 16, 0.6);
  border: 2px solid rgba(255, 255, 255, 0.85);
  border-radius: 50%;
  padding-left: 0.2rem;
  pointer-events: none;
}

.video-title {
  font-family: var(--font-display);
  font-size: 1.3rem;
  margin: 0.75rem 1rem 0;
  letter-spacing: 1px;
}

.video-desc {
  margin: 0.5rem 1rem;
  font-size: 0.95rem;
  color: var(--color-accent);
}

.video-date {
  display: block;
  margin: 0 1rem 1rem;
  font-size: 0.8rem;
  color: var(--color-border);
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.5rem;
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 2px dashed var(--color-border);
}

.page-btn {
  padding: 0.4rem 0.75rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.9rem;
  background: var(--color-paper);
  border: 2px solid var(--color-border);
  border-radius: 5px;
  color: var(--color-ink);
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
}

.page-btn:hover:not(:disabled) {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.page-btn.active {
  background: var(--color-accent);
  border-color: var(--color-accent);
  color: var(--color-paper);
}

.page-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
