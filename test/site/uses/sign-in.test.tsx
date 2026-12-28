import { act } from 'react'
import { expect, test } from 'vitest'
import { SignIn } from '../../../site/src/uses/sign-in.tsx'
import { bring, place } from './bring.tsx'

const visit = (moving = false) => {
  const page = bring(<SignIn />, moving)
  const form = page.host.querySelector('form')!

  return {
    ...page,
    form,
    submit: (): void => act(() => form.requestSubmit()),
    problem: (): string => page.text('[role=alert]'),
    greeting: (): string => page.text('[role=status]'),
  }
}

test('Should say what is missing and go to it', () => {
  const { submit, problem, field, write } = visit()

  submit()
  expect(problem()).toContain('email')
  expect(document.activeElement).toBe(field('Email'))
  expect(field('Email').getAttribute('aria-invalid')).toBe('true')

  write('Email', 'ada@example.com')
  expect(problem()).toBe('')

  submit()
  expect(problem()).toContain('password')
  expect(document.activeElement).toBe(field('Password'))
  expect(field('Email').getAttribute('aria-invalid')).toBe('false')
})

test('Should say no to a wrong password and leave the visitor in the field', () => {
  const { host, submit, problem, greeting, field, write, wait } = visit()

  write('Email', 'ada@example.com')
  write('Password', 'sesame')
  submit()
  expect(problem()).toBe('')

  wait(1.2)
  const { id } = host.querySelector('[role=alert]')!

  expect(problem()).toContain('botijo')
  expect(field('Password').getAttribute('aria-invalid')).toBe('true')
  expect(field('Password').getAttribute('aria-describedby')).toContain(id)
  expect(document.activeElement).toBe(field('Password'))
  expect(greeting()).toBe('')

  write('Password', 'b')
  expect(problem()).toBe('')
})

test('Should greet by name, take the focus out of the fields and sign out again', () => {
  const { host, button, submit, greeting, field, press, write, wait } = visit()

  write('Email', 'Grace.Hopper@example.com')
  write('Password', 'botijo')
  submit()
  expect(button('Checking…').getAttribute('aria-busy')).toBe('true')
  wait(1.2)

  expect(greeting()).toBe('Welcome back, grace')
  expect(host.querySelector('.blanks')!.hasAttribute('inert')).toBe(true)
  expect(document.activeElement).toBe(button('Sign out'))

  press('Sign out')

  expect(greeting()).toBe('')
  expect(host.querySelector('.blanks')!.hasAttribute('inert')).toBe(false)
  expect(field('Email').value).toBe('')
  expect(field('Password').value).toBe('')
})

test('Should show and hide the password', () => {
  const { field, press, write } = visit()

  write('Password', 'botijo')
  expect(field('Password').type).toBe('password')

  press('Show password')
  expect(field('Password').type).toBe('text')

  press('Hide password')
  expect(field('Password').type).toBe('password')
})

test('Should fill itself in when asked, without moving the focus', () => {
  const { field, greeting, problem, press, wait, button } = visit()

  act(() => button('Fill it in for me').focus())
  press('Fill it in for me')
  wait(3)
  expect(field('Email').value).toBe('julia@example.com')

  wait(7)
  expect(problem()).toContain('botijo')

  wait(10)
  expect(greeting()).toBe('Welcome back, julia')
  expect(document.activeElement).toBe(button('Fill it in for me'))
})

test('Should give up filling itself in as soon as somebody writes', () => {
  const { field, press, write, wait, button } = visit()

  press('Fill it in for me')
  wait(2)
  write('Email', 'ada')
  wait(30)

  expect(field('Email').value).toBe('ada')
  expect(field('Password').value).toBe('')
  expect(button('Fill it in for me')).toBeDefined()
})

test('Should stop filling itself in when told', () => {
  const { field, press, wait } = visit()

  press('Fill it in for me')
  wait(2)
  press('Stop')
  wait(30)

  expect(field('Email').value).toBe('')
})

test('Should keep to itself whatever is written', () => {
  const { form, field } = visit()
  const event = new SubmitEvent('submit', { bubbles: true, cancelable: true })

  act(() => form.dispatchEvent(event))

  expect(event.defaultPrevented).toBe(true)
  expect([...new FormData(form).keys()]).toEqual([])
  expect(field('Email').autocomplete).toBe('off')
  expect(field('Password').autocomplete).toBe('off')
})

test('Should read along, and only what can be seen', () => {
  const { gaze, field, press, write, wait } = visit(true)

  place(field('Email'), 'left')
  place(field('Password'), 'right')

  write('Email', 'ada@example.com')
  wait(1)
  const reading = gaze()

  write('Password', 'botijo')
  press('Show password')
  wait(1)

  expect(gaze()).toBeGreaterThan(reading + 16)
})

test('Should look at the visitor again when nobody is in a field', () => {
  const { gaze, field, wait } = visit(true)

  wait(1)
  const ahead = gaze()

  place(field('Email'), 'right')
  act(() => field('Email').focus())
  wait(1)
  const reading = gaze()

  expect(reading).toBeGreaterThan(ahead + 8)
  act(() => field('Email').blur())
  wait(1)
  expect(gaze()).toBeLessThan(reading - 8)
})

test('Should not take the focus from a field when its password is shown', () => {
  const { button } = visit()
  const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true })

  act(() => button('Show password').dispatchEvent(event))

  expect(event.defaultPrevented).toBe(true)
})

test('Should not ask twice while it is checking', () => {
  const { submit, write, greeting, wait } = visit()

  write('Email', 'ada@example.com')
  write('Password', 'botijo')
  submit()
  wait(0.6)
  submit()
  wait(0.6)

  expect(greeting()).toBe('Welcome back, ada')
})
