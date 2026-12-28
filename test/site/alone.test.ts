import { beforeEach, expect, test, vi } from 'vitest'
import page from '../../site/404.html?raw'
import { COLORS } from '../../src/core/colors.ts'
import { fakeScreen, frames, numbersOf } from '../helpers.ts'

/** Opens the page that GitHub gives for every address without one. */
const open = async (address: string): Promise<void> => {
  history.replaceState(null, '', address)
  document.documentElement.innerHTML = page
  vi.resetModules()
  await import('../../site/src/alone.ts')
}

const find = (selector: string): HTMLElement => {
  return document.querySelector<HTMLElement>(selector)!
}

/** How high the bot is, from its place. */
const heightOf = (): number => {
  const [, down] = numbersOf(find('[data-b=bot]').getAttribute('transform')!)

  return -down!
}

beforeEach(() => {
  fakeScreen()
})

test('Should be the bot of the address, wherever it is', async () => {
  await open('/botijo/some/where/Ada%20L.svg?state=love&color=sky')

  expect(find('h1').textContent).toBe('Ada L')
  expect(document.title).toBe('Ada L · botijo')
  expect(find('#bot svg').getAttribute('width')).toBe('100%')
  expect(document.documentElement.style.getPropertyValue('--bot')).toBe(
    COLORS.sky,
  )
  expect(find('[rel=icon]').getAttribute('href')).toMatch(/^data:image\/svg/)
})

test('Should write a name with markup as it is', async () => {
  await open('/botijo/%3Cimg%20src=x%3E')

  expect(find('h1').textContent).toBe('<img src=x>')
  expect(document.querySelector('img')).toBeNull()
})

test('Should play something at every press', async () => {
  await open('/botijo/ada')
  frames(240)

  const before = heightOf()

  vi.spyOn(Math, 'random').mockReturnValue(0)
  find('#bot').click()
  frames(12)

  expect(heightOf()).toBeGreaterThan(before + 5)
})
