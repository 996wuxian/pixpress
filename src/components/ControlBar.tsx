import { useState } from 'react'
import { getCopy } from '../i18n'
import type {
  CompressionPreset,
  CompressionSettings,
  Locale,
  OutputFormat,
  SizeUnit,
} from '../types'
import { WuxianIcon } from './WuxianIcon'

interface ControlBarProps {
  locale: Locale
  settings: CompressionSettings
  hasItems: boolean
  isCompressing: boolean
  onSettingsChange: (patch: Partial<CompressionSettings>, autoRecompress?: boolean) => void
  onRecompressAll: () => void
  onClearAll: () => void
}

const PRESETS: CompressionPreset[] = ['light', 'normal', 'strong', 'extreme']

const TARGET_PRESETS: Array<{ value: number; unit: SizeUnit; label: string }> = [
  { value: 50, unit: 'KB', label: '50 KB' },
  { value: 100, unit: 'KB', label: '100 KB' },
  { value: 200, unit: 'KB', label: '200 KB' },
  { value: 500, unit: 'KB', label: '500 KB' },
  { value: 1, unit: 'MB', label: '1 MB' },
]

const DIMENSION_OPTIONS: Array<{ value: number | null; labelZh: string; labelEn: string }> = [
  { value: null, labelZh: '原尺寸', labelEn: 'Original' },
  { value: 2560, labelZh: '≤ 2560 px', labelEn: '≤ 2560 px' },
  { value: 1920, labelZh: '≤ 1920 px', labelEn: '≤ 1920 px' },
  { value: 1280, labelZh: '≤ 1280 px', labelEn: '≤ 1280 px' },
  { value: 800, labelZh: '≤ 800 px', labelEn: '≤ 800 px' },
]

const FORMAT_OPTIONS: Array<{ value: OutputFormat; label: string }> = [
  { value: 'original', label: 'ORIGINAL' },
  { value: 'image/jpeg', label: 'JPG' },
  { value: 'image/png', label: 'PNG' },
  { value: 'image/webp', label: 'WebP' },
]

export function ControlBar({
  locale,
  settings,
  hasItems,
  isCompressing,
  onSettingsChange,
  onRecompressAll,
  onClearAll,
}: ControlBarProps) {
  const t = getCopy(locale)
  const [showAdvanced, setShowAdvanced] = useState(false)

  const activeAdvancedCount =
    (settings.outputFormat !== 'original' ? 1 : 0) +
    (settings.maxDimension !== null ? 1 : 0) +
    (settings.mode === 'standard' && settings.customQuality !== null ? 1 : 0)

  return (
    <section className="paper-card rounded-[24px] p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* 左侧：强度档位 或 指定体积 */}
        {settings.mode === 'standard' ? (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono-meta text-[11px] font-semibold tracking-[0.14em] text-[var(--studio-ink-muted)] uppercase">
                {t.presetLabel}
              </span>
              <div className="inline-flex rounded-full border border-[var(--studio-border)] bg-[var(--studio-paper-inset)] p-1">
                {PRESETS.map((preset, idx) => {
                  const active = settings.preset === preset && settings.customQuality === null
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onSettingsChange({ preset, customQuality: null }, true)}
                      className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all sm:text-[13px] ${
                        active
                          ? 'bg-[var(--studio-paper-strong)] text-[var(--studio-accent)] shadow-xs'
                          : 'text-[var(--studio-ink-soft)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      <span>{t.presets[preset].name}</span>
                      <span className="hidden items-center gap-0.5 sm:inline-flex">
                        {[0, 1, 2, 3].map((dot) => (
                          <span
                            key={dot}
                            className={`h-1 w-1 rounded-full ${
                              dot <= idx
                                ? active
                                  ? 'bg-[var(--studio-accent)]'
                                  : 'bg-[var(--studio-ink-muted)]/60'
                                : 'bg-[var(--studio-border-strong)]/40'
                            }`}
                          />
                        ))}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
            <p className="text-xs text-[var(--studio-ink-muted)]">
              {settings.customQuality !== null
                ? locale === 'zh'
                  ? `已启用自定义质量参数：${settings.customQuality}%`
                  : `Custom quality override active: ${settings.customQuality}%`
                : t.presets[settings.preset].desc}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-meta inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-[var(--studio-accent)] uppercase">
                <WuxianIcon name="target" size={14} />
                {t.targetLabel}
              </span>

              <div className="flex items-center overflow-hidden rounded-full border border-[var(--studio-border-strong)] bg-[var(--studio-paper-strong)] focus-within:border-[var(--studio-accent)]">
                <input
                  type="number"
                  min={settings.targetUnit === 'MB' ? 0.1 : 10}
                  max={settings.targetUnit === 'MB' ? 20 : 10240}
                  step={settings.targetUnit === 'MB' ? 0.1 : 10}
                  value={settings.targetSize}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value)
                    if (!Number.isNaN(v) && v > 0) {
                      onSettingsChange({ targetSize: v }, false)
                    }
                  }}
                  className="font-mono-meta w-16 bg-transparent py-1 pr-1.5 pl-3 text-[13px] font-semibold text-[var(--studio-ink)] outline-none"
                />
                <div className="flex border-l border-[var(--studio-border)] bg-[var(--studio-paper-inset)] p-0.5">
                  {(['KB', 'MB'] as SizeUnit[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() =>
                        onSettingsChange(
                          { targetUnit: u, targetSize: u === 'MB' ? 1 : 200 },
                          true
                        )
                      }
                      className={`font-mono-meta cursor-pointer rounded-full px-2 py-0.5 text-[11px] font-semibold transition ${
                        settings.targetUnit === u
                          ? 'bg-[var(--studio-accent)] text-[#fffdf9]'
                          : 'text-[var(--studio-ink-soft)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {TARGET_PRESETS.map((tp) => {
                  const selected =
                    settings.targetSize === tp.value && settings.targetUnit === tp.unit
                  return (
                    <button
                      key={tp.label}
                      type="button"
                      onClick={() =>
                        onSettingsChange({ targetSize: tp.value, targetUnit: tp.unit }, true)
                      }
                      className={`font-mono-meta cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                        selected
                          ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-accent)]'
                          : 'border-[var(--studio-border)] bg-[var(--studio-paper-strong)] text-[var(--studio-ink-soft)] hover:border-[var(--studio-border-strong)] hover:text-[var(--studio-ink)]'
                      }`}
                    >
                      {tp.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <label className="inline-flex w-fit cursor-pointer items-center gap-2 text-xs text-[var(--studio-ink-soft)]">
              <input
                type="checkbox"
                checked={settings.autoScaleForTarget}
                onChange={(e) =>
                  onSettingsChange({ autoScaleForTarget: e.target.checked }, true)
                }
                className="h-3.5 w-3.5 rounded accent-[var(--studio-accent)]"
              />
              <span>{t.targetAutoScale}</span>
            </label>
          </div>
        )}

        {/* 右侧操作栏（单行紧凑防换行） */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--studio-border)] pt-3 lg:shrink-0 lg:flex-nowrap lg:border-t-0 lg:pt-0">
          <button
            type="button"
            onClick={() =>
              onSettingsChange({ keepOriginalFilename: !settings.keepOriginalFilename }, false)
            }
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--studio-border)] bg-[var(--studio-paper-strong)] px-3 py-1.5 text-xs font-medium text-[var(--studio-ink-soft)] transition hover:border-[var(--studio-border-strong)] hover:text-[var(--studio-ink)]"
          >
            <span
              className={`flex h-3.5 w-3.5 items-center justify-center rounded border transition ${
                settings.keepOriginalFilename
                  ? 'border-[var(--studio-accent)] bg-[var(--studio-accent)] text-[#fffdf9]'
                  : 'border-[var(--studio-border-strong)] bg-transparent'
              }`}
            >
              {settings.keepOriginalFilename && <WuxianIcon name="check" size={11} />}
            </span>
            <span>{t.keepFilename}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              showAdvanced || activeAdvancedCount > 0
                ? 'border-[var(--studio-accent)]/45 bg-[var(--studio-accent-soft)] text-[var(--studio-accent)]'
                : 'border-[var(--studio-border)] bg-[var(--studio-paper-strong)] text-[var(--studio-ink-soft)] hover:border-[var(--studio-border-strong)] hover:text-[var(--studio-ink)]'
            }`}
          >
            <WuxianIcon name="adjustments" size={13} />
            <span>{t.advancedToggle}</span>
            {activeAdvancedCount > 0 && (
              <span className="font-mono-meta flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--studio-accent)] px-1 text-[10px] font-bold text-[#fffdf9]">
                {activeAdvancedCount}
              </span>
            )}
            <WuxianIcon
              name="chevron-down"
              size={13}
              className={`transition-transform duration-200 ${showAdvanced ? 'rotate-180' : ''}`}
            />
          </button>

          {hasItems && (
            <>
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--studio-border)] bg-[var(--studio-paper-strong)] px-3 py-1.5 text-xs font-medium text-[var(--studio-ink-soft)] transition hover:border-rose-400/50 hover:text-rose-600 dark:hover:text-rose-400"
              >
                <WuxianIcon name="trash" size={13} />
                <span>{t.clearAll}</span>
              </button>

              <button
                type="button"
                disabled={isCompressing}
                onClick={onRecompressAll}
                className="btn-tactile-paper inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold disabled:opacity-50"
              >
                <WuxianIcon
                  name="refresh"
                  size={13}
                  className={isCompressing ? 'animate-spin' : ''}
                />
                <span>{t.recompressAll}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* 高级设置抽屉 */}
      {showAdvanced && (
        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-dashed border-[var(--studio-border-strong)] pt-4 md:grid-cols-3">
          <div>
            <label className="mb-2 block text-xs font-semibold text-[var(--studio-ink-soft)]">
              {t.outputFormatLabel}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {FORMAT_OPTIONS.map((opt) => {
                const active = settings.outputFormat === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onSettingsChange({ outputFormat: opt.value }, true)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-accent)]'
                        : 'border-[var(--studio-border)] bg-[var(--studio-paper-strong)] text-[var(--studio-ink-soft)] hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    {opt.value === 'original' ? t.formatOriginal : opt.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[var(--studio-ink-soft)]">
              {t.maxWidthLabel}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DIMENSION_OPTIONS.map((opt) => {
                const active = settings.maxDimension === opt.value
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => onSettingsChange({ maxDimension: opt.value }, true)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-accent)]'
                        : 'border-[var(--studio-border)] bg-[var(--studio-paper-strong)] text-[var(--studio-ink-soft)] hover:text-[var(--studio-ink)]'
                    }`}
                  >
                    {locale === 'zh' ? opt.labelZh : opt.labelEn}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold text-[var(--studio-ink-soft)]">
                {locale === 'zh' ? '自定义压缩质量' : 'Custom Quality'}
              </label>
              <div className="flex items-center gap-2">
                <span className="font-mono-meta text-xs font-semibold text-[var(--studio-accent)]">
                  {settings.customQuality !== null ? `${settings.customQuality}%` : 'Auto'}
                </span>
                {settings.customQuality !== null && (
                  <button
                    type="button"
                    onClick={() => onSettingsChange({ customQuality: null }, true)}
                    className="cursor-pointer text-[11px] font-medium text-[var(--studio-ink-muted)] underline hover:text-[var(--studio-ink)]"
                  >
                    {locale === 'zh' ? '重置' : 'Reset'}
                  </button>
                )}
              </div>
            </div>
            <input
              type="range"
              min={15}
              max={98}
              step={1}
              disabled={settings.mode === 'target'}
              value={settings.customQuality ?? 76}
              onChange={(e) => onSettingsChange({ customQuality: Number(e.target.value) }, false)}
              onMouseUp={() => {
                if (hasItems && settings.mode === 'standard') onRecompressAll()
              }}
              onTouchEnd={() => {
                if (hasItems && settings.mode === 'standard') onRecompressAll()
              }}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[var(--studio-border-strong)]/40 accent-[var(--studio-accent)] disabled:cursor-not-allowed disabled:opacity-40"
            />
            <p className="mt-1 text-[11px] text-[var(--studio-ink-muted)]">
              {settings.mode === 'target'
                ? locale === 'zh'
                  ? '指定体积模式下由算法自动动态调节质量'
                  : 'Automatically managed in Target Size mode'
                : locale === 'zh'
                  ? '拖动微调后松开即生效（PNG 自动映射为调色板精度）'
                  : 'Drag to fine-tune (maps to palette precision for PNG)'}
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
