import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import type { State } from '../src/motion/states.ts'
import { renderBotijo } from '../src/render-string.ts'
import { cardArt, iconArt } from './art/card.ts'
import { colorsArt, eyesArt, finishesArt, shapesArt } from './art/gallery.ts'
import { CAST, stateArt } from './art/states.ts'
import { wordmarkArt } from './art/wordmark.ts'

const ROOT = resolve(import.meta.dirname, '..')

const FAVICON = {
  shape: 'circle',
  color: 'honey',
  eyes: 'pill',
  size: 32,
} as const

const toPng = (markup: string): Uint8Array => {
  return new Resvg(markup).render().asPng()
}

const states = Object.keys(CAST).map((state) => {
  return [`art/states/${state}.svg`, stateArt(state as State)] as const
})

const drawings: readonly (readonly [string, string | Uint8Array])[] = [
  ['art/botijo-light.svg', wordmarkArt('#14151d')],
  ['art/botijo-dark.svg', wordmarkArt('#f3f4f8')],
  ['art/shapes.svg', shapesArt()],
  ['art/eyes.svg', eyesArt()],
  ['art/colors.svg', colorsArt()],
  ['art/finishes.svg', finishesArt()],
  ['site/public/favicon.svg', renderBotijo(FAVICON)],
  ['site/public/apple-touch-icon.png', toPng(iconArt(180))],
  ['site/public/og.png', toPng(cardArt())],
  ...states,
]

const save = async (
  file: string,
  content: string | Uint8Array,
): Promise<void> => {
  const path = resolve(ROOT, file)

  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, content)
  console.log(`${file} ${Math.round(content.length / 1000)} kB`)
}

await Promise.all(drawings.map(([file, content]) => save(file, content)))
