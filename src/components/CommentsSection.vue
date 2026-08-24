<template>
  <section class="comments">
    <h2 class="comments-title">
      Comments<span v-if="comments.length"> ({{ comments.length }})</span>
    </h2>

    <div v-if="loading" class="comments-loading">Loading comments…</div>

    <ul v-else-if="threads.length" class="comment-list">
      <li v-for="c in threads" :key="c.id" class="comment">
        <div class="comment-head">
          <span class="comment-author">{{ c.authorName || 'Anonymous' }}</span>
          <span v-if="c.createdAt" class="comment-date">{{ formatDate(c.createdAt) }}</span>
        </div>
        <p class="comment-text">{{ c.text }}</p>
        <div class="comment-actions">
          <button type="button" class="comment-action" @click="startReply(c, c.id)">Reply</button>
          <button
            v-if="user && c.authorUid === user.uid"
            type="button"
            class="comment-action comment-action-delete"
            @click="deleteOwn(c)"
          >Delete</button>
        </div>

        <!-- Reply box for the top-level comment -->
        <div v-if="activeReply && activeReply.targetId === c.id" class="reply-box">
          <textarea
            v-model="replyText"
            class="comment-textarea"
            rows="2"
            :placeholder="`Reply to ${activeReply.toName}…`"
            maxlength="2000"
          ></textarea>
          <div class="compose-actions reply-actions">
            <button type="button" class="link-btn" @click="cancelReply">Cancel</button>
            <button
              type="button"
              class="comment-submit"
              :disabled="replyPosting || !replyText.trim()"
              @click="submitReply"
            >{{ replyPosting ? 'Posting…' : 'Reply' }}</button>
          </div>
        </div>

        <!-- Replies -->
        <ul v-if="c.replies.length" class="reply-list">
          <li v-for="r in c.replies" :key="r.id" class="comment comment-reply">
            <div class="comment-head">
              <span class="comment-author">{{ r.authorName || 'Anonymous' }}</span>
              <span v-if="r.replyToName" class="comment-replyto">↳ {{ r.replyToName }}</span>
              <span v-if="r.createdAt" class="comment-date">{{ formatDate(r.createdAt) }}</span>
            </div>
            <p class="comment-text">{{ r.text }}</p>
            <div class="comment-actions">
              <button type="button" class="comment-action" @click="startReply(r, c.id)">Reply</button>
              <button
                v-if="user && r.authorUid === user.uid"
                type="button"
                class="comment-action comment-action-delete"
                @click="deleteOwn(r)"
              >Delete</button>
            </div>

            <!-- Reply box for a reply -->
            <div v-if="activeReply && activeReply.targetId === r.id" class="reply-box">
              <textarea
                v-model="replyText"
                class="comment-textarea"
                rows="2"
                :placeholder="`Reply to ${activeReply.toName}…`"
                maxlength="2000"
              ></textarea>
              <div class="compose-actions reply-actions">
                <button type="button" class="link-btn" @click="cancelReply">Cancel</button>
                <button
                  type="button"
                  class="comment-submit"
                  :disabled="replyPosting || !replyText.trim()"
                  @click="submitReply"
                >{{ replyPosting ? 'Posting…' : 'Reply' }}</button>
              </div>
            </div>
          </li>
        </ul>
      </li>
    </ul>

    <p v-else class="comments-empty">No comments yet. Be the first to say something!</p>

    <!-- Compose / sign-in -->
    <div ref="composeRef" class="comment-compose" :class="{ 'compose-flash': authPrompt }">
      <template v-if="emailLinkPending">
        <p class="comments-hint">Finishing sign-in…</p>
      </template>

      <template v-else-if="user">
        <div class="compose-asyou">
          Commenting as <strong>{{ displayName }}</strong>
          <button type="button" class="link-btn" @click="logout">Sign out</button>
        </div>
        <input
          v-if="!user.displayName"
          v-model="nameInput"
          type="text"
          class="comment-name-input"
          placeholder="Your name (shown on your comment)"
          maxlength="60"
        />
        <textarea
          v-model="text"
          class="comment-textarea"
          rows="3"
          placeholder="Write a comment…"
          maxlength="2000"
        ></textarea>
        <div class="subscribe-state">
          <div v-if="isSubscribed" class="subscribe-on">
            <span>✓ You're subscribed to updates.</span>
            <button type="button" class="link-btn" :disabled="subBusy" @click="unsubscribe">
              {{ subBusy ? 'Removing…' : 'Unsubscribe' }}
            </button>
          </div>
          <label v-else class="subscribe-check">
            <input v-model="subscribe" type="checkbox" />
            <span><strong>Subscribe</strong> — get a weekly email when new stuff is posted</span>
          </label>
        </div>
        <div class="compose-actions">
          <button
            type="button"
            class="comment-submit"
            :disabled="posting || !text.trim()"
            @click="submit"
          >{{ posting ? 'Posting…' : 'Post comment' }}</button>
        </div>
        <p v-if="error" class="comments-error">{{ error }}</p>
      </template>

      <template v-else>
        <p class="comments-hint">{{ authPrompt ? 'Sign in below to post your reply.' : 'Sign in to leave a comment. This keeps out spam.' }}</p>
        <div class="signin-row">
          <button type="button" class="signin-btn signin-google" :disabled="busy" @click="onGoogle">
            <svg viewBox="0 0 48 48" width="16" height="16" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"/>
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
              <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.6 39.6 16.2 44 24 44z"/>
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C39.9 36 44 30.6 44 24c0-1.3-.1-2.3-.4-3.5z"/>
            </svg>
            Continue with Google
          </button>
        </div>
        <div class="signin-or">or get a sign-in link by email</div>
        <form class="emaillink-form" @submit.prevent="onEmailLink">
          <input
            v-model="linkEmail"
            type="email"
            class="comment-name-input"
            placeholder="your@email.com"
            required
          />
          <button type="submit" class="signin-btn" :disabled="busy || !linkEmail.trim()">
            {{ busy ? 'Sending…' : 'Email me a link' }}
          </button>
        </form>
        <p v-if="linkSent" class="comments-success">
          Check your inbox — click the link to finish signing in, then you'll come right back here.
        </p>
        <p v-if="error" class="comments-error">{{ error }}</p>
      </template>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { db } from '@/firebase'
import {
  collection, query, where, getDocs, getDoc,
  addDoc, deleteDoc, setDoc, doc as firestoreDoc, serverTimestamp
} from 'firebase/firestore'
import { useAuth } from '@/composables/useAuth'
import { subscribeEmail } from '@/composables/useSubscribe'
import { useSiteSettings } from '@/composables/useSiteSettings'

const MAX_LINKS = 2

const { settings } = useSiteSettings()

// Friendly message when a post is rejected by security rules (most often a
// blocked user). Avoids "try again", which just invites futile retries.
function blockedMessage() {
  const email = settings.value?.contactEmail
  const who = email ? `the site owner at ${email}` : 'the site owner'
  return `Your comment couldn't be posted. If you think this is a mistake, please reach out to ${who}.`
}

function isPermissionError(err) {
  return err?.code === 'permission-denied' || /insufficient permissions|PERMISSION_DENIED/i.test(err?.message || '')
}

const props = defineProps({
  // 'posts' or 'comics'
  collectionName: { type: String, required: true },
  docId: { type: String, required: true }
})

const { user, emailLinkPending, signInWithGoogle, sendMagicLink, logout } = useAuth()

const comments = ref([])
const loading = ref(true)
const text = ref('')
const nameInput = ref('')
const subscribe = ref(false)
const posting = ref(false)
const error = ref('')

// Subscription state for the signed-in user (keyed by their verified email).
const isSubscribed = ref(false)
const subStatusLoaded = ref(false)
const subBusy = ref(false)

// Reply state. activeReply holds the comment the reply box is open under.
const activeReply = ref(null) // { targetId, rootId, toName }
const replyText = ref('')
const replyPosting = ref(false)

// Compose box ref + a transient highlight when we nudge a guest to sign in.
const composeRef = ref(null)
const authPrompt = ref(false)
let authPromptTimer = null

// Sign-in UI state
const busy = ref(false)
const linkEmail = ref('')
const linkSent = ref(false)

const displayName = computed(() => {
  if (!user.value) return ''
  return user.value.displayName || (user.value.email ? user.value.email.split('@')[0] : 'You')
})

// Group comments into top-level threads with a flat list of replies (1 level
// deep). Replying to a reply attaches to the same thread root.
const threads = computed(() => {
  const repliesByRoot = {}
  comments.value.forEach(c => {
    if (c.parentId) {
      ;(repliesByRoot[c.parentId] ||= []).push(c)
    }
  })
  return comments.value
    .filter(c => !c.parentId)
    .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt))
    .map(root => ({
      ...root,
      replies: (repliesByRoot[root.id] || []).sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt))
    }))
})

function commentsCol() {
  return collection(db, props.collectionName, props.docId, 'comments')
}

onMounted(loadComments)

// Whenever the signed-in user changes, refresh their subscription status.
watch(user, checkSubscription, { immediate: true })

function currentEmail() {
  return (user.value?.email || '').trim().toLowerCase()
}

async function checkSubscription() {
  const email = currentEmail()
  if (!email) {
    isSubscribed.value = false
    subStatusLoaded.value = false
    return
  }
  try {
    const snap = await getDoc(firestoreDoc(db, 'subscribers', email))
    isSubscribed.value = snap.exists()
  } catch (err) {
    console.warn('Could not check subscription status:', err)
    isSubscribed.value = false
  } finally {
    subStatusLoaded.value = true
  }
}

async function unsubscribe() {
  const email = currentEmail()
  if (!email || !confirm('Stop receiving emails about new posts?')) return
  subBusy.value = true
  try {
    await deleteDoc(firestoreDoc(db, 'subscribers', email))
    isSubscribed.value = false
  } catch (err) {
    console.error('Unsubscribe failed:', err)
    alert('Could not unsubscribe. Please try again.')
  } finally {
    subBusy.value = false
  }
}

async function loadComments() {
  loading.value = true
  try {
    // Equality-only query (no orderBy) avoids needing a composite index and
    // satisfies the security rule that non-admins only read visible comments.
    const q = query(commentsCol(), where('status', '==', 'visible'))
    const snap = await getDocs(q)
    comments.value = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt))
  } catch (err) {
    console.error('Error loading comments:', err)
  } finally {
    loading.value = false
  }
}

function toMillis(ts) {
  if (!ts) return 0
  if (ts.toMillis) return ts.toMillis()
  if (ts.seconds) return ts.seconds * 1000
  return new Date(ts).getTime() || 0
}

function tooManyLinks(body) {
  return (body.match(/https?:\/\//gi) || []).length > MAX_LINKS
}

// Shared writer for both top-level comments and replies.
async function createComment({ body, parentId = null, replyToName = '' }) {
  const name = (user.value.displayName || nameInput.value.trim() || displayName.value).slice(0, 60)
  const email = user.value.email || ''

  // Store the email privately (admin-only collection), keyed by uid — never
  // on the public comment doc.
  if (email) {
    try {
      await setDoc(
        firestoreDoc(db, 'commentAuthors', user.value.uid),
        { email, name, updatedAt: serverTimestamp() },
        { merge: true }
      )
    } catch (metaErr) {
      // Non-fatal: the comment can still post without the private email record.
      console.warn('Could not save author email record:', metaErr)
    }
  }

  const data = {
    authorUid: user.value.uid,
    authorName: name,
    text: body,
    status: 'visible',
    createdAt: serverTimestamp()
  }
  if (parentId) data.parentId = parentId
  if (replyToName) data.replyToName = replyToName.slice(0, 60)

  await addDoc(commentsCol(), data)
  return { email, name }
}

async function submit() {
  if (!user.value || !text.value.trim()) return

  if (tooManyLinks(text.value)) {
    error.value = `Please use at most ${MAX_LINKS} links in a comment.`
    return
  }

  posting.value = true
  error.value = ''
  try {
    const { email, name } = await createComment({ body: text.value.trim() })

    if (subscribe.value && email) {
      try {
        // Verified subscription (we know they own this email), deduped by email.
        await subscribeEmail({
          email,
          name,
          verified: true,
          uid: user.value.uid,
          source: 'comment',
          notifyNewPosts: true
        })
        isSubscribed.value = true
      } catch (subErr) {
        console.warn('Subscribe failed (comment still posted):', subErr)
      }
    }

    text.value = ''
    subscribe.value = false
    await loadComments()
  } catch (err) {
    console.error('Post comment failed:', err)
    error.value = isPermissionError(err) ? blockedMessage() : 'Could not post your comment. Please try again.'
  } finally {
    posting.value = false
  }
}

function startReply(comment, rootId) {
  // Guests (and admins who aren't signed into the comment system) get nudged to
  // the sign-in box instead of a dead button.
  if (!user.value) {
    authPrompt.value = true
    composeRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    if (authPromptTimer) clearTimeout(authPromptTimer)
    authPromptTimer = setTimeout(() => { authPrompt.value = false }, 4000)
    return
  }
  activeReply.value = { targetId: comment.id, rootId, toName: comment.authorName || 'Anonymous' }
  replyText.value = ''
  error.value = ''
}

function cancelReply() {
  activeReply.value = null
  replyText.value = ''
}

async function submitReply() {
  if (!user.value || !replyText.value.trim() || !activeReply.value) return

  if (tooManyLinks(replyText.value)) {
    error.value = `Please use at most ${MAX_LINKS} links in a reply.`
    return
  }

  replyPosting.value = true
  error.value = ''
  try {
    await createComment({
      body: replyText.value.trim(),
      parentId: activeReply.value.rootId,
      replyToName: activeReply.value.toName
    })
    replyText.value = ''
    activeReply.value = null
    await loadComments()
  } catch (err) {
    console.error('Post reply failed:', err)
    error.value = isPermissionError(err) ? blockedMessage() : 'Could not post your reply. Please try again.'
  } finally {
    replyPosting.value = false
  }
}

async function deleteOwn(c) {
  if (!confirm('Delete your comment?')) return
  try {
    await deleteDoc(firestoreDoc(db, props.collectionName, props.docId, 'comments', c.id))
    comments.value = comments.value.filter(x => x.id !== c.id)
  } catch (err) {
    console.error('Delete comment failed:', err)
    alert('Could not delete comment.')
  }
}

async function onGoogle() {
  busy.value = true
  error.value = ''
  try {
    await signInWithGoogle()
  } catch (err) {
    if (err?.code !== 'auth/popup-closed-by-user' && err?.code !== 'auth/cancelled-popup-request') {
      console.error('Google sign-in failed:', err)
      error.value = 'Google sign-in failed. Please try again.'
    }
  } finally {
    busy.value = false
  }
}

async function onEmailLink() {
  if (!linkEmail.value.trim()) return
  busy.value = true
  error.value = ''
  linkSent.value = false
  try {
    await sendMagicLink(linkEmail.value.trim())
    linkSent.value = true
  } catch (err) {
    console.error('Send magic link failed:', err)
    error.value = 'Could not send the link. Double-check the email address.'
  } finally {
    busy.value = false
  }
}

function formatDate(ts) {
  const ms = toMillis(ts)
  if (!ms) return ''
  return new Date(ms).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}
</script>

<style scoped>
.comments {
  margin-top: 2.5rem;
  padding-top: 1.5rem;
  border-top: 2px dashed var(--color-border);
}

.comments-title {
  font-family: var(--font-display);
  font-size: 1.4rem;
  letter-spacing: 1px;
  margin: 0 0 1rem;
}

.comments-loading,
.comments-empty,
.comments-hint {
  color: var(--color-accent);
  font-size: 0.95rem;
}

.comment-list {
  list-style: none;
  margin: 0 0 1.5rem;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.comment {
  background: var(--color-bg);
  border: 2px solid var(--color-border);
  border-radius: 8px;
  padding: 0.75rem 1rem;
  position: relative;
}

.comment-head {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  margin-bottom: 0.25rem;
}

.comment-author {
  font-weight: 700;
}

.comment-date {
  font-size: 0.8rem;
  color: var(--color-accent);
}

.comment-text {
  margin: 0;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}

.comment-actions {
  display: flex;
  gap: 1rem;
  margin-top: 0.5rem;
}

.comment-action {
  background: none;
  border: none;
  padding: 0;
  font-size: 0.8rem;
  color: var(--color-accent);
  cursor: pointer;
  text-decoration: underline;
}

.comment-action-delete {
  color: #b91c1c;
}

.comment-replyto {
  font-size: 0.8rem;
  color: var(--color-accent);
}

.reply-list {
  list-style: none;
  margin: 0.75rem 0 0;
  padding: 0 0 0 1.25rem;
  border-left: 2px solid var(--color-border);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.comment-reply {
  background: var(--color-paper);
}

.reply-box {
  margin-top: 0.75rem;
}

.reply-actions {
  justify-content: flex-end;
  gap: 0.75rem;
  align-items: center;
}

.comment-compose {
  background: var(--color-paper);
  border: 2px solid var(--color-border);
  border-radius: 8px;
  padding: 1rem;
  transition: border-color 0.3s, box-shadow 0.3s;
}

.compose-flash {
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-accent) 30%, transparent);
}

.compose-asyou {
  font-size: 0.9rem;
  margin-bottom: 0.5rem;
}

.link-btn {
  background: none;
  border: none;
  padding: 0;
  margin-left: 0.5rem;
  color: var(--color-accent);
  cursor: pointer;
  text-decoration: underline;
  font-size: 0.85rem;
}

.comment-textarea,
.comment-name-input {
  width: 100%;
  padding: 0.6rem 0.75rem;
  font-family: var(--font-body);
  font-size: 1rem;
  border: 2px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-bg);
  color: var(--color-ink);
  margin-bottom: 0.5rem;
  box-sizing: border-box;
}

.comment-textarea:focus,
.comment-name-input:focus {
  outline: none;
  border-color: var(--color-accent);
}

.subscribe-state {
  margin-bottom: 0.75rem;
}

.subscribe-check {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  font-size: 0.9rem;
  cursor: pointer;
  text-align: left;
}

.subscribe-check input {
  margin-top: 0.2rem;
  flex-shrink: 0;
}

.subscribe-on {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.9rem;
  color: #15803d;
  font-weight: 700;
}

.compose-actions {
  display: flex;
  justify-content: flex-end;
}

.comment-submit,
.signin-btn {
  padding: 0.5rem 1rem;
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.9rem;
  background: var(--color-accent);
  color: var(--color-paper);
  border: 2px solid var(--color-accent);
  border-radius: 6px;
  cursor: pointer;
}

.comment-submit:disabled,
.signin-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.signin-row {
  margin: 0.75rem 0;
}

.signin-google {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  background: var(--color-paper);
  color: var(--color-ink);
  border-color: var(--color-border);
}

.signin-or {
  font-size: 0.85rem;
  color: var(--color-accent);
  margin: 0.5rem 0;
}

.emaillink-form {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  align-items: flex-start;
}

.emaillink-form .comment-name-input {
  flex: 1;
  min-width: 12rem;
  margin-bottom: 0;
}

.comments-error {
  color: #b91c1c;
  font-size: 0.9rem;
  margin: 0.5rem 0 0;
}

.comments-success {
  color: #15803d;
  font-size: 0.9rem;
  margin: 0.5rem 0 0;
}
</style>
