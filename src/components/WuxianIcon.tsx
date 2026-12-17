import type { CSSProperties } from 'react'

const svgModules = import.meta.glob('../assets/wuxian-icons/*.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

const iconMap: Record<string, string> = {}
for (const [path, raw] of Object.entries(svgModules)) {
  const match = path.match(/\/([^/]+)\.svg$/)
  if (match) {
    // Strip fixed width/height so SVG scales smoothly via wrapper size
    iconMap[match[1]] = raw.replace(/\s(width|height)="[^"]*"/g, '')
  }
}

export type WuxianIconName =
  | 'photo'
  | 'photo-plus'
  | 'photo-check'
  | 'photo-down'
  | 'upload'
  | 'cloud-upload'
  | 'download'
  | 'file-zip'
  | 'archive'
  | 'shield-check'
  | 'shield-lock'
  | 'lock'
  | 'adjustments'
  | 'sun'
  | 'moon'
  | 'world'
  | 'trash'
  | 'refresh'
  | 'check'
  | 'x'
  | 'layout-columns'
  | 'columns'
  | 'zoom-in'
  | 'target'
  | 'gauge'
  | 'info-circle'
  | 'alert-circle'
  | 'bolt'
  | 'cpu'
  | 'stack-2'
  | 'sparkles'
  | 'arrow-right'
  | 'chevron-down'
  | 'grip-vertical'
  | 'camera'
  | 'resize'
  | 'maximize'

interface WuxianIconProps {
  name: WuxianIconName
  size?: number
  className?: string
  style?: CSSProperties
}

export function WuxianIcon({
  name,
  size = 16,
  className = '',
  style,
}: WuxianIconProps) {
  const markup = iconMap[name]
  if (!markup) return null

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center [&>svg]:h-full [&>svg]:w-full ${className}`}
      style={{ width: size, height: size, ...style }}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  )
}
