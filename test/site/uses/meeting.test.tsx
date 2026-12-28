import { expect, test } from 'vitest'
import { Meeting } from '../../../site/src/uses/meeting.tsx'
import { bring } from './bring.tsx'

const visit = (moving = false) => {
  const page = bring(<Meeting />, moving)

  return {
    ...page,
    speaker: (): string => page.text('[aria-pressed=true]'),
    caption: (): string => page.text('.caption'),
  }
}

test('Should give the floor to anybody', () => {
  const { speaker, caption, press } = visit()

  expect(speaker()).toBe('noor')
  press('zack')

  expect(speaker()).toBe('zack')
  expect(caption()).toContain('Sorry, I was on mute.')
})

test('Should go on by itself, one after another', () => {
  const { speaker, wait } = visit(true)
  const heard = [speaker()]

  for (let step = 0; step < 12 && heard.length < 3; step++) {
    wait(1.5)
    const current = speaker()

    if (current !== heard.at(-1)) heard.push(current)
  }

  expect(heard).toEqual(['noor', 'leo', 'anna'])
})

test('Should wait for the visitor when the page is paused', () => {
  const { speaker, wait } = visit()

  wait(30)

  expect(speaker()).toBe('noor')
})
