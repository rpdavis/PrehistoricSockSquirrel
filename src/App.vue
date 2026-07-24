<template>
  <div class="app">
    <header class="header">
      <router-link to="/" class="logo">
        <span class="logo-text">{{ settings.siteName }}</span>
      </router-link>
      <nav class="nav">
        <router-link to="/" class="nav-link">Home</router-link>
        <router-link to="/comics" class="nav-link">Comics</router-link>
        <router-link to="/videos" class="nav-link">Videos</router-link>
        <router-link to="/blog" class="nav-link">Blog</router-link>
        <router-link to="/shop" class="nav-link">Shop</router-link>
        <router-link to="/subscribe" class="nav-link">Subscribe</router-link>
        <router-link v-if="isAdmin" to="/admin" class="nav-link nav-admin">Admin</router-link>
      </nav>
    </header>
    <main class="main" :class="{ 'main--admin': isAdminRoute }">
      <router-view />
    </main>
    <footer class="footer">
      <p>{{ footerText }}</p>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { auth, db } from '@/firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { useSiteSettings, loadSiteSettings } from '@/composables/useSiteSettings'
import { loadTheme } from '@/composables/useTheme'

const route = useRoute()
const user = ref(null)
const isAdmin = ref(false)
const isAdminRoute = computed(() => route.path === '/admin')
const { settings } = useSiteSettings()

const footerText = computed(() => {
  const year = new Date().getFullYear()
  return (settings.value.footerText || '').replace('{year}', year)
})

onMounted(() => {
  loadSiteSettings()
  loadTheme()
  onAuthStateChanged(auth, async (u) => {
    user.value = u
    // The Admin link only shows for real admins (membership in the `admins`
    // collection), not just any signed-in commenter.
    if (u?.email) {
      try {
        const snap = await getDoc(doc(db, 'admins', u.email))
        isAdmin.value = snap.exists()
      } catch {
        isAdmin.value = false
      }
    } else {
      isAdmin.value = false
    }
  })
})
</script>

<style>
@font-face {
  font-family: 'Squirrel';
  src: url('/fonts/Squirrel.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

:root {
  --color-bg: #f5e6d3;
  --color-paper: #fff8ee;
  --color-ink: #2c1810;
  --color-accent: #8b4513;
  --color-accent-light: #a0522d;
  --color-border: #d4a574;
  --font-display: 'Bangers', cursive;
  --font-body: 'Comic Neue', cursive;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: var(--font-body);
  background: var(--color-bg);
  color: var(--color-ink);
  line-height: 1.5;
}

.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  background: var(--color-paper);
  border-bottom: 4px solid var(--color-ink);
  padding: 1rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
}

.logo {
  text-decoration: none;
  color: var(--color-ink);
}

.logo-text {
  font-family: var(--font-display);
  font-size: 1.8rem;
  letter-spacing: 2px;
}

.nav {
  display: flex;
  gap: 1.5rem;
}

.nav-link {
  color: var(--color-ink);
  text-decoration: none;
  font-weight: 700;
  font-size: 1.1rem;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  transition: background 0.2s;
}

.nav-link:hover,
.nav-link.router-link-active {
  background: var(--color-border);
}

.nav-admin {
  color: var(--color-accent);
}

.main {
  flex: 1;
  padding: 2rem;
  max-width: 900px;
  margin: 0 auto;
  width: 100%;
}

.main--admin {
  max-width: 1400px;
  padding: 1.5rem 2rem;
}

.footer {
  background: var(--color-paper);
  border-top: 2px solid var(--color-border);
  padding: 1rem 2rem;
  text-align: center;
  font-size: 0.9rem;
  color: var(--color-accent);
}
</style>
