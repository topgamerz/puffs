import type { ReactElement } from 'react'
import { useContext, useEffect, useRef, useState } from 'react'
import { FIRST, LAST } from '../cast.ts'
import { B, J, T } from '../lettering.ts'
import { useSeen } from '../use-seen.ts'
import { Moving } from './bot.tsx'
import { Letter } from './letter.tsx'

const Hint = (): ReactElement => {
  return (
    <svg
      className="drag-hint"
      viewBox="0 0 155 93"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g transform="translate(4 19) rotate(-9) skewX(-10)">
        <path d="M6 4 3 22M2 3.8C18-3 26 11 12 18.5 8.5 20.4 5 21.2 1 21M22 10c.5 3.4-.8 9-1 11 2-5 5.7-12 9-11" />
        <path d="M43 12c-4-5-12.5.9-11.5 7 .6 4.5 7.7-1.3 11.5-8-1 3.9-2.5 10.5 1.4 10M59.8 11.6C53 6 44.7 20 50 20.6c3.8.4 9.3-6.8 10.6-10.2-.7 5.4-1.1 21-8.2 22-5.4.7-4.7-5 5.5-10.2l7.5-3.7" />
        <path d="m77 11-1.9 10C82 7 86 6.4 84 20.2c6-11.7 10-14.1 9.6-6.6-.5 5.7-.6 8.3 2.1 7M99.4 17c11.5-1.3 11-9.4 5.1-7.2-7.1 2.6-9.7 17.4 5 8.5M118 14l4-14m-5.5 20.6.2-.5" />
      </g>
      <path
        strokeWidth="2.4"
        d="M135 27c14 8 10 28-2 28-11 0-3-20 10-11 13 9 0 34-34 42m8-13-10.5 13.7 16.8 3.7"
      />
    </svg>
  )
}

interface WordmarkProps {
  readonly turn: number
  readonly wave: number
}

export const Wordmark = ({ turn, wave }: WordmarkProps): ReactElement => {
  const word = useRef<HTMLDivElement>(null)
  const moving = useContext(Moving)
  const visible = useSeen(word)
  const [follow, setFollow] = useState(false)

  useEffect(() => {
    if (!moving || !visible) return undefined

    let timer: ReturnType<typeof setTimeout>
    const look = (): void => {
      setFollow(true)
      clearTimeout(timer)
      timer = setTimeout(() => setFollow(false), 2100)
    }

    window.addEventListener('pointermove', look, { passive: true })

    return () => {
      window.removeEventListener('pointermove', look)
      clearTimeout(timer)
      setFollow(false)
    }
  }, [moving, visible])

  return (
    <div
      className="wordmark"
      role="group"
      aria-label="Play with the letters"
      ref={word}
    >
      <h1 className="sr-only">botijo</h1>
      <div className="syllable first">
        <svg className="type type-b" viewBox="0 0 514 695" aria-hidden="true">
          <path fillRule="evenodd" d={B} />
        </svg>
        <svg className="type type-t" viewBox="0 0 371 621" aria-hidden="true">
          <path d={T} />
        </svg>
        {FIRST.map((part) => (
          <Letter
            key={part.place}
            part={part}
            turn={turn}
            wave={wave}
            follow={follow}
          />
        ))}
        <Hint />
        <svg className="flourish" viewBox="0 0 57 50" aria-hidden="true">
          <path d="m7 40 14 3M11 16l16 11M40 4l3 13" />
        </svg>
      </div>
      <div className="syllable last">
        <svg className="type type-i" viewBox="0 0 182 490" aria-hidden="true">
          <rect width="182" height="490" rx="12" />
        </svg>
        <svg className="type type-j" viewBox="0 0 250 686" aria-hidden="true">
          <path d={J} />
        </svg>
        {LAST.map((part) => (
          <Letter
            key={part.place}
            part={part}
            turn={turn}
            wave={wave}
            follow={follow}
          />
        ))}
      </div>
    </div>
  )
}
