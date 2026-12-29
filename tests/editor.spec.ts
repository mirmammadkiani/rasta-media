import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { PNG } from 'pngjs'

const path = '/tools/quick-export/'

async function loadImage(page: Page) {
  await expect(page.locator('#choose')).toBeEnabled()
  const png = new PNG({ width: 216, height: 108 })
  png.data.fill(0)
  for (let y = 0; y < 108; y++)
    for (let x = 0; x < 216; x++) {
      png.data.writeUInt32BE(x < 108 ? 0xf84c18ff : 0x298356ff, 4 * (y * 216 + x))
    }
  await page
    .locator('#file')
    .setInputFiles({ name: 'art.png', mimeType: 'image/png', buffer: PNG.sync.write(png) })
  await expect(page.locator('#canvas')).toBeVisible()
}

async function save(page: Page, id: string, name: string) {
  const pending = page.waitForEvent('download')
  await page.locator('#' + id).click()
  const file = await pending
  expect(file.suggestedFilename()).toBe(name)
  return PNG.sync.read(await readFile(await file.path()))
}

test('home, tools popup, keyboard dismissal and return', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1')).toHaveText('رسانه‌ی رستا')
  await expect(page.locator('h1 img')).toHaveCount(0)
  await expect(page.locator('h1 canvas')).toBeVisible({ timeout: 10000 })
  const opaque = await page.locator('h1 canvas').evaluate((el: HTMLCanvasElement) => {
    const pixels = el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data
    let count = 0
    for (let index = 3; index < pixels.length; index += 4) if (pixels[index]) count++
    return count / (el.width * el.height)
  })
  expect(opaque).toBeGreaterThan(0.15)
  expect(opaque).toBeLessThan(0.7)
  const open = page.getByRole('button', { name: 'ابزارها' })
  await open.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await open.click()
  await page.locator('.tool-link').click()
  await expect(page).toHaveURL(new RegExp(path + '$'))
  await page.locator('.back').click()
  await expect(open).toBeVisible()
})

test('two real downloads share exact pixels and preserve alpha without guides', async ({
  page,
}) => {
  await page.goto(path)
  await expect(page.locator('#kamva')).toBeDisabled()
  await loadImage(page)
  await page.locator('#name').fill('رستا')
  // Export must not copy a stale or cleared preview buffer.
  await page.locator('#canvas').evaluate((element: HTMLCanvasElement) => {
    element.getContext('2d')!.clearRect(0, 0, element.width, element.height)
  })
  const wide = await save(page, 'kamva', 'رستا - kamva.png')
  const social = await save(page, 'social', 'رستا - social media.png')
  expect([wide.width, wide.height, social.width, social.height]).toEqual([1920, 1080, 1080, 1080])
  expect(wide.data[3]).toBe(0)
  expect(social.data[3]).toBe(0)
  expect(social.data.readUInt32BE(4 * (540 * 1080 + 100))).toBe(0xf84c18ff)
  expect(social.data.readUInt32BE(4 * (540 * 1080 + 970))).toBe(0x298356ff)
  for (let y = 0; y < 1080; y++) {
    const i = (y * 1920 + 420) * 4
    const start = y * 1080 * 4
    if (!wide.data.subarray(i, i + 4320).equals(social.data.subarray(start, start + 4320)))
      throw Error('Row differs at ' + y)
  }
})

test('zoom, drag, lock, center, crop and solid background', async ({ page }) => {
  await page.goto(path)
  await loadImage(page)
  const canvas = page.locator('#canvas')
  const box = (await canvas.boundingBox())!
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + box.width / 4, start.y, { steps: 5 })
  await page.mouse.up()
  const pixel = () =>
    canvas.evaluate(
      (node: HTMLCanvasElement) => node.getContext('2d')!.getImageData(520, 540, 1, 1).data[3],
    )
  await expect.poll(pixel).toBe(0)
  await page.locator('#lock').click()
  await expect(page.locator('#scale')).toBeDisabled()
  await page.locator('#lock').click()
  await page.locator('#center').click()
  await expect.poll(pixel).toBe(255)
  await page.locator('#scale').press('ArrowRight')
  await expect(page.locator('#scale')).toHaveValue('101')
  await page.locator('#crop').click()
  const bounds = (await page.locator('#crop-source').boundingBox())!
  const handle = page.locator('[data-corner="ne"]')
  await handle.hover()
  await page.mouse.down()
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y, { steps: 6 })
  await page.mouse.up()
  await expect(page.locator('#dimensions')).toHaveText('108 × 108')
  await page.locator('#apply-crop').click()
  await page.getByRole('radio', { name: 'سفید' }).check()
  const output = await save(page, 'kamva', 'art - kamva.png')
  expect(output.data.readUInt32BE(0)).toBe(0xffffffff)
  expect(output.data.readUInt32BE(4 * (540 * 1920 + 1400))).toBe(0xf84c18ff)
})

test('bad files show an error and do not discard prior work', async ({ page }) => {
  await page.goto(path)
  await loadImage(page)
  await page
    .locator('#file')
    .setInputFiles({ name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('invalid') })
  await expect(page.locator('#status')).toContainText('باز نشد')
  await expect(page.locator('#kamva')).toBeEnabled()
})

test('mobile layout keeps the menu and editor within the viewport', async ({ page }) => {
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 812 })
    await page.goto('/')
    await expect(page.locator('h1 canvas')).toBeVisible({ timeout: 10000 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
    await page.locator('#tools').click()
    await page.locator('.tool-link').click()
    await loadImage(page)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
    await page.locator('#crop').click()
    await expect(page.locator('#apply-crop')).toBeInViewport()
    await page.keyboard.press('Escape')
  }
})
