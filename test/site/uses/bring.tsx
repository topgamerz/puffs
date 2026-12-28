import type { ReactElement } from 'react'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { onTestFinished, vi } from 'vitest'
import { Moving } from '../../../site/src/parts/bot.tsx'
import { boxOf, fakeScreen, spotsOf } from '../../helpers.ts'

const STEP = 50

const PEN = {
  font: '',
  measureText: (text: string) => ({ width: text.length }),
}

/** Puts an element far to the left of the window, or far to the right. */
export const place = (element: Element, side: 'left' | 'right'): void => {
  const x = side === 'left' ? -900 : 900

  element.getBoundingClientRect = () => new DOMRect(x, 0, 10, 10)
  Object.defineProperty(element, 'offsetWidth', { value: 10 })
}

/**
 * Puts something on the page, in sight, with the hands of a visitor. Unless
 * it is moving, it is as somebody who prefers less motion would find it.
 */
export const bring = (piece: ReactElement, moving = false) => {
  const host = document.createElement('div')
  const root = createRoot(host)

  fakeScreen().preferStillness(!moving)
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('IntersectionObserver', undefined)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    PEN as CanvasRenderingContext2D,
  )
  document.body.append(host)
  act(() => root.render(<Moving value={moving}>{piece}</Moving>))
  onTestFinished(() => {
    act(() => root.unmount())
    host.remove()
    vi.useRealTimers()
  })

  const button = (name: string): HTMLButtonElement => {
    return [...host.querySelectorAll('button')].find((candidate) => {
      const label = candidate.getAttribute('aria-label')

      return (label ?? candidate.textContent) === name
    })!
  }

  const field = (label: string): HTMLInputElement => {
    const named = [...host.querySelectorAll('label')].find((candidate) => {
      return candidate.textContent === label
    })

    return named!.control as HTMLInputElement
  }

  return {
    host,
    button,
    field,
    text: (selector: string): string => {
      return host.querySelector(selector)!.textContent
    },
    press: (name: string): void => {
      act(() => button(name).click())
    },
    write: (label: string, value: string): void => {
      act(() => {
        field(label).focus()
        Reflect.set(HTMLInputElement.prototype, 'value', value, field(label))
        field(label).dispatchEvent(new Event('input', { bubbles: true }))
      })
    },
    /** Where a bot looks: more to the right, the higher the number. */
    gaze: (selector = 'svg'): number => {
      const eye = host.querySelector(`${selector} [data-b=eyeR]`)!

      return boxOf(spotsOf(eye.getAttribute('d')!)).x
    },
    wait: (seconds: number): void => {
      for (let time = 0; time < seconds * 1000; time += STEP) {
        act(() => {
          vi.advanceTimersByTime(STEP)
        })
      }
    },
  }
}
