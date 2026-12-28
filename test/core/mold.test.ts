import { expect, test } from 'vitest'
import { pour } from '../../src/core/mold.ts'
import { RAYS, blend } from '../../src/core/sculpt.ts'

test('Should fit any body to the canvas', () => {
  const tiny = pour(blend([[0, 0, 4]], 1), 1)
  const long = pour(blend([[-90, 0, 9, 90, 0, 9]], 1), 1)

  expect(tiny.size).toBeCloseTo(40, 0)
  expect(Math.max(...long.radii)).toBeCloseTo(46, 1)
})

test('Should bring the body to the middle of the canvas', () => {
  const { shift, floor } = pour(blend([[6, -8, 30]], 1), 1)

  expect(shift[0]).toBeCloseTo(-8, 0)
  expect(shift[1]).toBeCloseTo(10.7, 0)
  expect(floor + shift[1]).toBeCloseTo(40, 0)
})

test('Should look for the face where there is more room', () => {
  const { face, room } = pour(blend([[0, 0, 10, 0, 40, 30]], 1), 1)

  expect(face[1]).toBeGreaterThan(10)
  expect(room).toBeGreaterThan(25)
})

test('Should stay inside of a thin body while it looks for the face', () => {
  const barbell = pour(
    blend(
      [
        [-45, 0, 14],
        [45, 0, 14],
        [-45, 0, 2, 45, 0, 2],
      ],
      0.5,
    ),
    1,
  )

  expect(Math.abs(barbell.face[1])).toBeLessThan(barbell.radii[RAYS / 4]!)
  expect(barbell.room).toBeGreaterThan(1)
})
