import { afterEach, expect, test, vi } from 'vitest'
import page from '../../site/view.html?raw'
import { recordBotijo } from '../../src/record-string.ts'
import { botijoDataUri } from '../../src/render-string.ts'
import { fakeScreen } from '../helpers.ts'

afterEach(() => {
  vi.useRealTimers()
})

test('Should show and download a botijo from a static page and follow the fragment', async () => {
  const screen = fakeScreen()
  screen.preferStillness(true)
  document.documentElement.innerHTML = page
  history.replaceState(
    null,
    '',
    '/botijo/view.html#/Jos%C3%A9?finish=pearl&animate',
  )
  await import('../../site/src/view.ts')

  const options = { name: 'José', finish: 'pearl' } as const
  const still = botijoDataUri(options)
  const portrait = document.querySelector('img')!
  const motion = document.querySelector('button')!
  const download = document.querySelector<HTMLAnchorElement>('[download]')!
  const name = document.querySelector('h1')!
  expect(name.textContent).toBe(options.name)
  expect(document.title).toBe('José · botijo')
  expect(portrait.src).toBe(still)
  expect(motion.hidden).toBe(true)
  expect(motion.textContent).toBe('Play')
  expect(decodeURIComponent(download.href.split(',')[1]!)).toBe(
    recordBotijo(options),
  )

  screen.preferStillness(false)
  expect(motion.hidden).toBe(false)
  expect(portrait.src).toBe(download.href)
  expect(motion.textContent).toBe('Pause')
  motion.click()
  expect(portrait.src).toBe(still)
  screen.preferStillness(true)
  screen.preferStillness(false)
  expect(portrait.src).toBe(still)
  motion.click()
  expect(portrait.src).toBe(download.href)

  history.replaceState(null, '', '#/%3Cimg%20src%3Dx%3E?color=honey')
  window.dispatchEvent(new HashChangeEvent('hashchange'))
  expect(name.textContent).toBe('<img src=x>')
  expect(document.querySelectorAll('img')).toHaveLength(1)
  expect(motion.hidden).toBe(true)
  expect(portrait.src).toBe(download.href)

  history.replaceState(null, '', '#/.svg')
  window.dispatchEvent(new HashChangeEvent('hashchange'))
  expect(name.textContent).toBe('Nobody')
  expect(portrait.src).toBe(botijoDataUri({ name: '' }))
})
