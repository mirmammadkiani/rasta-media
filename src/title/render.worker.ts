import { distanceField } from './distance'

// Orthographic rays intersect a solid extruded from the shaped Pelak glyphs.
// Units below are relative to the type size, including the enamel lip and base.
const rayX = 0.7
const rayY = 0.88
const BEVEL = 0.022
const OUTLINE = 0.017
const DEPTH = 0.145
const BASE = 0.026
const INK = 0x1a1029

function blend(a: number, b: number, t: number) {
  t = Math.max(0, Math.min(t, 1))
  const r = (a >> 16) * (1 - t) + (b >> 16) * t
  const g = ((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t
  const blue = (a & 255) * (1 - t) + (b & 255) * t
  return ((r + 0.5) << 16) | ((g + 0.5) << 8) | ((blue + 0.5) | 0)
}

function enamel(y: number) {
  const top = blend(0xfffbe2, 0xffedac, y * 1.65)
  const bottom = blend(0xffdf86, 0xffbb52, (y - 0.62) * 1.85)
  return blend(top, bottom, (y - 0.53) * 7)
}

function bevelColor(light: number, face: number) {
  const lit = blend(0xd26a31, face, (light + 0.73) * 1.6)
  return blend(lit, 0xfffef0, (light - 0.04) * 2.05)
}

function sideColor(light: number, depth: number) {
  const lit = blend(0xff0560, 0xff8eb1, (light + 0.52) * 1.05)
  const shade = blend(0xa90650, lit, (light + 1.04) * 1.65)
  const rim = depth > 0.91 ? 0.35 : 0
  return blend(shade, 0x6e103c, depth * 0.16 + rim)
}

function render(mask: ImageData, em: number) {
  const { width, height, data } = mask
  const field = distanceField(mask)
  const bevel = BEVEL * em,
    outline = OUTLINE * em,
    depth = DEPTH * em
  const back = depth + BASE * em
  const step = Math.max(2, Math.round(em * 0.011))
  const vertical = step * width

  // Estimate a normal across a small patch of the bevel so that curved
  // strokes have continuous lighting even at shallow viewing angles.
  function lighting(i: number) {
    const a = field[i - vertical - step]!,
      b = field[i - vertical + step]!
    const c = field[i + vertical - step]!,
      d = field[i + vertical + step]!
    const dx = (field[i + step]! - field[i - step]!) * 2 + b + d - a - c
    const dy = (field[i + vertical]! - field[i - vertical]!) * 2 + c + d - a - b
    return (-0.52 * dx - 0.854 * dy) / Math.max(0.001, Math.sqrt(dx * dx + dy * dy))
  }

  function trace(x: number, y: number, i: number, face: number) {
    let d = field[i]!
    if (d <= -bevel) return face
    if (d <= 0.5) return blend(bevelColor(lighting(i), face), INK, d + 0.5)
    if (d <= outline) return INK

    // March through depth along the view ray. Bound each advance by the
    // nearest contour so that fine details like the dots are never skipped.
    let z = 0
    while (z < back) {
      z += Math.max(0.75, (d - outline) * 0.78)
      const u = x - rayX * z,
        v = y - rayY * z
      if (u <= 0 || v <= 0 || z > back) break
      const col = Math.floor(u),
        row = Math.floor(v)
      const index = row * width + col
      const dx = u - col,
        dy = v - row
      const top = field[index]! * (1 - dx) + field[index + 1]! * dx
      const bottom = field[index + width]! * (1 - dx) + field[index + width + 1]! * dx
      d = top * (1 - dy) + bottom * dy
      if (d <= outline) {
        if (z > depth || z < 0.008 * em) return INK
        return sideColor(lighting(index), z / depth)
      }
    }
    return 0
  }

  for (let y = 0; y < height; y++) {
    const face = enamel(y / em)
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      const color = field[i]! > back * 1.2 + outline ? 0 : trace(x, y, i, face)
      data[i * 4] = color >> 16
      data[i * 4 + 1] = (color >> 8) & 255
      data[i * 4 + 2] = color & 255
      data[i * 4 + 3] = color ? 255 : 0
    }
  }
  return mask
}

self.onmessage = ({ data }: MessageEvent<{ mask: ImageData; em: number }>) => {
  const result = render(data.mask, data.em)
  self.postMessage(result, { transfer: [result.data.buffer] })
}
