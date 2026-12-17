import { useState } from 'react'
import { getCopy } from '../i18n'
import type { ImageItem, Locale } from '../types'
import {
  buildOutputFilename,
  downloadItemsAsZip,
  formatBytes,
  getFormatLabel,
  getSavingsPercent,
  triggerBlobDownload,
} from '../utils/format'
import { WuxianIcon } from './WuxianIcon'

interface ImageListProps {
  locale: Locale
  items: ImageItem[]
  keepOriginalFilename: boolean
  onCompare: (item: ImageItem) => void
  onRemove: (id: string) => void
}

export function ImageList({
  locale,
  items,
  keepOriginalFilename,
  onCompare,
  onRemove,
}: ImageListProps) {
  const t = getCopy(locale)
  const [zipping, setZipping] = useState(false)

  if (items.length === 0) return null

  const doneItems = items.filter((i) => i.status === 'done')
  const totalOriginal = doneItems.reduce((sum, i) => sum + i.originalSize, 0)
  const totalCompressed = doneItems.reduce((sum, i) => sum + (i.compressedSize ?? i.originalSize), 0)
  const totalSavedBytes = Math.max(0, totalOriginal - totalCompressed)
  const totalSavedPct = getSavingsPercent(totalOriginal, totalCompressed)
  const progressPct = Math.round((doneItems.length / items.length) * 100)

  const handleDownloadZip = async () => {
    if (doneItems.length === 0 || zipping) return
    setZipping(true)
    try {
      await downloadItemsAsZip(items, keepOriginalFilename)
    } finally {
      setZipping(false)
    }
  }

  const handleDownloadSingle = (item: ImageItem) => {
    if (!item.compressedBlob) return
    const mime = item.outputType || item.originalType
    const filename = buildOutputFilename(item.name, mime, keepOriginalFilename)
    triggerBlobDownload(item.compressedBlob, filename)
  }

  return (
    <section className="paper-card overflow-hidden rounded-[24px]">
      {/* 汇总头栏 */}
      <div className="border-b border-[var(--studio-border)] bg-[var(--studio-paper-inset)] px-5 py-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-semibold text-[var(--studio-ink)]">
                {t.summaryCount(doneItems.length, items.length)}
              </span>

              {doneItems.length > 0 && (
                <span className="font-mono-meta inline-flex items-center gap-1 rounded-full border border-[var(--studio-sage)]/30 bg-[var(--studio-sage-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--studio-sage)]">
                  {t.summarySaved} {totalSavedPct}% ({formatBytes(totalSavedBytes)})
                </span>
              )}
            </div>

            {doneItems.length > 0 && (
              <div className="font-mono-meta flex items-center gap-2 text-xs text-[var(--studio-ink-muted)]">
                <span>{formatBytes(totalOriginal)}</span>
                <WuxianIcon name="arrow-right" size={13} className="text-[var(--studio-ink-muted)]" />
                <span className="font-semibold text-[var(--studio-ink)]">
                  {formatBytes(totalCompressed)}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={doneItems.length === 0 || zipping}
            onClick={handleDownloadZip}
            className="btn-tactile-primary inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold sm:text-sm"
          >
            <WuxianIcon
              name={zipping ? 'refresh' : 'file-zip'}
              size={15}
              className={zipping ? 'animate-spin' : ''}
            />
            <span>{zipping ? t.zipping : `${t.downloadZip} (${doneItems.length})`}</span>
          </button>
        </div>

        {progressPct < 100 && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--studio-border)]">
            <div
              className="h-full rounded-full bg-[var(--studio-accent)] transition-all duration-300"
              style={{ width: `${Math.max(8, progressPct)}%` }}
            />
          </div>
        )}
      </div>

      {/* 图片列表 */}
      <ul className="divide-y divide-[var(--studio-border)]">
        {items.map((item) => {
          const isDone = item.status === 'done'
          const isBusy = item.status === 'queued' || item.status === 'compressing'
          const isErr = item.status === 'error'
          const outputMime = item.outputType || item.originalType
          const formatConverted = isDone && outputMime !== item.originalType
          const savedPct =
            isDone && item.compressedSize !== undefined
              ? getSavingsPercent(item.originalSize, item.compressedSize)
              : 0
          const resized =
            isDone &&
            item.compressedWidth &&
            item.compressedHeight &&
            (item.compressedWidth !== item.originalWidth ||
              item.compressedHeight !== item.originalHeight)

          return (
            <li
              key={item.id}
              className="group flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--studio-paper-inset)]/70 sm:flex-row sm:items-center sm:justify-between sm:px-5"
            >
              {/* 左侧缩略图 + 文件信息 */}
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                <button
                  type="button"
                  disabled={!isDone}
                  onClick={() => isDone && onCompare(item)}
                  title={isDone ? t.compareBtn : undefined}
                  className="bg-checkerboard relative h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-[var(--studio-border-strong)] shadow-2xs transition group-hover:border-[var(--studio-accent)] disabled:cursor-default"
                >
                  <img
                    src={item.compressedUrl || item.originalUrl}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                  {isDone && (
                    <span className="absolute inset-0 flex items-center justify-center bg-[#241f1b]/55 text-[#fffdf9] opacity-0 transition-opacity group-hover:opacity-100">
                      <WuxianIcon name="layout-columns" size={16} />
                    </span>
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p
                      title={item.name}
                      className="truncate text-sm font-semibold text-[var(--studio-ink)]"
                    >
                      {item.name}
                    </p>
                    <span className="font-mono-meta shrink-0 rounded-md border border-[var(--studio-border)] bg-[var(--studio-paper-strong)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--studio-ink-soft)]">
                      {getFormatLabel(item.originalType)}
                      {formatConverted && ` → ${getFormatLabel(outputMime)}`}
                    </span>
                  </div>

                  <div className="font-mono-meta mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--studio-ink-muted)]">
                    <span>
                      {item.originalWidth} × {item.originalHeight}
                      {resized && ` → ${item.compressedWidth} × ${item.compressedHeight}`}
                    </span>
                    <span className="opacity-40">·</span>
                    <span>{formatBytes(item.originalSize)}</span>
                    {isDone && item.durationMs !== undefined && (
                      <>
                        <span className="hidden opacity-40 sm:inline">·</span>
                        <span className="hidden sm:inline">{item.durationMs}ms</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* 右侧体积结果 + 操作按钮 */}
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <div className="flex items-center gap-2.5">
                  {isBusy && (
                    <div className="flex items-center gap-2">
                      <div className="relative h-2 w-24 overflow-hidden rounded-full bg-[var(--studio-border)]">
                        <div className="animate-shimmer absolute inset-y-0 w-1/2 rounded-full bg-[var(--studio-accent)]" />
                      </div>
                      <span className="text-xs font-medium text-[var(--studio-accent)]">
                        {item.status === 'queued' ? t.statusQueued : t.statusCompressing}
                      </span>
                    </div>
                  )}

                  {isErr && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                      <WuxianIcon name="alert-circle" size={14} />
                      {item.error || t.statusError}
                    </span>
                  )}

                  {isDone && item.compressedSize !== undefined && (
                    <div className="flex items-center gap-2 text-right">
                      <span className="font-mono-meta text-sm font-semibold text-[var(--studio-ink)]">
                        {formatBytes(item.compressedSize)}
                      </span>

                      {item.keptOriginal ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--studio-border)] bg-[var(--studio-paper-strong)] px-2.5 py-0.5 text-xs font-medium text-[var(--studio-ink-soft)]">
                          <WuxianIcon name="check" size={12} className="text-[var(--studio-sage)]" />
                          {t.statusOptimal}
                        </span>
                      ) : savedPct > 0 ? (
                        <span className="font-mono-meta inline-flex items-center rounded-full border border-[var(--studio-sage)]/30 bg-[var(--studio-sage-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--studio-sage)]">
                          -{savedPct}%
                        </span>
                      ) : (
                        <span className="font-mono-meta inline-flex items-center rounded-full border border-[var(--studio-amber)]/35 bg-[var(--studio-amber)]/15 px-2.5 py-0.5 text-xs font-semibold text-[#9a6310] dark:text-[var(--studio-amber)]">
                          {formatConverted ? getFormatLabel(outputMime) : '0%'}
                        </span>
                      )}

                      {item.hitTarget === false && (
                        <span className="hidden rounded-full border border-[var(--studio-amber)]/35 bg-[var(--studio-amber)]/15 px-2 py-0.5 text-[11px] font-medium text-[#9a6310] md:inline-block dark:text-[var(--studio-amber)]">
                          {t.statusTargetMissed}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {isDone && (
                    <>
                      <button
                        type="button"
                        onClick={() => onCompare(item)}
                        title={t.compareBtn}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--studio-border)] bg-[var(--studio-paper-strong)] px-3 text-xs font-medium text-[var(--studio-ink)] transition hover:border-[var(--studio-accent)] hover:text-[var(--studio-accent)]"
                      >
                        <WuxianIcon name="layout-columns" size={13} />
                        <span className="hidden sm:inline">{t.compareBtn}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadSingle(item)}
                        title={t.downloadBtn}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--studio-accent)]/35 bg-[var(--studio-accent-soft)] text-[var(--studio-accent)] transition hover:bg-[var(--studio-accent)] hover:text-[#fffdf9]"
                      >
                        <WuxianIcon name="download" size={14} />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    title={t.removeBtn}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--studio-ink-muted)] transition hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                  >
                    <WuxianIcon name="x" size={14} />
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      {/* 内存提示底栏 */}
      <div className="flex items-center gap-2 border-t border-[var(--studio-border)] bg-[var(--studio-paper-inset)] px-5 py-2.5 text-xs text-[var(--studio-ink-muted)]">
        <WuxianIcon name="info-circle" size={14} className="shrink-0" />
        <span>{t.memoryNote}</span>
      </div>
    </section>
  )
}
