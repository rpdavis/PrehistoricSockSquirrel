import { ref } from 'vue'
import { auth } from '@/firebase'
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink
} from 'firebase/auth'

// Shared, app-wide auth state. Used by the public comment system (and anything
// else that needs to know "is someone signed in"). The admin panel keeps its
// own auth listener; multiple onAuthStateChanged listeners are fine.
const user = ref(null)
const authReady = ref(false)
const emailLinkPending = ref(false)

const EMAIL_STORAGE_KEY = 'psq_emailForSignIn'
let initialized = false

function initAuth() {
  if (initialized) return
  initialized = true
  onAuthStateChanged(auth, (u) => {
    user.value = u
    authReady.value = true
  })
  completeEmailLinkSignIn()
}

// If the current URL is a Firebase email sign-in link, finish the sign-in.
async function completeEmailLinkSignIn() {
  try {
    if (!isSignInWithEmailLink(auth, window.location.href)) return
    emailLinkPending.value = true
    let email = window.localStorage.getItem(EMAIL_STORAGE_KEY)
    if (!email) {
      // Opened on a different device/browser than the one that requested the
      // link — ask the user to re-enter the address for confirmation.
      email = window.prompt('Please confirm your email to finish signing in:')
    }
    if (!email) return
    await signInWithEmailLink(auth, email, window.location.href)
    window.localStorage.removeItem(EMAIL_STORAGE_KEY)
    // Strip the sign-in params from the URL so a refresh doesn't re-trigger.
    const url = new URL(window.location.href)
    for (const p of ['apiKey', 'oobCode', 'mode', 'lang', 'continueUrl']) {
      url.searchParams.delete(p)
    }
    window.history.replaceState({}, document.title, url.pathname + url.search + url.hash)
  } catch (err) {
    console.error('Email link sign-in failed:', err)
  } finally {
    emailLinkPending.value = false
  }
}

async function signInWithGoogle() {
  const provider = new GoogleAuthProvider()
  await signInWithPopup(auth, provider)
}

// Sends a passwordless sign-in link to the given email. The link returns the
// user to the page they're currently on (so they land back on the post/comic).
async function sendMagicLink(email) {
  const actionCodeSettings = {
    url: window.location.href,
    handleCodeInApp: true
  }
  await sendSignInLinkToEmail(auth, email, actionCodeSettings)
  window.localStorage.setItem(EMAIL_STORAGE_KEY, email)
}

function logout() {
  return signOut(auth)
}

export function useAuth() {
  initAuth()
  return {
    user,
    authReady,
    emailLinkPending,
    signInWithGoogle,
    sendMagicLink,
    logout
  }
}
