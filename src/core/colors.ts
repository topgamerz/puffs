export type Color =
  | 'tangerine'
  | 'honey'
  | 'lime'
  | 'leaf'
  | 'mint'
  | 'teal'
  | 'sky'
  | 'cobalt'
  | 'grape'
  | 'lilac'
  | 'bubblegum'
  | 'rose'
  | 'cherry'
  | 'peach'
  | 'milk'
  | 'ink'

/** Every built-in colour. Light, shadow and eyes are worked out from it. */
export const COLORS: Readonly<Record<Color, `#${string}`>> = {
  tangerine: '#ff7f32',
  honey: '#ffc02e',
  lime: '#a5dc3a',
  leaf: '#3ecb6b',
  mint: '#6fe3bd',
  teal: '#14b8b0',
  sky: '#45b6ff',
  cobalt: '#3b6cff',
  grape: '#8457ff',
  lilac: '#b9a2ff',
  bubblegum: '#ff7cc0',
  rose: '#ff5c86',
  cherry: '#f43f4b',
  peach: '#ffa78c',
  milk: '#f4eee4',
  ink: '#2b2e3a',
}
