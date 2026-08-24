<template>
  <div class="subscribe-page">
    <h1 class="page-title">Subscribe</h1>
    <p class="intro">{{ settings.subscribeIntro }}</p>
    <form v-if="!submitted" class="subscribe-form" @submit.prevent="submit">
      <input
        v-model="name"
        type="text"
        placeholder="Your name (optional)"
        class="email-input"
        maxlength="60"
      />
      <input
        v-model="email"
        type="email"
        placeholder="your@email.com"
        required
        class="email-input"
      />
      <label class="notify-box">
        <input v-model="notifyNewPosts" type="checkbox" />
        <span>
          <strong>Email me when new comics, posts, or videos go up</strong>
          <small>One email a week — a recap of whatever went live, not a message per post.</small>
        </span>
      </label>
      <button type="submit" class="submit-btn" :disabled="submitting">
        {{ submitting ? 'Subscribing...' : 'Subscribe' }}
      </button>
      <div class="subscribe-or">or</div>
      <button type="button" class="google-btn" :disabled="submitting" @click="subscribeWithGoogle">
        <svg viewBox="0 0 48 48" width="16" height="16" aria-hidden="true">
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"/>
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.6 39.6 16.2 44 24 44z"/>
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C39.9 36 44 30.6 44 24c0-1.3-.1-2.3-.4-3.5z"/>
        </svg>
        Subscribe with Google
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
import { useSiteSettings } from '@/composables/useSiteSettings'
import { subscribeEmail } from '@/composables/useSubscribe'
import { useAuth } from '@/composables/useAuth'

const { settings } = useSiteSettings()
const { signInWithGoogle, user } = useAuth()
const name = ref('')
const email = ref('')
const notifyNewPosts = ref(true)
const submitting = ref(false)
const submitted = ref(false)
const error = ref('')

async function submit() {
  if (!email.value.trim()) return
  submitting.value = true
  error.value = ''
  try {
    await subscribeEmail({
      email: email.value,
      name: name.value,
      verified: false,
      source: 'form',
      notifyNewPosts: notifyNewPosts.value
    })
    submitted.value = true
  } catch (err) {
    console.error('Subscribe error:', err)
    error.value = 'Something went wrong. Please try again.'
  } finally {
    submitting.value = false
  }
}

async function subscribeWithGoogle() {
  submitting.value = true
  error.value = ''
  try {
    await signInWithGoogle()
    const u = user.value
    if (!u?.email) {
      error.value = 'Could not read your Google email. Please try the form instead.'
      return
    }
    await subscribeEmail({
      email: u.email,
      name: u.displayName || '',
      verified: true,
      uid: u.uid,
      source: 'google',
      notifyNewPosts: notifyNewPosts.value
    })
    submitted.value = true
  } catch (err) {
    if (err?.code !== 'auth/popup-closed-by-user' && err?.code !== 'auth/cancelled-popup-request') {
      console.error('Google subscribe error:', err)
      error.value = 'Google sign-in failed. Please try again.'
    }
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

.notify-box {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  text-align: left;
  padding: 0.9rem 1rem;
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
}

.notify-box input {
  margin-top: 0.25rem;
  flex-shrink: 0;
  width: 1.1rem;
  height: 1.1rem;
  accent-color: var(--color-accent);
}

.notify-box span {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.notify-box strong {
  font-size: 0.95rem;
  line-height: 1.3;
}

.notify-box small {
  font-size: 0.8rem;
  color: var(--color-accent);
  line-height: 1.35;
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

.subscribe-or {
  font-size: 0.85rem;
  color: var(--color-accent);
  text-transform: uppercase;
  letter-spacing: 1px;
}

.google-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.7rem 1.5rem;
  font-size: 1rem;
  font-family: var(--font-body);
  font-weight: 700;
  background: var(--color-paper);
  color: var(--color-ink);
  border: 2px solid var(--color-border);
  border-radius: 8px;
  cursor: pointer;
}

.google-btn:hover:not(:disabled) {
  border-color: var(--color-accent);
}

.google-btn:disabled {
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
