import { act } from 'react'
import { expect, test, vi } from 'vitest'
import { Shelf } from '../../../site/src/uses/shelf.tsx'
import { bring } from './bring.tsx'

const CARD = 300
const VIEW = 420

const ITEMS = ['One', 'Two', 'Three'].map((name) => {
  const content = (
    <>
      <label>
        Write {name}
        <input />
      </label>
      <button type="button">Open {name}</button>
    </>
  )

  return { name, content }
})

const visit = () => {
  const page = bring(<Shelf items={ITEMS} />)
  const shelf = page.host.querySelector<HTMLElement>('.shelf')!
  const scrollTo = vi.fn<(options: ScrollToOptions) => void>()

  Object.assign(shelf, { scrollTo })
  Object.defineProperty(shelf, 'clientWidth', { value: VIEW })
  Object.defineProperty(shelf, 'scrollWidth', { value: CARD * 3 })

  for (const [index, card] of [...shelf.children].entries()) {
    card.getBoundingClientRect = () => {
      return new DOMRect(20 + index * CARD - shelf.scrollLeft, 0, CARD, 100)
    }
  }

  shelf.style.scrollPaddingLeft = '20px'

  return {
    ...page,
    scrollTo,
    current: (): string => page.text('[aria-selected=true]'),
    swipe: (left: number): void => {
      shelf.scrollLeft = left
      act(() => shelf.dispatchEvent(new Event('scroll')))
    },
  }
}

test('Should bring a card, and only move the shelf', () => {
  const { press, swipe, scrollTo } = visit()

  press('Two')
  expect(scrollTo).toHaveBeenLastCalledWith({ left: CARD })

  swipe(CARD + 70)
  press('One')
  expect(scrollTo).toHaveBeenLastCalledWith({ left: 0 })
})

test('Should bring the card where the focus shows', () => {
  const { field, wait, scrollTo } = visit()

  act(() => field('Write Three').focus())
  wait(0.1)

  expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ left: CARD * 2 })
})

test('Should not move away from under a button that is being pressed', () => {
  const { button, wait, scrollTo } = visit()

  act(() => button('Open Three').focus())
  wait(0.1)

  expect(scrollTo).not.toHaveBeenCalled()
})

test('Should tell which card is in sight', () => {
  const { current, swipe } = visit()

  expect(current()).toBe('One')
  swipe(CARD - 40)
  expect(current()).toBe('Two')
  swipe(90)
  expect(current()).toBe('One')
})

test('Should reach the last card even if it never gets to the start', () => {
  const { current, swipe } = visit()

  swipe(CARD * 3 - VIEW)

  expect(current()).toBe('Three')
})

test('Should move between examples with the keyboard and wrap at both ends', () => {
  const { button, current, scrollTo } = visit()
  const reach = (key: string): string => {
    const pressed = new KeyboardEvent('keydown', { key, bubbles: true })

    act(() => button(current()).dispatchEvent(pressed))
    expect(document.activeElement).toBe(button(current()))

    return current()
  }

  expect(
    ['ArrowLeft', 'ArrowRight', 'End', 'Home', 'ArrowRight', 'a'].map(reach),
  ).toEqual(['Three', 'One', 'Three', 'One', 'Two', 'Two'])
  expect(scrollTo).toHaveBeenCalledTimes(5)
  expect(scrollTo).toHaveBeenLastCalledWith({ left: CARD })
})

test('Should leave only the visible example in the tab order', () => {
  const { host, swipe, button } = visit()
  const visible = (): Element => {
    return host.querySelector('[role=tabpanel]:not([inert])')!
  }

  expect(visible().contains(button('Open One'))).toBe(true)
  expect(button('One').tabIndex).toBe(0)

  swipe(CARD)
  expect(visible().contains(button('Open Two'))).toBe(true)
  expect(visible().getAttribute('aria-hidden')).toBe('false')
  expect(
    host.querySelectorAll('[role=tabpanel][aria-hidden=true]'),
  ).toHaveLength(2)
  expect(button('One').tabIndex).toBe(-1)
  expect(button('Two').tabIndex).toBe(0)
  expect(button('Two').getAttribute('aria-controls')).toBe(visible().id)
})
