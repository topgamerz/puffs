import type { ReactElement } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Bot } from '../parts/bot.tsx'
import { Icon } from '../parts/icon.tsx'
import { Case } from './case.tsx'
import { DemoIcon } from './demo-icon.tsx'

interface Stop {
  /** What it talks about. Without it, the guide looks at you. */
  readonly spot?: 'sales' | 'week' | 'order' | 'owner'
  readonly text: string
}

const STOPS: readonly Stop[] = [
  { text: 'Welcome to your café. Let’s take a look around.' },
  { spot: 'sales', text: 'Here is what you have sold today.' },
  { spot: 'week', text: 'This is your week. Monday was slow.' },
  { spot: 'order', text: 'New orders start here.' },
  { spot: 'owner', text: 'And this one is you.' },
  { text: 'That is all. The place is yours.' },
]

const WEEK = {
  Monday: 24,
  Tuesday: 52,
  Wednesday: 46,
  Thursday: 68,
  Friday: 100,
  Saturday: 0,
  Sunday: 0,
}

const SPEECH = 1700

export const Tour = (): ReactElement => {
  const screen = useRef<HTMLDivElement>(null)
  const guide = useRef<HTMLDivElement>(null)
  const forward = useRef<HTMLButtonElement>(null)
  const [stop, setStop] = useState(0)
  const [speech, setSpeech] = useState<number>()
  const { spot, text } = STOPS[stop]!
  const last = stop === STOPS.length - 1
  const silent = last ? 'happy' : 'idle'

  useEffect(() => {
    if (speech === undefined) return undefined

    const timer = setTimeout(() => setSpeech(undefined), SPEECH)

    return () => clearTimeout(timer)
  }, [speech])

  const go = (next: number): void => {
    setStop(next)
    setSpeech(next)

    if (!next) forward.current!.focus({ preventScroll: true })
  }

  const look = (): Element | null => {
    return spot ? screen.current!.querySelector(`.${spot}`) : null
  }

  const milestone = (name: NonNullable<Stop['spot']>) => {
    return {
      className: name,
      'aria-pressed': spot === name,
      onClick: () => go(STOPS.findIndex((step) => step.spot === name)),
    }
  }

  return (
    <Case
      name="tour"
      title="Café Botijo"
      emblem={<DemoIcon name="coffee" size={24} />}
      text="Follow the guide or pick a spot on the dashboard."
      files={['tour.tsx']}
    >
      <div className="screen" ref={screen} data-spot={spot}>
        <button type="button" {...milestone('sales')}>
          <span>Sales today</span>€1,284
        </button>
        <button type="button" aria-label="Your profile" {...milestone('owner')}>
          <Bot
            name="olga"
            lookAt={() => (spot === 'owner' ? guide.current : null)}
            size={72}
          />
        </button>
        <button type="button" aria-label="Weekly sales" {...milestone('week')}>
          {Object.entries(WEEK).map(([day, height]) => (
            <span key={day} style={{ height: `${height}%` }}>
              {day[0]}
            </span>
          ))}
        </button>
        <button type="button" {...milestone('order')}>
          <DemoIcon name="plus" size={17} />
          New order
        </button>
      </div>
      <div className="guide">
        <div ref={guide}>
          <Bot
            name="scout"
            state={speech === undefined ? silent : 'speaking'}
            lookAt={look}
            size="100%"
            interactive
          />
        </div>
        <div>
          <span className="step">
            Tour · {stop + 1} of {STOPS.length}
          </span>
          <p aria-live="polite">{text}</p>
          <div className="guide-actions">
            <button
              ref={forward}
              type="button"
              className="answer"
              onClick={() => go(last ? 0 : stop + 1)}
            >
              {last ? 'Start again' : 'Next'}
              <Icon name={last ? 'reset' : 'arrow'} size={17} />
            </button>
            {stop > 0 && !last && (
              <button
                type="button"
                className="next"
                onClick={() => go(stop - 1)}
              >
                Back
              </button>
            )}
          </div>
        </div>
      </div>
    </Case>
  )
}
