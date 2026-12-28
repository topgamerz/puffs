// @vitest-environment node
import { render } from 'svelte/server'
import { expect, test } from 'vitest'
import { Botijo } from '../../src/svelte/index.ts'

test('Should render the whole bot without a browser', () => {
  const { body } = render(Botijo, {
    props: {
      name: 'ada',
      state: 'thinking',
      class: ['avatar', { big: true }],
      lookAt: { x: 0, y: 0 },
    },
  })

  expect(typeof document).toBe('undefined')
  expect(body).toContain('data-b="skin"')
  expect(body).toContain('viewBox="0 0 100 100"')
  expect(body).toContain('class="avatar big"')
})
