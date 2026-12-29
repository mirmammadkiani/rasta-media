import close from '@phosphor-icons/core/bold/x-bold.svg?raw'
import picture from '@phosphor-icons/core/bold/image-bold.svg?raw'
import arrow from '@phosphor-icons/core/bold/arrow-left-bold.svg?raw'
import folder from '@phosphor-icons/core/bold/folder-simple-bold.svg?raw'
import folderOpen from '@phosphor-icons/core/bold/folder-open-bold.svg?raw'
import { byId, icon } from './shared/dom'
import { renderTitle } from './title'

void renderTitle(document.querySelector('h1')!).catch(() => {
  // The styled text is already visible without the enhanced rendering.
})

icon(byId('folder'), folder)
icon(byId('folder-open'), folderOpen)
icon(byId('close'), close)
icon(byId('picture'), picture)
icon(byId('enter'), arrow)

const toolbox = byId<HTMLDialogElement>('toolbox')
const launch = byId<HTMLButtonElement>('tools')
launch.disabled = false
launch.onclick = () => {
  toolbox.showModal()
  toolbox.querySelector('a')?.focus({ preventScroll: true })
}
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
