import { act } from 'react'
import type { Root } from 'react-dom/client'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { Botijo } from '../../src/react/index.ts'

test('Should hydrate without complaints', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  const complain = vi.spyOn(console, 'error').mockImplementation(() => {})
  const handleRecoverableError = vi.fn<() => void>()
  const host = document.createElement('div')
  const bots = (
    <>
      <Botijo name="ada" state="thinking" label="Ada" />
      <Botijo
        name="grace"
        finish="glass"
        shadow
        color={['mint', 'sky']}
        size="2em"
      />
      <Botijo name="linus" lookAt={{ x: 900, y: 0 }} animate={false} />
    </>
  )

  host.innerHTML = renderToString(bots)

  let root: Root | undefined

  act(() => {
    root = hydrateRoot(host, bots, {
      onRecoverableError: handleRecoverableError,
    })
  })

  expect(host.querySelectorAll('svg')).toHaveLength(3)
  expect(complain).not.toHaveBeenCalled()
  expect(handleRecoverableError).not.toHaveBeenCalled()

  act(() => root!.unmount())
})

test('Should not draw again what the server drew', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  const host = document.createElement('div')
  const bot = <Botijo name="ada" animate={false} />

  host.innerHTML = renderToString(bot)

  const skin = host.querySelector('use')!
  let root: Root | undefined

  act(() => {
    root = hydrateRoot(host, bot)
  })

  expect(host.querySelector('use')).toBe(skin)

  act(() => root!.unmount())
})
