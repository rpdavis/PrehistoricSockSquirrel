<template>
  <div class="unsubscribe-page">
    <h1 class="page-title">Unsubscribe</h1>

    <div v-if="loading" class="status-box">
      <p>Processing...</p>
    </div>

    <div v-else-if="success" class="status-box">
      <p>You've been unsubscribed. Sorry to see you go!</p>
      <router-link to="/" class="home-link">Back to Home</router-link>
    </div>

    <div v-else-if="error" class="status-box">
      <p class="error">{{ error }}</p>
      <router-link to="/" class="home-link">Back to Home</router-link>
    </div>

    <div v-else class="status-box">
      <p>Are you sure you want to unsubscribe?</p>
      <div class="btn-row">
        <button class="confirm-btn" @click="confirmUnsubscribe">Yes, unsubscribe me</button>
        <router-link to="/" class="cancel-link">Never mind</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const loading = ref(false)
const success = ref(false)
const error = ref('')
const subscriberId = ref('')

onMounted(() => {
  subscriberId.value = route.query.id || ''
  if (!subscriberId.value) {
    error.value = 'Invalid unsubscribe link.'
  }
})

async function confirmUnsubscribe() {
  if (!subscriberId.value) return
  loading.value = true
  error.value = ''
  try {
    const res = await fetch(
      `https://us-central1-prehistoric-sock-squirrel.cloudfunctions.net/unsubscribe?id=${subscriberId.value}`
    )
    const data = await res.json()
    if (!res.ok) {
      error.value = data.error || 'Failed to unsubscribe.'
    } else {
      success.value = true
    }
  } catch (err) {
    error.value = 'Something went wrong. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.unsubscribe-page {
  max-width: 480px;
  margin: 0 auto;
  text-align: center;
}

.page-title {
  font-family: var(--font-display);
  font-size: 2rem;
  letter-spacing: 2px;
  margin: 0 0 1.5rem;
}

.status-box {
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 8px;
  padding: 2rem;
}

.status-box p {
  margin: 0 0 1rem;
  font-size: 1.1rem;
}

.btn-row {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  align-items: center;
}

.confirm-btn {
  padding: 0.75rem 1.5rem;
  font-size: 1rem;
  font-family: var(--font-body);
  font-weight: 700;
  background: #c0392b;
  color: #fff;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
}

.confirm-btn:hover {
  background: #e74c3c;
}

.cancel-link,
.home-link {
  color: var(--color-accent);
  font-weight: 700;
  text-decoration: none;
}

.cancel-link:hover,
.home-link:hover {
  text-decoration: underline;
}

.error {
  color: #c0392b;
}
</style>
