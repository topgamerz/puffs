import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { App, Ref } from 'vue'
import { createApp, h, nextTick, ref, shallowRef } from 'vue'
import { COLORS } from '../../src/index.ts'
import type { BotijoExposed } from '../../src/vue/index.ts'
import { Botijo } from '../../src/vue/index.ts'
import type { FakeScreen } from '../helpers.ts'
import { fakeScreen, frames, numbersOf } from '../helpers.ts'

interface Scene {
  readonly svg: SVGSVGElement
  readonly props: Ref<Record<string, unknown>>
  readonly bot: Ref<BotijoExposed | undefined>
}

let app: App | undefined
let host: HTMLElement
let screen: FakeScreen

const render = (initial: Record<string, unknown>): Scene => {
  const props = ref<Record<string, unknown>>(initial)
  const bot = shallowRef<BotijoExposed>()

  app = createApp({ render: () => h(Botijo, { ...props.value, ref: bot }) })
  app.mount(host)

  return { svg: host.querySelector('svg')!, props, bot }
}

beforeEach(() => {
  screen = fakeScreen()
  host = document.createElement('div')
  document.body.append(host)
})

afterEach(() => {
  app?.unmount()
  app = undefined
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
  const { svg } = render({ name: 'ada', class: 'avatar', onClick: handleClick })

  svg.dispatchEvent(new MouseEvent('click'))

  expect(svg.getAttribute('class')).toBe('avatar')
  expect(handleClick).toHaveBeenCalledOnce()
})

test('Should not turn missing options into false', () => {
  const { svg } = render({ name: 'ada' })

  screen.show(true)

  const before = svg.innerHTML

  frames(30)

  expect(svg.innerHTML).not.toBe(before)
})

test('Should understand options written as bare attributes', () => {
  const { svg } = render({ name: 'ada', shadow: '' })

  expect(svg.querySelector('[data-b=shadow]')).not.toBeNull()
})

test('Should come to life and react to new props', async () => {
  const { svg, props } = render({ name: 'ada', color: 'sky' })

  screen.show(true)
  frames(5)
  props.value = { name: 'ada', color: 'cherry', size: 32 }
  await nextTick()
  frames(60)

  expect(svg.getAttribute('width')).toBe('32')
  expect(svg.innerHTML).toContain(COLORS.cherry)
})

test('Should offer the svg and its gestures through the ref', () => {
  const { svg, bot } = render({ name: 'ada', animate: 'hover' })

  screen.show(true)

  const before = svg.innerHTML

  bot.value!.play('nod')
  frames(20)

  expect(svg.innerHTML).not.toBe(before)
})

test('Should look where the ref tells it to', () => {
  const { svg, bot } = render({ name: 'ada', state: {} })
  const eye = svg.querySelector('[data-b=eyeR]')!

  screen.show(true)
  frames(60)

  const [ahead] = numbersOf(eye.getAttribute('d')!)

  bot.value!.lookAt({ x: 900, y: 0 })
  frames(60)

  expect(numbersOf(eye.getAttribute('d')!)[0]).toBeGreaterThan(ahead! + 4)
})

test('Should stop when it is unmounted', () => {
  render({ name: 'ada' })

  expect(screen.observed()).toBe(1)

  app!.unmount()
  app = undefined

  expect(screen.observed()).toBe(0)
  expect(vi.getTimerCount()).toBe(0)
})
