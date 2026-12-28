import { act } from 'react'
import { expect, test, vi } from 'vitest'
import { Upload } from '../../../site/src/uses/upload.tsx'
import { bring } from './bring.tsx'

const visit = (moving = false) => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100)

  const page = bring(<Upload />, moving)
  const bar = page.host.querySelector('[role=progressbar]')!

  return {
    ...page,
    news: (): string => page.text('[role=status]'),
    sent: (): number => Number(bar.getAttribute('aria-valuenow')),
    drag: (
      type: string,
      files: readonly File[],
      kind = 'Files',
      target = bar,
    ): Event => {
      const event = new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: 900,
      })

      Object.assign(event, { dataTransfer: { types: [kind], files } })
      act(() => target.dispatchEvent(event))

      return event
    },
  }
}

test('Should send the file, and be ready for another one', () => {
  const { news, sent, press, wait, button } = visit()

  press('Send it')
  wait(1)
  expect(sent()).toBeGreaterThan(0)
  expect(news()).toBe('Sending.')

  wait(10)
  expect(sent()).toBe(100)
  expect(news()).toBe('It got there.')

  press('Send another')
  expect(sent()).toBe(0)
  expect(button('Send it')).toBeDefined()
})

test('Should stop when the plug is pulled and carry on from there', () => {
  const { news, sent, press, wait } = visit()

  press('Send it')
  wait(2)
  press('Pull the plug')
  const reached = sent()

  wait(5)
  expect(sent()).toBe(reached)
  expect(news()).toContain('Nothing is lost')

  press('Plug it back in')
  expect(sent()).toBe(reached)
  wait(1)
  expect(sent()).toBeGreaterThan(reached)
})

test('Should take a file of the visitor, and only its name and its size', () => {
  const { host, news, drag } = visit()
  const file = new File(['12345'], 'cat.png')

  Object.defineProperty(file, 'size', { value: 3_400_000 })

  expect(drag('dragover', []).defaultPrevented).toBe(true)
  expect(host.querySelector('[data-over]')).not.toBeNull()

  expect(drag('drop', [file]).defaultPrevented).toBe(true)
  expect(host.querySelector('[data-over]')).toBeNull()
  expect(host.textContent).toContain('cat.png')
  expect(host.textContent).toContain('of 3.4 MB')
  expect(news()).toBe('Sending.')
})

test('Should leave alone whatever is not a file', () => {
  const { host, drag, button } = visit()

  expect(drag('dragover', [], 'text/plain').defaultPrevented).toBe(false)
  expect(host.querySelector('[data-over]')).toBeNull()
  expect(drag('drop', [], 'text/plain').defaultPrevented).toBe(false)
  expect(button('Send it')).toBeDefined()
})

test('Should accept a drop anywhere in the transfer window', () => {
  const { host, drag, news } = visit()
  const title = host.querySelector('h3')!
  const file = new File(['hello'], 'postcard.txt')

  expect(drag('dragover', [], 'Files', title).defaultPrevented).toBe(true)
  expect(news()).toContain('Drop')
  expect(drag('drop', [file], 'Files', title).defaultPrevented).toBe(true)
  expect(host.textContent).toContain('postcard.txt')
  expect(news()).toBe('Sending.')
})

test('Should forget about a file that goes away', () => {
  const { host, drag } = visit()

  drag('dragover', [])
  drag('dragleave', [])

  expect(host.querySelector('[data-over]')).toBeNull()
})

test('Should not mind a file that goes from one part of the road to another', () => {
  const { host, drag } = visit()

  drag('dragover', [])
  const leave = new MouseEvent('dragleave', {
    bubbles: true,
    relatedTarget: host.querySelector('.lane'),
  })

  act(() => host.querySelector('.percent')!.dispatchEvent(leave))

  expect(host.querySelector('[data-over]')).not.toBeNull()
})

test('Should look at the file while it is in the air', () => {
  const { gaze, drag, wait } = visit(true)

  wait(1)
  const ahead = gaze()

  drag('dragover', [])
  wait(1)
  expect(gaze()).toBeGreaterThan(ahead + 8)
})

test('Should let the visitor choose a file without dragging it', () => {
  const { host, news, button } = visit()
  const chooser = host.querySelector<HTMLInputElement>('[type=file]')!
  const choose = (files: readonly File[]): void => {
    Object.defineProperty(chooser, 'files', {
      configurable: true,
      value: files,
    })
    act(() => chooser.dispatchEvent(new Event('change', { bubbles: true })))
  }

  choose([])
  expect(button('Send it')).toBeDefined()

  choose([new File(['12345'], 'dog.png')])
  expect(host.textContent).toContain('dog.png')
  expect(news()).toBe('Sending.')
  expect(document.activeElement).toBe(button('Pull the plug'))
})
