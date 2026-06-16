import { ref, readonly } from 'vue'
import { db } from '@/firebase'
import { doc, getDoc, setDoc } from 'firebase/firestore'

// The theme is just the set of CSS custom properties used across the site
// (see the :root block in App.vue). Defaults mirror the original hardcoded
// values so an unconfigured site looks exactly as before.
export const defaultTheme = {
  bg: '#f5e6d3',
  paper: '#fff8ee',
  ink: '#2c1810',
  accent: '#8b4513',
  accentLight: '#a0522d',
  border: '#d4a574',
  fontDisplay: "'Bangers', cursive",
  fontBody: "'Comic Neue', cursive",
  fontScale: 100
}

// Curated font choices. `google` is the family query appended to the Google
// Fonts URL so we only load what's actually selected. `value` is the CSS
// font-family value (with a fallback) stored on the theme.
export const FONT_OPTIONS = {
  display: [
    { label: 'Squirrel (custom)', value: "'Squirrel', cursive", selfHosted: true },
    { label: 'Bangers', value: "'Bangers', cursive", google: 'Bangers' },
    { label: 'Luckiest Guy', value: "'Luckiest Guy', cursive", google: 'Luckiest+Guy' },
    { label: 'Bungee', value: "'Bungee', cursive", google: 'Bungee' },
    { label: 'Anton', value: "'Anton', sans-serif", google: 'Anton' },
    { label: 'Fredoka', value: "'Fredoka', sans-serif", google: 'Fredoka:wght@400;600' },
    { label: 'Pacifico', value: "'Pacifico', cursive", google: 'Pacifico' },
    { label: 'Permanent Marker', value: "'Permanent Marker', cursive", google: 'Permanent+Marker' },
    { label: 'Bebas Neue', value: "'Bebas Neue', sans-serif", google: 'Bebas+Neue' },
    { label: 'Lobster', value: "'Lobster', cursive", google: 'Lobster' },
    { label: 'Righteous', value: "'Righteous', sans-serif", google: 'Righteous' },
    { label: 'Archivo Black', value: "'Archivo Black', sans-serif", google: 'Archivo+Black' },
    { label: 'Titan One', value: "'Titan One', cursive", google: 'Titan+One' },
    { label: 'Chewy', value: "'Chewy', cursive", google: 'Chewy' },
    { label: 'Baloo 2', value: "'Baloo 2', cursive", google: 'Baloo+2:wght@400;700' },
    { label: 'Russo One', value: "'Russo One', sans-serif", google: 'Russo+One' },
    { label: 'Alfa Slab One', value: "'Alfa Slab One', cursive", google: 'Alfa+Slab+One' },
    { label: 'Oswald', value: "'Oswald', sans-serif", google: 'Oswald:wght@400;600' },
    { label: 'Staatliches', value: "'Staatliches', cursive", google: 'Staatliches' }
  ],
  body: [
    { label: 'Squirrel (custom)', value: "'Squirrel', cursive", selfHosted: true },
    { label: 'Comic Neue', value: "'Comic Neue', cursive", google: 'Comic+Neue:wght@400;700' },
    { label: 'Nunito', value: "'Nunito', sans-serif", google: 'Nunito:wght@400;700' },
    { label: 'Poppins', value: "'Poppins', sans-serif", google: 'Poppins:wght@400;600' },
    { label: 'Quicksand', value: "'Quicksand', sans-serif", google: 'Quicksand:wght@400;600' },
    { label: 'Inter', value: "'Inter', sans-serif", google: 'Inter:wght@400;600' },
    { label: 'Roboto', value: "'Roboto', sans-serif", google: 'Roboto:wght@400;700' },
    { label: 'Open Sans', value: "'Open Sans', sans-serif", google: 'Open+Sans:wght@400;700' },
    { label: 'Lato', value: "'Lato', sans-serif", google: 'Lato:wght@400;700' },
    { label: 'Montserrat', value: "'Montserrat', sans-serif", google: 'Montserrat:wght@400;600' },
    { label: 'Work Sans', value: "'Work Sans', sans-serif", google: 'Work+Sans:wght@400;600' },
    { label: 'Rubik', value: "'Rubik', sans-serif", google: 'Rubik:wght@400;600' },
    { label: 'Mulish', value: "'Mulish', sans-serif", google: 'Mulish:wght@400;700' },
    { label: 'PT Sans', value: "'PT Sans', sans-serif", google: 'PT+Sans' },
    { label: 'Merriweather (serif)', value: "'Merriweather', serif", google: 'Merriweather:wght@400;700' },
    { label: 'Lora (serif)', value: "'Lora', serif", google: 'Lora:wght@400;700' }
  ]
}

// Ready-made palettes. Each is a full theme so picking one is one click.
export const THEME_PRESETS = [
  { name: 'Classic', ...defaultTheme },
  {
    name: 'Midnight',
    bg: '#1a1a2e', paper: '#16213e', ink: '#e8e8f0',
    accent: '#e94560', accentLight: '#ff6b81', border: '#0f3460',
    fontDisplay: "'Bangers', cursive", fontBody: "'Comic Neue', cursive"
  },
  {
    name: 'Mint',
    bg: '#e8f5e9', paper: '#ffffff', ink: '#1b3a2b',
    accent: '#2e7d32', accentLight: '#43a047', border: '#a5d6a7',
    fontDisplay: "'Fredoka', sans-serif", fontBody: "'Nunito', sans-serif"
  },
  {
    name: 'Newsprint',
    bg: '#f4f1ea', paper: '#ffffff', ink: '#1a1a1a',
    accent: '#b03a2e', accentLight: '#cb4335', border: '#d7ccc0',
    fontDisplay: "'Anton', sans-serif", fontBody: "'Inter', sans-serif"
  }
]

const theme = ref({ ...defaultTheme })
const loading = ref(true)
const customPresets = ref([])

export function useTheme() {
  return {
    theme: readonly(theme),
    loading: readonly(loading),
    customPresets: readonly(customPresets)
  }
}

// Strips a preset down to a clean, storable theme object plus its name.
function normalizePreset(p) {
  return {
    name: String(p.name || '').trim(),
    bg: p.bg ?? defaultTheme.bg,
    paper: p.paper ?? defaultTheme.paper,
    ink: p.ink ?? defaultTheme.ink,
    accent: p.accent ?? defaultTheme.accent,
    accentLight: p.accentLight ?? defaultTheme.accentLight,
    border: p.border ?? defaultTheme.border,
    fontDisplay: p.fontDisplay ?? defaultTheme.fontDisplay,
    fontBody: p.fontBody ?? defaultTheme.fontBody,
    fontScale: p.fontScale ?? defaultTheme.fontScale
  }
}

export async function loadCustomPresets() {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'themePresets'))
    const list = snap.exists() && Array.isArray(snap.data().presets) ? snap.data().presets : []
    customPresets.value = list.map(normalizePreset)
  } catch (err) {
    console.error('Error loading custom presets:', err)
    customPresets.value = []
  }
  return customPresets.value
}

// Saves (or overwrites by name) a custom preset and persists the full list.
export async function saveCustomPreset(preset) {
  const clean = normalizePreset(preset)
  if (!clean.name) throw new Error('Preset needs a name')
  const next = [...customPresets.value.filter((p) => p.name !== clean.name), clean]
  await setDoc(doc(db, 'siteSettings', 'themePresets'), { presets: next })
  customPresets.value = next
  return next
}

export async function deleteCustomPreset(name) {
  const next = customPresets.value.filter((p) => p.name !== name)
  await setDoc(doc(db, 'siteSettings', 'themePresets'), { presets: next })
  customPresets.value = next
  return next
}

// Maps theme object -> CSS custom properties on :root (document element).
// Inline properties on documentElement override the :root{} rule in App.vue.
function applyVars(t) {
  const root = document.documentElement
  root.style.setProperty('--color-bg', t.bg)
  root.style.setProperty('--color-paper', t.paper)
  root.style.setProperty('--color-ink', t.ink)
  root.style.setProperty('--color-accent', t.accent)
  root.style.setProperty('--color-accent-light', t.accentLight)
  root.style.setProperty('--color-border', t.border)
  root.style.setProperty('--font-display', t.fontDisplay)
  root.style.setProperty('--font-body', t.fontBody)
  // Scale all rem-based sizing by setting the root font size (100% = default).
  const scale = Number(t.fontScale) || 100
  root.style.fontSize = `${scale}%`
}

// Loads only the Google Fonts that the chosen theme needs, by updating a
// single managed <link> tag. Unknown/custom font values are skipped (the
// browser falls back gracefully).
function ensureFonts(t) {
  const families = []
  const disp = FONT_OPTIONS.display.find((o) => o.value === t.fontDisplay)
  const body = FONT_OPTIONS.body.find((o) => o.value === t.fontBody)
  // Only Google-hosted fonts need a <link>; self-hosted ones (e.g. Squirrel)
  // are declared via @font-face and skip this entirely.
  if (disp && disp.google) families.push(disp.google)
  if (body && body.google && body.google !== disp?.google) families.push(body.google)
  if (!families.length) return

  const href = `https://fonts.googleapis.com/css2?${families
    .map((f) => `family=${f}`)
    .join('&')}&display=swap`

  let link = document.getElementById('theme-fonts')
  if (!link) {
    link = document.createElement('link')
    link.id = 'theme-fonts'
    link.rel = 'stylesheet'
    document.head.appendChild(link)
  }
  if (link.href !== href) link.href = href
}

export function applyTheme(t) {
  const merged = { ...defaultTheme, ...t }
  applyVars(merged)
  ensureFonts(merged)
}

export async function loadTheme() {
  loading.value = true
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'theme'))
    theme.value = snap.exists() ? { ...defaultTheme, ...snap.data() } : { ...defaultTheme }
  } catch (err) {
    console.error('Error loading theme:', err)
    theme.value = { ...defaultTheme }
  } finally {
    applyTheme(theme.value)
    loading.value = false
  }
  return theme.value
}

export async function saveTheme(data) {
  const clean = { ...defaultTheme, ...data }
  await setDoc(doc(db, 'siteSettings', 'theme'), clean, { merge: true })
  theme.value = clean
  applyTheme(clean)
}
