import JSZip from 'jszip'
import type { ImageItem } from '../types'

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb >= 100 ? Math.round(kb) : kb.toFixed(1)} KB`
  const mb = kb / 1024
  return `${mb.toFixed(2)} MB`
}

export function getExtensionFromMime(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg'
    case 'image/png':
      return 'png'
    case 'image/webp':
      return 'webp'
    default:
      return 'png'
  }
}

export function getFormatLabel(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
      return 'JPG'
    case 'image/png':
      return 'PNG'
    case 'image/webp':
      return 'WebP'
    default:
      return mime.replace('image/', '').toUpperCase()
  }
}

export function buildOutputFilename(
  originalName: string,
  outputMime: string,
  keepOriginalFilename: boolean
): string {
  const targetExt = getExtensionFromMime(outputMime)
  const dotIdx = originalName.lastIndexOf('.')
  const baseName = dotIdx > 0 ? originalName.slice(0, dotIdx) : originalName
  const originalExt = dotIdx > 0 ? originalName.slice(dotIdx + 1).toLowerCase() : ''

  const normalizedOriginalExt = originalExt === 'jpeg' ? 'jpg' : originalExt
  const finalExt = normalizedOriginalExt === targetExt && originalExt ? originalExt : targetExt

  if (keepOriginalFilename) {
    return `${baseName}.${finalExt}`
  }
  return `${baseName}-min.${finalExt}`
}

export function getSavingsPercent(original: number, compressed: number): number {
  if (original <= 0) return 0
  const saved = ((original - compressed) / original) * 100
  return Math.max(0, Math.round(saved))
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function downloadItemsAsZip(
  items: ImageItem[],
  keepOriginalFilename: boolean
): Promise<void> {
  const ready = items.filter((item) => item.status === 'done' && item.compressedBlob)
  if (ready.length === 0) return

  const zip = new JSZip()
  const usedNames = new Map<string, number>()

  for (const item of ready) {
    const mime = item.outputType || item.originalType
    let filename = buildOutputFilename(item.name, mime, keepOriginalFilename)
    const count = usedNames.get(filename) ?? 0
    if (count > 0) {
      const dotIdx = filename.lastIndexOf('.')
      const base = dotIdx > 0 ? filename.slice(0, dotIdx) : filename
      const ext = dotIdx > 0 ? filename.slice(dotIdx) : ''
      filename = `${base} (${count})${ext}`
    }
    usedNames.set(filename, count + 1)
    zip.file(filename, item.compressedBlob!)
  }

  const blob = await zip.generateAsync({ type: 'blob' })
  const dateStamp = new Date().toISOString().slice(0, 10)
  triggerBlobDownload(blob, `pixpress-compressed-${dateStamp}.zip`)
}
