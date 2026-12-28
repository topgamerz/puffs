import type { Gesture } from 'botijo'
import type { ReactElement } from 'react'

const PATHS: Readonly<Record<Gesture, string>> = {
  hop: 'M3 18C6 0 13 0 16 17l-4-3m4 3 3-4m-8 7h10',
  nod: 'm6 6 6 6 6-6M6 13l6 6 6-6',
  shake: 'M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5',
  wink: 'M5 9v6a1 1 0 0 0 2 0V9a1 1 0 0 0-2 0M13 14q3.5-5 7 0',
  wiggle: 'M2 12c2-8 5-8 7 0s5 8 7 0q2.5-9 6-4',
  spin: 'M7 17c-8-2-6-9 5-9 13 0 13 10 0 10l3-3m-3 3 3 3M12 3v9',
  flip: 'M5 16a8 8 0 1 1 9 4M5 16l-1-5m1 5 5-1',
  poke: 'm9 9 12 4-5.5 2.5L13 21ZM6 6 4 4m6 1V2M5 10H2',
  shine:
    'M10 4c1 6 2 7 8 8-6 1-7 2-8 8-1-6-2-7-8-8 6-1 7-2 8-8ZM19 2v5m-2.5-2.5h5M19 17v4m-2-2h4',
  cheer: 'M3 16q3-6 6 0m6 0q3-6 6 0M12 3v4M4 6l2 2m14-2-2 2',
  pop: 'M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3',
  bow: 'M3 6h6a8 8 0 0 1 8 8v4m-5-5 5 5 5-5',
  shrug: 'M2 16q0-6 5-3t10-1 5 3M8 6v2m7-3v2',
  gasp: 'M4 12a3 5 0 1 0 6 0 3 5 0 1 0-6 0Zm10 0a3 5 0 1 0 6 0 3 5 0 1 0-6 0Z',
  doubletake: 'm3 8 4 4-4 4m5-8 4 4-4 4m8-7v6m5-6v6',
  sigh: 'M4 8h9a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M5 16h8a2.5 2.5 0 1 1-2.5 2.5',
  stretch: 'M4 20 20 4m-6 0h6v6M4 14v6h6',
  sneeze: 'm5 10 4 3-4 3m14-6-4 3 4 3M12 4v3m-6-2 1 2m11-2-1 2',
  roll: 'M21 14a9 9 0 1 0-9 7c9 0 10-14 1-14a5 5 0 1 0 4 8',
  melt: 'M3 14c3 0 1-9 9-9s6 9 9 9c3 0 1 5-3 4s-4 3-9 1-8 0-6-5Zm6-3v2m6-2v2',
}

interface GestureIconProps {
  readonly gesture: Gesture
}

export const GestureIcon = ({ gesture }: GestureIconProps): ReactElement => {
  return (
    <svg
      aria-hidden="true"
      width="23"
      height="23"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[gesture]} />
    </svg>
  )
}
