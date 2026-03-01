import { ref, readonly } from 'vue'
import { db } from '@/firebase'
import { doc, getDoc, setDoc } from 'firebase/firestore'

const defaults = {
  siteName: 'Prehistoric Sock Squirrel',
  heroTitle: 'Prehistoric Sock Squirrel',
  heroSubtitle: 'Comics from the depths of time. A squirrel, a sock, and stories that never get old.',
  emptyComicsMessage: 'No comics yet. Check back soon!',
  subscribeIntro: 'Get notified when new comics drop. No spam, just squirrels and socks.',
  subscribeSuccessMessage: "Thanks for subscribing! We'll be in touch.",
  footerText: 'All content © {year} Prehistoric Sock Squirrel'
}

const settings = ref({ ...defaults })
const loading = ref(true)

export function useSiteSettings() {
  return {
    settings: readonly(settings),
    loading: readonly(loading)
  }
}

export async function loadSiteSettings() {
  loading.value = true
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'site'))
    if (snap.exists()) {
      settings.value = { ...defaults, ...snap.data() }
    } else {
      settings.value = { ...defaults }
    }
  } catch (err) {
    console.error('Error loading site settings:', err)
    settings.value = { ...defaults }
  } finally {
    loading.value = false
  }
}

export async function saveSiteSettings(data) {
  await setDoc(doc(db, 'siteSettings', 'site'), data, { merge: true })
  settings.value = { ...defaults, ...settings.value, ...data }
}
