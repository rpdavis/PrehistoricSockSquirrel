<template>
  <div class="shop-page">
    <h1 class="page-title">Shop</h1>
    <p class="shop-intro">Greeting cards featuring your favorite Prehistoric Sock Squirrel artwork!</p>

    <div v-if="loading" class="loading">Loading products...</div>

    <div v-else-if="products.length === 0" class="empty">
      <p>No products available yet. Check back soon!</p>
    </div>

    <div v-else class="product-grid">
      <div v-for="p in products" :key="p.id" class="product-card">
        <img
          v-if="p.imageUrl"
          :src="p.thumbnailUrl || p.imageUrl"
          :alt="p.title"
          class="product-image"
          loading="lazy"
        />
        <div class="product-info">
          <h3 class="product-title">{{ p.title }}</h3>
          <p v-if="p.description" class="product-desc">{{ p.description }}</p>
          <p class="product-price">${{ Number(p.price).toFixed(2) }}</p>
          <a
            v-if="p.buyUrl"
            :href="p.buyUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="buy-btn"
          >Buy Now</a>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { db } from '@/firebase'
import { collection, getDocs, orderBy, query } from 'firebase/firestore'

const products = ref([])
const loading = ref(true)

onMounted(async () => {
  try {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'))
    const snap = await getDocs(q)
    products.value = snap.docs
      .map(doc => ({ id: doc.id, ...doc.data() }))
      .filter(p => !p.deletedAt)
  } catch (err) {
    console.error('Error loading products:', err)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.shop-page {
  max-width: 900px;
  margin: 0 auto;
}

.page-title {
  font-family: var(--font-display);
  font-size: 2.2rem;
  text-align: center;
  margin-bottom: 0.25rem;
}

.shop-intro {
  text-align: center;
  color: var(--color-accent);
  margin-bottom: 2rem;
}

.loading, .empty {
  text-align: center;
  padding: 3rem 1rem;
  color: var(--color-accent);
  font-size: 1.1rem;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 1.5rem;
}

.product-card {
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 10px;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}

.product-card:hover {
  transform: translateY(-4px);
  box-shadow: 4px 4px 0 var(--color-border);
}

.product-image {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  display: block;
}

.product-info {
  padding: 1rem;
}

.product-title {
  font-family: var(--font-display);
  font-size: 1.2rem;
  margin: 0 0 0.25rem;
}

.product-desc {
  font-size: 0.9rem;
  color: var(--color-accent);
  margin: 0 0 0.5rem;
}

.product-price {
  font-weight: 700;
  font-size: 1.1rem;
  margin: 0 0 0.75rem;
}

.buy-btn {
  display: inline-block;
  padding: 0.5rem 1.2rem;
  background: var(--color-accent);
  color: #fff;
  text-decoration: none;
  font-weight: 700;
  border-radius: 6px;
  transition: background 0.2s;
}

.buy-btn:hover {
  background: var(--color-accent-light);
}
</style>
