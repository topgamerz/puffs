// @vitest-environment node
import { expect, test } from 'vitest'
import { renderBotijo } from '../src/index.ts'
import worker from '../worker/index.ts'

const HOST = 'https://bots.example.com'

test('Should give the bot of every address', async () => {
  const response = worker.fetch(new Request(`${HOST}/ada?state=love`))

  expect(response.status).toBe(200)
  expect(await response.text()).toBe(
    renderBotijo({ name: 'ada', state: 'love' }),
  )
})

test('Should send the ones who arrive without a name to the demo', () => {
  const response = worker.fetch(new Request(`${HOST}/`))

  expect(response.status).toBe(302)
  expect(response.headers.get('location')).toMatch(/\/botijo\/$/)
})
