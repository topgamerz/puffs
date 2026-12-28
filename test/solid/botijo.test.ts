import { createComponent, Loading, render as renderSolid } from '@solidjs/web'
import { createMemo, createSignal, flush, merge, onSettled } from 'solid-js'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { COLORS } from '../../src/index.ts'
import type { BotijoElement, BotijoProps } from '../../src/solid/index.ts'
import { Botijo } from '../../src/solid/index.ts'
import type { FakeScreen } from '../helpers.ts'
import { fakeScreen, frames, numbersOf } from '../helpers.ts'

let dispose: () => void
let host: HTMLElement
let screen: FakeScreen

const render = (props: BotijoProps): SVGSVGElement => {
  dispose = renderSolid(() => createComponent(Botijo, props), host)

  return host.querySelector('svg')!
}

beforeEach(() => {
  screen = fakeScreen()
  host = document.createElement('div')
  document.body.append(host)
})

afterEach(() => {
  dispose()
  host.remove()
  vi.useRealTimers()
})

test('Should draw a bot of the given size', () => {
  const svg = render({ name: 'ada', size: 96 })

  expect(svg.getAttribute('width')).toBe('96')
  expect(svg.querySelector('[data-b=skin]')).not.toBeNull()
})

test('Should pass everything else to the svg', () => {
  const handleClick = vi.fn<() => void>()
  const svg = render({
    name: 'ada',
    id: 'bot',
    class: ['avatar', { busy: true }],
    style: { color: 'red' },
    onClick: handleClick,
  })

  svg.dispatchEvent(new MouseEvent('click', { bubbles: true }))

  expect(svg.id).toBe('bot')
  expect(svg.getAttribute('class')).toBe('avatar busy')
  expect(svg.style.color).toBe('red')
  expect(svg.hasAttribute('name')).toBe(false)
  expect(handleClick).toHaveBeenCalledOnce()
})

test('Should never create the children it has no place for', () => {
  const createChildren = vi.fn<() => string>()
  const props = {
    name: 'ada',
    get children() {
      return createChildren()
    },
  }

  render(props)

  expect(createChildren).not.toHaveBeenCalled()
})

test('Should be named by its label', () => {
  const svg = render({ label: 'Ada' })

  expect(svg.getAttribute('role')).toBe('img')
  expect(svg.getAttribute('aria-label')).toBe('Ada')
})

test('Should be named by aria-label', () => {
  const svg = render({ 'aria-label': 'Grace' })

  expect(svg.getAttribute('aria-label')).toBe('Grace')
  expect(svg.hasAttribute('aria-hidden')).toBe(false)
})

test('Should stay out of the way when aria-label is false', () => {
  const svg = render({ 'aria-label': false })

  expect(svg.hasAttribute('aria-label')).toBe(false)
  expect(svg.getAttribute('aria-hidden')).toBe('true')
})

test('Should come to life and follow its signals', () => {
  const [color, setColor] = createSignal<BotijoProps['color']>('sky')
  const [size, setSize] = createSignal(96)
  const svg = render({
    name: 'ada',
    get color() {
      return color()
    },
    get size() {
      return size()
    },
  })

  screen.show(true)
  frames(5)
  setColor('cherry')
  setSize(32)
  flush()
  frames(60)

  expect(host.querySelector('svg')).toBe(svg)
  expect(svg.getAttribute('width')).toBe('32')
  expect(svg.innerHTML).toContain(COLORS.cherry)
})

test('Should keep its drawing when its state changes', () => {
  const [state, setState] = createSignal<BotijoProps['state']>('idle')
  const svg = render({
    name: 'ada',
    get state() {
      return state()
    },
  })
  const { firstChild } = svg

  screen.show(true)
  setState('thinking')
  flush()
  frames(5)

  expect(svg.firstChild).toBe(firstChild)
})

test('Should forget an option that goes away', () => {
  const [extra, setExtra] = createSignal<BotijoProps>({ color: 'cherry' })
  const svg = render(merge({ name: 'ada' }, extra))

  screen.show(true)
  setExtra({})
  flush()
  frames(60)

  expect(svg.innerHTML).not.toContain(COLORS.cherry)
  expect(svg.querySelector('[data-b=skin]')).not.toBeNull()
})

test('Should give its svg to every kind of ref', () => {
  const [picked, setPicked] = createSignal<BotijoElement>()
  const first = vi.fn<(bot: BotijoElement) => void>()
  const second = vi.fn<(bot: BotijoElement) => void>()
  const svg = render({ ref: [first, [setPicked, undefined, second]] })

  flush()

  expect(first).toHaveBeenCalledExactlyOnceWith(svg)
  expect(second).toHaveBeenCalledExactlyOnceWith(svg)
  expect(picked()).toBe(svg)
})

test('Should offer its gestures when the parent is ready', () => {
  let bot: BotijoElement | undefined
  let offered: string | undefined
  const Parent = () => {
    onSettled(() => {
      offered = typeof bot?.play
    })

    return createComponent(Botijo, {
      name: 'ada',
      animate: 'hover',
      ref: (element) => {
        bot = element
      },
    })
  }

  dispose = renderSolid(() => createComponent(Parent, {}), host)
  screen.show(true)

  const before = bot!.innerHTML

  bot!.play('nod')
  frames(20)

  expect(offered).toBe('function')
  expect(bot!.innerHTML).not.toBe(before)
})

test('Should look where the ref tells it to', () => {
  let bot: BotijoElement | undefined
  const svg = render({
    name: 'ada',
    state: {},
    ref: (element) => {
      bot = element
    },
  })
  const eye = svg.querySelector('[data-b=eyeR]')!

  screen.show(true)
  frames(60)

  const [ahead] = numbersOf(eye.getAttribute('d')!)

  bot!.lookAt({ x: 900, y: 0 })
  frames(60)

  expect(numbersOf(eye.getAttribute('d')!)[0]).toBeGreaterThan(ahead! + 4)
})

test('Should read a level by itself without complaints', () => {
  const complain = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const [level] = createSignal(0.5)
  const [state, setState] = createSignal<BotijoProps['state']>('idle')
  const svg = render({
    level,
    animate: false,
    get state() {
      return state()
    },
  })
  const before = svg.innerHTML

  setState('speaking')
  flush()

  expect(svg.innerHTML).not.toBe(before)
  expect(complain).not.toHaveBeenCalled()
})

test('Should start when an option that was on its way arrives', async () => {
  const handleRef = vi.fn<(bot: BotijoElement) => void>()
  const Parent = () => {
    const color = createMemo(async () => Promise.resolve('cherry' as const))

    return createComponent(Loading, {
      fallback: 'one moment',
      get children() {
        return createComponent(Botijo, {
          ref: handleRef,
          get color() {
            return color()
          },
        })
      },
    })
  }

  dispose = renderSolid(() => createComponent(Parent, {}), host)

  expect(host.textContent).toBe('one moment')
  expect(handleRef).not.toHaveBeenCalled()

  await vi.waitFor(() => expect(handleRef).toHaveBeenCalledOnce())

  const svg = host.querySelector('svg')!

  expect(handleRef).toHaveBeenCalledWith(svg)
  expect(svg.innerHTML).toContain(COLORS.cherry)
  expect(screen.observed()).toBe(1)
})

test('Should stop when it goes away', () => {
  render({ name: 'ada' })

  expect(screen.observed()).toBe(1)

  dispose()

  expect(screen.observed()).toBe(0)
  expect(vi.getTimerCount()).toBe(0)
})
