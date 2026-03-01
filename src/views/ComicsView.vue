<template>
  <div class="comics-page">
    <h1 class="page-title">Comics</h1>
    <div v-if="loading" class="loading">Loading comics...</div>
    <div v-else-if="comics.length === 0" class="empty">
      <p>No comics yet. Check back soon!</p>
    </div>
    <div v-else class="comic-list">
      <router-link
        v-for="comic in comics"
        :key="comic.id"
        :to="`/comics/${comic.slug || comic.id}`"
        class="comic-item"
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
        <div class="comic-info">
          <h3 class="comic-title">{{ comic.title }}</h3>
          <p v-if="comic.description" class="comic-desc">{{ comic.description }}</p>
          <span class="comic-date">{{ formatDate(comic.createdAt) }}</span>
        </div>
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { db } from '@/firebase'
import { collection, query, orderBy, getDocs } from 'firebase/firestore'

const comics = ref([])
const loading = ref(true)

onMounted(async () => {
  try {
    const q = query(
      collection(db, 'comics'),
      orderBy('createdAt', 'desc')
    )
    const snapshot = await getDocs(q)
    comics.value = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data()
    }))
  } catch (err) {
    console.error('Error loading comics:', err)
  } finally {
    loading.value = false
  }
})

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
.page-title {
  font-family: var(--font-display);
  font-size: 2rem;
  letter-spacing: 2px;
  margin: 0 0 1.5rem;
}

.loading,
.empty {
  text-align: center;
  padding: 3rem;
  color: var(--color-accent);
}

.comic-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.comic-item {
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

.comic-item:hover {
  transform: translateX(4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.comic-thumb {
  width: 160px;
  min-width: 160px;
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
  font-size: 2rem;
  color: var(--color-border);
}

.comic-info {
  flex: 1;
  padding: 1rem;
}

.comic-title {
  font-family: var(--font-display);
  font-size: 1.4rem;
  margin: 0 0 0.5rem;
  letter-spacing: 1px;
}

.comic-desc {
  margin: 0 0 0.5rem;
  font-size: 0.95rem;
  color: var(--color-accent);
}

.comic-date {
  font-size: 0.85rem;
  color: var(--color-border);
}
</style>
