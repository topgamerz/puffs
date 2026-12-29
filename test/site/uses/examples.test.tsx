import type { ReactElement } from 'react'
import { act } from 'react'
import { expect, test } from 'vitest'
import { Agent } from '../../../site/src/uses/examples/chat.tsx'
import { List } from '../../../site/src/uses/examples/empty-list.tsx'
import { Meeting } from '../../../site/src/uses/examples/meeting.tsx'
import { Rating } from '../../../site/src/uses/examples/rating.tsx'
import { SignIn } from '../../../site/src/uses/examples/sign-in.tsx'
import { Tour } from '../../../site/src/uses/examples/tour.tsx'
import { Carrier } from '../../../site/src/uses/examples/upload.tsx'
import { bring, place } from './bring.tsx'

const faceOf = (piece: ReactElement): string => {
  return bring(piece).host.querySelector('svg')!.innerHTML
}

const differences = (pieces: readonly ReactElement[]): number => {
  return new Set(pieces.map(faceOf)).size
}

test('Should give an agent a face that reflects the status of a chat', () => {
  const states = ['ready', 'submitted', 'streaming', 'error'] as const

  expect(
    differences(
      states.map((status) => (
        <Agent name="nova" status={status} key={status} />
      )),
    ),
  ).toBe(4)
})

test('Should shut its eyes on the password and open one when it is shown', () => {
  const { host, button, press } = bring(<SignIn step="asking" />)
  const password = host.querySelector<HTMLInputElement>('[name=password]')!
  const face = (): (string | null)[] => {
    return ['eyeL', 'eyeR'].map((eye) =>
      host.querySelector(`svg [data-b=${eye}]`)!.getAttribute('d'),
    )
  }
  const awake = face()

  act(() => password.focus())
  const shy = face()

  expect(shy).not.toEqual(awake)
  act(() => button('Show password').focus())
  expect(face()).toEqual(shy)

  press('Show password')
  expect(password.type).toBe('text')
  expect([awake, shy]).not.toContainEqual(face())

  act(() => button('Hide password').blur())
  expect(face()).toEqual(awake)
})

test('Should leave the caret where it was when the password is shown', () => {
  const { button } = bring(<SignIn step="asking" />)
  const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true })

  act(() => button('Show password').dispatchEvent(event))

  expect(event.defaultPrevented).toBe(true)
})

test('Should have a face for each step of a sign in', () => {
  const steps = ['asking', 'checking', 'wrong', 'right'] as const

  expect(
    differences(steps.map((step) => <SignIn key={step} step={step} />)),
  ).toBe(4)
})

test('Should have a face for each moment of an upload, and move along', () => {
  const moments = ['ready', 'sending', 'cut', 'sent'] as const
  const { host } = bring(<Carrier status="sending" progress={0.5} />)

  expect(host.querySelector('div')!.style.marginLeft).toContain('0.5')
  expect(
    differences(
      moments.map((status) => (
        <Carrier key={status} status={status} progress={0} />
      )),
    ),
  ).toBe(4)
})

test('Should let anybody speak in a meeting', () => {
  const { press, text } = bring(<Meeting people={['ada', 'grace']} />)

  expect(text('[aria-pressed=true]')).toBe('ada')
  press('grace')
  expect(text('[aria-pressed=true]')).toBe('grace')
})

test('Should sleep, wake up and celebrate with the list', () => {
  const plants = { text: 'Water the plants', done: false }

  expect(
    differences([
      <List key="empty" items={[]} />,
      <List key="busy" items={[plants]} />,
      <List key="done" items={[{ ...plants, done: true }]} />,
    ]),
  ).toBe(3)
})

test('Should change its mood with the rating', () => {
  const { host, text } = bring(<Rating />)
  const slider = host.querySelector('input')!

  expect(text('p')).toBe('Fine')
  act(() => {
    Reflect.set(HTMLInputElement.prototype, 'value', '4', slider)
    slider.dispatchEvent(new Event('input', { bubbles: true }))
  })
  expect(text('p')).toBe('Wonderful')
})

test('Should go round the stops of the tour', () => {
  const { press, text } = bring(<Tour />)
  const lines = Array.from({ length: 4 }, () => {
    const line = text('p')

    press('Next')

    return line
  })

  expect(new Set(lines).size).toBe(3)
  expect(lines[3]).toBe(lines[0])
})

test('Should follow what is written in the fields of a sign in', () => {
  const { host, gaze, wait } = bring(<SignIn step="asking" />, true)
  const [email, password] = host.querySelectorAll('input')

  place(email!, 'left')
  place(password!, 'right')
  act(() => email!.focus())
  wait(1)
  const reading = gaze()

  act(() => password!.focus())
  act(() => host.querySelector('button')!.click())
  wait(1)
  const peeking = gaze()

  expect(peeking).toBeGreaterThan(reading + 16)
  act(() => password!.blur())
  wait(1)
  expect(gaze()).toBeLessThan(peeking - 8)
})

test('Should look at whoever is speaking', () => {
  const { host, gaze, press, wait } = bring(
    <Meeting people={['ada', 'grace', 'linus']} />,
    true,
  )
  const [ada, grace, linus] = host.querySelectorAll('button')

  place(ada!, 'left')
  place(grace!, 'right')
  linus!.id = 'linus'
  wait(1)
  const looking = gaze('#linus')

  press('grace')
  wait(1)

  expect(gaze('#linus')).toBeGreaterThan(looking + 16)
})

test('Should look at the newest thing of the list', () => {
  const items = [{ text: 'Sing', done: false }]
  const { host, gaze, wait } = bring(<List items={items} />, true)

  wait(1)
  const ahead = gaze()

  place(host.querySelector('li')!, 'right')
  wait(1)

  expect(gaze()).toBeGreaterThan(ahead + 8)
})

test('Should look at each stop of the tour', () => {
  const sales = document.createElement('div')
  const { host, gaze, press, wait } = bring(<Tour />, true)

  sales.id = 'sales'
  place(sales, 'right')
  host.append(sales)
  wait(1)
  const looking = gaze()

  press('Next')
  wait(1)

  expect(gaze()).toBeLessThan(looking - 8)
})
