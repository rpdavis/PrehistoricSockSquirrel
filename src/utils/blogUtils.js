/** Strip HTML tags and return plain text */
export function stripHtml(html) {
  if (!html) return ''
  const div = document.createElement('div')
  div.innerHTML = html
  return div.textContent || div.innerText || ''
}

/** Estimate read time in minutes (assumes ~200 words per minute) */
export function estimateReadTime(html) {
  const text = stripHtml(html)
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 200))
}
