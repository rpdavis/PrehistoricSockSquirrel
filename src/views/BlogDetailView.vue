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
      <img v-if="post.coverUrl" :src="post.coverUrl" :alt="post.title" class="post-cover" />
      <div class="post-content" v-html="post.content"></div>

      <nav class="post-nav">
        <router-link v-if="prevPost" :to="`/blog/${prevPost.slug || prevPost.id}`" class="nav-btn">← Previous Post</router-link>
        <span v-else></span>
        <router-link v-if="nextPost" :to="`/blog/${nextPost.slug || nextPost.id}`" class="nav-btn">Next Post →</router-link>
        <span v-else></span>
      </nav>
    </article>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { db } from '@/firebase'
import { collection, query, where, getDocs, doc as firestoreDoc, getDoc, orderBy } from 'firebase/firestore'
import { estimateReadTime } from '@/utils/blogUtils'

const route = useRoute()
const post = ref(null)
const prevPost = ref(null)
const nextPost = ref(null)
const loading = ref(true)

const readTime = computed(() => {
  if (!post.value?.content) return 0
  return estimateReadTime(post.value.content)
})

onMounted(() => loadPost())
watch(() => route.params.slug, () => loadPost())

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
      if (isDraft || isFuture) {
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
        if (isDraft2 || isFuture2) {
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
  try {
    const allQ = query(collection(db, 'posts'), orderBy('createdAt', 'desc'))
    const allSnap = await getDocs(allQ)
    const now = new Date()
    let all = allSnap.docs.map(d => ({ id: d.id, ...d.data() }))
    all = all.filter(p => {
      if (p.status === 'draft') return false
      const s = p.scheduledFor?.toDate?.() ?? p.scheduledFor
      return !s || new Date(s) <= now
    })
    const idx = all.findIndex(p => p.id === post.value.id)
    prevPost.value = idx > 0 ? all[idx - 1] : null
    nextPost.value = idx < all.length - 1 ? all[idx + 1] : null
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
  font-size: 1.3rem;
  line-height: 1.7;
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

/* Trix uses div for blocks, not p */
/* Add space before each new speaker (bold label like "Mom:", "Me:") */
.post-content :deep(blockquote strong::before),
.post-content :deep(blockquote b::before) {
  content: "";
  display: block;
  margin-top: 1.8em;
}

.post-content :deep(blockquote strong:first-child::before),
.post-content :deep(blockquote b:first-child::before) {
  margin-top: 0;
}

/* Image captions */
.post-content :deep(figcaption) {
  font-size: 0.9rem;
  color: var(--color-accent);
  text-align: center;
  margin-top: 0.25rem;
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
