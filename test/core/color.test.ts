import { expect, test } from 'vitest'
import {
  coated,
  isHex,
  mix,
  toHex,
  toOklch,
  turnBetween,
} from '../../src/core/color.ts'

test('Should only accept hex colours', () => {
  expect(isHex('#fa0')).toBe(true)
  expect(isHex('#FFAA00')).toBe(true)
  expect(isHex('#ffaa0')).toBe(false)
  expect(isHex('orange')).toBe(false)
  expect(isHex(undefined)).toBe(false)
})

test('Should survive a round trip through OKLCH', () => {
  for (const color of ['#ff8a3d', '#1f4b99', '#000000', '#ffffff', '#4a4f5a']) {
    expect(toHex(toOklch(color))).toBe(color)
  }
})

test('Should read short hex colours', () => {
  expect(toOklch('#fa0')).toEqual(toOklch('#ffaa00'))
})

test('Should bring colours outside of sRGB back into it', () => {
  expect(isHex(toHex([0.7, 0.9, 2]))).toBe(true)
  expect(toHex([1.4, 0, 0])).toBe('#ffffff')
  expect(toHex([-1, 0, 0])).toBe('#000000')
})

test('Should turn the short way around', () => {
  expect(turnBetween(0.2, 0.5)).toBeCloseTo(0.3)
  expect(turnBetween(3, -3)).toBeCloseTo(Math.PI * 2 - 6)
  expect(turnBetween(-3, 3)).toBeCloseTo(6 - Math.PI * 2)
  expect(turnBetween(1, 1 + Math.PI * 6)).toBeCloseTo(0)
})

test('Should mix from one colour to the other', () => {
  expect(mix('#ff0000', '#0000ff', 0)).toBe('#ff0000')
  expect(mix('#ff0000', '#0000ff', 1)).toBe('#0000ff')
  expect(toOklch(mix('#000000', '#ffffff', 0.5))[0]).toBeCloseTo(0.5, 2)
})

test('Should start and end at the very colours it mixes', () => {
  for (const [from, to] of [
    ['#ffc02e', '#8b909c'],
    ['#8b909c', '#ffc02e'],
    ['#fff8ec', '#2f3140'],
  ] as const) {
    expect(mix(from, to, 0)).toBe(from)
    expect(mix(from, to, 1)).toBe(to)
  }
})

test('Should stay vivid halfway between two vivid colours', () => {
  const [, chroma] = toOklch(mix('#ffc02e', '#3b6cff', 0.5))

  expect(chroma).toBeGreaterThan(0.13)
})

test('Should keep the hue of a colour that fades to grey', () => {
  const [, , hue] = toOklch('#3b6cff')

  expect(toOklch(mix('#3b6cff', '#808080', 0.5))[2]).toBeCloseTo(hue, 1)
  expect(toOklch(mix('#808080', '#3b6cff', 0.5))[2]).toBeCloseTo(hue, 1)
})

test('Should coat a colour the way a browser paints one over another', () => {
  expect(coated('#000000', '#ffffff', 0.25)).toBe('#404040')
  expect(coated('#fff', '#204060', 0.5)).toBe('#90a0b0')
  expect(coated('#123456', '#ffffff', 0)).toBe('#123456')
})
