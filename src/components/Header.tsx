import { useEffect, useState } from 'react'
import { getCopy } from '../i18n'
import type { CompressionMode, Locale, ThemeMode } from '../types'
import { WuxianIcon } from './WuxianIcon'

interface HeaderProps {
  mode: CompressionMode
  onModeChange: (mode: CompressionMode) => void
  locale: Locale
  onLocaleChange: (locale: Locale) => void
  theme: ThemeMode
  onThemeToggle: () => void
}

export function Header({
  mode,
  onModeChange,
  locale,
  onLocaleChange,
  theme,
  onThemeToggle,
}: HeaderProps) {
  const t = getCopy(locale)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-4 pt-3.5 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <nav
          aria-label="主导航"
          className={`flex items-center justify-between gap-3 rounded-full border px-3 py-2 transition-all duration-300 sm:px-4 ${
            scrolled
              ? 'border-[rgba(76,59,43,0.16)] bg-[rgba(255,252,246,0.88)] shadow-[0_14px_34px_-16px_rgba(68,48,28,0.2)] backdrop-blur-xl dark:border-white/12 dark:bg-[rgba(17,19,25,0.88)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_16px_38px_-14px_rgba(0,0,0,0.75)]'
              : 'border-[rgba(76,59,43,0.1)] bg-[rgba(255,252,246,0.68)] backdrop-blur-md dark:border-white/10 dark:bg-[rgba(19,22,29,0.7)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
          }`}
        >
          {/* 左侧品牌：与 X:\x 同款手写标识 */}
          <a
            href="#top"
            className="flex items-center gap-2.5 pl-0.5 text-[var(--studio-ink)] transition-opacity hover:opacity-85"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--studio-border-strong)] bg-[var(--studio-paper-strong)] text-[var(--studio-accent)] shadow-2xs">
              <WuxianIcon name="camera" size={16} />
            </span>
            <span className="font-hand text-[23px] leading-none tracking-wide">
              <span className="hero-wordmark">pixpress</span>
              <span className="text-[var(--studio-accent)]">.</span>
            </span>
          </a>

          {/* 中间模式切换 */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onModeChange('standard')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors ${
                mode === 'standard'
                  ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent)]'
                  : 'text-[var(--studio-ink-soft)] hover:bg-[var(--studio-accent-soft)] hover:text-[var(--studio-ink)]'
              }`}
            >
              <WuxianIcon name="adjustments" size={14} />
              <span className={locale === 'zh' ? 'font-hand text-[16px] leading-none' : 'text-xs font-semibold'}>
                {t.navStandard}
              </span>
            </button>

            <span
              className="mx-0.5 hidden h-3.5 w-[1px] bg-[var(--studio-border-strong)] sm:block"
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={() => onModeChange('target')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors ${
                mode === 'target'
                  ? 'bg-[var(--studio-accent-soft)] text-[var(--studio-accent)]'
                  : 'text-[var(--studio-ink-soft)] hover:bg-[var(--studio-accent-soft)] hover:text-[var(--studio-ink)]'
              }`}
            >
              <WuxianIcon name="target" size={14} />
              <span className={locale === 'zh' ? 'font-hand text-[16px] leading-none' : 'text-xs font-semibold'}>
                {t.navTarget}
              </span>
            </button>
          </div>

          {/* 右侧：本地状态 + 语言 + 主题 */}
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-[var(--studio-border)] bg-[var(--studio-paper-strong)] px-3 py-1 text-[11.5px] font-medium text-[var(--studio-ink-soft)] lg:inline-flex">
              <span className="h-2 w-2 rounded-full bg-[var(--studio-sage)]" />
              <span>{t.privacyPill}</span>
            </span>

            <button
              type="button"
              onClick={() => onLocaleChange(locale === 'zh' ? 'en' : 'zh')}
              title="Switch Language"
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--studio-border)] bg-[var(--studio-paper-strong)] px-2.5 text-[12px] font-medium text-[var(--studio-ink)] transition-all hover:border-[var(--studio-accent)] hover:text-[var(--studio-accent)]"
            >
              <WuxianIcon name="world" size={14} />
              <span className="font-mono-meta text-[11px]">{locale === 'zh' ? '中' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={onThemeToggle}
              aria-label={theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'}
              title={theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--studio-border)] bg-[var(--studio-paper-strong)] text-[var(--studio-ink)] transition-all hover:scale-105 hover:border-[var(--studio-accent)] hover:text-[var(--studio-accent)]"
            >
              <WuxianIcon
                name={theme === 'dark' ? 'sun' : 'moon'}
                size={15}
                className={theme === 'dark' ? 'text-[var(--studio-amber)]' : ''}
              />
            </button>
          </div>
        </nav>
      </div>
    </header>
  )
}
