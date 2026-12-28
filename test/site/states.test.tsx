import type { BotijoElement } from 'botijo/react'
import { act } from 'react'
import type { Root } from 'react-dom/client'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Moving } from '../../site/src/parts/bot.tsx'
import { States } from '../../site/src/sections/states.tsx'
import { CATALOG } from '../../src/catalog.ts'
import { botijoDataUri } from '../../src/render-string.ts'
import type { FakeScreen } from '../helpers.ts'
import { fakeScreen, frames } from '../helpers.ts'

let host: HTMLElement
let root: Root
let screen: FakeScreen

const render = (moving: boolean): void => {
  act(() =>
    root.render(
      <Moving value={moving}>
        <States name="ada" />
      </Moving>,
    ),
  )
}

const verb = (name: string): HTMLButtonElement => {
  return [...host.querySelectorAll<HTMLButtonElement>('.verbs button')].find(
    ({ textContent }) => textContent === name,
  )!
}

const pick = (state: string): void => {
  act(() =>
    host.querySelector<HTMLInputElement>(`input[value=${state}]`)!.click(),
  )
}

const textOf = (selector: string): string | null | undefined => {
  return host.querySelector(selector)?.textContent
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

test('Should show every state and every gesture', () => {
  render(true)

  expect(
    [...host.querySelectorAll('.specimens label')].map(
      ({ textContent }) => textContent,
    ),
  ).toEqual(CATALOG.state)
  expect(
    [...host.querySelectorAll('.verbs button')].map(
      ({ textContent }) => textContent,
    ),
  ).toEqual(CATALOG.gesture)
})

test('Should put the performer in the state you pick', () => {
  render(true)
  pick('reading')

  expect(textOf('.performer h3')).toBe('reading')
  expect(textOf('.performer figcaption p')).toBe(
    'Follows each line across the page.',
  )
  expect(textOf('.performer .code')).toContain('state="reading"')
})

test('Should animate only the selected and hovered previews while at rest', () => {
  render(true)
  screen.show(true)
  const previews = [...host.querySelectorAll('.specimens svg')]
  const moving = (): string[] => {
    const before = previews.map((bot) => bot.innerHTML)
    frames(10)

    return previews.flatMap((bot, index) =>
      before[index] === bot.innerHTML
        ? []
        : [bot.nextElementSibling!.textContent],
    )
  }

  expect(moving()).toEqual(['happy'])
  pick('thinking')
  frames(180)
  expect(moving()).toEqual(['thinking'])
  previews[0]!.dispatchEvent(new PointerEvent('pointerenter'))
  expect(moving()).toEqual(['idle', 'thinking'])
  render(false)
  expect(moving()).toEqual([])
})

test('Should save the performer as you see it', () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue()

  render(true)
  pick('shy')
  act(() => host.querySelector<HTMLButtonElement>('.save')!.click())
  const [link] = click.mock.contexts as HTMLAnchorElement[]

  expect(link?.download).toBe('botijo.svg')
  expect(link?.href).toBe(
    botijoDataUri({ name: 'ada', state: 'shy', size: 512 }),
  )
})

test('Should have the performer act and show how to ask for it', () => {
  render(true)
  const performer = host.querySelector<BotijoElement>('.performer svg')!
  const play = vi.spyOn(performer, 'play')

  act(() => verb('sneeze').click())

  expect(play).toHaveBeenCalledExactlyOnceWith('sneeze')
  expect(textOf('.gestures code')).toBe("botijo.play('sneeze')")
})

const space = (): string | undefined =>
  host.querySelector<HTMLElement>('.state-code')!.dataset.example

test('Should reserve the same space for the longest state', () => {
  render(true)
  const sample = space()
  expect(sample).toContain('name="ada"')

  pick('idle')
  expect(space()).toBe(sample)
  expect(textOf('.state-code code')).toContain('state="idle"')
  pick('listening')
  expect(space()).toBe(sample)
  expect(sample!.length).toBeGreaterThanOrEqual(
    textOf('.state-code code')!.length,
  )
})

test('Should say why gestures rest while motion is paused', () => {
  render(false)

  expect(host.querySelector<HTMLFieldSetElement>('.verbs')!.disabled).toBe(true)
  expect(verb('spin').matches(':disabled')).toBe(true)
  expect(textOf('.gestures p')).toBe('Gestures Motion paused')
  render(true)
  expect(verb('spin').matches(':disabled')).toBe(false)
  expect(textOf('.gestures p')).toBe('Gestures Play once')
})
