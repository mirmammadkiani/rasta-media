import { clamp, direction, HEIGHT, move, WIDTH, type Position } from './geometry.ts'

export function attachPosition(
  canvas: HTMLCanvasElement,
  getPosition: () => Position | undefined,
  changed: () => void,
) {
  let drag: { x: number; y: number; id: number; initial: Position } | undefined
  canvas.addEventListener('pointerdown', (event) => {
    const position = getPosition()
    if (!position || !event.isPrimary || event.button !== 0) return
    drag = { x: event.clientX, y: event.clientY, id: event.pointerId, initial: { ...position } }
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove', (event) => {
    const position = getPosition()
    if (!position || !drag || drag.id !== event.pointerId) return
    const dx = WIDTH / canvas.clientWidth
    const dy = HEIGHT / canvas.clientHeight
    move(
      position,
      {
        x: drag.initial.x + (event.clientX - drag.x) * dx,
        y: drag.initial.y + (event.clientY - drag.y) * dy,
      },
      event.altKey ? 0 : dx * 6,
    )
    changed()
  })
  canvas.addEventListener('lostpointercapture', () => {
    drag = undefined
  })
  canvas.addEventListener('keydown', (event) => {
    const position = getPosition()
    const delta = direction(event.key, event.shiftKey ? 10 : 1)
    if (!position || !delta) return
    event.preventDefault()
    move(position, { x: position.x + delta.x, y: position.y + delta.y })
    changed()
  })
  canvas.addEventListener(
    'wheel',
    (event) => {
      const position = getPosition()
      if (!position || event.ctrlKey || event.metaKey) return
      event.preventDefault()
      position.zoom = clamp(position.zoom - 5 * Math.sign(event.deltaY), 5, 500)
      changed()
    },
    { passive: false },
  )
}
