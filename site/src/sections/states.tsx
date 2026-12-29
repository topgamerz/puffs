import type { State } from 'botijo'
import { CATALOG } from 'botijo'
import type { BotijoElement } from 'botijo/react'
import type { CSSProperties, ReactElement } from 'react'
import { useId, useRef, useState } from 'react'
import { EXAMPLES } from '../expressions.ts'
import { paintOf } from '../paint.ts'
import { Bot } from '../parts/bot.tsx'
import { Code } from '../parts/code.tsx'
import { Gestures } from '../parts/gestures.tsx'
import { Save } from '../parts/save.tsx'
import { reactElement } from '../snippets.ts'

const longest = CATALOG.state.reduce((a, b) => (a.length >= b.length ? a : b))

interface StatesProps {
  readonly name: string
}

export const States = ({ name }: StatesProps): ReactElement => {
  const performer = useRef<BotijoElement>(null)
  const [state, setState] = useState<State>('happy')
  const group = useId()
  const options = { name, state }

  return (
    <section
      className="states"
      id="states"
      style={{ '--bot': paintOf(name) } as CSSProperties}
    >
      <div className="heading">
        <h2>It’s all in the eyes</h2>
        <p>
          Pick one of 24 states to try on your botijo. Two eyes and a few
          springs do all the talking.
        </p>
      </div>
      <div className="expressions">
        <div className="performer">
          <figure>
            <Bot ref={performer} {...options} size="100%" interactive shadow />
            <figcaption aria-live="polite">
              <h3>{state}</h3>
              <p>{EXAMPLES[state][1]}</p>
            </figcaption>
          </figure>
          <div className="expression-tools">
            <div
              className="state-code"
              data-example={reactElement({ name, state: longest })}
            >
              <Code label="Code for this state">{reactElement(options)}</Code>
            </div>
            <Save options={options} />
          </div>
        </div>
        <fieldset className="specimens">
          <legend className="sr-only">Try a state on your botijo</legend>
          {CATALOG.state.map((mood) => (
            <label key={mood}>
              <input
                type="radio"
                name={group}
                value={mood}
                checked={mood === state}
                onChange={() => setState(mood)}
              />
              <Bot
                name={EXAMPLES[mood][0]}
                state={mood}
                size="100%"
                animate={mood === state || 'hover'}
                interactive
              />
              <span>{mood}</span>
            </label>
          ))}
        </fieldset>
        <Gestures onPlay={(gesture) => performer.current?.play(gesture)} />
      </div>
    </section>
  )
}
