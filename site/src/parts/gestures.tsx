import type { Gesture } from 'botijo'
import { CATALOG, defineGesture } from 'botijo'
import type { ReactElement } from 'react'
import { useContext, useEffect, useState } from 'react'
import { Moving } from './bot.tsx'
import { Code } from './code.tsx'
import { GestureIcon } from './gesture-icon.tsx'

interface GesturesProps {
  readonly onPlay: (gesture: Gesture) => void
  readonly speed?: number
  readonly icons?: boolean
}

export const Gestures = ({
  onPlay,
  speed = 1,
  icons = false,
}: GesturesProps): ReactElement => {
  const moving = useContext(Moving)
  const [last, setLast] = useState<Gesture>('hop')
  const [playing, setPlaying] = useState<{ gesture: Gesture }>()

  useEffect(() => {
    if (!playing) return undefined

    const { seconds } = defineGesture({ from: playing.gesture })
    const timer = setTimeout(
      () => setPlaying(undefined),
      (seconds * 1000) / speed,
    )

    return () => clearTimeout(timer)
  }, [playing, speed])

  const handlePlay = (gesture: Gesture): void => {
    setLast(gesture)
    setPlaying({ gesture })
    onPlay(gesture)
  }

  return (
    <div className="gestures">
      <div className="gesture-heading">
        <p>
          <strong>Gestures</strong>{' '}
          <span>{moving ? 'Play once' : 'Motion paused'}</span>
        </p>
        <Code label="Code for this gesture">{`botijo.play('${last}')`}</Code>
      </div>
      <fieldset className="verbs" disabled={!moving}>
        <legend className="sr-only">Ask your botijo for a gesture</legend>
        {CATALOG.gesture.map((gesture) => (
          <button
            key={gesture}
            type="button"
            data-playing={playing?.gesture === gesture}
            onClick={() => handlePlay(gesture)}
          >
            {icons && <GestureIcon gesture={gesture} />}
            {gesture}
          </button>
        ))}
      </fieldset>
    </div>
  )
}
