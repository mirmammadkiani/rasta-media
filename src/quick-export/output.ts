import { WIDTH, HEIGHT, placement, SQUARE_LEFT, type Position, type Rect } from './geometry.ts'

export const suffixes = { kamva: 'kamva', social: 'social media' } as const
export type Format = keyof typeof suffixes

export function fileStem(name: string): string {
  return name.trim().replace(/\.[a-zA-Z0-9]{2,5}$/, '')
}

export function fileName(name: string, format: Format): string {
  const clean = name
    .normalize('NFC')
    .replace(/[<>:"/\\|?*\u0000-\u001F\u202A-\u202E\u2066-\u2069]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '')
    .trim()
  const stem = Array.from(clean).slice(0, 60).join('') || 'rasta'
  return `${stem} - ${suffixes[format]}.png`
}

export interface Scene {
  source: ImageBitmap
  crop: Rect
  position: Position
}

export function render(ctx: CanvasRenderingContext2D, scene: Scene, background: string) {
  const { source, crop, position } = scene
  const target = placement(crop, position)
  const { width, height } = ctx.canvas
  ctx.clearRect(0, 0, width, height)
  if (background) {
    ctx.fillStyle = background
    ctx.fillRect(0, 0, width, height)
  }
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(
    source,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    target.x - (width === HEIGHT ? SQUARE_LEFT : 0),
    target.y,
    target.width,
    target.height,
  )
}

// Encode from the original image even when a preview frame is pending or its
// graphics context was lost. The square uses the same scale and center line.
export function outputCanvas(scene: Scene, background: string, format: Format) {
  const output = document.createElement('canvas')
  output.width = format === 'kamva' ? WIDTH : HEIGHT
  output.height = HEIGHT
  const context = output.getContext('2d', { willReadFrequently: true })
  if (!context || context.isContextLost?.()) throw new Error('Canvas unavailable')
  render(context, scene, background)
  return output
}

export async function download(canvas: HTMLCanvasElement, filename: string) {
  const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!png) throw new Error('PNG encoding failed')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(png)
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
