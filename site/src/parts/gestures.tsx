import { defineGesture } from 'botijo'
import type { ReactElement } from 'react'
import { useContext, useEffect, useState } from 'react'
import type { Verb } from '../expressions.ts'
import { VERBS } from '../expressions.ts'
import { Moving } from './bot.tsx'
import { Code } from './code.tsx'
import { GestureIcon } from './gesture-icon.tsx'

interface GesturesProps {
  readonly onPlay: (gesture: Verb) => void
  readonly speed: number
}

export const Gestures = ({ onPlay, speed }: GesturesProps): ReactElement => {
  const moving = useContext(Moving)
  const [last, setLast] = useState<Verb>('hop')
  const [playing, setPlaying] = useState<{ gesture: Verb }>()

  useEffect(() => {
    if (!playing) return undefined

    const { seconds } = defineGesture({ from: playing.gesture })
    const timer = setTimeout(
      () => setPlaying(undefined),
      (seconds * 1000) / speed,
    )

    return () => clearTimeout(timer)
  }, [playing, speed])

  const handlePlay = (gesture: Verb): void => {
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
        {VERBS.map((gesture) => (
          <button
            key={gesture}
            type="button"
            data-playing={playing?.gesture === gesture}
            onClick={() => handlePlay(gesture)}
          >
            <GestureIcon gesture={gesture} />
            {gesture}
          </button>
        ))}
      </fieldset>
    </div>
  )
}
