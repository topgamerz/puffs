import { createRoot, createSignal, onMount } from 'solid-js-1'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { COLORS } from '../../src/index.ts'
import { createBot } from '../../src/solid/create-bot.ts'
import type { BotijoElement, BotijoProps } from '../../src/solid/index.ts'
import type { FakeScreen } from '../helpers.ts'
import { createSvg, fakeScreen, frames } from '../helpers.ts'

vi.mock('solid-js', async () => import('solid-js-1'))

let screen: FakeScreen

beforeEach(() => {
  screen = fakeScreen()
})

afterEach(() => {
  vi.useRealTimers()
})

test('Should follow its options in Solid 1 too', () => {
  const [color, setColor] = createSignal<BotijoProps['color']>('sky')
  const ref = vi.fn<(bot: BotijoElement) => void>()
  const svg = createSvg()
  const dispose = createRoot((stop) => {
    const { start } = createBot({
      name: 'ada',
      ref,
      get color() {
        return color()
      },
    })

    start(svg)

    return stop
  })

  screen.show(true)
  setColor('cherry')
  frames(60)

  expect(ref).toHaveBeenCalledExactlyOnceWith(svg)
  expect(svg.innerHTML).toContain(COLORS.cherry)

  dispose()

  expect(screen.observed()).toBe(0)
  expect(vi.getTimerCount()).toBe(0)
})

test('Should be ready before the effects of its parent in Solid 1', () => {
  const svg = createSvg()
  const order: string[] = []
  const dispose = createRoot((stop) => {
    onMount(() => order.push('parent'))
    createBot({ name: 'ada', ref: () => order.push('bot') }).start(svg)

    return stop
  })

  dispose()

  expect(order).toEqual(['bot', 'parent'])
})
