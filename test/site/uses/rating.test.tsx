import { act } from 'react'
import { expect, test } from 'vitest'
import { Rating } from '../../../site/src/uses/rating.tsx'
import { bring, place } from './bring.tsx'

const visit = (moving = false) => {
  const page = bring(<Rating />, moving)
  const slider = page.host.querySelector('input')!

  return {
    ...page,
    slider,
    verdict: (): string => page.text('.verdict'),
    face: (): string => page.host.querySelector('svg')!.innerHTML,
    slide: (value: number): void => {
      act(() => {
        Reflect.set(HTMLInputElement.prototype, 'value', `${value}`, slider)
        slider.dispatchEvent(new Event('input', { bubbles: true }))
      })
    },
  }
}

test('Should start in the middle', () => {
  const { slider, verdict } = visit()

  expect(slider.value).toBe('2')
  expect(verdict()).toBe('Fine')
})

test('Should put another face and another word to every answer', () => {
  const { slider, verdict, face, slide } = visit()
  const answers = [0, 1, 2, 3, 4].map((value) => {
    slide(value)
    expect(slider.getAttribute('aria-valuetext')).toBe(verdict())

    return { word: verdict(), face: face() }
  })

  expect(answers.map(({ word }) => word)).toEqual([
    'Awful',
    'Bad',
    'Fine',
    'Good',
    'Wonderful',
  ])
  expect(new Set(answers.map((answer) => answer.face)).size).toBe(5)
})

test('Should look at the knob when it moves, and then at the visitor', () => {
  const { host, gaze, slide, wait } = visit(true)

  place(host.querySelector('.dial span')!, 'right')
  wait(1)
  const ahead = gaze()

  slide(1)
  slide(2)
  wait(0.6)
  const looking = gaze()

  expect(looking).toBeGreaterThan(ahead + 8)
  wait(2)
  expect(gaze()).toBeLessThan(looking - 8)
})
