import { useEffect, useState } from 'react'
import type { Door, Field } from './door.ts'
import { CLOSED, proceed, waitOf } from './door.ts'
import { doorAt, LAST_CUE, pauseAfter } from './scene.ts'

/**
 * The door as the visitor leaves it or, when asked, a scene that goes on by
 * itself until somebody touches something.
 */
export const useDoor = () => {
  const [mine, setMine] = useState(CLOSED)
  const [cue, setCue] = useState<number>()
  const playing = cue !== undefined && cue < LAST_CUE
  const wait = waitOf(mine)

  useEffect(() => {
    if (!playing) return undefined

    const timer = setTimeout(() => setCue(cue + 1), pauseAfter(cue) * 1000)

    return () => clearTimeout(timer)
  }, [cue, playing])

  useEffect(() => {
    if (!wait) return undefined

    const timer = setTimeout(() => setMine(proceed), wait)

    return () => clearTimeout(timer)
  }, [wait])

  const change = (part: Partial<Door>): void => {
    setCue(undefined)
    setMine((current) => ({ ...current, ...part }))
  }

  return {
    door: cue === undefined ? mine : doorAt(cue),
    /** What the visitor has written, whatever the scene shows. */
    mine,
    playing,
    change,
    /** Tells that somebody comes to a field, or leaves it. */
    visit: (field: Field, here: boolean): void => {
      if (here) change({ field })
      else setMine((current) => ({ ...current, field: undefined }))
    },
    /** Starts the scene, or stops it. */
    play: (): void => {
      setMine(CLOSED)
      setCue(playing ? undefined : 0)
    },
  }
}
