import { useCallback, useEffect, useRef, useState } from 'react'
import { CompareModal } from './components/CompareModal'
import { ControlBar } from './components/ControlBar'
import { Dropzone } from './components/Dropzone'
import { FeatureGrid } from './components/FeatureGrid'
import { Header } from './components/Header'
import { ImageList } from './components/ImageList'
import { WuxianIcon } from './components/WuxianIcon'
import {
  compressImageFile,
  normalizeMime,
  readImageDimensions,
  SUPPORTED_MIME_TYPES,
} from './engine/compressor'
import { generateSampleImages } from './engine/samples'
import { getCopy } from './i18n'
import type {
  CompressionMode,
  CompressionSettings,
  ImageItem,
  Locale,
  ThemeMode,
} from './types'

const MAX_FILES = 50
const MAX_FILE_BYTES = 30 * 1024 * 1024

const INITIAL_SETTINGS: CompressionSettings = {
  mode: 'standard',
  preset: 'normal',
  outputFormat: 'original',
  maxDimension: null,
  customQuality: null,
  targetSize: 200,
  targetUnit: 'KB',
  autoScaleForTarget: true,
  keepOriginalFilename: true,
}

export function App() {
  const [locale, setLocale] = useState<Locale>('zh')
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('pixpress-theme')
      if (saved === 'dark' || saved === 'light') return saved
    }
    return 'light'
  })

  const [settings, setSettings] = useState<CompressionSettings>(INITIAL_SETTINGS)
  const [items, setItems] = useState<ImageItem[]>([])
  const [compareId, setCompareId] = useState<string | null>(null)
  const [loadingSamples, setLoadingSamples] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const settingsRef = useRef(settings)
  settingsRef.current = settings

  const itemsRef = useRef(items)
  itemsRef.current = items

  const runEpochRef = useRef(0)
  const toastTimerRef = useRef<number | null>(null)

  const t = getCopy(locale)

  const showToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') root.classList.add('dark')
    else root.classList.remove('dark')
    localStorage.setItem('pixpress-theme', theme)
  }, [theme])

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => {
        URL.revokeObjectURL(item.originalUrl)
        if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl)
      })
    }
  }, [])

  const runCompressionBatch = useCallback(
    async (targets: ImageItem[], activeSettings: CompressionSettings, epoch: number) => {
      const concurrency = 2
      let cursor = 0

      const worker = async () => {
        while (cursor < targets.length) {
          if (runEpochRef.current !== epoch) return
          const target = targets[cursor++]

          setItems((prev) =>
            prev.map((it) =>
              it.id === target.id ? { ...it, status: 'compressing', error: undefined } : it
            )
          )

          try {
            const result = await compressImageFile(target.file, activeSettings)
            if (runEpochRef.current !== epoch) return

            const compressedUrl = URL.createObjectURL(result.blob)
            setItems((prev) =>
              prev.map((it) => {
                if (it.id !== target.id) return it
                if (it.compressedUrl) URL.revokeObjectURL(it.compressedUrl)
                return {
                  ...it,
                  status: 'done',
                  compressedBlob: result.blob,
                  compressedUrl,
                  compressedSize: result.blob.size,
                  compressedWidth: result.width,
                  compressedHeight: result.height,
                  outputType: result.outputType,
                  keptOriginal: result.keptOriginal,
                  hitTarget: result.hitTarget,
                  durationMs: result.durationMs,
                }
              })
            )
          } catch (err) {
            if (runEpochRef.current !== epoch) return
            const msg = err instanceof Error ? err.message : 'Compression failed'
            setItems((prev) =>
              prev.map((it) =>
                it.id === target.id ? { ...it, status: 'error', error: msg } : it
              )
            )
          }
        }
      }

      await Promise.all(
        Array.from({ length: Math.min(concurrency, targets.length) }, () => worker())
      )
    },
    []
  )

  const handleFilesAdded = useCallback(
    async (incomingFiles: File[]) => {
      const copy = getCopy(locale)
      const remainingSlots = MAX_FILES - itemsRef.current.length
      if (remainingSlots <= 0) {
        showToast(copy.toastLimit)
        return
      }

      const validFiles: File[] = []
      let hitLimit = false

      for (const file of incomingFiles) {
        if (validFiles.length >= remainingSlots) {
          hitLimit = true
          break
        }
        const mime = normalizeMime(file.type, file.name)
        if (!SUPPORTED_MIME_TYPES.has(mime)) {
          showToast(copy.toastUnsupported(file.name))
          continue
        }
        if (file.size > MAX_FILE_BYTES) {
          showToast(copy.toastTooLarge(file.name))
          continue
        }
        validFiles.push(file)
      }

      if (hitLimit) {
        showToast(copy.toastLimit)
      }
      if (validFiles.length === 0) return

      const newItems: ImageItem[] = await Promise.all(
        validFiles.map(async (file) => {
          let dims = { width: 0, height: 0 }
          try {
            dims = await readImageDimensions(file)
          } catch {
            // Handled if unreadable
          }
          return {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            file,
            name: file.name || `image-${Date.now()}.png`,
            originalType: normalizeMime(file.type, file.name),
            originalSize: file.size,
            originalWidth: dims.width,
            originalHeight: dims.height,
            originalUrl: URL.createObjectURL(file),
            status: 'queued',
          }
        })
      )

      setItems((prev) => [...newItems, ...prev])
      const currentEpoch = runEpochRef.current
      void runCompressionBatch(newItems, settingsRef.current, currentEpoch)
    },
    [locale, runCompressionBatch, showToast]
  )

  const handleRecompressAll = useCallback(
    (overrideSettings?: CompressionSettings) => {
      const currentItems = itemsRef.current
      if (currentItems.length === 0) return
      const activeSettings = overrideSettings ?? settingsRef.current
      runEpochRef.current += 1
      const nextEpoch = runEpochRef.current

      setItems((prev) =>
        prev.map((it) => ({
          ...it,
          status: 'queued',
          error: undefined,
        }))
      )

      void runCompressionBatch(currentItems, activeSettings, nextEpoch)
    },
    [runCompressionBatch]
  )

  const handleSettingsChange = useCallback(
    (patch: Partial<CompressionSettings>, autoRecompress = false) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch }
        settingsRef.current = next
        if (autoRecompress && itemsRef.current.length > 0) {
          setTimeout(() => handleRecompressAll(next), 0)
        }
        return next
      })
    },
    [handleRecompressAll]
  )

  const handleModeChange = useCallback(
    (mode: CompressionMode) => {
      handleSettingsChange({ mode }, true)
    },
    [handleSettingsChange]
  )

  const handleRemove = useCallback((id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id)
      if (target) {
        URL.revokeObjectURL(target.originalUrl)
        if (target.compressedUrl) URL.revokeObjectURL(target.compressedUrl)
      }
      return prev.filter((i) => i.id !== id)
    })
    setCompareId((cid) => (cid === id ? null : cid))
  }, [])

  const handleClearAll = useCallback(() => {
    runEpochRef.current += 1
    itemsRef.current.forEach((it) => {
      URL.revokeObjectURL(it.originalUrl)
      if (it.compressedUrl) URL.revokeObjectURL(it.compressedUrl)
    })
    setItems([])
    setCompareId(null)
  }, [])

  const handleLoadSamples = useCallback(async () => {
    if (loadingSamples) return
    setLoadingSamples(true)
    try {
      const samples = await generateSampleImages()
      await handleFilesAdded(samples)
      showToast(getCopy(locale).toastSamplesAdded)
    } finally {
      setLoadingSamples(false)
    }
  }, [handleFilesAdded, loadingSamples, locale, showToast])

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const activeEl = document.activeElement
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
        return
      }
      const clipboardItems = Array.from(e.clipboardData?.items || [])
      const files: File[] = []
      for (const ci of clipboardItems) {
        if (ci.kind === 'file' && ci.type.startsWith('image/')) {
          const file = ci.getAsFile()
          if (file) {
            const ext = file.type.split('/')[1] || 'png'
            const named =
              file.name && file.name !== 'image.png'
                ? file
                : new File([file], `clipboard-${Date.now()}.${ext}`, { type: file.type })
            files.push(named)
          }
        }
      }
      if (files.length > 0) {
        e.preventDefault()
        showToast(getCopy(locale).toastPasted(files.length))
        void handleFilesAdded(files)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [handleFilesAdded, locale, showToast])

  const isCompressing = items.some((i) => i.status === 'queued' || i.status === 'compressing')
  const compareItem = compareId ? items.find((i) => i.id === compareId) ?? null : null

  return (
    <div id="top" className="studio-shell relative flex min-h-screen flex-col text-[var(--studio-ink)]">
      {/* 固定暖纸工作台多层背景（与 X:\x 同步） */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="studio-bg-light absolute inset-0 transition-opacity duration-300" />
        <div className="studio-bg-dark absolute inset-0 transition-opacity duration-300" />
        <div className="studio-bg-dots absolute inset-0" />
        <div className="studio-bg-glow-top absolute inset-0" />
      </div>

      <Header
        mode={settings.mode}
        onModeChange={handleModeChange}
        locale={locale}
        onLocaleChange={setLocale}
        theme={theme}
        onThemeToggle={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-24 pb-16 sm:px-6 sm:pt-28 lg:px-8">
        {/* 暖纸手绘首屏：左文右图（有文件后自动收紧保持工作台聚焦） */}
        {items.length === 0 ? (
          <section className="grid grid-cols-1 items-center gap-8 pb-2 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--studio-border)] bg-[var(--studio-paper)] px-3.5 py-1.5 text-[11.5px] text-[var(--studio-ink-soft)] shadow-2xs backdrop-blur-md">
                <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--studio-sage)]" />
                <span className="font-medium text-[var(--studio-ink)]">
                  {locale === 'zh' ? '纯本地压缩' : 'Local Studio'}
                </span>
                <span className="opacity-35">·</span>
                <span className="truncate">JPG / PNG / WebP</span>
                <span className="opacity-35">·</span>
                <span className="font-mono-meta shrink-0 rounded-full bg-[var(--studio-accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--studio-accent)]">
                  0 UPLOAD
                </span>
              </div>

              <h1 className="font-hand mt-5 text-[36px] leading-[1.24] tracking-[0.02em] sm:text-[46px]">
                <span className="hero-tagline-art">{t.heroTitlePrefix}</span>
                <span className="relative mx-1.5 inline-block px-2">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-2.5 bottom-1.5 -rotate-[1deg] rounded-[10px] bg-[var(--studio-amber)]/30 dark:bg-[var(--studio-amber)]/22"
                  />
                  <span className="hero-tagline-highlight relative z-10">
                    {t.heroTitleAccent}
                  </span>
                  <svg
                    viewBox="0 0 220 14"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-1 left-0 z-10 h-[10px] w-full text-[var(--studio-accent)]/80"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M4 9.5C52 3.2 145 2.8 216 8.8"
                      stroke="currentColor"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <span className="hero-tagline-art">。</span>
              </h1>

              {/* 手账便签式说明框 */}
              <div className="relative mt-5 max-w-xl rounded-[18px] border border-dashed border-[var(--studio-border-strong)] bg-[var(--studio-paper)] px-4 py-3.5 shadow-[0_6px_20px_-14px_rgba(68,48,28,0.18)] backdrop-blur-sm sm:px-5">
                {locale === 'zh' ? (
                  <p className="text-[13.5px] leading-relaxed text-[var(--studio-ink-soft)] sm:text-[14.5px]">
                    图片只在您的浏览器本地完成压缩与格式转换，永不上传服务器。单次最多支持{' '}
                    <span className="font-mono-meta whitespace-nowrap font-semibold text-[var(--studio-ink)]">
                      50 张
                    </span>
                    、单张最大{' '}
                    <span className="font-mono-meta whitespace-nowrap font-semibold text-[var(--studio-ink)]">
                      30 MB
                    </span>
                    ，内置 UPNG 调色板量化与分屏画质对比。
                  </p>
                ) : (
                  <p className="text-[13.5px] leading-relaxed text-[var(--studio-ink-soft)] sm:text-[14.5px]">
                    {t.heroSubtitle}
                  </p>
                )}
              </div>

              {/* 轻量化指定体积快捷入口 */}
              {settings.mode === 'standard' && (
                <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => handleModeChange('target')}
                    className="group inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--studio-border-strong)] bg-[var(--studio-paper-strong)] px-3.5 py-1.5 font-medium text-[var(--studio-ink)] transition hover:border-[var(--studio-accent)] hover:text-[var(--studio-accent)]"
                  >
                    <WuxianIcon name="gauge" size={14} className="text-[var(--studio-accent)]" />
                    <span>{t.targetBannerTitle}</span>
                    <WuxianIcon
                      name="arrow-right"
                      size={13}
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </button>
                </div>
              )}
            </div>

            {/* 右侧：和纸胶带贴纸暗房插画卡 */}
            <div className="hidden lg:col-span-5 lg:block">
              <div className="relative mx-auto max-w-[390px]">
                {/* 顶部和纸胶带 */}
                <span
                  aria-hidden="true"
                  className="washi-tape pointer-events-none absolute -top-3 left-1/2 z-20 h-6 w-24 -translate-x-1/2 -rotate-[2.5deg] rounded-[3px]"
                />
                <div className="paper-card rotate-[1.2deg] rounded-[22px] p-3 transition-transform duration-300 hover:rotate-0">
                  <div className="overflow-hidden rounded-[15px] border border-[var(--studio-border)] bg-[#f5efe4]">
                    <img
                      src={`${import.meta.env.BASE_URL}art/hero-studio.jpg`}
                      alt="本地暗房图片压缩工作台插画"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between px-1">
                    <span className="font-mono-meta text-[10.5px] tracking-[0.14em] text-[var(--studio-ink-muted)] uppercase">
                      NO.01 · LOCAL DARKROOM
                    </span>
                    <span className="font-hand text-[15px] text-[var(--studio-accent)]">
                      {locale === 'zh' ? '轻巧不失真 ✦' : 'Crisp & Compact'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
            <div>
              <p className="font-mono-meta text-[11px] font-semibold tracking-[0.22em] text-[var(--studio-accent)] uppercase">
                01 / BATCH WORKBENCH
              </p>
              <h1 className="font-hand hero-tagline-art mt-1 text-[30px] leading-tight sm:text-[34px]">
                {settings.mode === 'standard' ? t.navStandard : t.navTarget}
              </h1>
            </div>
          </div>
        )}

        {/* 上传区 */}
        <Dropzone
          locale={locale}
          compact={items.length > 0}
          onFilesAdded={(files) => void handleFilesAdded(files)}
          onLoadSamples={() => void handleLoadSamples()}
          loadingSamples={loadingSamples}
        />

        {/* 参数控制条 */}
        <ControlBar
          locale={locale}
          settings={settings}
          hasItems={items.length > 0}
          isCompressing={isCompressing}
          onSettingsChange={handleSettingsChange}
          onRecompressAll={() => handleRecompressAll()}
          onClearAll={handleClearAll}
        />

        {/* 批量压缩结果列表 */}
        <ImageList
          locale={locale}
          items={items}
          keepOriginalFilename={settings.keepOriginalFilename}
          onCompare={(item) => setCompareId(item.id)}
          onRemove={handleRemove}
        />

        {/* 底部特性卡片 */}
        <div className="pt-4">
          <FeatureGrid locale={locale} />
        </div>
      </main>

      {/* 页脚 */}
      <footer className="border-t border-[var(--studio-border)] bg-[var(--studio-paper)]/70 py-6 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-[var(--studio-ink-muted)] sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <WuxianIcon name="shield-check" size={15} className="text-[var(--studio-sage)]" />
            <span>{t.footerText}</span>
          </div>
          <span className="font-mono-meta text-[11px]">
            JPG · PNG (UPNG) · WebP · Icons by wuxian-icons
          </span>
        </div>
      </footer>

      {/* 分屏对比弹窗 */}
      <CompareModal
        locale={locale}
        item={compareItem}
        keepOriginalFilename={settings.keepOriginalFilename}
        onClose={() => setCompareId(null)}
      />

      {/* 顶部居中轻提示（不遮挡列表行按钮） */}
      {toast && (
        <div className="fixed top-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--studio-border-strong)] bg-[var(--studio-ink)] px-4 py-2 text-xs font-medium text-[#fffdf9] shadow-xl dark:bg-[#fffdf8] dark:text-[#241f1b]">
          <WuxianIcon name="photo-check" size={14} className="text-[var(--studio-amber)]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}

export default App
