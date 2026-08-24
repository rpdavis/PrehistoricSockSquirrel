import { db } from '@/firebase'
import { doc, setDoc, serverTimestamp } from 'firebase/firestore'

/**
 * Adds (or updates) a subscriber. The document ID is the lowercased email, so
 * subscribing via the form and via the "subscribe while commenting" checkbox
 * dedupe onto the same record instead of creating duplicates.
 *
 * @param {object} opts
 * @param {string} opts.email
 * @param {string} [opts.name]      Display name, if known.
 * @param {boolean} [opts.verified] True when the email is proven (signed-in user).
 * @param {string} [opts.uid]       Auth uid, when available.
 * @param {string} [opts.source]    Where the subscription came from ('form' | 'comment' | 'google').
 * @param {boolean} [opts.notifyNewPosts] Weekly digest when new comics/posts/videos go up.
 * @returns {Promise<string>} the normalized email used as the doc id
 */
export async function subscribeEmail({
  email,
  name = '',
  verified = false,
  uid = null,
  source = 'form',
  notifyNewPosts
}) {
  const clean = (email || '').trim().toLowerCase()
  if (!clean) throw new Error('Email is required')

  const data = {
    email: clean,
    name: (name || '').trim(),
    verified: !!verified,
    source,
    createdAt: serverTimestamp()
  }
  if (uid) data.uid = uid
  if (typeof notifyNewPosts === 'boolean') data.notifyNewPosts = notifyNewPosts

  await setDoc(doc(db, 'subscribers', clean), data, { merge: true })
  return clean
}
