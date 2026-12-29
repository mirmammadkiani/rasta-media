import back from '@phosphor-icons/core/bold/arrow-right-bold.svg?raw'
import image from '@phosphor-icons/core/bold/image-bold.svg?raw'
import save from '@phosphor-icons/core/bold/floppy-disk-bold.svg?raw'
import add from '@phosphor-icons/core/bold/images-bold.svg?raw'
import crop from '@phosphor-icons/core/bold/crop-bold.svg?raw'
import center from '@phosphor-icons/core/bold/crosshair-bold.svg?raw'
import reset from '@phosphor-icons/core/bold/arrow-counter-clockwise-bold.svg?raw'
import download from '@phosphor-icons/core/bold/download-simple-bold.svg?raw'
import palette from '@phosphor-icons/core/bold/palette-bold.svg?raw'
import close from '@phosphor-icons/core/bold/x-bold.svg?raw'
import lock from '@phosphor-icons/core/bold/lock-simple-bold.svg?raw'
import open from '@phosphor-icons/core/bold/lock-simple-open-bold.svg?raw'
import { byId, icon } from '../shared/dom'

export function setupIcons() {
  icon(byId('back-icon'), back)
  icon(byId('image-icon'), image)
  icon(byId('save-icon'), save)
  icon(byId('upload-icon'), add)
  icon(byId('center-icon'), center)
  icon(byId('crop-icon'), crop)
  icon(byId('reset'), reset)
  icon(byId('palette'), palette)
  icon(byId('cancel-crop'), close)
  document.querySelectorAll<HTMLElement>('.download-icon').forEach((node) => icon(node, download))
}

export function updateLock(locked: boolean) {
  const button = byId('lock')
  button.setAttribute('aria-pressed', String(locked))
  icon(button, locked ? lock : open)
  button.append(locked ? 'باز کردن قفل' : 'قفل جای تصویر')
}
