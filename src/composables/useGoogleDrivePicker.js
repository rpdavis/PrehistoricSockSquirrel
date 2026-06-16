import {
  GOOGLE_DRIVE_API_KEY,
  GOOGLE_DRIVE_CLIENT_ID,
  GOOGLE_DRIVE_APP_ID
} from '@/config/googleDrive'

let gapiLoaded = false
let gisLoaded = false
let tokenClient = null
let pendingTokenRequest = null

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve()
      return
    }
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.onload = resolve
    script.onerror = () => reject(new Error(`Failed to load ${src}`))
    document.head.appendChild(script)
  })
}

async function ensureGapi() {
  if (gapiLoaded) return
  await loadScript('https://apis.google.com/js/api.js')
  await new Promise((resolve, reject) => {
    window.gapi.load('picker', { callback: resolve, onerror: reject })
  })
  gapiLoaded = true
}

async function ensureGis() {
  if (gisLoaded) return
  await loadScript('https://accounts.google.com/gsi/client')
  gisLoaded = true
}

function ensureTokenClient() {
  if (tokenClient) return
  tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: GOOGLE_DRIVE_CLIENT_ID,
    scope: 'https://www.googleapis.com/auth/drive.readonly',
    // Single callback shared across all requests; we route via pendingTokenRequest
    // so each requestAccessToken() resolves the right promise.
    callback: (response) => {
      const pending = pendingTokenRequest
      pendingTokenRequest = null
      if (!pending) return
      if (response?.error) {
        pending.reject(new Error(response.error_description || response.error))
        return
      }
      pending.resolve(response.access_token)
    },
    error_callback: (err) => {
      const pending = pendingTokenRequest
      pendingTokenRequest = null
      if (!pending) return
      pending.reject(new Error(err?.message || err?.type || 'Google authorization failed'))
    }
  })
}

/**
 * Always asks GIS for a token. GIS silently returns the user's cached token if still valid,
 * or transparently refreshes it. If the user has no session, prompts for sign-in/consent.
 */
function requestAccessToken({ prompt = '' } = {}) {
  return new Promise((resolve, reject) => {
    ensureTokenClient()
    if (pendingTokenRequest) {
      reject(new Error('Another Google authorization request is already in progress.'))
      return
    }
    pendingTokenRequest = { resolve, reject }
    try {
      tokenClient.requestAccessToken({ prompt })
    } catch (err) {
      pendingTokenRequest = null
      reject(err)
    }
  })
}

function extensionForMime(mime) {
  if (!mime) return ''
  const map = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/gif': '.gif',
    'image/webp': '.webp',
    'image/svg+xml': '.svg',
    'image/heic': '.heic',
    'video/mp4': '.mp4',
    'video/quicktime': '.mov',
    'video/x-m4v': '.m4v',
    'video/webm': '.webm',
    'video/ogg': '.ogv',
    'video/x-matroska': '.mkv',
    'video/x-msvideo': '.avi',
    'application/pdf': '.pdf'
  }
  if (map[mime]) return map[mime]
  // Fallback: take subtype after the slash (e.g. "video/foo" -> ".foo")
  const slash = mime.indexOf('/')
  return slash >= 0 ? `.${mime.slice(slash + 1).split(';')[0]}` : ''
}

// Google Drive Picker's setMimeTypes() does NOT support wildcards like
// "image/*" — passing one filters out every file. We expand the common
// wildcards here to a real list of MIME types the user is likely to have.
const IMAGE_MIMES = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
  'image/heic', 'image/heif', 'image/bmp', 'image/tiff'
]
const VIDEO_MIMES = [
  'video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v',
  'video/ogg', 'video/x-matroska', 'video/x-msvideo', 'video/3gpp'
]
function expandMimeWildcards(mimeTypes) {
  if (!mimeTypes?.length) return null
  const out = new Set()
  for (const m of mimeTypes) {
    if (m === 'image/*') IMAGE_MIMES.forEach(x => out.add(x))
    else if (m === 'video/*') VIDEO_MIMES.forEach(x => out.add(x))
    else if (m.endsWith('/*')) {
      // Unknown wildcard — skip (Picker would reject it anyway).
    } else {
      out.add(m)
    }
  }
  return out.size ? [...out] : null
}

function resolveViewId(name) {
  if (!name) return window.google.picker.ViewId.DOCS
  const ids = window.google.picker.ViewId
  return ids[name] || ids.DOCS
}

async function fetchWithAuthRetry(url) {
  let token = await requestAccessToken({ prompt: '' })
  let res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  if (res.status === 401 || res.status === 403) {
    // Token may have just expired or scope may need re-consent; ask again.
    token = await requestAccessToken({ prompt: '' })
    res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  }
  if (!res.ok) {
    let detail = ''
    try { detail = (await res.text())?.slice(0, 200) || '' } catch { /* ignore */ }
    throw new Error(`Drive download failed (${res.status})${detail ? ': ' + detail : ''}`)
  }
  return res
}

async function downloadDriveFile(fileId, fileName, mimeType) {
  const isGoogleDoc = mimeType?.startsWith('application/vnd.google-apps.')
  let url, fetchMime
  if (isGoogleDoc) {
    const exportMime = mimeType === 'application/vnd.google-apps.drawing'
      ? 'image/png'
      : 'image/jpeg'
    url = `https://www.googleapis.com/drive/v3/files/${fileId}/export?mimeType=${encodeURIComponent(exportMime)}`
    fetchMime = exportMime
  } else {
    url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`
    fetchMime = mimeType
  }

  const res = await fetchWithAuthRetry(url)
  const blob = await res.blob()
  const ext = extensionForMime(fetchMime || blob.type)
  const safeBaseName = fileName && fileName.length
    ? (extensionForMime(fetchMime) && fileName.toLowerCase().endsWith(ext) ? fileName : fileName)
    : `drive-file-${Date.now()}${ext}`
  return new File([blob], safeBaseName, { type: fetchMime || blob.type })
}

/**
 * Opens the Google Drive Picker and returns selected files as File objects.
 *
 * @param {object} options
 * @param {boolean} [options.multiple]   Allow multi-select.
 * @param {string[]} [options.mimeTypes] MIME types to filter by. Wildcards
 *   like 'image/*' and 'video/*' are expanded internally. Picker itself does
 *   NOT support wildcards — passing one filters everything out.
 * @param {string} [options.viewId]      A ViewId name like 'DOCS_IMAGES',
 *   'DOCS_VIDEOS', 'PDFS', 'DOCS'. Using a typed view (DOCS_IMAGES, etc.) is
 *   the most reliable way to show only that file kind — it's how the Picker
 *   itself filters Drive's index.
 * @returns {Promise<File[]>}
 */
export async function pickFromDrive({
  multiple = false,
  mimeTypes = ['image/*'],
  viewId = null
} = {}) {
  await Promise.all([ensureGapi(), ensureGis()])

  // Always grab a fresh (or silently-refreshed) token right before opening the picker.
  // This avoids passing an expired token to setOAuthToken, which is the most common
  // cause of "authorization error" after the page has been open a while.
  const accessToken = await requestAccessToken({ prompt: '' })

  return new Promise((resolve, reject) => {
    const expanded = expandMimeWildcards(mimeTypes)

    // Primary view — typed if specified (best for filtering by category), else DOCS.
    const primary = new window.google.picker.DocsView(resolveViewId(viewId))
    primary.setIncludeFolders(true)
    primary.setSelectFolderEnabled(false)
    if (expanded?.length) {
      primary.setMimeTypes(expanded.join(','))
    }

    const builder = new window.google.picker.PickerBuilder()
      .setDeveloperKey(GOOGLE_DRIVE_API_KEY)
      .setAppId(GOOGLE_DRIVE_APP_ID)
      .setOAuthToken(accessToken)
      .addView(primary)
      .setCallback(async (data) => {
        if (data.action === window.google.picker.Action.CANCEL) {
          resolve([])
          return
        }
        if (data.action !== window.google.picker.Action.PICKED) return

        try {
          const docs = data.docs || []
          const files = await Promise.all(
            docs.map(doc => downloadDriveFile(doc.id, doc.name, doc.mimeType))
          )
          resolve(files)
        } catch (err) {
          reject(err)
        }
      })

    if (multiple) {
      builder.enableFeature(window.google.picker.Feature.MULTISELECT_ENABLED)
    }

    builder.build().setVisible(true)
  })
}
