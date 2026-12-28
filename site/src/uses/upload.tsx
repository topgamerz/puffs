import type { BotijoElement } from 'botijo/react'
import type { ChangeEvent, CSSProperties, ReactElement } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Bot } from '../parts/bot.tsx'
import { Case } from './case.tsx'
import { DemoIcon } from './demo-icon.tsx'
import { MOODS, rolling } from './examples/upload.tsx'
import type { Stage, Trip } from './trip.ts'
import { advance, AT_HOME, LEAP_BACK, turnsAcross, weightOf } from './trip.ts'
import { useDrop } from './use-drop.ts'

const TICK = 0.1

const NEWS: Readonly<Record<Stage, string>> = {
  ready: 'This is a demo. Files stay on your device.',
  sending: 'Sending.',
  cut: 'The connection dropped. Nothing is lost.',
  sent: 'It got there.',
}

const ACTIONS: Readonly<Record<Stage, string>> = {
  ready: 'Send it',
  sending: 'Pull the plug',
  cut: 'Plug it back in',
  sent: 'Send another',
}

export const Upload = (): ReactElement => {
  const bot = useRef<BotijoElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const lane = useRef<HTMLDivElement>(null)
  const wheel = useRef<HTMLDivElement>(null)
  const [trip, setTrip] = useState(AT_HOME)
  const [roll, setRoll] = useState(MOODS.sending)
  const { file, stage, progress } = trip
  const percent = Math.floor(progress * 100)
  const mood = stage === 'sending' ? roll : MOODS[stage]

  useEffect(() => {
    if (stage !== 'sending') return undefined

    const timer = setInterval(() => {
      setTrip((current) => advance(current, TICK))
    }, TICK * 1000)

    return () => clearInterval(timer)
  }, [stage])

  const setOff = (from: Trip): void => {
    const road = lane.current!.clientWidth

    setRoll(rolling(turnsAcross(road, wheel.current!.clientWidth)))
    setTrip({ ...from, stage: 'sending' })
  }

  const bring = ({ name, size }: File): void => {
    setOff({ ...AT_HOME, file: name, bytes: size })
  }

  const { over, held, target } = useDrop(bring)

  const handleClick = (): void => {
    if (stage === 'ready' || stage === 'cut') setOff(trip)
    if (stage === 'sending') setTrip({ ...trip, stage: 'cut' })
    if (stage !== 'sent') return

    setTrip(AT_HOME)
    bot.current!.play(LEAP_BACK)
  }

  const handleChoose = (event: ChangeEvent<HTMLInputElement>): void => {
    const [chosen] = event.target.files!

    if (!chosen) return

    bring(chosen)
    button.current!.focus({ preventScroll: true })
  }

  return (
    <Case
      name="upload"
      title="File transfer"
      text="Send the sample or drop a file. Try pulling the plug."
      files={['upload.tsx']}
      dropTarget={target}
    >
      <div
        className="road"
        data-stage={stage}
        data-over={over || undefined}
        style={{ '--progress': progress } as CSSProperties}
      >
        <div className="load">
          <DemoIcon name="file" size={24} />
          <p>
            <strong>{file}</strong>
            {weightOf(trip)}
          </p>
          {stage === 'ready' && (
            <label>
              Change <span className="sr-only">the file</span>
              <input className="sr-only" type="file" onChange={handleChoose} />
            </label>
          )}
        </div>
        <div
          ref={lane}
          className="lane"
          role="progressbar"
          aria-label={`Upload of ${file}`}
          aria-valuenow={percent}
        >
          <div ref={wheel}>
            <Bot
              ref={bot}
              name="chloe"
              state={over ? 'waiting' : mood}
              level={progress}
              lookAt={() => held.current}
              size="100%"
              follow
              interactive
            />
          </div>
        </div>
        <div className="transfer-status">
          <p role="status">
            {over ? 'Drop a file to try it here.' : NEWS[stage]}
          </p>
          <p className="percent" aria-hidden="true">
            {percent}
            <small>%</small>
          </p>
        </div>
        <button
          ref={button}
          type="button"
          className="answer"
          onClick={handleClick}
        >
          {ACTIONS[stage]}
        </button>
      </div>
    </Case>
  )
}
