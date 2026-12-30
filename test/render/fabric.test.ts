import { Resvg } from '@resvg/resvg-js'
import { expect, test } from 'vitest'
import { renderBotijo } from '../../src/render-string.ts'

test.each([24, 128])(
  'Should join the crochet rows and columns at %i px',
  (size) => {
    const svg = new DOMParser().parseFromString(
      renderBotijo({ finish: 'crochet', size }),
      'image/svg+xml',
    )

    // Unroll one repeat onto grey paper. A cut through the yarn shows up as a
    // jump in brightness between opposite edges, even if the pieces touch.
    const tile = svg.querySelector('pattern')!
    const box = tile.getAttribute('viewBox')
    const defs = svg.querySelector('defs')!.outerHTML
    const swatch = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${defs}${tile.innerHTML}</svg>`
    const { pixels, width, height } = new Resvg(swatch, {
      background: '#999',
      fitTo: { mode: 'zoom', value: 3 },
    }).render()
    const shade = (x: number, y: number) => pixels[(y * width + x) * 4]!
    // The seam should be much fainter than the relief half a tile away.
    let across = 0
    let acrossRelief = 0
    let down = 0
    let downRelief = 0

    for (let y = 0; y < height; y++) {
      across += Math.abs(shade(0, y) - shade(width - 1, y))
      acrossRelief += Math.abs(shade(0, y) - shade(Math.floor(width / 2), y))
    }
    for (let x = 0; x < width; x++) {
      down += Math.abs(shade(x, 0) - shade(x, height - 1))
      downRelief += Math.abs(shade(x, 0) - shade(x, Math.floor(height / 2)))
    }

    expect(across).toBeLessThan(acrossRelief / 4)
    expect(down).toBeLessThan(downRelief / 4)
  },
)

/** Trace the half-opaque edge along the middle third of a round body. */
const edgeOf = (finish: 'fuzz' | 'plush') => {
  const size = 384
  const svg = renderBotijo({ name: 'lia', shape: 'circle', finish, size })
  const { pixels } = new Resvg(svg).render()
  const rows = size / 3
  let previous = 0
  let travel = 0
  let soft = 0

  for (let y = rows; y < rows * 2; y++) {
    let edge = 0

    for (let x = size / 2; x < size; x++) {
      const alpha = pixels[(y * size + x) * 4 + 3]!

      if (alpha >= 128) edge = x
      if (alpha > 15 && alpha < 240) soft++
    }

    if (previous) travel += Math.abs(edge - previous)
    previous = edge
  }

  return { travel, fade: soft / rows }
}

test('Should soften the edge of fuzz and leave the long tips to plush', () => {
  const fuzz = edgeOf('fuzz')
  const plush = edgeOf('plush')

  expect(fuzz.fade).toBeGreaterThan(3)
  expect(fuzz.travel).toBeLessThan(plush.travel / 3)
})
