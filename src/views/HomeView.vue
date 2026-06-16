<template>
  <div class="home">
    <template v-for="section in visibleSections" :key="section.id">
      <section v-if="section.id === 'hero'" class="hero">
        <h1 class="hero-title">{{ settings.heroTitle }}</h1>
        <p class="hero-subtitle">{{ settings.heroSubtitle }}</p>
      </section>

      <section v-else-if="section.id === 'comics'" class="latest">
        <h2 class="section-title">The Latest Comics</h2>
        <div v-if="loading" class="loading">Loading comics...</div>
        <div v-else-if="comics.length === 0" class="empty">
          <p>{{ settings.emptyComicsMessage }}</p>
        </div>
        <div v-else class="comic-grid">
          <router-link
            v-for="comic in comics.slice(0, section.count || 3)"
            :key="comic.id"
            :to="`/comics/${comic.slug || comic.id}`"
            class="comic-card"
          >
            <div class="comic-thumb">
              <img
                v-if="comic.thumbnailUrl || comic.coverUrl"
                :src="comic.thumbnailUrl || comic.coverUrl"
                :alt="comic.title"
                loading="lazy"
              />
              <div v-else class="comic-placeholder">?</div>
            </div>
            <h3 class="comic-title">{{ comic.title }}</h3>
            <p v-if="comic.description" class="comic-desc">{{ truncate(comic.description, 80) }}</p>
          </router-link>
        </div>
        <router-link to="/comics" class="view-all-link">View all comics →</router-link>
      </section>

      <section v-else-if="section.type === 'text' && (section.title || section.body)" class="home-block home-block--text">
        <h2 v-if="section.title" class="section-title">{{ section.title }}</h2>
        <p v-if="section.body" class="home-block-body">{{ section.body }}</p>
      </section>

      <section v-else-if="section.type === 'image' && section.imageUrl" class="home-block home-block--image">
        <a v-if="section.link" :href="section.link" target="_blank" rel="noopener">
          <img :src="section.imageUrl" :alt="section.caption || ''" loading="lazy" />
        </a>
        <img v-else :src="section.imageUrl" :alt="section.caption || ''" loading="lazy" />
        <p v-if="section.caption" class="home-block-caption">{{ section.caption }}</p>
      </section>

      <section v-else-if="section.id === 'blog' && blogPosts.length > 0" class="latest-blog">
        <h2 class="section-title">Latest from the Blog</h2>
        <div class="blog-preview-grid">
          <router-link
            v-for="post in blogPosts.slice(0, section.count || 3)"
            :key="post.id"
            :to="`/blog/${post.slug || post.id}`"
            class="blog-preview-card"
          >
            <div class="blog-preview-thumb">
              <img
                v-if="post.coverUrl"
                :src="post.coverUrl"
                :alt="post.title"
                loading="lazy"
              />
              <div v-else class="blog-placeholder">✎</div>
            </div>
            <h3 class="blog-preview-title">{{ post.title }}</h3>
            <p v-if="post.excerpt" class="blog-preview-excerpt">{{ truncate(post.excerpt, 100) }}</p>
            <span class="blog-preview-date">{{ formatDate(post.createdAt) }}</span>
          </router-link>
        </div>
        <router-link to="/blog" class="view-all-link">View all posts →</router-link>
      </section>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { db } from '@/firebase'
import { collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore'
import { useSiteSettings, defaultHomeSections } from '@/composables/useSiteSettings'
import { estimateReadTime } from '@/utils/blogUtils'

const { settings } = useSiteSettings()
const comics = ref([])
const loading = ref(true)
const blogPosts = ref([])

// Sections to render, in admin-configured order, skipping hidden ones.
const visibleSections = computed(() => {
  const list = settings.value.homeSections?.length
    ? settings.value.homeSections
    : defaultHomeSections
  return list.filter((s) => s.visible !== false)
})

onMounted(async () => {
  try {
    const [comicsSnap, postsSnap] = await Promise.all([
      getDocs(query(collection(db, 'comics'), orderBy('createdAt', 'desc'), limit(12))),
      getDocs(query(
        collection(db, 'posts'),
        where('status', '==', 'published'),
        orderBy('createdAt', 'desc'),
        limit(12)
      ))
    ])
    comics.value = comicsSnap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .filter(c => !c.deletedAt)

    const now = new Date()
    const posts = postsSnap.docs
      .map((doc) => {
        const d = doc.data()
        return { id: doc.id, ...d, readTime: estimateReadTime(d.content) }
      })
      .filter((p) => {
        if (p.deletedAt) return false
        const scheduled = p.scheduledFor?.toDate?.() ?? p.scheduledFor
        if (!scheduled) return true
        return new Date(scheduled) <= now
      })
    blogPosts.value = posts
  } catch (err) {
    console.error('Error loading home content:', err)
  } finally {
    loading.value = false
  }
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
.home {
  padding: 0;
}

.hero {
  text-align: center;
  padding: 2rem 0 3rem;
  border-bottom: 3px dashed var(--color-border);
  margin-bottom: 2rem;
}

.hero-title {
  font-family: var(--font-display);
  font-size: 2.5rem;
  letter-spacing: 3px;
  margin: 0 0 0.5rem;
}

.hero-subtitle {
  font-size: 1.2rem;
  margin: 0;
  color: var(--color-accent);
}

.section-title {
  font-family: var(--font-display);
  font-size: 1.8rem;
  letter-spacing: 2px;
  margin: 0 0 1.5rem;
}

.loading,
.empty {
  text-align: center;
  padding: 3rem;
  color: var(--color-accent);
}

.comic-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1.5rem;
}

.comic-card {
  text-decoration: none;
  color: inherit;
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}

.comic-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
}

.comic-thumb {
  aspect-ratio: 4/3;
  background: var(--color-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.comic-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.comic-placeholder {
  font-size: 3rem;
  color: var(--color-border);
}

.comic-title {
  font-family: var(--font-display);
  font-size: 1.3rem;
  margin: 0.75rem 1rem 0;
  letter-spacing: 1px;
}

.comic-desc {
  margin: 0.5rem 1rem 1rem;
  font-size: 0.95rem;
  color: var(--color-accent);
}

/* Latest blog section */
.latest-blog {
  margin-top: 2.5rem;
  padding-top: 2rem;
  border-top: 3px dashed var(--color-border);
}

.blog-preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1.5rem;
}

.blog-preview-card {
  text-decoration: none;
  color: inherit;
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}

.blog-preview-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
}

.blog-preview-thumb {
  aspect-ratio: 16/9;
  background: var(--color-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.blog-preview-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.blog-placeholder {
  font-size: 2.5rem;
  color: var(--color-border);
}

.blog-preview-title {
  font-family: var(--font-display);
  font-size: 1.2rem;
  margin: 0.75rem 1rem 0;
  letter-spacing: 1px;
}

.blog-preview-excerpt {
  margin: 0.5rem 1rem;
  font-size: 0.9rem;
  color: var(--color-accent);
}

.blog-preview-date {
  display: block;
  margin: 0 1rem 1rem;
  font-size: 0.8rem;
  color: var(--color-border);
}

/* Custom home blocks (admin-added) */
.home-block {
  margin: 2.5rem 0;
}

.home-block-body {
  font-size: 1.05rem;
  line-height: 1.7;
  white-space: pre-line;
  margin: 0;
}

.home-block--image {
  text-align: center;
}

.home-block--image img {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  border: 3px solid var(--color-border);
}

.home-block-caption {
  margin: 0.5rem 0 0;
  font-size: 0.9rem;
  color: var(--color-accent);
}

.view-all-link {
  display: inline-block;
  margin-top: 1.5rem;
  color: var(--color-accent);
  font-weight: 700;
  text-decoration: none;
}

.view-all-link:hover {
  text-decoration: underline;
}
</style>
