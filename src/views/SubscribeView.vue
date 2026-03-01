<template>
  <div class="subscribe-page">
    <h1 class="page-title">Subscribe</h1>
    <p class="intro">{{ settings.subscribeIntro }}</p>
    <form v-if="!submitted" class="subscribe-form" @submit.prevent="submit">
      <input
        v-model="email"
        type="email"
        placeholder="your@email.com"
        required
        class="email-input"
      />
      <button type="submit" class="submit-btn" :disabled="submitting">
        {{ submitting ? 'Subscribing...' : 'Subscribe' }}
      </button>
    </form>
    <div v-else class="success">
      <p>{{ settings.subscribeSuccessMessage }}</p>
    </div>
    <p v-if="error" class="error">{{ error }}</p>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { db } from '@/firebase'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { useSiteSettings } from '@/composables/useSiteSettings'

const { settings } = useSiteSettings()
const email = ref('')
const submitting = ref(false)
const submitted = ref(false)
const error = ref('')

async function submit() {
  if (!email.value.trim()) return
  submitting.value = true
  error.value = ''
  try {
    await addDoc(collection(db, 'subscribers'), {
      email: email.value.trim().toLowerCase(),
      createdAt: serverTimestamp()
    })
    submitted.value = true
  } catch (err) {
    console.error('Subscribe error:', err)
    error.value = 'Something went wrong. Please try again.'
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.subscribe-page {
  max-width: 480px;
  margin: 0 auto;
  text-align: center;
}

.page-title {
  font-family: var(--font-display);
  font-size: 2rem;
  letter-spacing: 2px;
  margin: 0 0 1rem;
}

.intro {
  margin: 0 0 2rem;
  font-size: 1.1rem;
  color: var(--color-accent);
}

.subscribe-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.email-input {
  padding: 0.75rem 1rem;
  font-size: 1rem;
  font-family: var(--font-body);
  border: 3px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-paper);
}

.email-input:focus {
  outline: none;
  border-color: var(--color-accent);
}

.submit-btn {
  padding: 0.75rem 1.5rem;
  font-size: 1.1rem;
  font-family: var(--font-body);
  font-weight: 700;
  background: var(--color-accent);
  color: var(--color-paper);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
}

.submit-btn:hover:not(:disabled) {
  background: var(--color-accent-light);
}

.submit-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.success {
  padding: 2rem;
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 8px;
}

.success p {
  margin: 0;
  font-size: 1.1rem;
}

.error {
  margin-top: 1rem;
  color: #c0392b;
}
</style>
