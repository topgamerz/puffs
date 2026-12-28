import { expect, test, vi } from 'vitest'
import { attrsOf, optionsOf } from '../../src/svelte/props.ts'

class Cursor {
  x = 1
  y = 2
}

const half = (): number => 0.5

test('Should read nothing but the options to know them', () => {
  const readTitle = vi.fn<() => string>()
  const props = Object.defineProperty({ name: 'ada' }, 'title', {
    enumerable: true,
    get: readTitle,
  })

  expect(optionsOf(props)).toEqual({ name: 'ada' })
  expect(readTitle).not.toHaveBeenCalled()
})

test('Should copy lists and plain objects, at any depth', () => {
  const state = { pose: { open: 0.4 }, tint: ['#fff', 0.5] as const }
  const copy = optionsOf({ state })

  state.pose.open = 1

  expect(copy).toEqual({ state: { pose: { open: 0.4 }, tint: ['#fff', 0.5] } })
})

test('Should leave everything else as it is', () => {
  const cursor = new Cursor()

  expect(optionsOf({ lookAt: cursor }).lookAt).toBe(cursor)
  expect(optionsOf({ lookAt: document.body }).lookAt).toBe(document.body)
  expect(optionsOf({ lookAt: null }).lookAt).toBeNull()
  expect(optionsOf({ level: half }).level).toBe(half)
})

test('Should tell the attributes of the svg from the options', () => {
  const key = Symbol('attachment')
  const attach = vi.fn<() => void>()
  const attrs = attrsOf({ name: 'ada', id: 'bot', size: 8, [key]: attach })

  expect(attrs).toMatchObject({ id: 'bot', width: 8, [key]: attach })
  expect(attrs).not.toHaveProperty('name')
  expect(attrs).not.toHaveProperty('size')
})
