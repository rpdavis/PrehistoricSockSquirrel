import { ref, readonly } from 'vue'
import { db } from '@/firebase'
import { doc, getDoc, setDoc } from 'firebase/firestore'

// Default order/visibility of the homepage sections. The admin Layout editor
// reorders/toggles these; HomeView renders strictly in this order.
export const defaultHomeSections = [
  { id: 'hero', visible: true },
  { id: 'comics', visible: true, count: 3 },
  { id: 'videos', visible: true, count: 3 },
  { id: 'blog', visible: true, count: 3 }
]

// Ensures any newly-added built-in sections (e.g. 'videos') appear even for
// sites whose saved layout predates them. Missing built-ins are appended in
// their default order; saved order and custom blocks are preserved.
export function mergeHomeSections(saved) {
  if (!Array.isArray(saved) || saved.length === 0) return [...defaultHomeSections]
  const present = new Set(saved.map((s) => s.id))
  const missing = defaultHomeSections.filter((s) => !present.has(s.id))
  return [...saved, ...missing]
}

const defaults = {
  siteName: 'Prehistoric Sock Squirrel',
  heroTitle: 'Prehistoric Sock Squirrel',
  heroSubtitle: 'Comics from the depths of time. A squirrel, a sock, and stories that never get old.',
  heroImageUrl: '',
  heroImagePlacement: 'none',
  emptyComicsMessage: 'No comics yet. Check back soon!',
  subscribeIntro: 'Get notified when new comics drop. No spam, just squirrels and socks.',
  subscribeSuccessMessage: "Thanks for subscribing! We'll be in touch.",
  footerText: 'All content © {year} Prehistoric Sock Squirrel',
  contactEmail: '',
  homeSections: defaultHomeSections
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
      const data = snap.data()
      settings.value = { ...defaults, ...data, homeSections: mergeHomeSections(data.homeSections) }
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
