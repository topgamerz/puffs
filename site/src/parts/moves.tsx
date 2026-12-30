import type { ReactElement } from 'react'
import { useState } from 'react'
import type { Verb } from '../expressions.ts'
import { MOVES, VERBS } from '../expressions.ts'
import { Bot } from './bot.tsx'

interface MovesProps {
  readonly name: string
  readonly value: Verb | undefined
  readonly onPlay: (verb: Verb) => void
}

/** A bot halfway through each gesture. It does it while you point at it. */
export const Moves = ({ name, value, onPlay }: MovesProps): ReactElement => {
  const [tried, setTried] = useState<Verb>()

  return (
    <fieldset className="specimens moves">
      <legend className="sr-only">Ask your botijo for a gesture</legend>
      {VERBS.map((verb) => {
        const { still, loop } = MOVES[verb]
        const isTried = verb === tried

        return (
          <button
            key={verb}
            type="button"
            aria-current={verb === value}
            onClick={() => onPlay(verb)}
            onPointerEnter={({ pointerType }) => {
              if (pointerType !== 'touch') setTried(verb)
            }}
            onPointerLeave={() => setTried(undefined)}
          >
            <span className="frame">
              <Bot
                name={name}
                state={isTried ? loop : still}
                size="100%"
                animate={isTried}
                shadow
              />
            </span>
            <span>{verb}</span>
          </button>
        )
      })}
    </fieldset>
  )
}
