<template>
  <div class="home">
    <section class="hero">
      <h1 class="hero-title">{{ settings.heroTitle }}</h1>
      <p class="hero-subtitle">{{ settings.heroSubtitle }}</p>
    </section>

    <section class="latest">
      <h2 class="section-title">The Latest</h2>
      <div v-if="loading" class="loading">Loading comics...</div>
      <div v-else-if="comics.length === 0" class="empty">
        <p>{{ settings.emptyComicsMessage }}</p>
      </div>
      <div v-else class="comic-grid">
        <router-link
          v-for="comic in comics"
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
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { db } from '@/firebase'
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore'
import { useSiteSettings } from '@/composables/useSiteSettings'

const { settings } = useSiteSettings()
const comics = ref([])
const loading = ref(true)

onMounted(async () => {
  try {
    const q = query(
      collection(db, 'comics'),
      orderBy('createdAt', 'desc'),
      limit(9)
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

function truncate(str, len) {
  if (!str) return ''
  return str.length > len ? str.slice(0, len) + '...' : str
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
</style>
