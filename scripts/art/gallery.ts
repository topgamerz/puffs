import { CATALOG } from '../../src/catalog.ts'
import type { BotijoOptions } from '../../src/options.ts'
import type { Finish } from '../../src/render/finishes.ts'
import { tag } from '../../src/render/nodes.ts'
import { stillMarkup } from '../../src/still.ts'

interface Sample {
  readonly title: string
  readonly options: BotijoOptions
}

interface Backdrop {
  readonly markup: string
  readonly ink: string
}

const CELL = 100
const GAP = 16
const CAPTION = 26
const GREY = '#73798c'
const PALE = '#c9cdd9'
const MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'
const COLUMN = CELL + GAP
const ROW = CELL + CAPTION + GAP

const cellMarkup = (
  { title, options }: Sample,
  index: number,
  columns: number,
): string => {
  const x = (index % columns) * COLUMN + GAP / 2
  const y = Math.floor(index / columns) * ROW + GAP / 2
  const bot = tag(
    'svg',
    { width: CELL, height: CELL, viewBox: '0 0 100 100', overflow: 'visible' },
    stillMarkup(options),
  )
  const caption = tag(
    'text',
    { x: CELL / 2, y: CELL + CAPTION - 8, 'text-anchor': 'middle' },
    title,
  )

  return tag('g', { transform: `translate(${x} ${y})` }, bot + caption)
}

const galleryMarkup = (
  samples: readonly Sample[],
  columns: number,
  { markup, ink }: Backdrop = { markup: '', ink: GREY },
): string => {
  const width = columns * COLUMN
  const height = Math.ceil(samples.length / columns) * ROW

  return tag(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: `0 0 ${width} ${height}`,
      width,
      height,
      'font-family': MONO,
      'font-size': 14,
      fill: ink,
    },
    markup +
      samples
        .map((sample, index) => cellMarkup(sample, index, columns))
        .join(''),
  )
}

export const shapesArt = (): string => {
  const { shape, color, eyes } = CATALOG
  const samples = shape.map((value, index) => {
    return {
      title: value,
      options: {
        shape: value,
        color: color[index % 14],
        eyes: eyes[index % eyes.length],
      },
    }
  })

  return galleryMarkup(samples, 6)
}

export const eyesArt = (): string => {
  const samples = CATALOG.eyes.map((eyes, index) => {
    return {
      title: eyes,
      options: { shape: 'circle', color: EYE_COLORS[index], eyes } as const,
    }
  })

  return galleryMarkup(samples, samples.length)
}

export const colorsArt = (): string => {
  const samples = CATALOG.color.map((value) => {
    return {
      title: value,
      options: { shape: 'squircle', color: value, eyes: 'pill' } as const,
    }
  })

  return galleryMarkup(samples, 8)
}

const EYE_COLORS = [
  'honey',
  'mint',
  'tangerine',
  'sky',
  'lilac',
  'bubblegum',
] as const

const FINISH_LOOKS: Readonly<Record<Finish, BotijoOptions>> = {
  gloss: { shape: 'flower', color: 'cherry', eyes: 'dot' },
  matte: { shape: 'bear', color: 'honey', eyes: 'oval' },
  pearl: { shape: 'cloud', color: 'lilac', eyes: 'pill' },
  glass: { shape: 'circle', color: 'sky', eyes: 'pill' },
  flat: { shape: 'star', color: 'leaf', eyes: 'block' },
  line: { shape: 'cat', color: 'tangerine', eyes: 'tall' },
  plush: { shape: 'pebble', color: 'rose', eyes: 'oval' },
  crochet: { shape: 'bunny', color: 'lilac', eyes: 'dot' },
  fuzz: { shape: 'squircle', color: 'peach', eyes: 'pill' },
}

/** Half light, half dark, so that glass has something to show through. */
export const finishesArt = (): string => {
  const samples = CATALOG.finish.map((finish) => {
    return { title: finish, options: { finish, ...FINISH_LOOKS[finish] } }
  })
  const width = samples.length * COLUMN
  const horizon = GAP / 2 + CELL * 0.66
  const markup =
    tag(
      'clipPath',
      { id: 'card' },
      tag('rect', { width, height: ROW, rx: 20 }),
    ) +
    tag(
      'g',
      { 'clip-path': 'url(#card)' },
      tag('rect', { width, height: ROW, fill: '#fff' }) +
        tag('rect', { y: horizon, width, height: ROW, fill: '#14151d' }),
    )

  return galleryMarkup(samples, samples.length, { markup, ink: PALE })
}
