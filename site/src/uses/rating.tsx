import type { CSSProperties, ReactElement } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Bot } from '../parts/bot.tsx'
import { Case } from './case.tsx'
import { MOODS } from './examples/rating.tsx'

const MIDDLE = 2
const MOST = MOODS.length - 1
const GLANCE = 900

export const Rating = (): ReactElement => {
  const knob = useRef<HTMLSpanElement>(null)
  const [value, setValue] = useState(MIDDLE)
  const [moved, setMoved] = useState<number>()
  const [word, mood] = MOODS[value]!

  useEffect(() => {
    if (moved === undefined) return undefined

    const timer = setTimeout(() => setMoved(undefined), GLANCE)

    return () => clearTimeout(timer)
  }, [moved])

  return (
    <Case
      name="rating"
      title="How was your visit?"
      text="Drag the slider. The botijo takes it personally."
      files={['rating.tsx']}
    >
      <Bot
        name="fig"
        state={mood}
        lookAt={() => (moved === undefined ? null : knob.current)}
        size="100%"
        interactive
      />
      <p className="verdict" aria-hidden="true">
        {word}
      </p>
      <div
        className="dial"
        style={{ '--value': value / MOST } as CSSProperties}
      >
        <span ref={knob} />
        <div className="marks" aria-hidden="true">
          {MOODS.map(([label]) => (
            <i key={label} />
          ))}
        </div>
        <input
          type="range"
          aria-label="How was your visit?"
          aria-valuetext={word}
          min={0}
          max={MOST}
          value={value}
          onChange={({ target }) => {
            setValue(target.valueAsNumber)
            setMoved(target.valueAsNumber)
          }}
        />
      </div>
      <div className="endpoints" aria-hidden="true">
        <span>{MOODS[0][0]}</span>
        <span>{MOODS[MOST]![0]}</span>
      </div>
    </Case>
  )
}
