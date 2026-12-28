import { useSyncExternalStore } from 'react'

const REDUCED = '(prefers-reduced-motion: reduce)'

const subscribe = (change: () => void): (() => void) => {
  const media = matchMedia(REDUCED)

  media.addEventListener('change', change)

  return () => media.removeEventListener('change', change)
}

const reduced = (): boolean => matchMedia(REDUCED).matches

export const useReducedMotion = (): boolean => {
  return useSyncExternalStore(subscribe, reduced, () => false)
}
