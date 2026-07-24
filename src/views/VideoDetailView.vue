<template>
  <div class="video-detail">
    <div v-if="loading" class="loading">Loading video...</div>
    <div v-else-if="!video" class="not-found">
      <p>Video not found.</p>
      <router-link to="/videos">Back to Videos</router-link>
    </div>
    <article v-else class="video-article">
      <h1 class="video-title">{{ video.title }}</h1>
      <p v-if="video.description" class="video-desc">{{ video.description }}</p>

      <div class="share-bar">
        <button class="share-btn" @click="copyLink">{{ copied ? 'Copied!' : 'Share: Copy Link' }}</button>
      </div>

      <div class="video-player">
        <!-- YouTube / Vimeo embed -->
        <div v-if="embedSrc" class="video-embed">
          <iframe
            :src="embedSrc"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
        </div>
        <!-- Animated GIF upload -->
        <img
          v-else-if="isGif"
          :src="video.videoUrl"
          :alt="video.title"
          class="video-gif"
        />
        <!-- Uploaded video file -->
        <video
          v-else-if="video.videoUrl"
          controls
          preload="metadata"
          playsinline
          :poster="video.thumbnailUrl || undefined"
          class="video-file"
        >
          <source :src="video.videoUrl" :type="video.mimeType || 'video/mp4'" />
          Your browser does not support embedded videos.
        </video>
      </div>

      <nav class="video-nav">
        <router-link v-if="prevVideo" :to="`/videos/${prevVideo.slug || prevVideo.id}`" class="nav-btn">← Previous Video</router-link>
        <span v-else></span>
        <router-link v-if="nextVideo" :to="`/videos/${nextVideo.slug || nextVideo.id}`" class="nav-btn">Next Video →</router-link>
        <span v-else></span>
      </nav>

      <p v-if="video.createdAt" class="video-date">
        Published {{ formatDate(video.createdAt) }}
      </p>

      <CommentsSection v-if="video.id" collection-name="videos" :doc-id="video.id" />
    </article>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import CommentsSection from '@/components/CommentsSection.vue'
import { db } from '@/firebase'
import { collection, query, where, getDocs, doc as firestoreDoc, getDoc, orderBy, limit } from 'firebase/firestore'
import { videoEmbedSrc, isGifUpload } from '@/utils/videoEmbed'

const route = useRoute()
const video = ref(null)
const prevVideo = ref(null)
const nextVideo = ref(null)
const loading = ref(true)
const copied = ref(false)

const embedSrc = computed(() => videoEmbedSrc(video.value))
const isGif = computed(() => isGifUpload(video.value))

onMounted(() => loadVideo())
watch(() => route.params.slug, () => loadVideo())

async function loadVideo() {
  const slug = route.params.slug
  if (!slug) return
  loading.value = true
  video.value = null
  try {
    const q = query(collection(db, 'videos'), where('slug', '==', slug))
    const snapshot = await getDocs(q)
    if (!snapshot.empty) {
      const d = snapshot.docs[0]
      const data = d.data()
      if (!data.deletedAt) video.value = { id: d.id, ...data }
    } else {
      const docRef = firestoreDoc(db, 'videos', slug)
      const docSnap = await getDoc(docRef)
      if (docSnap.exists()) {
        const data = docSnap.data()
        if (!data.deletedAt) video.value = { id: docSnap.id, ...data }
      }
    }
    if (video.value && video.value.createdAt) {
      await loadAdjacentVideos()
    }
  } catch (err) {
    console.error('Error loading video:', err)
  } finally {
    loading.value = false
  }
}

async function loadAdjacentVideos() {
  try {
    const current = video.value
    if (!current?.createdAt) return
    const [newerSnap, olderSnap] = await Promise.all([
      getDocs(query(
        collection(db, 'videos'),
        where('createdAt', '>', current.createdAt),
        orderBy('createdAt', 'asc'),
        limit(5)
      )),
      getDocs(query(
        collection(db, 'videos'),
        where('createdAt', '<', current.createdAt),
        orderBy('createdAt', 'desc'),
        limit(5)
      ))
    ])
    const firstLive = (snap) => {
      for (const d of snap.docs) {
        const data = d.data()
        if (!data.deletedAt) return { id: d.id, ...data }
      }
      return null
    }
    prevVideo.value = firstLive(newerSnap)
    nextVideo.value = firstLive(olderSnap)
  } catch (err) {
    console.error('Error loading adjacent videos:', err)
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
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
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

.video-article {
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 8px;
  padding: 2rem;
}

.video-title {
  font-family: var(--font-display);
  font-size: 2rem;
  letter-spacing: 2px;
  margin: 0 0 0.5rem;
}

.video-desc {
  margin: 0 0 1.5rem;
  font-size: 1.1rem;
  color: var(--color-accent);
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

.video-player {
  margin-bottom: 1.5rem;
}

.video-embed {
  position: relative;
  width: 100%;
  aspect-ratio: 16/9;
  border-radius: 6px;
  overflow: hidden;
  border: 2px solid var(--color-border);
  background: #000;
}

.video-embed iframe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.video-file,
.video-gif {
  width: 100%;
  height: auto;
  max-height: 80vh;
  border-radius: 6px;
  border: 2px solid var(--color-border);
  background: #000;
  display: block;
}

.video-nav {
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

.video-date {
  font-size: 0.9rem;
  color: var(--color-border);
}
</style>
