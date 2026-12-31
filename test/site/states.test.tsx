import type { BotijoElement } from 'botijo/react'
import { act } from 'react'
import type { Root } from 'react-dom/client'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { GROUPS, MOVES, VERBS } from '../../site/src/expressions.ts'
import { Moving } from '../../site/src/parts/bot.tsx'
import { States } from '../../site/src/sections/states.tsx'
import { CATALOG } from '../../src/catalog.ts'
import { botijoDataUri } from '../../src/render-string.ts'
import type { FakeScreen } from '../helpers.ts'
import { boxOf, fakeScreen, frames, spotsOf } from '../helpers.ts'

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

const click = (selector: string, name: string): void => {
  const target = [...host.querySelectorAll<HTMLElement>(selector)].find(
    ({ textContent }) => textContent === name,
  )!

  act(() => target.click())
}

const open = (tab: string): void => click('[role=tab]', tab)
const perform = (verb: string): void => click('.moves button', verb)
const pick = (state: string): void => {
  act(() =>
    host.querySelector<HTMLInputElement>(`input[value=${state}]`)!.click(),
  )
}

const textOf = (selector: string): string | null | undefined => {
  return host.querySelector(selector)?.textContent
}

const choices = (): string[] => {
  return [...host.querySelectorAll('.specimens > :is(label, button)')].map(
    ({ textContent }) => textContent,
  )
}

/** How tall both eyes of the performer are. */
const eyes = (): number[] => {
  return ['eyeL', 'eyeR'].map((eye) => {
    const path = host.querySelector(`.performer [data-b=${eye}]`)!

    return boxOf(spotsOf(path.getAttribute('d')!)).height
  })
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

test('Should have every state in a single tab', () => {
  render(true)
  const found = GROUPS.flatMap(({ name }) => {
    open(name)

    return choices()
  })

  expect(found.sort()).toEqual([...CATALOG.state].sort())
})

test('Should have something chosen as soon as you open a tab', () => {
  render(true)

  for (const { name, states } of GROUPS) {
    open(name)

    expect(textOf('.performer h3')).toBe(states[0])
    expect(textOf('.specimens label:has(:checked)')).toBe(states[0])
    expect(textOf('.state-code code')).toContain(`state="${states[0]}"`)
  }

  open('Gestures')

  expect(choices()).toEqual(VERBS)
  expect(textOf('.performer h3')).toBe(VERBS[0])
  expect(textOf('.moves [aria-current=true]')).toBe(VERBS[0])
})

test('Should put the performer in the state you pick', () => {
  render(true)
  open('At work')
  pick('reading')

  expect(textOf('.performer h3')).toBe('reading')
  expect(textOf('.performer figcaption p')).toBe(
    'Follows each line across the page.',
  )
  expect(textOf('.state-code code')).toContain('state="reading"')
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
        : [bot.closest('label')!.textContent],
    )
  }

  expect(moving()).toEqual(['happy'])
  pick('love')
  frames(180)
  expect(moving()).toEqual(['love'])
  previews[0]!.dispatchEvent(new PointerEvent('pointerenter'))
  expect(moving()).toEqual(['happy', 'love'])
  render(false)
  expect(moving()).toEqual([])
})

test('Should save the performer as you see it', () => {
  const save = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue()

  render(true)
  pick('shy')
  click('.save', 'Save SVG')
  const [link] = save.mock.contexts as HTMLAnchorElement[]

  expect(link?.download).toBe('botijo.svg')
  expect(link?.href).toBe(
    botijoDataUri({ name: 'ada', state: 'shy', size: 512 }),
  )
})

test('Should have the performer act and show how to ask for it', () => {
  render(true)
  open('Gestures')
  const performer = host.querySelector<BotijoElement>('.performer svg')!
  const play = vi.spyOn(performer, 'play')

  perform('wink')

  expect(play).toHaveBeenCalledExactlyOnceWith('wink')
  expect(textOf('.performer h3')).toBe('wink')
  expect(textOf('.performer figcaption p')).toBe(MOVES.wink.does)
  expect(textOf('.state-code code')).toBe("botijo.play('wink')")
})

test('Should wake up the performer for a gesture and go back to a state', () => {
  render(true)
  screen.show(true)
  open('Status')
  pick('sleeping')
  frames(120)
  const [asleep] = eyes()
  open('Gestures')
  frames(120)

  expect(eyes()[0]).toBeGreaterThan(asleep! * 1.5)
  open('Status')
  pick('sleeping')
  expect(textOf('.state-code code')).toContain('state="sleeping"')
  expect(host.querySelector('.moves')).toBeNull()
})

test('Should try a gesture on its preview while a mouse is over it', () => {
  render(true)
  screen.show(true)
  open('Gestures')
  screen.show(true)
  const spin = [...host.querySelectorAll('.moves button')].at(
    VERBS.indexOf('spin'),
  )!
  const drawing = (): string => spin.querySelector('svg')!.innerHTML
  const point = (type: string, pointerType: string): void => {
    act(() => {
      spin.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType }))
    })
    frames(10)
  }
  const still = drawing()

  point('pointerover', 'touch')
  expect(drawing()).toBe(still)
  point('pointerout', 'touch')
  point('pointerover', 'mouse')
  expect(drawing()).not.toBe(still)
  point('pointerout', 'mouse')
  const after = drawing()
  frames(10)
  expect(drawing()).toBe(after)
})

test('Should hold the pose of a gesture while motion is paused', () => {
  const save = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue()

  render(false)
  open('Gestures')
  perform('wink')
  const [left, right] = eyes()

  expect(Math.min(left!, right!)).toBeLessThan(Math.max(left!, right!) / 2)
  click('.save', 'Save SVG')
  const [link] = save.mock.contexts as HTMLAnchorElement[]
  expect(link?.href).toBe(
    botijoDataUri({ name: 'ada', state: MOVES.wink.still, size: 512 }),
  )
})

const space = (): string | undefined =>
  host.querySelector<HTMLElement>('.state-code')!.dataset.example

test('Should reserve the same space for the longest state', () => {
  render(true)
  const sample = space()
  expect(sample).toContain('name="ada"')

  for (const { name, states } of GROUPS) {
    open(name)

    for (const state of states) {
      pick(state)
      const code = textOf('.state-code code')!

      expect(code).toContain(`state="${state}"`)
      expect(space()).toBe(sample)
      expect(sample!.length).toBeGreaterThanOrEqual(code.length)
    }
  }
})
