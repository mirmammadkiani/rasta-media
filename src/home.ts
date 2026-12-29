import close from '@phosphor-icons/core/bold/x-bold.svg?raw'
import picture from '@phosphor-icons/core/bold/image-bold.svg?raw'
import arrow from '@phosphor-icons/core/bold/arrow-left-bold.svg?raw'
import expand from '@phosphor-icons/core/bold/arrows-out-simple-bold.svg?raw'
import shrink from '@phosphor-icons/core/bold/arrows-in-simple-bold.svg?raw'
import quiet from '@phosphor-icons/core/bold/speaker-simple-slash-bold.svg?raw'
import loud from '@phosphor-icons/core/bold/speaker-simple-high-bold.svg?raw'
import { byId, icon } from './shared/dom'

function utility() {
  const button = document.createElement('button')
  button.className = 'icon-button bevel'
  byId('utilities').append(button)
  return (svg: string, label: string, click: () => void) => {
    button.title = label
    button.setAttribute('aria-label', label)
    button.onclick = click
    icon(button, svg)
  }
}

if (document.fullscreenEnabled) {
  const setFullscreen = utility()
  const update = () => {
    if (document.fullscreenElement) {
      setFullscreen(shrink, 'خروج از تمام‌صفحه', () => void document.exitFullscreen())
    } else {
      setFullscreen(expand, 'تمام‌صفحه', () => void document.documentElement.requestFullscreen())
    }
  }
  document.addEventListener('fullscreenchange', update)
  update()
}

let audio: AudioContext | undefined
function playClick() {
  if (!audio) return
  const source = audio.createOscillator()
  const volume = audio.createGain()
  const now = audio.currentTime
  source.type = 'square'
  source.frequency.setValueAtTime(690, now)
  source.frequency.exponentialRampToValueAtTime(1020, now + 0.065)
  volume.gain.setValueAtTime(0.045, now)
  volume.gain.exponentialRampToValueAtTime(0.001, now + 0.085)
  source.connect(volume).connect(audio.destination)
  source.start()
  source.stop(now + 0.09)
}
if ('AudioContext' in window) {
  const update = utility()
  function toggle() {
    if (audio) {
      void audio.close()
      audio = undefined
      update(quiet, 'روشن کردن صدای دکمه‌ها', toggle)
    } else {
      audio = new AudioContext()
      playClick()
      update(loud, 'خاموش کردن صدای دکمه‌ها', toggle)
    }
  }
  update(quiet, 'روشن کردن صدای دکمه‌ها', toggle)
}

icon(byId('close'), close)
icon(byId('picture'), picture)
icon(byId('enter'), arrow)

const toolbox = byId<HTMLDialogElement>('toolbox')
byId('tools').onclick = () => {
  playClick()
  toolbox.showModal()
  toolbox.querySelector('a')?.focus({ preventScroll: true })
}
toolbox.addEventListener('close', playClick)
toolbox.addEventListener('click', (event) => {
  if (event.target !== toolbox) return
  const bounds = toolbox.getBoundingClientRect()
  if (
    event.clientX < bounds.left ||
    event.clientX > bounds.right ||
    event.clientY < bounds.top ||
    event.clientY > bounds.bottom
  )
    toolbox.close()
})
