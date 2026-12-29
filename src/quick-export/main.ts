import { byId } from '../shared/dom'
import { centered, fullImage } from './geometry.ts'
import { openCrop } from './crop'
import { setupIcons, updateLock } from './icons'
import { attachPosition } from './position'
import {
  download,
  fileName,
  fileStem,
  outputCanvas,
  render,
  type Format,
  type Scene,
} from './output.ts'

const canvas = byId<HTMLCanvasElement>('canvas')
const context = canvas.getContext('2d')!
const input = byId<HTMLInputElement>('file')
const name = byId<HTMLInputElement>('name')
const stage = byId('stage')
const scale = byId<HTMLInputElement>('scale')
const formats: Format[] = ['kamva', 'social']
const digits = new Intl.NumberFormat('fa-IR')
let customName = false
let scene: Scene | undefined
let locked = false
let background = ''
let loading = 0
let frame = 0

function status(text: string, error = false) {
  const target = byId('status')
  target.classList.toggle('error', error)
  target.textContent = text
}

function refresh() {
  if (!scene) return
  scale.value = String(scene.position.zoom)
  byId('percentage').textContent = digits.format(scene.position.zoom) + '٪'
  if (!frame)
    frame = requestAnimationFrame(() => {
      frame = 0
      if (scene) render(context, scene, background)
    })
}

function setLock(value: boolean) {
  locked = value
  updateLock(locked)
  canvas.classList.toggle('locked', locked)
  for (const id of ['center', 'reset', 'crop']) byId<HTMLButtonElement>(id).disabled = locked
  scale.disabled = locked
}

function names() {
  for (const format of formats) byId(format + '-name').textContent = fileName(name.value, format)
}

async function load(file: File) {
  const request = ++loading
  status('در حال باز کردن تصویر…')
  let source: ImageBitmap
  try {
    source = await createImageBitmap(file)
  } catch {
    if (request === loading)
      status('تصویر باز نشد. یک فایل PNG، JPG یا WebP سالم انتخاب کنید.', true)
    return
  }
  if (request !== loading || byId<HTMLDialogElement>('crop-dialog').open) {
    source.close()
    return
  }
  scene?.source.close()
  scene = { source, crop: fullImage(source), position: centered() }
  if (!customName) name.value = fileStem(file.name).slice(0, name.maxLength)
  names()
  stage.classList.add('ready')
  canvas.hidden = false
  byId('empty').hidden = true
  byId('replace').hidden = false
  byId<HTMLFieldSetElement>('controls').disabled = false
  byId<HTMLFieldSetElement>('downloads').disabled = false
  setLock(false)
  refresh()
  status('تصویر را بکشید. کادر خط‌چین، خروجی مربعی را نشان می‌دهد.')
}

setupIcons()
setLock(false)
names()
canvas.addEventListener('contextrestored', refresh)
name.oninput = () => {
  customName = name.value.trim() !== ''
  names()
}
function openSelectedFile() {
  const file = input.files?.[0]
  input.value = ''
  if (file) void load(file)
}
input.onchange = openSelectedFile
if (input.files?.length) openSelectedFile()
const choose = byId<HTMLButtonElement>('choose')
choose.onclick = byId('replace').onclick = () => input.click()
choose.disabled = false
stage.addEventListener('dragover', (event) => {
  event.preventDefault()
  stage.classList.add('over')
})
stage.addEventListener('dragleave', (event) => {
  if (!stage.contains(event.relatedTarget as Node | null)) stage.classList.remove('over')
})
document.addEventListener('dragover', (event) => event.preventDefault())
document.addEventListener('drop', (event) => {
  event.preventDefault()
  stage.classList.remove('over')
  const file = event.dataTransfer?.files[0]
  if (file && !document.querySelector('dialog[open]')) void load(file)
})
document.addEventListener('paste', (event) => {
  const file = event.clipboardData?.files[0]
  if (file && !document.querySelector('dialog[open]')) {
    event.preventDefault()
    void load(file)
  }
})

attachPosition(canvas, () => (locked ? undefined : scene?.position), refresh)
scale.oninput = () => {
  if (!scene) return
  scene.position.zoom = scale.valueAsNumber
  refresh()
}
byId('center').onclick = () => {
  if (!scene) return
  scene.position = { ...centered(), zoom: scene.position.zoom }
  refresh()
}
byId('reset').onclick = () => {
  if (!scene) return
  scene.position = centered()
  refresh()
}
byId('lock').onclick = () => setLock(!locked)
byId('crop').onclick = () => {
  const current = scene
  if (!current) return
  openCrop(current.source, current.crop, (crop) => {
    current.crop = crop
    current.position = centered()
    refresh()
  })
}
const guides = byId<HTMLInputElement>('show-guides')
guides.onchange = () => {
  byId('guides').hidden = !guides.checked
}

const colors = document.querySelectorAll<HTMLInputElement>('input[name="background"]')
const custom = byId<HTMLInputElement>('custom')
function setBackground(color: string, customized: boolean) {
  background = color
  custom.parentElement!.classList.toggle('active', customized)
  byId('palette').style.backgroundColor = customized ? color : ''
  byId('palette').style.color = customized && parseInt(color.slice(3, 5), 16) < 120 ? 'white' : ''
  refresh()
}
colors.forEach((radio) => {
  radio.onchange = () => setBackground(radio.value, false)
})
custom.oninput = () => {
  colors.forEach((radio) => {
    radio.checked = false
  })
  setBackground(custom.value, true)
}

for (const format of formats) {
  const button = byId<HTMLButtonElement>(format)
  button.onclick = async () => {
    if (!scene) return
    button.disabled = true
    try {
      const output = outputCanvas(scene, background, format)
      await download(output, fileName(name.value, format))
      status(format === 'kamva' ? 'تصویر عریض آمادهٔ دریافت است.' : 'تصویر مربعی آمادهٔ دریافت است.')
    } catch {
      status('ذخیرهٔ تصویر انجام نشد. دوباره تلاش کنید.', true)
    } finally {
      button.disabled = false
    }
  }
}
