import { h } from 'preact'
import { expect, test, vi } from 'vitest'

vi.mock('preact', () => import('preact-10'))
vi.mock('preact/compat', () => import('preact-10/compat'))
vi.mock('preact/debug', () => import('preact-10/debug'))
vi.mock('preact/devtools', () => import('preact-10/devtools'))
vi.mock('preact/hooks', () => import('preact-10/hooks'))

await import('./botijo.test.ts')
await import('./hydration.test.ts')
await import('./signals.test.ts')

test('Should be the Preact that keeps refs away from components', () => {
  expect(h(() => null, { ref: () => {} }).props).toEqual({})
})
