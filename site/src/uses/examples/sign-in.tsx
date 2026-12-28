import { Botijo } from 'botijo/react'
import { useRef, useState } from 'react'
import { caretOf } from './caret'
import { AWAY, NO, PEEKING } from './moods'

export const MOODS = {
  asking: 'idle',
  checking: 'thinking',
  wrong: NO,
  right: 'success',
} as const

interface SignInProps {
  readonly step: keyof typeof MOODS
}

export const SignIn = ({ step }: SignInProps) => {
  const password = useRef<HTMLInputElement>(null)
  const [field, setField] =
    useState<HTMLInputElement | null>(null)
  const [shown, setShown] = useState(false)
  const active = step === 'asking' && field
  const secret =
    active && active.name === 'password'
  const reading = active && (shown || !secret)
  const hiding = shown ? PEEKING : AWAY

  return (
    <form onBlur={() => setField(null)}>
      <Botijo
        name="mercury"
        size={240}
        state={secret ? hiding : MOODS[step]}
        lookAt={() =>
          reading ? caretOf(active) : null
        }
      />
      <input
        name="email"
        aria-label="Email"
        onFocus={(event) => setField(event.target)}
      />
      <input
        ref={password}
        name="password"
        aria-label="Password"
        type={shown ? 'text' : 'password'}
        onFocus={(event) => setField(event.target)}
      />
      <button
        type="button"
        onFocus={() => setField(password.current)}
        onMouseDown={(event) =>
          event.preventDefault()
        }
        onClick={() => setShown(!shown)}
      >
        {shown ? 'Hide' : 'Show'} password
      </button>
    </form>
  )
}
