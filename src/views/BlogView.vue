<template>
  <div class="blog-page">
    <h1 class="page-title">Blog</h1>

    <div class="search-bar">
      <input
        v-model="searchQuery"
        type="text"
        placeholder="Search posts..."
        class="search-input"
      />
    </div>

    <div v-if="selectedTag" class="tag-filter">
      <span>Filtering by: <strong>{{ selectedTag }}</strong></span>
      <router-link to="/blog" class="clear-tag">Clear</router-link>
    </div>

    <div v-if="loading" class="loading">Loading posts...</div>
    <div v-else-if="filtered.length === 0" class="empty">
      <p v-if="searchQuery">No posts match "{{ searchQuery }}".</p>
      <p v-else>No blog posts yet. Check back soon!</p>
    </div>
    <template v-else>
      <div class="post-list">
        <router-link
          v-for="post in paged"
          :key="post.id"
          :to="`/blog/${post.slug || post.id}`"
          class="post-card"
        >
          <img
            v-if="post.coverUrl"
            :src="post.coverUrl"
            :alt="post.title"
            class="post-cover"
            loading="lazy"
          />
          <div class="post-info">
            <h2 class="post-title">{{ post.title }}</h2>
            <p v-if="post.excerpt" class="post-excerpt">{{ post.excerpt }}</p>
            <div class="post-meta-row">
              <span class="post-date">{{ formatDate(post.createdAt) }}</span>
              <span v-if="post.readTime" class="post-read-time">~{{ post.readTime }} min read</span>
            </div>
            <div v-if="post.tags?.length" class="post-tags-preview">
              <span v-for="tag in post.tags.slice(0, 3)" :key="tag" class="tag-pill">{{ tag }}</span>
            </div>
          </div>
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
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'
import { db } from '@/firebase'
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore'
import { estimateReadTime } from '@/utils/blogUtils'

const PER_PAGE = 10
const route = useRoute()
const posts = ref([])
const loading = ref(true)
const searchQuery = ref('')
const debouncedQuery = ref('')
const currentPage = ref(1)
let debounceTimer = null

const selectedTag = computed(() => route.query.tag || null)

watch(searchQuery, (val) => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    debouncedQuery.value = val
    currentPage.value = 1
  }, 300)
})

onBeforeUnmount(() => clearTimeout(debounceTimer))

onMounted(loadPosts)
watch(() => route.query.tag, loadPosts)

async function loadPosts() {
  loading.value = true
  try {
    const q = query(
      collection(db, 'posts'),
      where('status', '==', 'published'),
      orderBy('createdAt', 'desc')
    )
    const snapshot = await getDocs(q)
    const now = new Date()
    let all = snapshot.docs.map(doc => {
      const d = doc.data()
      const readTime = estimateReadTime(d.content)
      return { id: doc.id, ...d, readTime }
    })
    all = all.filter(p => {
      if (p.deletedAt) return false
      const scheduled = p.scheduledFor?.toDate?.() ?? p.scheduledFor
      if (!scheduled) return true
      return new Date(scheduled) <= now
    })
    if (selectedTag.value) {
      all = all.filter(p => p.tags?.includes(selectedTag.value))
    }
    posts.value = all
  } catch (err) {
    console.error('Error loading posts:', err)
    posts.value = []
  } finally {
    loading.value = false
  }
}

const filtered = computed(() => {
  const q = debouncedQuery.value.trim().toLowerCase()
  if (!q) return posts.value
  return posts.value.filter((p) =>
    (p.title || '').toLowerCase().includes(q) ||
    (p.excerpt || '').toLowerCase().includes(q) ||
    (p.tags || []).some(t => t.toLowerCase().includes(q))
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

.loading, .empty {
  text-align: center;
  padding: 3rem;
  color: var(--color-accent);
}

.post-list {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.post-card {
  display: flex;
  gap: 1.5rem;
  text-decoration: none;
  color: inherit;
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}

.post-card:hover {
  transform: translateX(4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.post-cover {
  width: 180px;
  min-width: 180px;
  object-fit: cover;
}

.post-info {
  flex: 1;
  padding: 1rem;
}

.post-title {
  font-family: var(--font-display);
  font-size: 1.4rem;
  letter-spacing: 1px;
  margin: 0 0 0.5rem;
}

.post-excerpt {
  margin: 0 0 0.5rem;
  font-size: 0.95rem;
  color: var(--color-accent);
}

.post-meta-row {
  display: flex;
  gap: 1rem;
  font-size: 0.85rem;
  color: var(--color-border);
  margin-bottom: 0.25rem;
}

.post-date, .post-read-time {
  font-size: 0.85rem;
  color: var(--color-border);
}

.post-tags-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.25rem;
}

.tag-pill {
  padding: 0.15rem 0.45rem;
  font-size: 0.75rem;
  background: var(--color-bg);
  border-radius: 999px;
  color: var(--color-accent);
}

.tag-filter {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
  padding: 0.75rem 1rem;
  background: var(--color-paper);
  border: 2px solid var(--color-border);
  border-radius: 8px;
}

.clear-tag {
  color: var(--color-accent);
  font-weight: 700;
  text-decoration: none;
}

.clear-tag:hover {
  text-decoration: underline;
}

/* Pagination */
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

@media (max-width: 500px) {
  .post-card {
    flex-direction: column;
  }
  .post-cover {
    width: 100%;
    min-width: auto;
    height: 180px;
  }
}
</style>
