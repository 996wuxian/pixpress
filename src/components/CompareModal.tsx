import { useCallback, useEffect, useRef, useState } from 'react'
import { getCopy } from '../i18n'
import type { ImageItem, Locale } from '../types'
import {
  buildOutputFilename,
  formatBytes,
  getFormatLabel,
  getSavingsPercent,
  triggerBlobDownload,
} from '../utils/format'
import { WuxianIcon } from './WuxianIcon'

interface CompareModalProps {
  locale: Locale
  item: ImageItem | null
  keepOriginalFilename: boolean
  onClose: () => void
}

type ZoomMode = 'fit' | '100' | '200'

export function CompareModal({
  locale,
  item,
  keepOriginalFilename,
  onClose,
}: CompareModalProps) {
  const t = getCopy(locale)
  const [splitPos, setSplitPos] = useState(50)
  const [zoom, setZoom] = useState<ZoomMode>('fit')
  const [dragging, setDragging] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setSplitPos(50)
    setZoom('fit')
  }, [item?.id])

  const updateFromClientX = useCallback((clientX: number) => {
    const el = stageRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pct = ((clientX - rect.left) / rect.width) * 100
    setSplitPos(Math.max(2, Math.min(98, pct)))
  }, [])

  useEffect(() => {
    if (!item) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') setSplitPos((p) => Math.max(2, p - 2))
      if (e.key === 'ArrowRight') setSplitPos((p) => Math.min(98, p + 2))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [item, onClose])

  useEffect(() => {
    if (!dragging) return
    const onMove = (e: MouseEvent | TouchEvent) => {
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
      updateFromClientX(clientX)
    }
    const onUp = () => setDragging(false)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('touchmove', onMove, { passive: true })
    window.addEventListener('mouseup', onUp)
    window.addEventListener('touchend', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('mouseup', onUp)
      window.removeEventListener('touchend', onUp)
    }
  }, [dragging, updateFromClientX])

  if (!item || !item.compressedUrl || !item.compressedBlob) return null

  const compressedSize = item.compressedSize ?? item.originalSize
  const savedPct = getSavingsPercent(item.originalSize, compressedSize)
  const outputMime = item.outputType || item.originalType

  const handleDownload = () => {
    const filename = buildOutputFilename(item.name, outputMime, keepOriginalFilename)
    triggerBlobDownload(item.compressedBlob!, filename)
  }

  const imageStyle: React.CSSProperties =
    zoom === 'fit'
      ? { maxHeight: '68vh', maxWidth: '100%', width: 'auto', height: 'auto' }
      : zoom === '100'
        ? { width: `${item.originalWidth}px`, height: `${item.originalHeight}px`, maxWidth: 'none' }
        : {
            width: `${item.originalWidth * 2}px`,
            height: `${item.originalHeight * 2}px`,
            maxWidth: 'none',
          }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.compareTitle}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/78 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[26px] border border-white/12 bg-[#16181f] text-[#f4f5f7] shadow-2xl"
      >
        {/* 顶部栏 */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-white">{item.name}</h3>
            <div className="font-mono-meta mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#9ea6b5]">
              <span>
                {item.originalWidth} × {item.originalHeight}
              </span>
              <span>·</span>
              <span>
                {formatBytes(item.originalSize)} →{' '}
                <strong className="text-[#7dd3a8]">{formatBytes(compressedSize)}</strong>
              </span>
              {savedPct > 0 && (
                <span className="rounded-full bg-[#7dd3a8]/15 px-2 py-0.5 font-bold text-[#7dd3a8]">
                  -{savedPct}%
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-full border border-white/12 bg-[#0e1015] p-0.5 text-xs">
              <WuxianIcon name="zoom-in" size={14} className="mx-2 text-[#8d95a5]" />
              {(
                [
                  { id: 'fit', label: t.compareFit },
                  { id: '100', label: t.compareActual },
                  { id: '200', label: t.compareZoom },
                ] as Array<{ id: ZoomMode; label: string }>
              ).map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setZoom(z.id)}
                  className={`cursor-pointer rounded-full px-2.5 py-1 font-medium transition ${
                    zoom === z.id
                      ? 'bg-[#c85a32] text-[#fffdf9]'
                      : 'text-[#9ea6b5] hover:text-white'
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleDownload}
              className="btn-tactile-primary inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
            >
              <WuxianIcon name="download" size={14} />
              <span>{t.downloadBtn}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/12 bg-white/5 text-[#b8bec9] transition hover:bg-white/15 hover:text-white"
            >
              <WuxianIcon name="x" size={15} />
            </button>
          </div>
        </div>

        {/* 暗房分屏画布 */}
        <div className="relative flex flex-1 items-center justify-center overflow-auto bg-[#0c0e13] p-5 select-none">
          <div
            ref={stageRef}
            onMouseDown={(e) => {
              setDragging(true)
              updateFromClientX(e.clientX)
            }}
            onTouchStart={(e) => {
              setDragging(true)
              updateFromClientX(e.touches[0].clientX)
            }}
            className="bg-checkerboard relative inline-block cursor-ew-resize overflow-hidden rounded-2xl border border-white/12 shadow-2xl"
          >
            <img
              src={item.compressedUrl}
              alt="Compressed"
              draggable={false}
              style={imageStyle}
              className="block select-none"
            />

            <div
              className="pointer-events-none absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
            >
              <img
                src={item.originalUrl}
                alt="Original"
                draggable={false}
                style={imageStyle}
                className="block h-full w-full object-fill select-none"
              />
            </div>

            <span className="font-mono-meta pointer-events-none absolute top-3 left-3 rounded-full bg-[#181614]/82 px-3 py-1 text-xs font-semibold text-[#fffdf8] backdrop-blur-md">
              {t.compareOriginal} · {getFormatLabel(item.originalType)} ·{' '}
              {formatBytes(item.originalSize)}
            </span>
            <span className="font-mono-meta pointer-events-none absolute top-3 right-3 rounded-full bg-[#c85a32]/90 px-3 py-1 text-xs font-semibold text-[#fffdf8] backdrop-blur-md">
              {t.compareCompressed} · {getFormatLabel(outputMime)} · {formatBytes(compressedSize)}
            </span>

            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#fffdf8] shadow-[0_0_12px_rgba(0,0,0,0.65)]"
              style={{ left: `${splitPos}%` }}
            >
              <div className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#fffdf8] bg-[#c85a32] text-[#fffdf8] shadow-lg">
                <WuxianIcon name="grip-vertical" size={15} />
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 bg-[#16181f] px-5 py-2.5 text-center text-xs text-[#8d95a5]">
          {t.compareHint}
        </div>
      </div>
    </div>
  )
}
