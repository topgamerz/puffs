// @vitest-environment node
import { expect, test } from 'vitest'
import { nameIn, optionsIn } from '../../src/server/params.ts'

const read = (address: string) => optionsIn(new URL(address, 'https://me.dev'))

const nameOf = (address: string) => nameIn(new URL(address, 'https://me.dev'))

test('Should take the end of the path as the name', () => {
  const paths = [
    '/ada',
    '/botijo/ada',
    '/api/v1/botijo/ada/',
    '/botijo/ada.svg',
    '/botijo/ada.SVG?state=happy',
  ]

  expect(paths.map(nameOf)).toEqual(paths.map(() => 'ada'))
})

test('Should take any text as a name', () => {
  expect(nameOf('/botijo/Ada%20Lovelace')).toBe('Ada Lovelace')
  expect(nameOf('/botijo/José')).toBe('José')
  expect(nameOf('/botijo/🦊')).toBe('🦊')
  expect(nameOf('/botijo/ada@lovelace.dev')).toBe('ada@lovelace.dev')
  expect(nameOf('/botijo/a%2Fb')).toBe('a/b')
  expect(nameOf('/botijo/ada.svg.svg')).toBe('ada.svg')
  expect(nameOf('/')).toBe('')
})

test('Should survive a name that is badly written', () => {
  expect(nameOf('/botijo/100%')).toBe('100%')
  expect(nameOf('/botijo/%E0%A4%A')).toBe('%E0%A4%A')
  expect(nameOf(`/botijo/${'a'.repeat(9000)}`)).toHaveLength(1024)
})

test('Should read every option by its name', () => {
  expect(
    read(
      '/ada?state=happy&shape=cat&color=sky&eyes=big&finish=pearl&shadow&size=96&animate&speed=1.5&level=.4&lookAt=10,-20&label=Ada',
    ),
  ).toEqual({
    name: 'ada',
    state: 'happy',
    shape: 'cat',
    color: 'sky',
    eyes: 'big',
    finish: 'pearl',
    shadow: true,
    size: 96,
    animate: true,
    speed: 1.5,
    level: 0.4,
    lookAt: { x: 10, y: -20 },
    label: 'Ada',
  })
})

test('Should only say what the address says', () => {
  const { name, shadow, animate, ...rest } = read('/ada?follow&interactive')

  expect([name, shadow, animate]).toEqual(['ada', false, false])
  expect(Object.values(rest).filter((value) => value !== undefined)).toEqual([])
})

test('Should take colours with or without a hash, one or two', () => {
  const colors = [
    'sky',
    'ff8800',
    'f80',
    '%23ff8800',
    'sky,ff8800',
    'sky, rose',
    'sky,rose,lime',
    'sky,',
    ',',
    '',
  ].map((color) => read(`/ada?color=${color}`).color)

  expect(colors).toEqual([
    'sky',
    '#ff8800',
    '#f80',
    '#ff8800',
    ['sky', '#ff8800'],
    ['sky', 'rose'],
    ['sky', 'rose'],
    'sky',
    undefined,
    undefined,
  ])
})

test('Should understand every way of turning something on', () => {
  const on = ['shadow', 'shadow=', 'shadow=1', 'shadow=true', 'shadow=TRUE']
  const off = ['', 'shadow=0', 'shadow=false', 'shadow=off', 'shadow=maybe']

  expect(on.map((query) => read(`/ada?${query}`).shadow)).toEqual(
    on.map(() => true),
  )
  expect(off.map((query) => read(`/ada?${query}`).shadow)).toEqual(
    off.map(() => false),
  )
})

test('Should keep numbers within reason', () => {
  const { size, speed, level } = read('/ada?size=1e99&speed=-4&level=80')

  expect([size, speed, level]).toEqual([4096, 0, 1])
  expect(read('/ada?size=-3').size).toBe(1)
  expect(read('/ada?size=64px').size).toBe(64)
  expect(read('/ada?size=big&speed=&level=loud')).toMatchObject({
    size: undefined,
    speed: undefined,
    level: undefined,
  })
})

test('Should ignore a place that is nowhere', () => {
  const places = ['', '3', '3,', 'a,b', 'NaN,3', '1e999,3', '3 4']

  expect(places.map((place) => read(`/ada?lookAt=${place}`).lookAt)).toEqual(
    places.map(() => undefined),
  )
})

test('Should only keep the part of a label that can be written', () => {
  expect(read('/ada?label=A%00d%07a%1B%EF%BF%BF').label).toBe('Ada')
  expect(read(`/ada?label=${'a'.repeat(500)}`).label).toHaveLength(200)
  expect(read(`/ada?label=${'a'.repeat(199)}🦊`).label).toBe('a'.repeat(199))
})
