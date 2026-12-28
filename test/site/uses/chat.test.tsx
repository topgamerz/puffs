import type { ReactElement } from 'react'
import { act, useState } from 'react'
import { expect, test } from 'vitest'
import { Moving } from '../../../site/src/parts/bot.tsx'
import { Talk } from '../../../site/src/parts/talk.tsx'
import { bring, place } from './bring.tsx'

const visit = (moving = false) => {
  const page = bring(<Talk />, moving)
  const contact = (name: string): HTMLInputElement => {
    return page.host.querySelector(`[type=radio][aria-label="${name}"]`)!
  }

  return {
    ...page,
    choose: (name: string): void => act(() => contact(name).click()),
    unread: (name: string): boolean => {
      return !!contact(name).closest('label')!.querySelector('.unread')
    },
    draft: (name: string): string => page.field(`Message ${name}`).value,
    status: (): string => page.text('.recipient p'),
    log: (): string => page.text('[role=log]'),
    send: (text: string): void => {
      page.write('Message Nova', text)
      page.press('Send message')
    },
  }
}

test('Should open six conversations and keep each of their messages and drafts', () => {
  const { choose, log, write, press, draft } = visit()
  const names = ['Nova', 'Otto', 'Iris', 'Juno', 'Hugo', 'Pip']
  const chats = names.map((name) => {
    choose(name)

    const greeting = log()
    write(`Message ${name}`, `Hello from ${name}`)
    press('Send message')
    write(`Message ${name}`, `Draft for ${name}`)

    return greeting
  })

  expect(new Set(chats).size).toBe(names.length)
  for (const name of names) {
    choose(name)
    expect(log()).toContain(`Hello from ${name}`)
    expect(log().match(/Hello from/g)).toHaveLength(1)
    expect(draft(name)).toBe(`Draft for ${name}`)
  }
})

test('Should let Nova book a flight or leave it alone, then start over', () => {
  const { log, press, status } = visit()

  press('Yes, book it')
  expect(log()).toContain('window seat')
  expect(status()).toBe('All done')
  press('My seat')
  expect(log()).toContain('12A')
  press('Thanks!')
  expect(log()).toContain('Any time!')
  press('Show options')
  press('Leave it')
  expect(log()).toContain('Thursday')

  press('Restart chat with Nova')
  expect(log()).not.toContain('Thursday')
  expect(log()).toContain('Friday')
  expect(status()).toBe('Waiting for you')
})

test('Should recognise typed messages and offer help with unfamiliar requests', () => {
  const { send, log, status } = visit()

  send('   hello   ')
  expect(log()).toContain('Hi! I’m Nova.')
  send('What’s my seat?')
  expect(log()).toContain('12A')
  send('No thanks')
  expect(log()).toContain('Thursday')
  send('Sure')
  expect(log()).toContain('window seat')
  send('Can you cook?')
  expect(status()).toBe('Needs a hint')
  expect(log()).toContain('check your seat')
})

test('Should turn towards the message as it is written', () => {
  const { write, field, gaze, wait } = visit(true)
  const composer = field('Message Nova')

  place(composer, 'left')
  write('Message Nova', 'Hi')
  wait(1)
  const left = gaze('.recipient')

  place(composer, 'right')
  wait(1)
  expect(gaze('.recipient')).toBeGreaterThan(left + 12)
})

test('Should let Otto show the draft before sending it', () => {
  const { choose, write, press, log } = visit()

  choose('Otto')
  write('Message Otto', 'Could you please show the draft?')
  press('Send message')
  expect(log()).toContain('lemonade')
  expect(log()).not.toContain('Sent!')
  press('Send it')
  expect(log()).toContain('Sent!')
})

test('Should ignore blank messages and prevent the form from leaving the page', () => {
  const { host, log, write, button, field } = visit()
  const first = log()
  const event = new SubmitEvent('submit', { bubbles: true, cancelable: true })

  write('Message Nova', '   ')
  expect(button('Send message').disabled).toBe(true)
  act(() => host.querySelector('form')!.dispatchEvent(event))
  expect(event.defaultPrevented).toBe(true)
  expect(log()).toBe(first)
  expect(document.activeElement).toBe(field('Message Nova'))
})

test('Should listen, think and reply, and mark new messages in another chat', () => {
  const { choose, log, press, status, wait, unread, write } = visit(true)

  write('Message Nova', 'Yes, book it')
  expect(status()).toBe('Listening')
  press('Send message')
  expect(status()).toBe('Thinking…')
  expect(log()).not.toContain('window seat')
  press('Leave it')
  expect(log()).not.toContain('Leave it')
  choose('Otto')
  press('Show draft')

  wait(1.1)
  expect(unread('Nova')).toBe(true)
  expect(unread('Otto')).toBe(false)
  expect(log()).toContain('lemonade')
  choose('Nova')
  expect(unread('Nova')).toBe(false)
  expect(status()).toBe('Replying…')
  expect(log()).toContain('window seat')
  wait(2)
  expect(status()).toBe('All done')
})

test('Should reset only the selected agent and cancel its pending reply', () => {
  const { choose, press, wait, log, status } = visit(true)

  press('Yes, book it')
  choose('Hugo')
  press('Try again')
  press('Restart chat with Hugo')
  wait(4)
  expect(status()).toBe('Connection lost')
  expect(log()).not.toContain('Back online')
  choose('Nova')
  expect(log()).toContain('window seat')
})

const Pausable = (): ReactElement => {
  const [moving, setMoving] = useState(true)
  return (
    <Moving value={moving}>
      <button type="button" onClick={() => setMoving(false)}>
        Pause
      </button>
      <Talk />
    </Moving>
  )
}

test('Should finish a pending answer when motion is switched off', () => {
  const { press, wait, text } = bring(<Pausable />, true)

  press('Leave it')
  press('Pause')
  wait(0.1)
  expect(text('.recipient p')).toBe('Happy to help')
})
