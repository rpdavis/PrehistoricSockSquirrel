import * as pdfjsLib from 'pdfjs-dist'
// Vite resolves this to a hashed URL for the worker bundle.
import PdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = PdfWorkerUrl

/**
 * Renders every page of a PDF File into a JPEG image File (one per page).
 * Each page is rasterized to a canvas at roughly `targetWidth` CSS px, which
 * keeps file sizes reasonable while staying sharp on screen. The resulting
 * Files flow into the same comic-page pipeline as normal image uploads.
 *
 * @param {File|Blob} pdfFile
 * @param {object} [options]
 * @param {number} [options.targetWidth=1600] Desired output width in px.
 * @param {number} [options.quality=0.85] JPEG quality (0-1).
 * @param {(done:number, total:number)=>void} [options.onProgress]
 * @returns {Promise<File[]>}
 */
export async function pdfToImages(pdfFile, {
  targetWidth = 1600,
  quality = 0.85,
  onProgress = null
} = {}) {
  const buffer = await pdfFile.arrayBuffer()
  const loadingTask = pdfjsLib.getDocument({ data: buffer })
  const pdf = await loadingTask.promise

  const baseName = (pdfFile.name || 'comic.pdf').replace(/\.pdf$/i, '') || 'comic'
  const total = pdf.numPages
  const files = []

  try {
    for (let pageNum = 1; pageNum <= total; pageNum++) {
      const page = await pdf.getPage(pageNum)
      // Scale so the rendered page is ~targetWidth wide (but never upscale a
      // small page beyond 1x its natural size at 72dpi * 2 for crispness).
      const baseViewport = page.getViewport({ scale: 1 })
      const scale = Math.min(targetWidth / baseViewport.width, 3)
      const viewport = page.getViewport({ scale: scale > 0 ? scale : 1 })

      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(viewport.width))
      canvas.height = Math.max(1, Math.round(viewport.height))
      const ctx = canvas.getContext('2d')
      // White background so transparent PDFs don't render with black areas
      // once flattened to JPEG.
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      await page.render({ canvasContext: ctx, viewport }).promise

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Failed to encode PDF page'))),
          'image/jpeg',
          quality
        )
      })

      const padded = String(pageNum).padStart(3, '0')
      files.push(new File([blob], `${baseName}_p${padded}.jpg`, { type: 'image/jpeg' }))

      // Release page resources before moving on.
      page.cleanup()
      if (onProgress) onProgress(pageNum, total)
    }
  } finally {
    loadingTask.destroy()
  }

  return files
}
