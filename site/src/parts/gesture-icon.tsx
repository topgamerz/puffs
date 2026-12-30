import type { ReactElement } from 'react'
import type { Verb } from '../expressions.ts'

const PATHS: Readonly<Record<Verb, string>> = {
  hop: 'M3 18C6 0 13 0 16 17l-4-3m4 3 3-4m-8 7h10',
  nod: 'm6 6 6 6 6-6M6 13l6 6 6-6',
  shake: 'M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5',
  wink: 'M5 9v6a1 1 0 0 0 2 0V9a1 1 0 0 0-2 0M13 14q3.5-5 7 0',
  spin: 'M7 17c-8-2-6-9 5-9 13 0 13 10 0 10l3-3m-3 3 3 3M12 3v9',
  flip: 'M5 16a8 8 0 1 1 9 4M5 16l-1-5m1 5 5-1',
  gasp: 'M4 12a3 5 0 1 0 6 0 3 5 0 1 0-6 0Zm10 0a3 5 0 1 0 6 0 3 5 0 1 0-6 0Z',
  sigh: 'M4 8h9a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M5 16h8a2.5 2.5 0 1 1-2.5 2.5',
}

interface GestureIconProps {
  readonly gesture: Verb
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
