import { expect, test } from 'vitest'
import {
  dropParam,
  readAddress,
  setParam,
  spellAddress,
  writeAddress,
} from '../../site/src/address.ts'

const ADA = {
  name: 'ada',
  params: [
    ['state', 'love'],
    ['color', 'sky'],
  ],
} as const

test('Should take an address apart and put it back together', () => {
  const text = '/botijo/ada?state=love&color=sky'

  expect(readAddress(text)).toEqual(ADA)
  expect(writeAddress(ADA)).toBe(text)
  expect(writeAddress({ name: 'ada', params: [] })).toBe('/botijo/ada')
})

test('Should write a param without a value as a flag', () => {
  const address = readAddress('/botijo/ada?animate&shadow=')

  expect(address.params).toEqual([
    ['animate', ''],
    ['shadow', ''],
  ])
  expect(writeAddress(address)).toBe('/botijo/ada?animate&shadow')
})

test('Should keep any name safe, and still easy to read', () => {
  const address = readAddress('/botijo/José 🦊 (a%2Fb)?color=ff8800,sky')

  expect(address.name).toBe('José 🦊 (a/b)')
  expect(writeAddress(address)).toMatch(/^\/botijo\/Jos%C3%A9%20[^ ()🦊]+\?/u)
  expect(spellAddress(address)).toBe('/botijo/José 🦊 (a%2Fb)?color=ff8800,sky')
  expect(readAddress(spellAddress(address))).toEqual(address)
  expect(readAddress(writeAddress(address))).toEqual(address)
})

test('Should not take a name for something encoded', () => {
  const address = { name: '%41 is 100%', params: [] }

  expect(spellAddress(address)).toBe('/botijo/%2541 is 100%25')
  expect(readAddress(spellAddress(address))).toEqual(address)
})

test('Should understand whatever is typed', () => {
  const [whole, bare, broken, empty] = [
    'https://example.com/botijo/ada.svg?state=love&color=sky',
    'ada?state=love&color=sky',
    '/botijo/100%?state=love&color=sky',
    '',
  ].map(readAddress)

  expect(whole).toEqual(ADA)
  expect(bare).toEqual(ADA)
  expect(broken).toEqual({ ...ADA, name: '100%' })
  expect(empty).toEqual({ name: '', params: [] })
})

test('Should read only the first of the params that are repeated', () => {
  const address = readAddress('/botijo/ada?state=love&color=sky&state=happy')

  expect(address).toEqual(ADA)
})

test('Should write params that are safe inside HTML and Markdown', () => {
  const label = `Ada's "best" bot (so far) & more <3`
  const address = { name: 'ada', params: [['label', label]] } as const

  expect(writeAddress(address)).not.toMatch(/['"()<> ]/)
  expect(readAddress(writeAddress(address))).toEqual(address)
  expect(readAddress(spellAddress(address))).toEqual(address)
})

test('Should change a param in its place and add the new ones at the end', () => {
  const changed = setParam(ADA, 'state', 'happy')
  const added = setParam(changed, 'shape', 'cat')

  expect(writeAddress(changed)).toBe('/botijo/ada?state=happy&color=sky')
  expect(writeAddress(added)).toBe(
    '/botijo/ada?state=happy&color=sky&shape=cat',
  )
  expect(writeAddress(dropParam(added, 'color'))).toBe(
    '/botijo/ada?state=happy&shape=cat',
  )
})
