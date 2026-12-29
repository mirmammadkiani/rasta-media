export const WIDTH = 1920
export const HEIGHT = 1080
export const SQUARE_LEFT = (WIDTH - HEIGHT) / 2

export interface Point {
  x: number
  y: number
}
export interface Size {
  width: number
  height: number
}
export type Rect = Point & Size
export type Position = Point & { zoom: number }

export const centered = (): Position => ({ x: WIDTH / 2, y: HEIGHT / 2, zoom: 100 })
export const fullImage = ({ width, height }: Size): Rect => ({ x: 0, y: 0, width, height })
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

// At 100% the entire selection fits the square shared by both exports.
export function placement(crop: Size, position: Position): Rect {
  const factor = ((HEIGHT / Math.max(crop.width, crop.height)) * position.zoom) / 100
  const width = crop.width * factor
  const height = crop.height * factor
  return { x: position.x - width / 2, y: position.y - height / 2, width, height }
}

export function move(position: Position, point: Point, snap = 0): void {
  const axis = (value: number, limit: number) =>
    Math.abs(value - limit / 2) < snap ? limit / 2 : clamp(value, 0, limit)
  position.x = axis(point.x, WIDTH)
  position.y = axis(point.y, HEIGHT)
}

export function direction(key: string, step: number): Point | undefined {
  switch (key) {
    case 'ArrowUp':
      return { x: 0, y: -step }
    case 'ArrowDown':
      return { x: 0, y: step }
    case 'ArrowRight':
      return { x: step, y: 0 }
    case 'ArrowLeft':
      return { x: -step, y: 0 }
  }
}

export function cropFromCorners(a: Point, b: Point, source: Size): Rect {
  function endpoints(start: number, end: number, limit: number) {
    const low = clamp(Math.round(Math.min(start, end)), 0, limit - 1)
    const high = clamp(Math.round(Math.max(start, end)), low + 1, limit)
    return { low, length: high - low }
  }
  const horizontal = endpoints(a.x, b.x, source.width)
  const vertical = endpoints(a.y, b.y, source.height)
  return { x: horizontal.low, y: vertical.low, width: horizontal.length, height: vertical.length }
}

export function shiftCrop(rect: Rect, delta: Point, source: Size): Rect {
  return {
    ...rect,
    x: clamp(Math.round(rect.x + delta.x), 0, source.width - rect.width),
    y: clamp(Math.round(rect.y + delta.y), 0, source.height - rect.height),
  }
}
