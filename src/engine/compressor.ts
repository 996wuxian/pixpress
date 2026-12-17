import UPNG from 'upng-js'
import type { CompressionPreset, CompressionSettings } from '../types'

export interface CompressionResult {
  blob: Blob
  width: number
  height: number
  outputType: string
  keptOriginal: boolean
  hitTarget?: boolean
  durationMs: number
}

interface PresetParams {
  jpegQuality: number
  webpQuality: number
  pngColors: number
}

const PRESET_MAP: Record<CompressionPreset, PresetParams> = {
  light: { jpegQuality: 0.88, webpQuality: 0.88, pngColors: 256 },
  normal: { jpegQuality: 0.75, webpQuality: 0.78, pngColors: 192 },
  strong: { jpegQuality: 0.58, webpQuality: 0.62, pngColors: 96 },
  extreme: { jpegQuality: 0.40, webpQuality: 0.44, pngColors: 32 },
}

export const SUPPORTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
])

export function normalizeMime(type: string, filename: string): string {
  const lower = type.toLowerCase()
  if (lower === 'image/jpg' || lower === 'image/jpeg') return 'image/jpeg'
  if (lower === 'image/png') return 'image/png'
  if (lower === 'image/webp') return 'image/webp'

  const ext = filename.split('.').pop()?.toLowerCase()
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg'
  if (ext === 'png') return 'image/png'
  if (ext === 'webp') return 'image/webp'
  return lower || 'application/octet-stream'
}

export async function readImageDimensions(
  file: File
): Promise<{ width: number; height: number }> {
  if ('createImageBitmap' in window) {
    try {
      const bitmap = await createImageBitmap(file)
      const dims = { width: bitmap.width, height: bitmap.height }
      bitmap.close()
      return dims
    } catch {
      // Fallback below
    }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const dims = { width: img.naturalWidth, height: img.naturalHeight }
      URL.revokeObjectURL(url)
      resolve(dims)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to decode image'))
    }
    img.src = url
  })
}

async function loadDrawable(
  file: File
): Promise<{ source: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
  if ('createImageBitmap' in window) {
    try {
      const bitmap = await createImageBitmap(file)
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      }
    } catch {
      // Fallback to HTMLImageElement
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        cleanup: () => URL.revokeObjectURL(url),
      })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Unable to load image'))
    }
    img.src = url
  })
}

function fitDimensions(
  origW: number,
  origH: number,
  maxDimension: number | null,
  scaleFactor = 1
): { width: number; height: number; resized: boolean } {
  let w = Math.max(1, Math.round(origW * scaleFactor))
  let h = Math.max(1, Math.round(origH * scaleFactor))
  let resized = scaleFactor < 0.999

  if (maxDimension && maxDimension > 0 && (w > maxDimension || h > maxDimension)) {
    const ratio = maxDimension / Math.max(w, h)
    w = Math.max(1, Math.round(w * ratio))
    h = Math.max(1, Math.round(h * ratio))
    resized = true
  }

  return { width: w, height: h, resized }
}

function renderToCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
  fillWhiteBackground: boolean
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas 2D context unavailable')

  if (fillWhiteBackground) {
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, width, height)
  }

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, width, height)
  return canvas
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error(`Encoding failed for ${mime}`))
      },
      mime,
      quality
    )
  })
}

function encodePngQuantized(canvas: HTMLCanvasElement, cnum: number): Blob {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas 2D context unavailable')
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const rawBuffer = imgData.data.buffer.slice(
    imgData.data.byteOffset,
    imgData.data.byteOffset + imgData.data.byteLength
  )
  const encoded = UPNG.encode([rawBuffer], canvas.width, canvas.height, cnum)
  return new Blob([encoded], { type: 'image/png' })
}

async function yieldToMain(): Promise<void> {
  await new Promise((r) => setTimeout(r, 0))
}

async function encodeAtDimensions(
  source: CanvasImageSource,
  width: number,
  height: number,
  outputMime: string,
  qualityOrColors: number
): Promise<Blob> {
  const needsWhiteBg = outputMime === 'image/jpeg'
  const canvas = renderToCanvas(source, width, height, needsWhiteBg)
  await yieldToMain()

  if (outputMime === 'image/png') {
    return encodePngQuantized(canvas, qualityOrColors)
  }
  return canvasToBlob(canvas, outputMime, qualityOrColors)
}

async function searchTargetSize(
  source: CanvasImageSource,
  width: number,
  height: number,
  outputMime: string,
  targetBytes: number
): Promise<{ blob: Blob; hit: boolean }> {
  const needsWhiteBg = outputMime === 'image/jpeg'
  const canvas = renderToCanvas(source, width, height, needsWhiteBg)
  await yieldToMain()

  if (outputMime === 'image/png') {
    const colorSteps = [256, 192, 128, 96, 64, 48, 32, 24, 16]
    let smallest: Blob | null = null
    for (const cnum of colorSteps) {
      const blob = encodePngQuantized(canvas, cnum)
      await yieldToMain()
      if (!smallest || blob.size < smallest.size) {
        smallest = blob
      }
      if (blob.size <= targetBytes) {
        return { blob, hit: true }
      }
    }
    return { blob: smallest!, hit: false }
  }

  // Binary search quality for JPEG / WebP
  let low = 0.08
  let high = 0.96
  let bestFitting: Blob | null = null
  let smallestOverall: Blob | null = null

  // Fast check at high quality first
  const highBlob = await canvasToBlob(canvas, outputMime, high)
  smallestOverall = highBlob
  if (highBlob.size <= targetBytes) {
    return { blob: highBlob, hit: true }
  }

  for (let i = 0; i < 8; i++) {
    const mid = (low + high) / 2
    const blob = await canvasToBlob(canvas, outputMime, mid)
    await yieldToMain()

    if (!smallestOverall || blob.size < smallestOverall.size) {
      smallestOverall = blob
    }
    if (blob.size <= targetBytes) {
      bestFitting = blob
      low = mid
    } else {
      high = mid
    }
  }

  if (bestFitting) {
    return { blob: bestFitting, hit: true }
  }
  return { blob: smallestOverall!, hit: false }
}

export async function compressImageFile(
  file: File,
  settings: CompressionSettings
): Promise<CompressionResult> {
  const start = performance.now()
  const originalMime = normalizeMime(file.type, file.name)
  const outputMime =
    settings.outputFormat === 'original' ? originalMime : settings.outputFormat
  const formatChanged = outputMime !== originalMime

  const drawable = await loadDrawable(file)

  try {
    const baseDims = fitDimensions(drawable.width, drawable.height, settings.maxDimension, 1)

    // Mode 1: Target Size (指定体积压缩)
    if (settings.mode === 'target') {
      const unitMultiplier = settings.targetUnit === 'MB' ? 1024 * 1024 : 1024
      const targetBytes = Math.max(5 * 1024, Math.round(settings.targetSize * unitMultiplier))

      // If original already satisfies target and no format/dimension change requested
      if (!formatChanged && !baseDims.resized && file.size <= targetBytes) {
        return {
          blob: file,
          width: drawable.width,
          height: drawable.height,
          outputType: originalMime,
          keptOriginal: true,
          hitTarget: true,
          durationMs: Math.round(performance.now() - start),
        }
      }

      const scaleSteps = settings.autoScaleForTarget
        ? [1, 0.85, 0.72, 0.6, 0.48, 0.38, 0.28]
        : [1]

      let bestResult: { blob: Blob; width: number; height: number; hit: boolean } | null = null

      for (const scale of scaleSteps) {
        const dims = fitDimensions(
          drawable.width,
          drawable.height,
          settings.maxDimension,
          scale
        )
        const res = await searchTargetSize(
          drawable.source,
          dims.width,
          dims.height,
          outputMime,
          targetBytes
        )
        bestResult = { blob: res.blob, width: dims.width, height: dims.height, hit: res.hit }
        if (res.hit) break
      }

      const finalRes = bestResult!
      return {
        blob: finalRes.blob,
        width: finalRes.width,
        height: finalRes.height,
        outputType: outputMime,
        keptOriginal: false,
        hitTarget: finalRes.hit,
        durationMs: Math.round(performance.now() - start),
      }
    }

    // Mode 2: Standard Preset / Custom Quality
    const presetParams = PRESET_MAP[settings.preset]
    let qualityOrColors: number

    if (outputMime === 'image/png') {
      if (settings.customQuality !== null) {
        qualityOrColors =
          settings.customQuality >= 96
            ? 0
            : Math.max(16, Math.round((settings.customQuality / 100) * 256))
      } else {
        qualityOrColors = presetParams.pngColors
      }
    } else if (outputMime === 'image/webp') {
      qualityOrColors =
        settings.customQuality !== null
          ? settings.customQuality / 100
          : presetParams.webpQuality
    } else {
      qualityOrColors =
        settings.customQuality !== null
          ? settings.customQuality / 100
          : presetParams.jpegQuality
    }

    const compressedBlob = await encodeAtDimensions(
      drawable.source,
      baseDims.width,
      baseDims.height,
      outputMime,
      qualityOrColors
    )

    // Safeguard: never bloat an already-optimized image when keeping format & dimensions
    if (!formatChanged && !baseDims.resized && compressedBlob.size >= file.size) {
      return {
        blob: file,
        width: drawable.width,
        height: drawable.height,
        outputType: originalMime,
        keptOriginal: true,
        durationMs: Math.round(performance.now() - start),
      }
    }

    return {
      blob: compressedBlob,
      width: baseDims.width,
      height: baseDims.height,
      outputType: outputMime,
      keptOriginal: false,
      durationMs: Math.round(performance.now() - start),
    }
  } finally {
    drawable.cleanup()
  }
}
