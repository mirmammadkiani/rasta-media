import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  centered,
  cropFromCorners,
  move,
  placement,
  shiftCrop,
  SQUARE_LEFT,
} from '../src/quick-export/geometry.ts'
import { fileName, fileStem } from '../src/quick-export/output.ts'

test('an uncropped square exactly fills the shared area', () => {
  assert.deepEqual(placement({ width: 600, height: 600 }, centered()), {
    x: SQUARE_LEFT,
    y: 0,
    width: 1080,
    height: 1080,
  })
})

test('landscape and portrait retain proportions at each zoom level', () => {
  assert.deepEqual(placement({ width: 800, height: 400 }, centered()), {
    x: 420,
    y: 270,
    width: 1080,
    height: 540,
  })
  assert.deepEqual(placement({ width: 400, height: 800 }, { x: 600, y: 300, zoom: 50 }), {
    x: 465,
    y: 30,
    width: 270,
    height: 540,
  })
})

test('snapping and stage bounds do not change zoom', () => {
  const position = centered()
  move(position, { x: 964, y: 538 }, 5)
  assert.deepEqual(position, centered())
  move(position, { x: -2, y: 3400 })
  assert.deepEqual(position, { x: 0, y: 1080, zoom: 100 })
})

test('crop supports reverse dragging and never leaves the source', () => {
  const size = { width: 500, height: 600 }
  const crop = cropFromCorners({ x: 650, y: 700 }, { x: 20.1, y: 40.1 }, size)
  assert.deepEqual(crop, { x: 20, y: 40, width: 480, height: 560 })
  assert.deepEqual(shiftCrop(crop, { x: 50, y: -800 }, size), { ...crop, y: 0 })
  assert.deepEqual(cropFromCorners({ x: -50, y: 800 }, { x: -50, y: 800 }, size), {
    x: 0,
    y: 599,
    width: 1,
    height: 1,
  })
})

test('filenames preserve Persian text and use the requested suffixes', () => {
  assert.equal(fileName(fileStem('تصویر.۲.png'), 'kamva'), 'تصویر.۲ - kamva.png')
  assert.equal(fileName('   ', 'social'), 'rasta - social media.png')
  assert.equal(fileName('a/b:c', 'social'), 'a-b-c - social media.png')
})
