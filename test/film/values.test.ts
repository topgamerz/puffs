import { expect, test } from 'vitest'
import { mixValues, parse, print } from '../../src/film/values.ts'

const mix = (from: string, to: string, amount: number): string => {
  return print(mixValues(parse(from), parse(to), amount))
}

test('Should put a text back together', () => {
  const texts = ['translate(-4 .25)', '#ff8800', 'M1 2a3 3 0 1 0 6 0', 'none']

  expect(texts.map((text) => print(parse(text)))).toEqual(texts)
})

test('Should tell the channels of a colour apart', () => {
  expect(parse('#ff8001').numbers).toEqual([255, 128, 1])
})

test('Should mix the numbers and the colours of two texts', () => {
  expect(mix('translate(0 10)', 'translate(4 20)', 0.25)).toBe(
    'translate(1 12.5)',
  )
  expect(mix('#000000', '#ff00ff', 0.5)).toBe('#800080')
})

test('Should jump between texts that have nothing in common', () => {
  expect(mix('1 2', '1 2 3', 0.4)).toBe('1 2')
  expect(mix('1 2', '1 2 3', 0.6)).toBe('1 2 3')
})

test('Should keep two numbers apart when one of them loses its sign', () => {
  expect(mix('M5 4', 'M5-2', 0.25)).toBe('M5 2.5')
  expect(mix('M5 4', 'M5-2', 0.75)).toBe('M5-.5')
})
