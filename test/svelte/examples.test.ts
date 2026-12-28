import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, onTestFinished, test, vi } from 'vitest'
import { Start } from '../../site/src/sections/start.tsx'
import type { BotijoElement } from '../../src/index.ts'
import { fakeScreen } from '../helpers.ts'

const setup = () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  fakeScreen()
  const host = document.createElement('div')
  const root = createRoot(host)
  document.body.append(host)
  onTestFinished(() => {
    act(() => root.unmount())
    host.remove()
    vi.useRealTimers()
  })

  const show = (index: number): void => {
    const framework = [index, vi.fn<(next: number) => void>()] as const
    act(() => root.render(createElement(Start, { framework })))
  }
  return { show, host }
}

test.each(['Vue', 'Svelte', 'Solid', 'Preact'])(
  'Should mount the real %s example and let it spin once it has loaded',
  async (name) => {
    const { show, host } = setup()
    show(0)
    const tabs = [...host.querySelectorAll('[role="tab"]')]
    show(tabs.findIndex((tab) => tab.textContent === name))
    const button = host.querySelector<HTMLButtonElement>('button.spin')!
    act(() => button.click())
    await vi.dynamicImportSettled()
    const instance = button.querySelector<BotijoElement>('.island svg')!
    const play = vi.spyOn(instance, 'play')
    act(() => button.click())
    expect(play).toHaveBeenCalledWith('spin')
    show(0)
    expect(host.querySelector('.island')).toBeNull()
  },
)

test('Should let a visitor switch tabs before a lazy example has loaded', async () => {
  const { show, host } = setup()
  show(2)
  show(0)
  await vi.dynamicImportSettled()
  expect(host.querySelector('.island')).toBeNull()
  expect(host.querySelector('figcaption')!.textContent).toContain('React')
})
