import { flushSync, mount, unmount } from 'svelte'
import { createAttachmentKey } from 'svelte/attachments'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { COLORS } from '../../src/index.ts'
import type { BotijoProps } from '../../src/svelte/index.ts'
import { Botijo } from '../../src/svelte/index.ts'
import type { FakeScreen } from '../helpers.ts'
import { fakeScreen, frames, numbersOf } from '../helpers.ts'

interface Scene {
  readonly svg: SVGSVGElement
  readonly bot: Botijo
}

let bots: Botijo[]
let host: HTMLElement
let screen: FakeScreen

const render = (props: BotijoProps): Scene => {
  const bot = mount(Botijo, { target: host, props })

  bots.push(bot)
  flushSync()

  return { bot, svg: host.querySelector('svg')! }
}

const clear = async (): Promise<void> => {
  await Promise.all(bots.splice(0).map((bot) => unmount(bot)))
}

const eyeOf = (svg: SVGSVGElement): number => {
  const eye = svg.querySelector('[data-b=eyeR]')!

  return numbersOf(eye.getAttribute('d')!)[0]!
}

beforeEach(() => {
  bots = []
  screen = fakeScreen()
  host = document.createElement('div')
  document.body.append(host)
})

afterEach(async () => {
  await clear()
  host.remove()
  vi.useRealTimers()
})

test('Should draw a bot of the given size', () => {
  const { svg } = render({ name: 'ada', size: 96 })

  expect(svg.getAttribute('width')).toBe('96')
  expect(svg.querySelector('[data-b=skin]')).not.toBeNull()
})

test('Should pass everything else to the svg', () => {
  const handleClick = vi.fn<() => void>()
  const { svg } = render({
    name: 'ada',
    id: 'bot',
    class: ['avatar', { big: true, small: false }],
    onclick: handleClick,
  })

  svg.dispatchEvent(new MouseEvent('click', { bubbles: true }))

  expect(svg.id).toBe('bot')
  expect(svg.getAttribute('class')).toBe('avatar big')
  expect(svg.hasAttribute('name')).toBe(false)
  expect(handleClick).toHaveBeenCalledOnce()
})

test('Should run the attachments put on it', async () => {
  const detach = vi.fn<() => void>()
  const attach = vi.fn<(svg: SVGSVGElement) => () => void>(() => detach)
  const { svg } = render({ name: 'ada', [createAttachmentKey()]: attach })

  expect(attach).toHaveBeenCalledOnce()
  expect(attach.mock.lastCall![0]).toBe(svg)

  await clear()

  expect(detach).toHaveBeenCalledOnce()
})

test('Should be named by its label or by aria-label', () => {
  const props = $state<BotijoProps>({ label: 'Ada' })
  const { svg } = render(props)

  expect(svg.getAttribute('role')).toBe('img')
  expect(svg.getAttribute('aria-label')).toBe('Ada')

  delete props.label
  props['aria-label'] = 'Grace'
  flushSync()

  expect(svg.getAttribute('role')).toBe('img')
  expect(svg.getAttribute('aria-label')).toBe('Grace')
  expect(svg.hasAttribute('aria-hidden')).toBe(false)
})

test('Should come to life and react to new props', () => {
  const props = $state<BotijoProps>({ name: 'ada', color: 'sky' })
  const { svg } = render(props)

  screen.show(true)
  frames(5)
  Object.assign(props, { color: 'cherry', size: 32 })
  flushSync()
  frames(60)

  expect(svg.getAttribute('width')).toBe('32')
  expect(svg.innerHTML).toContain(COLORS.cherry)
})

test('Should go back to the default when an option goes away', () => {
  const props = $state<BotijoProps>({ size: 96, shadow: true })
  const { svg } = render(props)

  delete props.size
  props.shadow = undefined
  flushSync()

  expect(svg.getAttribute('width')).toBe('64')
  expect(svg.querySelector('[data-b=shadow]')).toBeNull()
})

test('Should see what changes inside of its options', () => {
  const color = $state<['sky', 'mint' | 'cherry']>(['sky', 'mint'])
  const { svg } = render({ color, animate: false })
  const before = svg.innerHTML

  color[1] = 'cherry'
  flushSync()

  expect(svg.innerHTML).not.toBe(before)
})

test('Should keep its drawing whatever changes', () => {
  const props = $state<BotijoProps>({ name: 'ada', class: 'small' })
  const { svg } = render(props)

  screen.show(true)

  const { firstChild } = svg

  Object.assign(props, { class: 'big', color: 'cherry', state: 'thinking' })
  flushSync()

  expect(svg.getAttribute('class')).toBe('big')
  expect(svg.firstChild).toBe(firstChild)
})

test('Should offer the svg and its gestures', () => {
  const { bot, svg } = render({ name: 'ada', animate: 'hover' })

  screen.show(true)

  const before = svg.innerHTML

  bot.play('nod')
  frames(20)

  expect(bot.element).toBe(svg)
  expect(svg.innerHTML).not.toBe(before)
})

test('Should look where it is told to', () => {
  const { bot, svg } = render({ name: 'ada', state: {} })

  screen.show(true)
  frames(60)

  const ahead = eyeOf(svg)

  bot.lookAt({ x: 900, y: 0 })
  frames(60)

  expect(eyeOf(svg)).toBeGreaterThan(ahead + 4)
})

test('Should follow a spot that moves', () => {
  const lookAt = $state({ x: -900, y: 0 })
  const { svg } = render({ name: 'ada', state: {}, lookAt })

  screen.show(true)
  frames(60)

  const left = eyeOf(svg)

  lookAt.x = 900
  flushSync()
  frames(60)

  expect(eyeOf(svg)).toBeGreaterThan(left + 8)
})

test('Should read a level given as a function on every frame', () => {
  const level = vi.fn<() => number>(() => 0.5)

  render({ state: 'speaking', level })
  screen.show(true)
  level.mockClear()
  frames(20)

  expect(level.mock.calls.length).toBeGreaterThanOrEqual(19)
})

test('Should stop when it is unmounted', async () => {
  const { bot } = render({ name: 'ada' })

  expect(screen.observed()).toBe(1)

  await clear()
  bot.play('nod')
  bot.lookAt(null)

  expect(host.innerHTML).toBe('')
  expect(screen.observed()).toBe(0)
  expect(vi.getTimerCount()).toBe(0)
})
