import type { BotijoElement } from 'botijo'
import type { ReactElement } from 'react'
import { useContext, useEffect, useRef, useState } from 'react'
import type { Match } from '../match.ts'
import {
  hold,
  matchOf,
  nudge,
  pause,
  play,
  point,
  release,
  resize,
  scroll,
  spotOf,
  strike,
} from '../match.ts'
import { Moving } from '../parts/bot.tsx'
import { Crowd } from '../parts/crowd.tsx'
import { TennisBall } from '../parts/tennis-ball.tsx'
import { useSeen } from '../use-seen.ts'

type Aim = 'ball' | 'button' | 'nothing'

const AWAKE = '.tier svg:not(.sleeping)'

export const Look = (): ReactElement => {
  const moving = useContext(Moving)
  const section = useRef<HTMLElement>(null)
  const ball = useRef<HTMLButtonElement>(null)
  const x = useRef<HTMLElement>(null)
  const y = useRef<HTMLElement>(null)
  const match = useRef<Match>(null)
  const [aim, setAim] = useState<Aim>('ball')
  const seen = useSeen(section)

  useEffect(() => {
    const bots = [...section.current!.querySelectorAll<BotijoElement>(AWAKE)]
    const row = bots[0]!.parentElement
    const current = matchOf({
      field: ball.current!.parentElement!,
      ball: ball.current!,
      heads: bots.filter((bot) => bot.parentElement === row),
      crowd: bots,
      onSpot: (spot) => {
        x.current!.firstChild!.nodeValue = String(Math.round(spot.x))
        y.current!.firstChild!.nodeValue = String(Math.round(spot.y))
      },
    })
    const observer = new ResizeObserver(() => resize(current))
    match.current = current
    observer.observe(document.body)

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!seen) return undefined

    const current = match.current!
    const handleScroll = (): void => scroll(current)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })

    return () => window.removeEventListener('scroll', handleScroll)
  }, [seen])

  useEffect(() => {
    const current = match.current!

    if (!moving || !seen) return undefined

    play(current)

    return () => pause(current)
  }, [moving, seen])

  const take = (): void => {
    setAim('ball')
    point(match.current!)
  }

  return (
    <section ref={section} className="look" id="look">
      <div className="heading">
        <div>
          <h2>Tell it where to look</h2>
          <p>Press a line, or take the ball and throw it.</p>
        </div>
        <div className="orders" role="group" aria-label="Where to look">
          <button
            type="button"
            aria-label="botijo.lookAt({ x, y })"
            aria-pressed={aim === 'ball'}
            onClick={take}
          >
            botijo.lookAt({'{ '}
            <span>
              x: <b ref={x}>812</b>, y: <b ref={y}>340</b>
            </span>
            {' }'})
          </button>
          <button
            type="button"
            aria-pressed={aim === 'button'}
            onClick={(event) => {
              setAim('button')
              point(match.current!, event.currentTarget)
            }}
          >
            botijo.lookAt(<span>button</span>)
          </button>
          <button
            type="button"
            aria-pressed={aim === 'nothing'}
            onClick={() => {
              setAim('nothing')
              point(match.current!, null)
            }}
          >
            botijo.lookAt(<span>null</span>)
          </button>
        </div>
      </div>
      <div className="court">
        <TennisBall
          ref={ball}
          spot={() => spotOf(match.current!)}
          onTempt={(tempted) => {
            match.current!.tempts = tempted
          }}
          onHold={(spot) => {
            take()
            hold(match.current!, spot)
          }}
          onRelease={(speedX, speedY) => {
            release(match.current!, speedX, speedY)
          }}
          onBlur={() => {
            if (match.current!.waits) release(match.current!)
          }}
          onNudge={(across, down) => {
            take()
            nudge(match.current!, across, down)
          }}
          onStrike={() => {
            take()
            strike(match.current!)
          }}
        />
        <p className="court-keys">The arrow keys move it. Enter throws it.</p>
      </div>
      <Crowd />
    </section>
  )
}
