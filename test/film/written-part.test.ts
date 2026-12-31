import { expect, test } from 'vitest'
import { writtenPart } from '../../src/film/written-part.ts'
import type { Attrs } from '../../src/render/nodes.ts'

const LOOP = { seconds: 1, times: [0, 0.2, 0.4, 0.6, 0.8, 1] }

const film = (attrs: (frame: number) => Attrs): Attrs[] => {
  return Array.from({ length: 8 }, (_, frame) => attrs(frame))
}

const valuesOf = (markup: string): string[] => {
  return /values="([^"]*)"/.exec(markup)![1]!.split(';')
}

test('Should only write once what never changes', () => {
  const steps = film(() => ({ r: 3, fill: undefined }))

  expect(writtenPart(steps, 'r', LOOP)).toEqual({
    attrs: { r: 3 },
    animations: '',
  })
  expect(writtenPart(steps, 'fill', LOOP).attrs).toEqual({ fill: undefined })
})

test('Should not animate a change nobody would see', () => {
  const steps = film((frame) => ({
    'fill-opacity': 0.5 + (frame % 2) * 0.001,
  }))
  const { attrs, animations } = writtenPart(steps, 'fill-opacity', LOOP)

  expect(attrs).toEqual({ 'fill-opacity': '.5' })
  expect(animations).toBe('')
})

test('Should start and end with the same value', () => {
  const steps = film((frame) => ({ rx: 10 + frame * 3 }))
  const values = valuesOf(writtenPart(steps, 'rx', LOOP).animations)

  expect(values[0]).toBe('25')
  expect(values.at(-1)).toBe('25')
})

test('Should write a move the way animations want it', () => {
  const steps = film((frame) => ({ transform: `translate(${frame * 9} 4)` }))
  const { attrs, animations } = writtenPart(steps, 'transform', LOOP)

  expect(attrs.transform).toMatch(/^translate\(/)
  expect(animations).toContain('type="translate"')
  expect(valuesOf(animations).join('')).not.toContain('translate')
})

test('Should keep in its place what cannot be seen', () => {
  const steps = film((frame) => {
    const isHidden = frame > 3

    return {
      'fill-opacity': isHidden ? 0 : 1,
      cx: isHidden ? 0 : 50 + frame * 10,
    }
  })
  const values = valuesOf(writtenPart(steps, 'cx', LOOP).animations)

  expect(values.every((value) => Number(value) >= 50)).toBe(true)
})

test('Should shrink the sparks of eyes that are shut', () => {
  const dots = 'M40 40a3 3 0 1 0 6 0a3 3 0 1 0 -6 0'
  const steps = film((frame) => ({ d: frame === 4 ? '' : dots }))
  const values = valuesOf(writtenPart(steps, 'd', LOOP).animations)

  expect(values).toContain('M40 40a0 0 0 1 0 0 0a0 0 0 1 0 0 0')
})
