import { useRef, useState } from 'react'
import { getCopy } from '../i18n'
import type { Locale } from '../types'
import { WuxianIcon } from './WuxianIcon'

interface DropzoneProps {
  locale: Locale
  compact: boolean
  onFilesAdded: (files: File[]) => void
  onLoadSamples: () => void
  loadingSamples: boolean
}

export function Dropzone({
  locale,
  compact,
  onFilesAdded,
  onLoadSamples,
  loadingSamples,
}: DropzoneProps) {
  const t = getCopy(locale)
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const dragDepthRef = useRef(0)

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current += 1
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current -= 1
    if (dragDepthRef.current <= 0) {
      dragDepthRef.current = 0
      setIsDragging(false)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepthRef.current = 0
    setIsDragging(false)
    const files = Array.from(e.dataTransfer.files || [])
    if (files.length > 0) {
      onFilesAdded(files)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length > 0) {
      onFilesAdded(files)
    }
    e.target.value = ''
  }

  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.userAgent)

  if (compact) {
    return (
      <div
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`paper-card group relative flex cursor-pointer flex-wrap items-center justify-between gap-4 rounded-[22px] border-2 border-dashed px-5 py-3.5 transition-all duration-200 ${
          isDragging
            ? '!border-[var(--studio-accent)] !bg-[var(--studio-accent-soft)]'
            : '!border-[var(--studio-border-strong)] hover:!border-[var(--studio-accent)]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[var(--studio-border)] bg-[#fbf8f1] shadow-2xs">
            <img
              src={`${import.meta.env.BASE_URL}art/dropzone-folder.jpg`}
              alt=""
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--studio-ink)]">
              {isDragging ? t.dropActiveTitle : t.dropTitle}
            </p>
            <p className="mt-0.5 text-xs text-[var(--studio-ink-muted)]">
              {t.dropSubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <kbd className="font-mono-meta hidden rounded-lg border border-[var(--studio-border)] bg-[var(--studio-paper-inset)] px-2.5 py-1 text-[11px] font-medium text-[var(--studio-ink-soft)] sm:inline-block">
            {isMac ? '⌘ V' : 'Ctrl V'}
          </kbd>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              inputRef.current?.click()
            }}
            className="btn-tactile-primary inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <WuxianIcon name="photo-plus" size={15} />
            <span>{t.addMore}</span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={`paper-card group relative cursor-pointer overflow-hidden rounded-[26px] p-3 transition-all duration-300 sm:p-4 ${
        isDragging ? 'scale-[1.008] !border-[var(--studio-accent)]' : ''
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        onChange={handleFileChange}
        className="hidden"
      />

      <div
        className={`flex flex-col items-center justify-center rounded-[20px] border-[1.5px] border-dashed px-6 py-9 text-center transition-colors sm:py-11 ${
          isDragging
            ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)]'
            : 'border-[var(--studio-border-strong)] bg-[var(--studio-paper-inset)] group-hover:border-[var(--studio-accent)]/70'
        }`}
      >
        {/* 手绘档案袋插画 */}
        <div className="relative mb-4">
          <div className="h-24 w-24 overflow-hidden rounded-2xl border border-[var(--studio-border)] bg-[#fbf8f1] p-1 shadow-[0_10px_24px_-12px_rgba(68,48,28,0.28)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-1.5deg] sm:h-28 sm:w-28">
            <img
              src={`${import.meta.env.BASE_URL}art/dropzone-folder.jpg`}
              alt="上传图片档案袋插画"
              className="h-full w-full rounded-xl object-cover"
            />
          </div>
        </div>

        <h2
          className={`${
            locale === 'zh' ? 'font-hand text-[24px] sm:text-[27px]' : 'text-lg font-semibold sm:text-xl'
          } leading-snug text-[var(--studio-ink)]`}
        >
          {isDragging ? t.dropActiveTitle : t.dropTitle}
        </h2>
        <p className="mt-1.5 text-xs text-[var(--studio-ink-muted)] sm:text-[13px]">
          {t.dropSubtitle}
        </p>

        {/* 纸感按压主按钮组 */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              inputRef.current?.click()
            }}
            className="btn-tactile-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium"
          >
            <WuxianIcon name="photo-plus" size={16} />
            <span className={locale === 'zh' ? 'font-hand text-[17px] leading-none tracking-wide' : ''}>
              {t.selectBtn}
            </span>
          </button>

          <button
            type="button"
            disabled={loadingSamples}
            onClick={(e) => {
              e.stopPropagation()
              onLoadSamples()
            }}
            className="btn-tactile-paper inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium disabled:opacity-60"
          >
            <WuxianIcon name="photo" size={15} className="text-[var(--studio-accent)]" />
            <span className={locale === 'zh' ? 'font-hand text-[17px] leading-none tracking-wide' : ''}>
              {t.trySampleBtn}
            </span>
          </button>
        </div>

        {/* 剪贴板快捷键提示 */}
        <div className="mt-5 flex items-center gap-2 text-xs text-[var(--studio-ink-muted)]">
          <span>{t.pasteHintPrefix}</span>
          <kbd className="font-mono-meta rounded-md border border-[var(--studio-border-strong)] bg-[var(--studio-paper-strong)] px-2 py-0.5 text-[11px] font-medium text-[var(--studio-ink)] shadow-2xs">
            {isMac ? '⌘ + V' : 'Ctrl + V'}
          </kbd>
          <span>{t.pasteHintSuffix}</span>
        </div>
      </div>
    </div>
  )
}
