// @vitest-environment node
import { expect, test } from 'vitest'
import { CATALOG, botijoDataUri, renderBotijo } from '../src/index.ts'
import type { BotijoOptions } from '../src/options.ts'
import { boxOf, spotsOf } from './helpers.ts'

const idOf = (svg: string) => svg.match(/id="([^"]+)-c"/)![1]

const sceneOf = (options: BotijoOptions): string => {
  return renderBotijo(options).replace(/^<svg[^>]+>/, '')
}

const eyeOf = (options: BotijoOptions) => {
  const [, path] = renderBotijo(options).match(/data-b="eyeR" d="([^"]+)"/)!

  return boxOf(spotsOf(path!))
}

test('Should render a standalone image without a browser', () => {
  const svg = renderBotijo({ name: 'ada', size: 128 })

  expect(typeof document).toBe('undefined')
  expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/)
  expect(svg).toContain('width="128" height="128"')
  expect(svg.endsWith('</svg>')).toBe(true)
})

test('Should always draw the same bot for the same options', () => {
  expect(renderBotijo({ name: 'ada' })).toBe(renderBotijo({ name: 'ada' }))
  expect(renderBotijo({ name: 'ada' })).not.toBe(renderBotijo({ name: 'bob' }))
})

test.each(CATALOG.finish)(
  'Should give every part of a %s image an id of its own',
  (finish) => {
    for (const size of [24, 96]) {
      const svg = renderBotijo({ finish, size, badge: 'dot', shadow: true })
      const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id)
      const used = [...svg.matchAll(/(?:url\(|href=")#([^)"]+)/g)]

      // Browsers take the first one that has an id. Other programs, the last.
      expect(new Set(ids).size).toBe(ids.length)
      expect(ids).toEqual(expect.arrayContaining(used.map(([, id]) => id)))
    }
  },
)

test('Should be decorative until it has a label', () => {
  const decorative = renderBotijo()
  const labelled = renderBotijo({ label: 'Ada' })

  expect(decorative).toContain('aria-hidden="true"')
  expect(decorative).not.toContain('role=')
  expect(labelled).toContain('role="img" aria-label="Ada"')
  expect(labelled).not.toContain('aria-hidden')
})

test('Should escape whatever ends up in the markup', () => {
  const svg = renderBotijo({
    label: '"><script>alert(1)</script>',
    size: '"><script>',
    color: '"/><script>' as '#fff',
  })

  expect(svg).not.toContain('<script>')
})

test('Should only share ids between identical drawings', () => {
  expect(idOf(renderBotijo({ name: 'ada' }))).toBe(
    idOf(renderBotijo({ name: 'ada', label: 'Ada' })),
  )
  expect(idOf(renderBotijo({ name: 'ada' }))).not.toBe(
    idOf(renderBotijo({ name: 'ada', state: 'happy' })),
  )
})

test('Should fit in a data URI', () => {
  const uri = botijoDataUri({ name: 'ada' })
  const [scheme, body] = uri.split(',')

  expect(scheme).toBe('data:image/svg+xml')
  expect(decodeURIComponent(body!)).toBe(renderBotijo({ name: 'ada' }))
})

test('Should honour the level in a still image', () => {
  expect(renderBotijo({ state: 'speaking', level: 0 })).not.toBe(
    renderBotijo({ state: 'speaking', level: 1 }),
  )
})

test('Should leave room for whatever is out of the box', () => {
  expect(renderBotijo({ shape: 'triangle', state: 'sleeping' })).toMatch(
    /viewBox="-[\d.]+ -[\d.]+ (1[01]\d) \1"/,
  )
  expect(renderBotijo({ shape: 'circle' })).toContain('viewBox="0 0 100 100"')
})

test('Should look at a point, counted from its own top left corner', () => {
  const middle = eyeOf({ size: 100, lookAt: { x: 50, y: 50 } })
  const right = eyeOf({ size: 100, lookAt: { x: 99, y: 50 } })
  const above = eyeOf({ size: 100, lookAt: { x: 50, y: 1 } })

  expect(right.x).toBeGreaterThan(middle.x + 5)
  expect(right.y).toBeCloseTo(middle.y, 0)
  expect(above.y).toBeLessThan(middle.y - 5)
  expect(above.x).toBeCloseTo(middle.x, 0)
})

test('Should look the same way at any size', () => {
  expect(sceneOf({ size: 300, lookAt: { x: 270, y: 30 } })).toBe(
    sceneOf({ size: 100, lookAt: { x: 90, y: 10 } }),
  )
})

test('Should count in pixels of the default size when it has no other', () => {
  const lookAt = { x: 200, y: 10 }
  const byDefault = sceneOf({ lookAt })

  expect(sceneOf({ lookAt, size: 64 })).toBe(byDefault)
  expect(sceneOf({ lookAt, size: '64' })).toBe(byDefault)
  expect(sceneOf({ lookAt, size: '3em' })).toBe(byDefault)
  expect(sceneOf({ lookAt, size: Number.NaN })).toBe(byDefault)
  expect(sceneOf({ lookAt, size: 200 })).not.toBe(byDefault)
})

test('Should look where a function says, and also in a data URI', () => {
  const lookAt = { x: 200, y: 10 }
  const image = renderBotijo({ lookAt })

  expect(renderBotijo({ lookAt: () => lookAt })).toBe(image)
  expect(botijoDataUri({ lookAt })).toContain(encodeURIComponent(image))
})

test('Should look ahead when there is nowhere to look in a drawing', () => {
  const ahead = renderBotijo()
  const image = {
    x: 200,
    y: 10,
    getBoundingClientRect: () => ({ left: 200, top: 10 }),
  } as unknown as Element

  for (const lookAt of [
    null,
    undefined,
    () => null,
    () => undefined,
    { x: Number.NaN, y: 10 },
    { x: 10, y: Infinity },
    image,
  ]) {
    expect(renderBotijo({ lookAt })).toBe(ahead)
  }
})

test.each([
  ['gloss', 0],
  ['line', 2.5],
  ['pearl', 0],
  ['plush', 6.8],
  ['crochet', 1],
  ['fuzz', 6],
] as const)(
  'Should keep the tip of a jumping star in its %s image',
  (finish, margin) => {
    const svg = renderBotijo({
      name: 'h',
      shape: 'star',
      state: 'excited',
      size: 200,
      finish,
    })
    const [, top] = svg
      .match(/viewBox="([^"]+)"/)![1]!
      .split(' ')
      .map(Number)
    const [, jump] = svg.match(
      /data-b="bot" transform="translate\([^ ]+ ([^)]+)\)"/,
    )!
    const outline = svg.match(/data-b="skin"[^>]* d="([^"]+)"/)![1]!
    const tip = Math.min(...spotsOf(outline).map(([, y]) => y)) + Number(jump)

    expect(tip).toBeLessThan(0)
    expect(top).toBeLessThanOrEqual(tip - margin + 0.01)
  },
)
