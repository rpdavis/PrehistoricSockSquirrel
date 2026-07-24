import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'

const firebaseConfig = {
  apiKey: 'AIzaSyDDo2AcoB5pbcZxhWdvswTyN8f8ngQv8L8',
  authDomain: 'prehistoric-sock-squirrel.firebaseapp.com',
  projectId: 'prehistoric-sock-squirrel',
  storageBucket: 'prehistoric-sock-squirrel.firebasestorage.app',
  messagingSenderId: '883647748552',
  appId: '1:883647748552:web:b072f8be1f2068061b08fd',
  measurementId: 'G-EW1CEV1X4W'
}

export const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
export const auth = getAuth(app)

// Storage is intentionally NOT initialized here: it's only used by the admin
// panel/editor, which are lazy-loaded routes. Those components import
// getStorage from 'firebase/storage' and call getStorage(app) themselves, so
// the Storage SDK stays out of the main bundle.

// Analytics doesn't need to block first paint — load it lazily once the page
// has settled. Failures (unsupported browsers, blockers) are non-fatal.
const startAnalytics = () => {
  import('firebase/analytics')
    .then(({ getAnalytics }) => getAnalytics(app))
    .catch(() => {})
}
if ('requestIdleCallback' in window) {
  requestIdleCallback(startAnalytics)
} else {
  setTimeout(startAnalytics, 2000)
}
