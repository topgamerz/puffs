import { Resvg } from '@resvg/resvg-js'
import { expect, test } from 'vitest'
import { TAU } from '../../src/core/geometry.ts'
import type { BotijoOptions } from '../../src/options.ts'
import { renderBotijo } from '../../src/render-string.ts'

test('Should join the stitches of a sign on both sides', () => {
  const svg = new DOMParser().parseFromString(
    renderBotijo({ finish: 'crochet', badge: 'dot', size: 128 }),
    'image/svg+xml',
  )

  // Unroll one repeat onto grey paper. A cut through the yarn shows up as a
  // jump in brightness between opposite edges, even if the pieces touch.
  const tile = svg.querySelector('pattern')!
  const [wide, tall] = ['width', 'height'].map((side) => {
    return tile.getAttribute(side)
  })
  const swatch = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wide} ${tall}">${tile.innerHTML}</svg>`
  const { pixels, width, height } = new Resvg(swatch, {
    background: '#999',
    fitTo: { mode: 'zoom', value: 3 },
  }).render()
  const shade = (x: number, y: number) => pixels[(y * width + x) * 4]!
  // The seam should be much fainter than the relief next to it.
  let across = 0
  let relief = 0

  for (let y = 0; y < height; y++) {
    across += Math.abs(shade(0, y) - shade(width - 1, y))
    relief += Math.abs(shade(0, y) - shade(Math.floor(width / 4), y))
  }

  expect(across).toBeLessThan(relief / 4)
})

const SIZE = 768

/** How wide what crosses a circle around the middle of a round body is. */
const widthsOf = (finish: BotijoOptions['finish'], radii: number[]) => {
  const { pixels } = new Resvg(
    renderBotijo({ name: 'lia', shape: 'circle', finish, size: SIZE }),
  ).render()

  return radii.map((radius) => {
    let pieces = 0
    let filled = 0
    let isInside = false

    for (let spot = 0; spot < 4000; spot++) {
      const angle = (spot / 4000) * TAU
      const x = Math.round(((50 + Math.cos(angle) * radius) * SIZE) / 100)
      const y = Math.round(((50 + Math.sin(angle) * radius) * SIZE) / 100)
      const isFilled = pixels[(y * SIZE + x) * 4 + 3]! > 100

      if (isFilled) filled++
      if (isFilled && !isInside) pieces++

      isInside = isFilled
    }

    return { pieces, width: ((filled / 4000) * TAU * radius) / pieces }
  })
}

test('Should grow fine fibres on the edge of fuzz, and tips on plush', () => {
  const [fibre, end] = widthsOf('fuzz', [41, 43])
  const [hair, tip] = widthsOf('plush', [41, 43])

  // Loose ones all around, instead of a solid edge.
  expect(fibre!.pieces).toBeGreaterThan(hair!.pieces * 2)
  expect(fibre!.width).toBeLessThan(0.5)
  expect(end!.width).toBeGreaterThan(fibre!.width * 0.4)
  expect(tip!.width).toBeLessThan(hair!.width * 0.2)
})
