// @vitest-environment node
import { expect, test } from 'vitest'
import { attentionWithin } from '../src/drawing.ts'

test('Should count from the top left corner of the drawing', () => {
  const [left, up] = attentionWithin({ size: 100, lookAt: { x: 0, y: 0 } })!
  const [right, down] = attentionWithin({
    size: 100,
    lookAt: { x: 99, y: 99 },
  })!

  expect(left).toBeLessThan(0)
  expect(up).toBeLessThan(0)
  expect(right).toBeGreaterThan(0)
  expect(down).toBeGreaterThan(0)
})

test('Should look straight ahead at its own middle', () => {
  expect(attentionWithin({ lookAt: { x: 32, y: 32 } })).toEqual([0, 0])
  expect(
    attentionWithin({ size: '3em', lookAt: () => ({ x: 32, y: 32 }) }),
  ).toEqual([0, 0])
})

test('Should never turn more than all the way', () => {
  const [x, y] = attentionWithin({ lookAt: { x: 1e9, y: 32 } })!

  expect(x).toBeCloseTo(1)
  expect(y).toBeCloseTo(0)
})

test('Should ignore what is nowhere', () => {
  const targets = [
    undefined,
    null,
    () => undefined,
    { x: Number.NaN, y: 3 },
    { x: Infinity, y: 3 },
    { x: 3, y: 3, getBoundingClientRect: () => ({}) } as unknown as Element,
  ]

  expect(targets.map((lookAt) => attentionWithin({ lookAt }))).toEqual(
    targets.map(() => undefined),
  )
})
