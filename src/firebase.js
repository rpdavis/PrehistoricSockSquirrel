import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'
import { getAuth } from 'firebase/auth'
import { getAnalytics } from 'firebase/analytics'

const firebaseConfig = {
  apiKey: 'AIzaSyDDo2AcoB5pbcZxhWdvswTyN8f8ngQv8L8',
  authDomain: 'prehistoric-sock-squirrel.firebaseapp.com',
  projectId: 'prehistoric-sock-squirrel',
  storageBucket: 'prehistoric-sock-squirrel.firebasestorage.app',
  messagingSenderId: '883647748552',
  appId: '1:883647748552:web:b072f8be1f2068061b08fd',
  measurementId: 'G-EW1CEV1X4W'
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
export const storage = getStorage(app)
export const auth = getAuth(app)
export const analytics = getAnalytics(app)
