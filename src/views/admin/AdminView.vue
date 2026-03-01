<template>
  <div class="admin-page">
    <h1 class="page-title">Admin</h1>

    <div v-if="!user" class="auth-section">
      <h2>Sign in to upload comics</h2>
      <button class="google-btn" @click="signInWithGoogle" :disabled="authLoading">
        <svg class="google-icon" viewBox="0 0 24 24" width="20" height="20">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        {{ authLoading ? 'Signing in...' : 'Sign in with Google' }}
      </button>
      <p v-if="authError" class="error">{{ authError }}</p>
    </div>

    <div v-else-if="checkingAdmin" class="auth-section">
      <p>Checking access...</p>
    </div>

    <div v-else-if="!isAdmin" class="auth-section">
      <h2>Access Denied</h2>
      <p>{{ user.email }} is not an authorized admin.</p>
      <button class="logout-btn" @click="logout">Sign out</button>
    </div>

    <div v-else>
      <div class="admin-header">
        <p>Signed in as {{ user.email }}</p>
        <button class="logout-btn" @click="logout">Sign out</button>
      </div>

      <div class="toolbar">
        <button class="toolbar-btn" @click="showSiteText = true">Site Text</button>
        <button class="toolbar-btn" @click="showUpload = true">Upload Comic</button>
        <button class="toolbar-btn" @click="showEmailSettings = true">Email Settings</button>
        <button class="toolbar-btn send-btn" @click="showNewsletter = true">Send Newsletter</button>
        <button class="toolbar-btn" @click="showManageAdmins = true">Manage Admins</button>
      </div>

      <!-- Site Text Dialog -->
      <div v-if="showSiteText" class="dialog-overlay" @click.self="showSiteText = false">
        <div class="dialog">
          <div class="dialog-header">
            <h2>Site Text</h2>
            <button class="dialog-close" @click="showSiteText = false">&times;</button>
          </div>
          <form class="dialog-form" @submit.prevent="saveSiteText">
            <label>Site name (header & footer) <input v-model="siteForm.siteName" type="text" /></label>
            <label>Hero title <input v-model="siteForm.heroTitle" type="text" /></label>
            <label>Hero subtitle <textarea v-model="siteForm.heroSubtitle" rows="2"></textarea></label>
            <label>Empty comics message <input v-model="siteForm.emptyComicsMessage" type="text" /></label>
            <label>Subscribe intro <textarea v-model="siteForm.subscribeIntro" rows="2"></textarea></label>
            <label>Subscribe success message <input v-model="siteForm.subscribeSuccessMessage" type="text" /></label>
            <label>Footer text (use {year} for current year) <input v-model="siteForm.footerText" type="text" /></label>
            <button type="submit" :disabled="savingSiteText">{{ savingSiteText ? 'Saving...' : 'Save Site Text' }}</button>
            <p v-if="siteTextSuccess" class="success">{{ siteTextSuccess }}</p>
          </form>
        </div>
      </div>

      <!-- Upload Comic Dialog -->
      <div v-if="showUpload" class="dialog-overlay" @click.self="showUpload = false">
        <div class="dialog">
          <div class="dialog-header">
            <h2>Upload New Comic</h2>
            <button class="dialog-close" @click="showUpload = false">&times;</button>
          </div>
          <form class="dialog-form" @submit.prevent="uploadComic">
            <label>
              Title
              <input v-model="form.title" type="text" required placeholder="Comic title" />
            </label>
            <label>
              Description
              <textarea v-model="form.description" placeholder="Brief description (optional)" rows="3"></textarea>
            </label>
            <label>
              Cover image (first image)
              <input type="file" accept="image/*" @change="onCoverChange" />
            </label>
            <label>
              Comic pages (images in order)
              <input type="file" accept="image/*" multiple @change="onPagesChange" />
            </label>
            <button type="submit" :disabled="uploading">
              {{ uploading ? 'Uploading...' : 'Upload Comic' }}
            </button>
            <p v-if="uploadError" class="error">{{ uploadError }}</p>
            <p v-if="uploadSuccess" class="success">{{ uploadSuccess }}</p>
          </form>
        </div>
      </div>

      <!-- Email Settings Dialog -->
      <div v-if="showEmailSettings" class="dialog-overlay" @click.self="showEmailSettings = false">
        <div class="dialog">
          <div class="dialog-header">
            <h2>Email Settings</h2>
            <button class="dialog-close" @click="showEmailSettings = false">&times;</button>
          </div>
          <p class="hint">Configure Gmail to send newsletters. Use a <a href="https://myaccount.google.com/apppasswords" target="_blank">Google App Password</a>, not your regular password.</p>
          <form class="dialog-form" @submit.prevent="saveEmailConfig">
            <label>Gmail address <input v-model="emailConfig.senderEmail" type="email" placeholder="you@gmail.com" /></label>
            <label>App password <input v-model="emailConfig.senderAppPassword" type="password" placeholder="xxxx xxxx xxxx xxxx" /></label>
            <button type="submit" :disabled="savingEmailConfig">{{ savingEmailConfig ? 'Saving...' : 'Save Email Settings' }}</button>
            <p v-if="emailConfigSuccess" class="success">{{ emailConfigSuccess }}</p>
          </form>
        </div>
      </div>

      <!-- Send Newsletter Dialog -->
      <div v-if="showNewsletter" class="dialog-overlay" @click.self="showNewsletter = false">
        <div class="dialog">
          <div class="dialog-header">
            <h2>Send Newsletter</h2>
            <button class="dialog-close" @click="showNewsletter = false">&times;</button>
          </div>
          <form class="dialog-form" @submit.prevent="sendNewsletter">
            <label>Subject <input v-model="newsletter.subject" type="text" required placeholder="New comic is here!" /></label>
            <label>Message <textarea v-model="newsletter.message" rows="6" required placeholder="Write your message to subscribers..."></textarea></label>
            <button type="submit" class="send-newsletter-btn" :disabled="sendingNewsletter">{{ sendingNewsletter ? 'Sending...' : 'Send to All Subscribers' }}</button>
            <p v-if="newsletterResult" :class="newsletterResult.startsWith('Error') ? 'error' : 'success'">{{ newsletterResult }}</p>
          </form>
        </div>
      </div>

      <!-- Manage Admins Dialog -->
      <div v-if="showManageAdmins" class="dialog-overlay" @click.self="showManageAdmins = false">
        <div class="dialog">
          <div class="dialog-header">
            <h2>Manage Admins</h2>
            <button class="dialog-close" @click="showManageAdmins = false">&times;</button>
          </div>
          <p class="hint">Only these email addresses can access the admin panel and upload comics.</p>
          <ul class="admin-list">
            <li v-for="a in adminEmails" :key="a" class="admin-row">
              <span>{{ a }}</span>
              <button v-if="adminEmails.length > 1" class="action-btn delete-btn" @click="removeAdmin(a)">Remove</button>
            </li>
          </ul>
          <form class="add-admin-form" @submit.prevent="addAdmin">
            <input v-model="newAdminEmail" type="email" placeholder="email@example.com" required />
            <button type="submit">Add Admin</button>
          </form>
        </div>
      </div>

      <section class="comics-section">
        <h2>Your Comics</h2>
        <div v-if="adminComicsLoading" class="loading">Loading...</div>
        <ul v-else class="comic-list">
          <li v-for="c in adminComics" :key="c.id" class="comic-row">
            <template v-if="editingId !== c.id">
              <div class="comic-row-info">
                <img v-if="c.thumbnailUrl || c.coverUrl" :src="c.thumbnailUrl || c.coverUrl" class="comic-row-thumb" loading="lazy" />
                <span class="comic-row-title">{{ c.title }}</span>
              </div>
              <div class="comic-row-actions">
                <router-link :to="`/comics/${c.slug || c.id}`" class="action-link">View</router-link>
                <button class="action-btn edit-btn" @click="startEdit(c)">Edit</button>
                <button class="action-btn delete-btn" @click="deleteComic(c)">Delete</button>
              </div>
            </template>
            <template v-else>
              <form class="edit-form" @submit.prevent="saveEdit(c.id)">
                <label>Title <input v-model="editForm.title" type="text" required /></label>
                <label>Description <textarea v-model="editForm.description" rows="2"></textarea></label>
                <label>
                  Replace cover image
                  <input type="file" accept="image/*" @change="onEditCoverChange" />
                </label>
                <label>
                  Replace comic pages
                  <input type="file" accept="image/*" multiple @change="onEditPagesChange" />
                </label>
                <div class="edit-actions">
                  <button type="submit" class="action-btn save-btn" :disabled="saving">{{ saving ? 'Saving...' : 'Save' }}</button>
                  <button type="button" class="action-btn cancel-btn" @click="cancelEdit">Cancel</button>
                </div>
              </form>
            </template>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { auth, db, storage } from '@/firebase'
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'firebase/auth'
import {
  collection,
  query,
  orderBy,
  getDocs,
  addDoc,
  doc as firestoreDoc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore'
import { useSiteSettings, loadSiteSettings, saveSiteSettings } from '@/composables/useSiteSettings'
import { ref as storageRef, uploadBytes, getDownloadURL, deleteObject, listAll } from 'firebase/storage'
import { resizeImage } from '@/utils/imageResize'

const user = ref(null)
const isAdmin = ref(false)
const checkingAdmin = ref(false)
const authLoading = ref(false)
const authError = ref('')
const adminEmails = ref([])
const newAdminEmail = ref('')
const uploading = ref(false)
const uploadError = ref('')
const uploadSuccess = ref('')
const adminComics = ref([])
const adminComicsLoading = ref(false)
const savingSiteText = ref(false)
const siteTextSuccess = ref('')
const editingId = ref(null)
const saving = ref(false)
const editForm = ref({ title: '', description: '', coverFile: null, pageFiles: [] })
const emailConfig = ref({ senderEmail: '', senderAppPassword: '' })
const savingEmailConfig = ref(false)
const emailConfigSuccess = ref('')
const newsletter = ref({ subject: '', message: '' })
const sendingNewsletter = ref(false)
const newsletterResult = ref('')
const showSiteText = ref(false)
const showUpload = ref(false)
const showEmailSettings = ref(false)
const showNewsletter = ref(false)
const showManageAdmins = ref(false)

const siteForm = ref({
  siteName: '',
  heroTitle: '',
  heroSubtitle: '',
  emptyComicsMessage: '',
  subscribeIntro: '',
  subscribeSuccessMessage: '',
  footerText: ''
})

const form = ref({
  title: '',
  description: '',
  coverFile: null,
  pageFiles: []
})

onMounted(async () => {
  await loadSiteSettings()
  const { settings } = useSiteSettings()
  const s = settings.value || {}
  siteForm.value = {
    siteName: s.siteName ?? '',
    heroTitle: s.heroTitle ?? '',
    heroSubtitle: s.heroSubtitle ?? '',
    emptyComicsMessage: s.emptyComicsMessage ?? '',
    subscribeIntro: s.subscribeIntro ?? '',
    subscribeSuccessMessage: s.subscribeSuccessMessage ?? '',
    footerText: s.footerText ?? ''
  }
  onAuthStateChanged(auth, async (u) => {
    user.value = u
    isAdmin.value = false
    if (u) {
      checkingAdmin.value = true
      try {
        const snap = await getDoc(firestoreDoc(db, 'admins', u.email))
        isAdmin.value = snap.exists()
      } catch (err) {
        console.error('Admin check error:', err)
      } finally {
        checkingAdmin.value = false
      }
      if (isAdmin.value) {
        loadAdminComics()
        loadEmailConfig()
        loadAdminList()
      }
    }
  })
})

async function signInWithGoogle() {
  authLoading.value = true
  authError.value = ''
  try {
    const provider = new GoogleAuthProvider()
    await signInWithPopup(auth, provider)
  } catch (err) {
    authError.value = err.message || 'Sign in failed'
  } finally {
    authLoading.value = false
  }
}

function logout() {
  signOut(auth)
}

function onCoverChange(e) {
  const file = e.target.files?.[0]
  form.value.coverFile = file || null
}

function onPagesChange(e) {
  const files = e.target.files
  form.value.pageFiles = files ? Array.from(files) : []
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

async function uploadComic() {
  if (!form.value.title.trim()) return
  uploading.value = true
  uploadError.value = ''
  uploadSuccess.value = ''

  try {
    const slug = slugify(form.value.title)
    const comicId = `comic_${Date.now()}`
    const imageUrls = []

    // Upload cover (or first page) as cover
    const coverFile = form.value.coverFile || form.value.pageFiles[0]
    const filesToUpload = coverFile
      ? [coverFile, ...form.value.pageFiles.filter((f) => f !== coverFile)]
      : form.value.pageFiles

    for (let i = 0; i < filesToUpload.length; i++) {
      const file = filesToUpload[i]
      const path = `comics/${comicId}/${file.name}`
      const ref = storageRef(storage, path)
      await uploadBytes(ref, file)
      const url = await getDownloadURL(ref)
      imageUrls.push(url)
    }

    const coverUrl = imageUrls[0] || null

    let thumbnailUrl = null
    if (coverFile) {
      try {
        const thumbBlob = await resizeImage(coverFile)
        const thumbPath = `comics/${comicId}/thumb_cover.jpg`
        const thumbRef = storageRef(storage, thumbPath)
        await uploadBytes(thumbRef, thumbBlob, { contentType: 'image/jpeg' })
        thumbnailUrl = await getDownloadURL(thumbRef)
      } catch (err) {
        console.error('Thumbnail generation failed, using full image:', err)
      }
    }

    await addDoc(collection(db, 'comics'), {
      title: form.value.title.trim(),
      description: form.value.description.trim() || null,
      slug,
      coverUrl,
      thumbnailUrl,
      imageUrls,
      createdAt: serverTimestamp()
    })

    uploadSuccess.value = 'Comic uploaded!'
    form.value = { title: '', description: '', coverFile: null, pageFiles: [] }
    loadAdminComics()
    setTimeout(() => { showUpload.value = false; uploadSuccess.value = '' }, 1500)
  } catch (err) {
    console.error('Upload error:', err)
    uploadError.value = err.message || 'Upload failed'
  } finally {
    uploading.value = false
  }
}

async function saveSiteText() {
  savingSiteText.value = true
  siteTextSuccess.value = ''
  try {
    await saveSiteSettings(siteForm.value)
    siteTextSuccess.value = 'Site text saved!'
    setTimeout(() => (siteTextSuccess.value = ''), 3000)
  } catch (err) {
    console.error('Save site text error:', err)
  } finally {
    savingSiteText.value = false
  }
}

async function loadAdminList() {
  try {
    const snap = await getDocs(collection(db, 'admins'))
    adminEmails.value = snap.docs.map(d => d.id)
  } catch (err) {
    console.error('Error loading admins:', err)
  }
}

async function addAdmin() {
  const email = newAdminEmail.value.trim().toLowerCase()
  if (!email) return
  try {
    await setDoc(firestoreDoc(db, 'admins', email), { addedAt: serverTimestamp() })
    newAdminEmail.value = ''
    loadAdminList()
  } catch (err) {
    console.error('Add admin error:', err)
    alert('Failed to add admin: ' + err.message)
  }
}

async function removeAdmin(email) {
  if (email === user.value?.email) {
    if (!confirm('Remove yourself as admin? You will lose access!')) return
  } else {
    if (!confirm(`Remove ${email} as admin?`)) return
  }
  try {
    await deleteDoc(firestoreDoc(db, 'admins', email))
    loadAdminList()
    if (email === user.value?.email) {
      isAdmin.value = false
    }
  } catch (err) {
    console.error('Remove admin error:', err)
    alert('Failed to remove: ' + err.message)
  }
}

async function loadEmailConfig() {
  try {
    const snap = await getDoc(firestoreDoc(db, 'siteSettings', 'email'))
    if (snap.exists()) {
      const d = snap.data()
      emailConfig.value.senderEmail = d.senderEmail || ''
      emailConfig.value.senderAppPassword = d.senderAppPassword || ''
    }
  } catch (err) {
    console.error('Error loading email config:', err)
  }
}

async function saveEmailConfig() {
  savingEmailConfig.value = true
  emailConfigSuccess.value = ''
  try {
    await setDoc(firestoreDoc(db, 'siteSettings', 'email'), {
      senderEmail: emailConfig.value.senderEmail.trim(),
      senderAppPassword: emailConfig.value.senderAppPassword.trim()
    })
    emailConfigSuccess.value = 'Email settings saved!'
    setTimeout(() => (emailConfigSuccess.value = ''), 3000)
  } catch (err) {
    console.error('Save email config error:', err)
    alert('Failed to save: ' + err.message)
  } finally {
    savingEmailConfig.value = false
  }
}

async function sendNewsletter() {
  if (!newsletter.value.subject.trim() || !newsletter.value.message.trim()) return
  if (!confirm('Send this email to ALL subscribers?')) return
  sendingNewsletter.value = true
  newsletterResult.value = ''
  try {
    const token = await user.value.getIdToken()
    const response = await fetch(
      'https://us-central1-prehistoric-sock-squirrel.cloudfunctions.net/sendNewsletter',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          subject: newsletter.value.subject.trim(),
          message: newsletter.value.message.trim()
        })
      }
    )
    const data = await response.json()
    if (!response.ok) {
      newsletterResult.value = `Error: ${data.error || 'Failed to send'}`
    } else {
      newsletterResult.value = `Sent to ${data.sent} subscriber${data.sent !== 1 ? 's' : ''}${data.failed ? ` (${data.failed} failed)` : ''}`
      newsletter.value = { subject: '', message: '' }
    }
  } catch (err) {
    console.error('Newsletter error:', err)
    newsletterResult.value = `Error: ${err.message}`
  } finally {
    sendingNewsletter.value = false
  }
}

function startEdit(comic) {
  editingId.value = comic.id
  editForm.value = {
    title: comic.title || '',
    description: comic.description || '',
    coverFile: null,
    pageFiles: []
  }
}

function cancelEdit() {
  editingId.value = null
}

function onEditCoverChange(e) {
  editForm.value.coverFile = e.target.files?.[0] || null
}

function onEditPagesChange(e) {
  editForm.value.pageFiles = e.target.files ? Array.from(e.target.files) : []
}

async function saveEdit(comicId) {
  saving.value = true
  try {
    const updates = {
      title: editForm.value.title.trim(),
      description: editForm.value.description.trim() || null,
      slug: slugify(editForm.value.title)
    }

    const hasNewCover = editForm.value.coverFile
    const hasNewPages = editForm.value.pageFiles.length > 0

    if (hasNewCover || hasNewPages) {
      const storageId = `comic_${Date.now()}`
      const imageUrls = []

      const coverFile = editForm.value.coverFile || editForm.value.pageFiles[0]
      const filesToUpload = coverFile
        ? [coverFile, ...editForm.value.pageFiles.filter(f => f !== coverFile)]
        : editForm.value.pageFiles

      for (const file of filesToUpload) {
        const path = `comics/${storageId}/${file.name}`
        const sRef = storageRef(storage, path)
        await uploadBytes(sRef, file)
        const url = await getDownloadURL(sRef)
        imageUrls.push(url)
      }

      if (imageUrls.length > 0) {
        updates.imageUrls = imageUrls
        updates.coverUrl = imageUrls[0]

        const thumbSource = editForm.value.coverFile || editForm.value.pageFiles[0]
        if (thumbSource) {
          try {
            const thumbBlob = await resizeImage(thumbSource)
            const thumbPath = `comics/${storageId}/thumb_cover.jpg`
            const thumbRef = storageRef(storage, thumbPath)
            await uploadBytes(thumbRef, thumbBlob, { contentType: 'image/jpeg' })
            updates.thumbnailUrl = await getDownloadURL(thumbRef)
          } catch (err) {
            console.error('Thumbnail generation failed:', err)
          }
        }
      }
    }

    await updateDoc(firestoreDoc(db, 'comics', comicId), updates)
    editingId.value = null
    loadAdminComics()
  } catch (err) {
    console.error('Edit error:', err)
    alert('Failed to save: ' + err.message)
  } finally {
    saving.value = false
  }
}

async function deleteComic(comic) {
  if (!confirm(`Delete "${comic.title}"? This cannot be undone.`)) return
  try {
    await deleteDoc(firestoreDoc(db, 'comics', comic.id))
    loadAdminComics()
  } catch (err) {
    console.error('Delete error:', err)
    alert('Failed to delete: ' + err.message)
  }
}

async function loadAdminComics() {
  adminComicsLoading.value = true
  try {
    const q = query(
      collection(db, 'comics'),
      orderBy('createdAt', 'desc')
    )
    const snapshot = await getDocs(q)
    adminComics.value = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data()
    }))
  } catch (err) {
    console.error('Error loading comics:', err)
  } finally {
    adminComicsLoading.value = false
  }
}
</script>

<style scoped>
.admin-page {
  max-width: 600px;
}

.page-title {
  font-family: var(--font-display);
  font-size: 2rem;
  letter-spacing: 2px;
  margin: 0 0 1.5rem;
}

.auth-section {
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 8px;
  padding: 2rem;
}

.auth-section h2 {
  margin: 0 0 1.5rem;
  font-size: 1.2rem;
  text-align: center;
}

.google-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  width: 100%;
  padding: 0.75rem 1rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 1.05rem;
  background: #fff;
  color: #444;
  border: 2px solid #ddd;
  border-radius: 8px;
  cursor: pointer;
  transition: box-shadow 0.2s, border-color 0.2s;
}

.google-btn:hover:not(:disabled) {
  border-color: #4285F4;
  box-shadow: 0 2px 8px rgba(66, 133, 244, 0.25);
}

.google-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.google-icon {
  flex-shrink: 0;
}

.admin-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.logout-btn {
  padding: 0.4rem 0.8rem;
  font-size: 0.9rem;
  font-family: var(--font-body);
  background: transparent;
  border: 2px solid var(--color-accent);
  color: var(--color-accent);
  border-radius: 6px;
  cursor: pointer;
}

.comics-section {
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 8px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
}

.comics-section h2 {
  margin: 0 0 1rem;
  font-size: 1.2rem;
}

.comic-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.comic-row {
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--color-border);
}

.comic-row:last-child {
  border-bottom: none;
}

.comic-row-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}

.comic-row-thumb {
  width: 48px;
  height: 36px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid var(--color-border);
}

.comic-row-title {
  font-weight: 700;
}

.comic-row-actions {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

.action-link {
  color: var(--color-accent);
  text-decoration: none;
  font-weight: 700;
  font-size: 0.9rem;
}

.action-link:hover {
  text-decoration: underline;
}

.action-btn {
  padding: 0.3rem 0.6rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.85rem;
  border: 2px solid;
  border-radius: 5px;
  cursor: pointer;
  background: transparent;
}

.edit-btn {
  color: #2980b9;
  border-color: #2980b9;
}

.edit-btn:hover {
  background: #2980b9;
  color: #fff;
}

.delete-btn {
  color: #c0392b;
  border-color: #c0392b;
}

.delete-btn:hover {
  background: #c0392b;
  color: #fff;
}

.save-btn {
  color: #27ae60;
  border-color: #27ae60;
}

.save-btn:hover:not(:disabled) {
  background: #27ae60;
  color: #fff;
}

.cancel-btn {
  color: #7f8c8d;
  border-color: #7f8c8d;
}

.cancel-btn:hover {
  background: #7f8c8d;
  color: #fff;
}

.edit-form {
  width: 100%;
  padding: 0.75rem;
  background: var(--color-bg);
  border-radius: 6px;
}

.edit-form label {
  display: block;
  margin-bottom: 0.75rem;
  font-size: 0.9rem;
}

.edit-form input[type='text'],
.edit-form textarea {
  display: block;
  width: 100%;
  margin-top: 0.25rem;
  padding: 0.4rem 0.6rem;
  font-family: var(--font-body);
  border: 2px solid var(--color-border);
  border-radius: 5px;
}

.edit-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-bottom: 1.5rem;
}

.toolbar-btn {
  padding: 0.5rem 1rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.95rem;
  background: var(--color-paper);
  color: var(--color-ink);
  border: 2px solid var(--color-border);
  border-radius: 6px;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
}

.toolbar-btn:hover {
  border-color: var(--color-accent);
}

.toolbar-btn.send-btn {
  background: #c0392b;
  color: #fff;
  border-color: #c0392b;
}

.toolbar-btn.send-btn:hover {
  background: #e74c3c;
}

.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.dialog {
  background: var(--color-paper);
  border: 3px solid var(--color-border);
  border-radius: 10px;
  padding: 1.5rem;
  width: 100%;
  max-width: 480px;
  max-height: 90vh;
  overflow-y: auto;
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.dialog-header h2 {
  margin: 0;
  font-size: 1.2rem;
}

.dialog-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: var(--color-accent);
  padding: 0 0.25rem;
  line-height: 1;
}

.dialog-form label {
  display: block;
  margin-bottom: 1rem;
}

.dialog-form input,
.dialog-form textarea {
  display: block;
  width: 100%;
  margin-top: 0.25rem;
  padding: 0.5rem 0.75rem;
  font-family: var(--font-body);
  border: 2px solid var(--color-border);
  border-radius: 6px;
}

.dialog-form button {
  padding: 0.6rem 1.2rem;
  font-family: var(--font-body);
  font-weight: 700;
  background: var(--color-accent);
  color: var(--color-paper);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  margin-top: 0.5rem;
}

.dialog-form .send-newsletter-btn {
  background: #c0392b;
}

.dialog-form .send-newsletter-btn:hover:not(:disabled) {
  background: #e74c3c;
}

.dialog-form button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.hint {
  font-size: 0.9rem;
  color: var(--color-accent);
  margin: 0 0 1rem;
}

.hint a {
  color: var(--color-accent);
}

.error {
  color: #c0392b;
  margin-top: 0.5rem;
}

.success {
  color: #27ae60;
  margin-top: 0.5rem;
}

.loading {
  color: var(--color-accent);
}

.admin-list {
  list-style: none;
  padding: 0;
  margin: 0 0 1rem;
}

.admin-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.4rem 0;
  border-bottom: 1px solid var(--color-border);
}

.add-admin-form {
  display: flex;
  gap: 0.5rem;
}

.add-admin-form input {
  flex: 1;
  padding: 0.4rem 0.6rem;
  font-family: var(--font-body);
  border: 2px solid var(--color-border);
  border-radius: 6px;
}

.add-admin-form button {
  padding: 0.4rem 0.8rem;
  font-family: var(--font-body);
  font-weight: 700;
  background: var(--color-accent);
  color: var(--color-paper);
  border: none;
  border-radius: 6px;
  cursor: pointer;
}
</style>
