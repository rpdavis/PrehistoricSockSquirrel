/** Resolve a Firestore Timestamp, Date, or ISO string to a Date, or null. */
export function scheduledDate(scheduledFor) {
  if (!scheduledFor) return null
  const d = typeof scheduledFor.toDate === 'function' ? scheduledFor.toDate() : new Date(scheduledFor)
  return Number.isNaN(d.getTime()) ? null : d
}

export function isScheduledInFuture(scheduledFor, now = new Date()) {
  const d = scheduledDate(scheduledFor)
  return !!(d && d > now)
}

/** True when an item should appear on public pages (not deleted, not still scheduled). */
export function isPubliclyVisible(item, now = new Date()) {
  if (!item || item.deletedAt) return false
  return !isScheduledInFuture(item.scheduledFor, now)
}
