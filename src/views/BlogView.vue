<template>
  <div class="blog-page">
    <h1 class="page-title">Blog</h1>
    <div v-if="selectedTag" class="tag-filter">
      <span>Filtering by: <strong>{{ selectedTag }}</strong></span>
      <router-link to="/blog" class="clear-tag">Clear</router-link>
    </div>
    <div v-if="loading" class="loading">Loading posts...</div>
    <div v-else-if="posts.length === 0" class="empty">
      <p>No blog posts yet. Check back soon!</p>
    </div>
    <div v-else class="post-list">
      <router-link
        v-for="post in posts"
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
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { db } from '@/firebase'
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore'
import { estimateReadTime } from '@/utils/blogUtils'

const route = useRoute()
const posts = ref([])
const loading = ref(true)

const selectedTag = computed(() => route.query.tag || null)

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
    // Filter out scheduled posts that aren't live yet
    all = all.filter(p => {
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
