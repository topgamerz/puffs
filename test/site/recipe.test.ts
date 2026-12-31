import { expect, test, vi } from 'vitest'
import { FIRST, optionsOf, recipeFor, surprise } from '../../site/src/recipe.ts'
import { jsSnippet, reactElement, vueSnippet } from '../../site/src/snippets.ts'
import { CATALOG, renderBotijo } from '../../src/index.ts'

test('Should reproduce a named bot with just its name and interactions', () => {
  const options = optionsOf(recipeFor('marina'))

  expect(reactElement(options)).toBe(
    '<Botijo name="marina" follow interactive />',
  )
  expect(renderBotijo(options)).toBe(renderBotijo({ name: 'marina' }))
})

test('Should carry both colours and the chosen state into every example and drawing', () => {
  const options = optionsOf({
    ...recipeFor('ada'),
    color: '#7040fe',
    shade: 'peach',
    state: 'happy',
    shadow: true,
    follow: false,
    interactive: false,
  })

  for (const snippet of [reactElement, vueSnippet, jsSnippet]) {
    const text = snippet(options)

    expect(text).toContain("['#7040fe', 'peach']")
    expect(text).toContain('happy')
    expect(text).toContain('shadow')
    expect(text).not.toContain('follow')
    expect(text).not.toContain('interactive')
  }

  expect(renderBotijo(options)).toBe(
    renderBotijo({
      name: 'ada',
      color: ['#7040fe', 'peach'],
      state: 'happy',
      shadow: true,
    }),
  )
})

test.each([0.25, 0.75])(
  'Should pick available colours and leave reset intact at %s',
  (draw) => {
    const before = optionsOf(FIRST)
    vi.spyOn(Math, 'random').mockReturnValue(draw)
    const { shape, color, shade, eyes, finish } = surprise()

    expect(CATALOG.shape).toContain(shape)
    expect(CATALOG.color).toContain(color)
    expect(draw < 0.5 ? ['none'] : CATALOG.color).toContain(shade)
    expect(CATALOG.eyes).toContain(eyes)
    expect(CATALOG.finish).toContain(finish)
    expect(optionsOf(FIRST)).toEqual(before)
  },
)

test('Should specify a custom finish but leave out the default gloss', () => {
  expect(optionsOf(FIRST).finish).toBeUndefined()
  expect(optionsOf({ ...FIRST, finish: 'glass' }).finish).toBe('glass')
})

test('Should export the playback speed only when changed', () => {
  const options = optionsOf({ ...FIRST, speed: 1.25 })

  expect(reactElement(optionsOf(FIRST))).not.toContain('speed')
  expect(reactElement(options)).toContain('speed={1.25}')
  expect(vueSnippet(options)).toContain(':speed="1.25"')
  expect(jsSnippet(options)).toContain('speed: 1.25')
})

test('Should copy the settings of a badge only when there is one', () => {
  const options = optionsOf({
    ...FIRST,
    state: 'warning',
    badge: 'warning',
    badgeCorner: 'top-left',
    badgeColor: '#0ab',
  })

  expect(options.badge).toBe('warning')
  expect(reactElement(options)).toContain('badgeCorner="top-left"')
  expect(vueSnippet(options)).toContain('badgeColor="#0ab"')
  expect(jsSnippet(options)).toContain("state: 'warning'")
  expect(jsSnippet(optionsOf({ ...FIRST, badge: 'dot' }))).toContain(
    "badge: 'dot'",
  )
  const hidden = optionsOf({
    ...FIRST,
    state: 'warning',
    badge: 'none',
    badgeCorner: 'bottom-left',
    badgeColor: '#0ab',
  })
  expect(reactElement(hidden)).toContain('state="warning"')
  expect(reactElement(hidden)).not.toContain('badge')
})
