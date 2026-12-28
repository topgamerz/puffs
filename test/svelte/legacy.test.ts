import { readFile } from 'node:fs/promises'
import { flushSync, mount, unmount } from 'svelte'
import { compile } from 'svelte/compiler'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { fakeScreen, frames } from '../helpers.ts'
import Legacy from './legacy.svelte'

type Controls = Record<'nod' | 'rest' | 'blush', () => void>

let app: Controls
let svg: SVGSVGElement

beforeEach(() => {
  const screen = fakeScreen()

  app = mount<object, Controls>(Legacy, { target: document.body })
  svg = document.querySelector('svg')!
  flushSync()
  screen.show(true)
})

afterEach(async () => {
  await unmount(app)
  vi.useRealTimers()
})

test('Should play gestures from a component without runes', () => {
  const before = svg.innerHTML

  app.nod()
  frames(20)

  expect(svg.innerHTML).not.toBe(before)
})

test('Should react to a component without runes', () => {
  expect(svg.getAttribute('width')).toBe('96')

  app.rest()
  flushSync()

  expect(svg.getAttribute('width')).toBe('48')
})

test('Should see what a component without runes changes in place', () => {
  const deep = svg.querySelector('[data-b=deep]')!
  const before = deep.getAttribute('stop-color')

  app.blush()
  flushSync()
  frames(20)

  expect(deep.getAttribute('stop-color')).not.toBe(before)
})

test('Should have runes even in a project that turns them off', async () => {
  const source = await readFile('src/svelte/Botijo.svelte', 'utf8')
  const { metadata } = compile(source, { runes: false })

  expect(metadata.runes).toBe(true)
})
