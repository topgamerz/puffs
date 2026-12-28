import type { Meter } from 'botijo/audio'
import { createMeter } from 'botijo/audio'
import type { ReactElement } from 'react'
import { useContext, useEffect, useRef, useState } from 'react'
import { Bot, Moving } from '../parts/bot.tsx'
import { Code } from '../parts/code.tsx'
import { Icon } from '../parts/icon.tsx'

const METER = `import { createMeter } from 'botijo/audio'
import { Botijo } from 'botijo/react'

const microphone = await navigator.mediaDevices.getUserMedia({
  audio: true,
})
const meter = createMeter(microphone)

<Botijo state="listening" level={meter.level} />`

interface VoiceProps {
  readonly name: string
}

export const Voice = ({ name }: VoiceProps): ReactElement => {
  const section = useRef<HTMLElement>(null)
  const moving = useContext(Moving)
  const [listening, setListening] = useState(false)
  const [meter, setMeter] = useState<Meter>()
  const [refused, setRefused] = useState(false)
  const [level, setLevel] = useState<number>()

  useEffect(() => {
    if (!listening || !moving) return undefined

    let cancelled = false
    let microphone: MediaStream | undefined
    let active: Meter | undefined

    const stop = (): void => {
      setListening(false)
      setMeter(undefined)
    }

    const listen = async (): Promise<void> => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        })

        if (cancelled) {
          for (const track of stream.getTracks()) track.stop()

          return
        }

        microphone = stream
        active = createMeter(stream)
        setMeter(active)
        stream.addEventListener('inactive', stop)
      } catch {
        if (!cancelled) {
          setRefused(true)
          stop()
        }
      }
    }

    const observer =
      typeof IntersectionObserver === 'undefined'
        ? undefined
        : new IntersectionObserver(([entry]) => {
            if (!entry?.isIntersecting) stop()
          })

    observer?.observe(section.current!)
    document.addEventListener('visibilitychange', stop)
    window.addEventListener('pagehide', stop)
    void listen()

    return () => {
      cancelled = true
      observer?.disconnect()
      document.removeEventListener('visibilitychange', stop)
      window.removeEventListener('pagehide', stop)
      microphone?.removeEventListener('inactive', stop)
      active?.stop()
      for (const track of microphone?.getTracks() ?? []) track.stop()
      stop()
    }
  }, [listening, moving])

  const toggle = (): void => {
    setRefused(false)
    setMeter(undefined)
    setListening(!listening)
  }

  return (
    <section className="voice" id="voice" ref={section}>
      <div className="split flipped">
        <div>
          <h2>Lip-sync without lips</h2>
          <p>
            {moving
              ? 'Try the slider or speak into your microphone. The botijo moves with the volume, and your audio stays on this device.'
              : 'Move the slider to see how the botijo responds to different volume levels.'}
          </p>
          <div className="mouthpiece">
            {moving && (
              <button type="button" className="answer" onClick={toggle}>
                {listening ? 'Stop listening' : 'Use my microphone'}
              </button>
            )}
            <label className="slider">
              Volume
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={level ?? 0}
                disabled={listening}
                onChange={(event) => setLevel(event.target.valueAsNumber)}
              />
            </label>
            <button
              type="button"
              className="round-button"
              aria-label="Reset volume"
              disabled={level === undefined || listening}
              onClick={() => setLevel(undefined)}
            >
              <Icon name="reset" size={18} />
            </button>
          </div>
          <p className="hint" role="status">
            {refused && 'The microphone is not available. Try the slider.'}
            {listening && !meter && 'Waiting for microphone access…'}
            {meter && 'Listening. Scroll away or switch tabs to stop.'}
          </p>
          <Code label="Code to follow a microphone">{METER}</Code>
        </div>
        <div className="stage">
          <Bot
            name={name}
            state={meter ? 'listening' : 'speaking'}
            level={meter ? meter.level : level}
            size="100%"
            shadow
            interactive
          />
        </div>
      </div>
    </section>
  )
}
