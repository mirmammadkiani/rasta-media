import { byId } from '../shared/dom'
import {
  cropFromCorners,
  direction,
  fullImage,
  shiftCrop,
  type Point,
  type Rect,
} from './geometry.ts'

function corner(rect: Rect, handle: string, opposite = false): Point {
  return {
    x: rect.x + (handle.includes('e') !== opposite ? rect.width : 0),
    y: rect.y + (handle.includes('s') !== opposite ? rect.height : 0),
  }
}

export function openCrop(source: ImageBitmap, initial: Rect, onApply: (crop: Rect) => void) {
  const dialog = byId<HTMLDialogElement>('crop-dialog')
  const preview = byId<HTMLCanvasElement>('original')
  const area = byId('crop-source')
  const selection = byId('selection')
  // Limit only the preview. All crop coordinates stay in original image pixels.
  const scale = Math.min(1400 / source.width, 1000 / source.height)
  preview.width = Math.max(1, Math.round(source.width * scale))
  preview.height = Math.max(1, Math.round(source.height * scale))
  preview.getContext('2d')!.drawImage(source, 0, 0, preview.width, preview.height)

  let crop = { ...initial }
  function update(rect: Rect) {
    crop = rect
    const { width, height } = source
    const box = area.getBoundingClientRect()
    const left = crop.x / width,
      top = crop.y / height
    const w = crop.width / width,
      h = crop.height / height
    const edges = [
      top * box.height,
      (1 - left - w) * box.width,
      (1 - top - h) * box.height,
      left * box.width,
    ]
    selection.style.setProperty('--clip', edges.map((n) => `-${Math.max(14, n + 1)}px`).join(' '))
    Object.assign(selection.style, {
      top: `${top * 100}%`,
      left: `${left * 100}%`,
      width: `${w * 100}%`,
      height: `${h * 100}%`,
    })
    byId('dimensions').textContent = `${crop.width} × ${crop.height}`
  }
  function point(event: PointerEvent) {
    const box = area.getBoundingClientRect()
    return {
      x: ((event.clientX - box.left) * source.width) / box.width,
      y: ((event.clientY - box.top) * source.height) / box.height,
    }
  }
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  area.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary || event.button !== 0) return
      const target = event.target as HTMLElement
      const handle = target.dataset.corner
      const move = target === selection
      const start = point(event)
      const original = crop
      const anchor = handle ? corner(original, handle, true) : start
      area.setPointerCapture(event.pointerId)
      area.onpointermove = (next) => {
        if (next.pointerId !== event.pointerId) return
        const end = point(next)
        update(
          move
            ? shiftCrop(original, { x: end.x - start.x, y: end.y - start.y }, source)
            : cropFromCorners(anchor, end, source),
        )
      }
    },
    options,
  )
  area.addEventListener(
    'lostpointercapture',
    () => {
      area.onpointermove = null
    },
    options,
  )
  selection.addEventListener(
    'keydown',
    (event) => {
      const delta = direction(event.key, event.shiftKey ? 10 : 1)
      if (!delta) return
      event.preventDefault()
      const handle = (event.target as HTMLElement).dataset.corner
      if (!handle) {
        update(shiftCrop(crop, delta, source))
        return
      }
      const moving = corner(crop, handle)
      update(
        cropFromCorners(
          corner(crop, handle, true),
          { x: moving.x + delta.x, y: moving.y + delta.y },
          source,
        ),
      )
    },
    options,
  )
  byId('full').addEventListener('click', () => update(fullImage(source)), options)
  byId('cancel-crop').addEventListener('click', () => dialog.close(), options)
  byId('apply-crop').addEventListener(
    'click',
    () => {
      dialog.close()
      onApply(crop)
    },
    options,
  )
  const observer = new ResizeObserver(() => update(crop))
  dialog.addEventListener(
    'close',
    () => {
      observer.disconnect()
      listeners.abort()
      area.onpointermove = null
      preview.width = preview.height = 1
    },
    { once: true },
  )
  dialog.showModal()
  update(crop)
  observer.observe(area)
}
