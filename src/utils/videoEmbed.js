// Shared helpers for the Videos content type.
//
// A video document looks like:
//   {
//     source: 'upload' | 'youtube' | 'vimeo',
//     videoUrl,   // Storage download URL (uploads only)
//     mimeType,   // e.g. 'video/mp4' or 'image/gif' (uploads only)
//     embedId,    // YouTube/Vimeo id (links only)
//     thumbnailUrl // optional poster image
//   }

// Parses a YouTube or Vimeo URL into { type, id }, or null if unrecognized.
export function parseVideoUrl(url) {
  if (!url) return null
  const u = url.trim()
  const ytWatch = u.match(/[?&]v=([a-zA-Z0-9_-]+)/)
  if (ytWatch) return { type: 'youtube', id: ytWatch[1] }
  const ytShort = u.match(/youtu\.be\/([a-zA-Z0-9_-]+)/)
  if (ytShort) return { type: 'youtube', id: ytShort[1] }
  const ytEmbed = u.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]+)/)
  if (ytEmbed) return { type: 'youtube', id: ytEmbed[1] }
  const vimeo = u.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vimeo) return { type: 'vimeo', id: vimeo[1] }
  return null
}

// The iframe src for a link-based (YouTube/Vimeo) video, or '' otherwise.
export function videoEmbedSrc(video) {
  if (!video) return ''
  if (video.source === 'youtube' && video.embedId) {
    return `https://www.youtube.com/embed/${video.embedId}`
  }
  if (video.source === 'vimeo' && video.embedId) {
    return `https://player.vimeo.com/video/${video.embedId}`
  }
  return ''
}

// A best-effort thumbnail URL for a card. Prefers an explicit thumbnailUrl,
// then a derived YouTube thumbnail. Returns '' when none is available (the UI
// falls back to a placeholder).
export function videoThumbnail(video) {
  if (!video) return ''
  if (video.thumbnailUrl) return video.thumbnailUrl
  if (video.source === 'youtube' && video.embedId) {
    return `https://img.youtube.com/vi/${video.embedId}/hqdefault.jpg`
  }
  return ''
}

// True when an uploaded file should render as an <img> (animated GIF) rather
// than a <video> player.
export function isGifUpload(video) {
  return video?.source === 'upload' && (video.mimeType || '').toLowerCase() === 'image/gif'
}
