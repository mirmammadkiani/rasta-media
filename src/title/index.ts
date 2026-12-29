// Keep the DOM heading selectable. Its CSS styling is also the fallback when
// the font, Web Workers, or the canvas API is unavailable.
export async function renderTitle(heading: HTMLHeadingElement) {
  const text = heading.textContent!.trim()
  const faces = await document.fonts.load('900 120px Pelak', text)
  if (!faces.length || !window.Worker) return

  // Supersample once. Resizing the page just scales the finished surface.
  const em = Math.round(
    Math.min(520, Math.max(290, (heading.clientWidth * devicePixelRatio) / 2.35)),
  )
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.width = Math.round(5.88 * em)
  canvas.height = Math.round(1.5 * em)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return
  ctx.font = `900 ${em}px Pelak`
  ctx.direction = 'rtl'
  ctx.textAlign = 'center'
  const bounds = ctx.measureText(text)
  const center = (canvas.width + bounds.actualBoundingBoxLeft - bounds.actualBoundingBoxRight) / 2
  ctx.fillText(text, center - em * 0.055, em * 0.94)
  const mask = ctx.getImageData(0, 0, canvas.width, canvas.height)

  const worker = new Worker(new URL('./render.worker.ts', import.meta.url), { type: 'module' })
  worker.onerror = () => worker.terminate()
  worker.onmessage = ({ data }: MessageEvent<ImageData>) => {
    worker.terminate()
    ctx.putImageData(data, 0, 0)
    heading.append(canvas)
    heading.classList.add('rendered')
  }
  worker.postMessage({ mask, em }, [mask.data.buffer])
}
