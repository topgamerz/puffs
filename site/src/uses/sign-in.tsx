import type { Spot } from 'botijo'
import type { BotijoElement } from 'botijo/react'
import type { CSSProperties, FormEvent, ReactElement } from 'react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { paintOf } from '../paint.ts'
import { Bot } from '../parts/bot.tsx'
import { Icon } from '../parts/icon.tsx'
import { Blank } from './blank.tsx'
import { Case } from './case.tsx'
import { DemoIcon } from './demo-icon.tsx'
import type { Door, Problem } from './door.ts'
import {
  CLOSED,
  isInside,
  isReading,
  KEEPER,
  moodOf,
  nameOf,
  PASSWORD,
  problemOf,
} from './door.ts'
import { caretOf } from './examples/caret.ts'
import { useDoor } from './use-door.ts'

const WRONG: Problem = {
  field: 'password',
  text: `That is not it. Try ${PASSWORD}.`,
}

const PRIVATE = {
  autoCapitalize: 'none',
  spellCheck: false,
  'data-1p-ignore': true,
  'data-bwignore': true,
  'data-lpignore': true,
} as const

export const SignIn = (): ReactElement => {
  const id = useId()
  const bot = useRef<BotijoElement>(null)
  const fields = {
    email: useRef<HTMLInputElement>(null),
    password: useRef<HTMLInputElement>(null),
  }
  const submit = useRef<HTMLButtonElement>(null)
  const { door, mine, playing, change, visit, play } = useDoor()
  const [missing, setMissing] = useState<Problem>()
  const inside = isInside(door)
  const checking = door.step === 'checking'
  const problem = door.step === 'wrong' ? WRONG : missing
  const name = inside ? nameOf(door.email) : KEEPER

  useLayoutEffect(() => {
    if (!inside || !document.activeElement?.closest('.blanks')) return

    submit.current!.focus({ preventScroll: true })
  }, [inside])

  const write = (part: Partial<Door>): void => {
    setMissing(undefined)
    change({ ...part, step: 'asking' })
  }

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault()

    if (door.step === 'checking') return

    if (inside) {
      change(CLOSED)

      return
    }

    const lack = problemOf(mine)

    setMissing(lack)

    if (!lack) {
      change({ step: 'checking' })

      return
    }

    fields[lack.field].current!.focus()
    bot.current!.play('nod')
  }

  const handlePlay = (): void => {
    setMissing(undefined)
    play()
  }

  const look = (): Spot | null => {
    return isReading(door) ? caretOf(fields[door.field!].current!) : null
  }

  return (
    <Case
      name="door"
      title="Welcome back"
      text={
        inside
          ? 'Your name picked this botijo. Try another email.'
          : 'Watch the eyes as you fill in both fields.'
      }
      files={['sign-in.tsx', 'moods.ts', 'caret.ts']}
    >
      <div
        className="keeper"
        style={{ '--bot': paintOf(name) } as CSSProperties}
      >
        <Bot
          ref={bot}
          name={name}
          state={moodOf(door)}
          lookAt={look}
          size="100%"
          follow
          interactive
        />
      </div>
      <form noValidate aria-label="Sign in demo" onSubmit={handleSubmit}>
        <div className="papers">
          <div className="blanks" inert={inside}>
            <Blank
              {...PRIVATE}
              ref={fields.email}
              label="Email"
              inputMode="email"
              placeholder="ada@example.com"
              aria-invalid={problem?.field === 'email'}
              aria-describedby={`${id}-problem`}
              value={door.email}
              active={door.field === 'email'}
              onActive={(here) => visit('email', here)}
              onChange={(event) => write({ email: event.target.value })}
            />
            <Blank
              {...PRIVATE}
              ref={fields.password}
              label="Password"
              type={door.shown ? 'text' : 'password'}
              placeholder={`Try ${PASSWORD}`}
              aria-invalid={problem?.field === 'password'}
              aria-describedby={`${id}-problem ${id}-terms`}
              value={door.password}
              active={door.field === 'password'}
              onActive={(here) => visit('password', here)}
              onChange={(event) => write({ password: event.target.value })}
            >
              <button
                type="button"
                className="reveal"
                aria-label={door.shown ? 'Hide password' : 'Show password'}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => change({ shown: !door.shown })}
              >
                <DemoIcon name={door.shown ? 'hide' : 'show'} />
              </button>
            </Blank>
          </div>
          <p className="greeting" role="status">
            {inside && 'Welcome back, '}
            {inside && <span>{name}</span>}
          </p>
        </div>
        <p className="problem" id={`${id}-problem`} role="alert">
          {problem?.text}
        </p>
        <div className="login-actions">
          <button
            ref={submit}
            type="submit"
            className="answer"
            aria-busy={checking}
          >
            {inside ? 'Sign out' : checking ? 'Checking…' : 'Sign in'}
          </button>
          <button type="button" className="autofill" onClick={handlePlay}>
            <Icon name={playing ? 'pause' : 'play'} size={15} />
            {playing ? 'Stop' : 'Fill it in for me'}
          </button>
        </div>
        <p className="terms" id={`${id}-terms`}>
          {inside ? (
            'You’re signed in to the demo.'
          ) : (
            <>
              Use any email and the password <strong>{PASSWORD}</strong>.
            </>
          )}
          <br />
          Nothing is sent or saved.
        </p>
      </form>
    </Case>
  )
}
