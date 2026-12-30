import type { Gesture } from 'botijo'
import { CATALOG, defineGesture } from 'botijo'
import { act, useState } from 'react'
import { expect, test, vi } from 'vitest'
import { VERBS } from '../../site/src/expressions.ts'
import { Motion } from '../../site/src/parts/motion.tsx'
import { FIRST } from '../../site/src/recipe.ts'
import { bring } from './uses/bring.tsx'

const visit = () => {
  const play = vi.fn<(gesture: Gesture) => void>()
  const Panel = () => {
    const [recipe, setRecipe] = useState(FIRST)
    return (
      <Motion
        recipe={recipe}
        onChange={(change) => setRecipe({ ...recipe, ...change })}
        onPlay={play}
      />
    )
  }
  const page = bring(<Panel />, true)
  const picker = page.host.querySelector<HTMLButtonElement>('.current-state')!
  const reveal = vi.fn<() => void>()
  picker.scrollIntoView = reveal

  return {
    ...page,
    play,
    picker,
    reveal,
    choose: () => act(() => picker.click()),
    state: () => page.text('.current-state strong'),
    fieldOf: (state: string) =>
      page.host.querySelector<HTMLInputElement>(
        `.all-states input[value="${state}"]`,
      )!,
  }
}

test('Should step through both ends of the state list and choose a thumbnail', () => {
  const { state, press, choose, fieldOf, host, picker } = visit()
  expect(state()).toBe('idle')
  press('Previous state')
  expect(state()).toBe(CATALOG.state.at(-1))
  press('Next state')
  expect(state()).toBe('idle')
  choose()
  expect(host.querySelectorAll('.all-states svg')).toHaveLength(
    CATALOG.state.length,
  )
  act(() =>
    fieldOf('love').dispatchEvent(
      new MouseEvent('click', { bubbles: true, detail: 1 }),
    ),
  )
  expect(state()).toBe('love')
  expect(picker.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(picker)
})

test('Should keep the grid open for keyboard changes until Enter or Escape', () => {
  const { choose, fieldOf, picker, state, reveal } = visit()
  const key = (value: string): void => {
    act(() =>
      fieldOf('happy').dispatchEvent(
        new KeyboardEvent('keydown', { key: value, bubbles: true }),
      ),
    )
  }
  choose()
  act(() => fieldOf('happy').click())
  key('ArrowUp')
  expect(state()).toBe('happy')
  expect(picker.getAttribute('aria-expanded')).toBe('true')
  key('Enter')
  expect(document.activeElement).toBe(picker)
  choose()
  key('Escape')
  expect(reveal).toHaveBeenCalledTimes(2)
  expect(picker.getAttribute('aria-expanded')).toBe('false')
})

test('Should time gesture feedback at the chosen speed and keep the underlying state', () => {
  const { host, play, press, state, button, text } = visit()
  const slider = host.querySelector<HTMLInputElement>('input[type=range]')!
  act(() => {
    Reflect.set(HTMLInputElement.prototype, 'value', '2', slider)
    slider.dispatchEvent(new Event('input', { bubbles: true }))
  })
  expect(text('.speed output')).toBe('2×')
  const shadow = host.querySelector<HTMLInputElement>(
    '.behaviours label:last-child input',
  )!
  act(() => shadow.click())
  expect(shadow.checked).toBe(true)
  expect(host.querySelectorAll('.verbs svg')).toHaveLength(VERBS.length)
  press('Next state')
  press('spin')
  expect(play).toHaveBeenCalledExactlyOnceWith('spin')
  expect(button('spin').dataset.playing).toBe('true')
  const gesture = defineGesture({ from: 'spin' })
  act(() => vi.advanceTimersByTime(gesture.seconds * 500 + 2))
  expect(button('spin').dataset.playing).toBe('false')
  expect(text('.gesture-heading code')).toBe("botijo.play('spin')")
  expect(state()).toBe(CATALOG.state[1])
})

test('Should follow the state badge until a different sign or none is chosen', () => {
  const { host, choose, fieldOf, wait } = visit()
  const sample = () => host.querySelector('.current-state [data-b=badge]')
  const pick = (value: string) => {
    act(() =>
      host
        .querySelector<HTMLInputElement>(`.badges input[value="${value}"]`)!
        .click(),
    )
    wait(0.1)
  }

  expect(sample()).toBeNull()
  choose()
  act(() => fieldOf('warning').click())
  wait(0.1)
  const contour = () =>
    sample()!.querySelector('path[id$="-pin"]')!.getAttribute('d')!
  expect(contour().match(/M/g)).toHaveLength(2)
  pick('dot')
  pick('bottom-left')
  pick('honey')
  expect(contour().match(/M/g)).toHaveLength(1)
  expect(sample()!.querySelector('stop[stop-color="#ffc02e"]')).not.toBeNull()
  const thumb = host.querySelector<HTMLImageElement>(
    '.badges label[title=dot] img',
  )
  expect(decodeURIComponent(thumb!.src)).toContain('stop-color="#ffc02e"')
  expect(
    host.querySelector('.badges label[title=bottom-left] input:checked'),
  ).not.toBeNull()
  pick('none')
  expect(sample()).toBeNull()
  expect(host.querySelector('.badges label[title=bottom-left]')).toBeNull()
  pick('auto')
  expect(sample()).not.toBeNull()
})
