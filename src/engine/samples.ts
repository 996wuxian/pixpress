/**
 * Loads authentic studio sample images (including real generated photography,
 * studio illustration WebP, and a warm-paper transparent PNG card) for 1-click testing.
 */

function canvasToFile(
  canvas: HTMLCanvasElement,
  filename: string,
  mime: string,
  quality?: number
): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error('Failed to generate sample'))
        resolve(new File([blob], filename, { type: mime, lastModified: Date.now() }))
      },
      mime,
      quality
    )
  })
}

async function fetchSamplePhoto(): Promise<File> {
  const res = await fetch(`${import.meta.env.BASE_URL}samples/morning-atelier.jpg`)
  if (!res.ok) throw new Error('Sample photo unavailable')
  const blob = await res.blob()
  // Re-encode at 0.98 JPEG so compression savings are realistically demonstrable on a rich photo
  const bitmap = await createImageBitmap(blob)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  return canvasToFile(canvas, 'morning-atelier-film.jpg', 'image/jpeg', 0.98)
}

async function fetchIllustrationWebp(): Promise<File> {
  const res = await fetch(`${import.meta.env.BASE_URL}art/hero-studio.jpg`)
  if (!res.ok) throw new Error('Sample illustration unavailable')
  const blob = await res.blob()
  const bitmap = await createImageBitmap(blob)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  return canvasToFile(canvas, 'darkroom-craft-art.webp', 'image/webp', 0.98)
}

async function createTransparentStampPng(): Promise<File> {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 900
  const ctx = canvas.getContext('2d')!

  // Transparent background with a warm handcrafted studio specimen card
  ctx.save()
  ctx.shadowColor = 'rgba(68, 48, 28, 0.22)'
  ctx.shadowBlur = 42
  ctx.shadowOffsetY = 18

  const x = 130
  const y = 110
  const w = 940
  const h = 680

  const bg = ctx.createLinearGradient(x, y, x + w, y + h)
  bg.addColorStop(0, '#FFFDF8')
  bg.addColorStop(1, '#F5EFE4')

  ctx.beginPath()
  ctx.roundRect(x, y, w, h, 36)
  ctx.fillStyle = bg
  ctx.fill()
  ctx.restore()

  ctx.strokeStyle = 'rgba(76, 59, 43, 0.2)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, 36)
  ctx.stroke()

  // Warm terracotta badge
  ctx.fillStyle = '#C85A32'
  ctx.beginPath()
  ctx.roundRect(200, 185, 290, 54, 27)
  ctx.fill()

  ctx.fillStyle = '#FFFDF8'
  ctx.font = '600 24px "JetBrains Mono", monospace'
  ctx.fillText('PIXPRESS · PNG', 238, 220)

  // Three warm palette bars
  const bars = [
    { label: 'PNG Palette Quantization', val: 0.84, color: '#C85A32' },
    { label: 'JPEG Local Optimization', val: 0.72, color: '#58755B' },
    { label: 'WebP Visual Fidelity', val: 0.88, color: '#E2A43B' },
  ]
  bars.forEach((b, idx) => {
    const by = 320 + idx * 130
    ctx.fillStyle = '#241F1B'
    ctx.font = '600 26px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillText(b.label, 200, by)

    ctx.fillStyle = '#EBE3D5'
    ctx.beginPath()
    ctx.roundRect(200, by + 24, 800, 28, 14)
    ctx.fill()

    ctx.fillStyle = b.color
    ctx.beginPath()
    ctx.roundRect(200, by + 24, 800 * b.val, 28, 14)
    ctx.fill()
  })

  return canvasToFile(canvas, 'studio-card-transparent.png', 'image/png')
}

export async function generateSampleImages(): Promise<File[]> {
  return Promise.all([
    fetchSamplePhoto(),
    createTransparentStampPng(),
    fetchIllustrationWebp(),
  ])
}
