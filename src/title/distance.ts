// Signed distance in screen pixels. A negative sample is inside a glyph.
// Initialize subpixel contours from coverage, then propagate the shortest
// distances in two opposing passes over the mask.
export function distanceField({ data, width, height }: ImageData) {
  const size = width * height
  const field = new Float32Array(size)
  const diagonal = Math.SQRT2
  for (let i = 0; i < size; i++) {
    const alpha = data[4 * i + 3]!
    if (alpha > 0 && alpha < 255) {
      field[i] = Math.abs(0.5 - alpha / 255)
      continue
    }
    const edge =
      data[4 * i - 1] === 255 - alpha ||
      data[4 * i + 7] === 255 - alpha ||
      data[4 * (i - width) + 3] === 255 - alpha ||
      data[4 * (i + width) + 3] === 255 - alpha
    field[i] = edge ? 0.5 : width
  }
  for (let i = width + 1; i < size - 1; i++) {
    field[i] = Math.min(
      field[i]!,
      field[i - 1]! + 1,
      field[i - width]! + 1,
      field[i - width - 1]! + diagonal,
      field[i - width + 1]! + diagonal,
    )
  }
  for (let i = size - width - 2; i >= 0; i--) {
    field[i] = Math.min(
      field[i]!,
      field[i + 1]! + 1,
      field[i + width]! + 1,
      field[i + width - 1]! + diagonal,
      field[i + width + 1]! + diagonal,
    )
  }
  for (let i = 0; i < size; i++) if (data[4 * i + 3]! >= 128) field[i] = -field[i]!
  return field
}
