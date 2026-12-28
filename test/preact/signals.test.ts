import { signal } from '@preact/signals'
import type { JSX } from 'preact'
import { h, render } from 'preact'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Botijo } from '../../src/preact/index.ts'

let host: HTMLElement

beforeEach(() => {
  host = document.createElement('div')
})

afterEach(() => render(null, host))

test('Should follow its options without rendering the parent', async () => {
  const size = signal(32)
  const label = signal<string | undefined>('Ada')
  const Parent = vi.fn<() => JSX.Element>(() => h(Botijo, { size, label }))

  render(h(Parent, null), host)

  const svg = host.querySelector('svg')!

  expect(svg.getAttribute('width')).toBe('32')
  expect(svg.getAttribute('aria-label')).toBe('Ada')

  size.value = 96
  label.value = undefined

  await vi.waitFor(() => expect(svg.getAttribute('width')).toBe('96'))
  expect(svg.getAttribute('aria-hidden')).toBe('true')
  expect(host.querySelector('svg')).toBe(svg)
  expect(Parent).toHaveBeenCalledOnce()
})

test('Should leave the signals of its attributes to Preact', async () => {
  const mood = signal('calm')

  render(h(Botijo, { name: 'ada', class: mood }), host)

  const svg = host.querySelector('svg')!

  expect(svg.getAttribute('class')).toBe('calm')

  mood.value = 'busy'

  await vi.waitFor(() => expect(svg.getAttribute('class')).toBe('busy'))
})
