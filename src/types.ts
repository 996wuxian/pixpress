export type Locale = 'zh' | 'en'

export type ThemeMode = 'light' | 'dark'

export type CompressionMode = 'standard' | 'target'

export type CompressionPreset = 'light' | 'normal' | 'strong' | 'extreme'

export type OutputFormat = 'original' | 'image/jpeg' | 'image/png' | 'image/webp'

export type SizeUnit = 'KB' | 'MB'

export interface CompressionSettings {
  mode: CompressionMode
  preset: CompressionPreset
  outputFormat: OutputFormat
  maxDimension: number | null // null means keep original dimensions
  customQuality: number | null // 10 - 100 when overriding preset
  targetSize: number // numeric value in targetUnit
  targetUnit: SizeUnit
  autoScaleForTarget: boolean
  keepOriginalFilename: boolean
}

export type ImageStatus = 'queued' | 'compressing' | 'done' | 'error'

export interface ImageItem {
  id: string
  file: File
  name: string
  originalType: string
  originalSize: number
  originalWidth: number
  originalHeight: number
  originalUrl: string

  status: ImageStatus
  error?: string

  compressedBlob?: Blob
  compressedUrl?: string
  compressedSize?: number
  compressedWidth?: number
  compressedHeight?: number
  outputType?: string
  keptOriginal?: boolean
  hitTarget?: boolean
  durationMs?: number
}
