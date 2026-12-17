import { getCopy } from '../i18n'
import type { Locale } from '../types'
import { WuxianIcon, type WuxianIconName } from './WuxianIcon'

interface FeatureGridProps {
  locale: Locale
}

const ICONS: WuxianIconName[] = ['bolt', 'shield-lock', 'cpu', 'layout-columns']
const ICON_TONES = [
  'text-[var(--studio-accent)] bg-[var(--studio-accent-soft)]',
  'text-[var(--studio-sage)] bg-[var(--studio-sage-soft)]',
  'text-[#b36f10] dark:text-[var(--studio-amber)] bg-[var(--studio-amber)]/16',
  'text-[var(--studio-ink)] bg-[var(--studio-paper-inset)]',
]

export function FeatureGrid({ locale }: FeatureGridProps) {
  const t = getCopy(locale)

  return (
    <section className="space-y-5">
      {/* 与 X:\x 一致的编号章节头 */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="font-mono-meta text-[11px] font-semibold tracking-[0.22em] text-[var(--studio-accent)] uppercase">
            02 / LOCAL DARKROOM CRAFT
          </p>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="font-hand hero-tagline-art text-[30px] leading-tight sm:text-[34px]">
              {locale === 'zh' ? '为什么做成纯本地工作台' : 'Built Local-First'}
            </h2>
            <span className="font-hand text-[17px] text-[var(--studio-ink-muted)]">
              {locale === 'zh'
                ? '不上传原图、不限次数、打开浏览器就能用'
                : 'Private, unlimited, and instant in your browser'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {t.features.map((feat, idx) => (
          <article
            key={feat.title}
            className="paper-card paper-card-hover flex flex-col justify-between rounded-[22px] p-5"
          >
            <div>
              <div className="mb-4 flex items-center justify-between">
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--studio-border)] ${ICON_TONES[idx]}`}
                >
                  <WuxianIcon name={ICONS[idx]} size={19} />
                </span>
                <span className="font-mono-meta text-[11px] font-semibold text-[var(--studio-ink-muted)]">
                  0{idx + 1}
                </span>
              </div>
              <h3 className="text-[14px] font-semibold text-[var(--studio-ink)]">
                {feat.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--studio-ink-soft)]">
                {feat.desc}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
