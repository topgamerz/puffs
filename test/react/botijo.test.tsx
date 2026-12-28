import { StrictMode, act, createRef } from 'react'
import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { COLORS } from '../../src/index.ts'
import type { BotijoElement } from '../../src/react/index.ts'
import { Botijo } from '../../src/react/index.ts'
import type { FakeScreen } from '../helpers.ts'
import { fakeScreen, frames } from '../helpers.ts'

let root: Root
let host: HTMLElement
let screen: FakeScreen

const render = (node: ReactNode): SVGSVGElement => {
  act(() => root.render(node))

  return host.querySelector('svg')!
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  screen = fakeScreen()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.useRealTimers()
})

test('Should draw a bot of the given size', () => {
  const svg = render(<Botijo name="ada" size={96} />)

  expect(svg.getAttribute('width')).toBe('96')
  expect(svg.querySelector('[data-b=skin]')).not.toBeNull()
})

test('Should pass everything else to the svg', () => {
  const handleClick = vi.fn<() => void>()
  const svg = render(
    <Botijo name="ada" className="avatar" id="bot" onClick={handleClick} />,
  )

  act(() => svg.dispatchEvent(new MouseEvent('click', { bubbles: true })))

  expect(svg.id).toBe('bot')
  expect(svg.getAttribute('class')).toBe('avatar')
  expect(svg.hasAttribute('name')).toBe(false)
  expect(handleClick).toHaveBeenCalledOnce()
})

test('Should be named by its label or by aria-label', () => {
  const labelled = render(<Botijo label="Ada" />)

  expect(labelled.getAttribute('role')).toBe('img')
  expect(labelled.getAttribute('aria-label')).toBe('Ada')

  const aria = render(<Botijo aria-label="Grace" />)

  expect(aria.getAttribute('aria-label')).toBe('Grace')
  expect(aria.hasAttribute('aria-hidden')).toBe(false)
})

test('Should come to life and react to new props', () => {
  const svg = render(<Botijo name="ada" color="sky" />)

  act(() => screen.show(true))
  frames(5)
  render(<Botijo name="ada" color="cherry" size={32} />)
  frames(60)

  expect(svg.getAttribute('width')).toBe('32')
  expect(svg.innerHTML).toContain(COLORS.cherry)
})

test('Should keep its drawing when the parent renders again', () => {
  const svg = render(<Botijo name="ada" />)
  const { firstChild } = svg

  render(<Botijo name="ada" />)

  expect(svg.firstChild).toBe(firstChild)
})

test('Should offer the svg and its gestures through the ref', () => {
  const ref = createRef<BotijoElement>()
  const svg = render(<Botijo ref={ref} name="ada" animate="hover" />)

  act(() => screen.show(true))

  const before = svg.innerHTML

  ref.current!.play('nod')
  frames(20)

  expect(ref.current).toBe(svg)
  expect(svg.innerHTML).not.toBe(before)
})

test('Should survive strict mode and unmounting', () => {
  render(
    <StrictMode>
      <Botijo name="ada" />
    </StrictMode>,
  )

  expect(screen.observed()).toBe(1)

  act(() => root.render(null))

  expect(screen.observed()).toBe(0)
  expect(vi.getTimerCount()).toBe(0)
})
