import type { State } from 'botijo'
import { CATALOG } from 'botijo'
import type { BotijoElement } from 'botijo/react'
import type { CSSProperties, ReactElement } from 'react'
import { useContext, useRef, useState } from 'react'
import type { Verb } from '../expressions.ts'
import { GROUPS, MOVES, STATES, VERBS } from '../expressions.ts'
import { paintOf } from '../paint.ts'
import { Bot, Moving } from '../parts/bot.tsx'
import { Code } from '../parts/code.tsx'
import { Faces } from '../parts/faces.tsx'
import { Moves } from '../parts/moves.tsx'
import { Save } from '../parts/save.tsx'
import { Tabs } from '../parts/tabs.tsx'
import { reactElement } from '../snippets.ts'

const longest = CATALOG.state.reduce((a, b) => (a.length >= b.length ? a : b))

interface StatesProps {
  readonly name: string
}

export const States = ({ name }: StatesProps): ReactElement => {
  const performer = useRef<BotijoElement>(null)
  const moving = useContext(Moving)
  const [state, setState] = useState<State>('happy')
  const [verb, setVerb] = useState<Verb>()
  const still = verb ? MOVES[verb].still : state
  const tab = verb
    ? GROUPS.length
    : GROUPS.findIndex(({ states }) => states.includes(state))

  const pick = (next: State): void => {
    setVerb(undefined)
    setState(next)
  }

  /** Some states hide what a gesture does: nobody can wink while asleep. */
  const perform = (next: Verb): void => {
    setVerb(next)
    setState('idle')
    performer.current?.play(next)
  }

  const open = (index: number): void => {
    const group = GROUPS[index]

    if (group) pick(group.states[0]!)
    else perform(VERBS[0]!)
  }

  const tabs = [
    ...GROUPS.map((group) => ({
      name: group.name,
      content: (
        <Faces
          name={name}
          states={group.states}
          value={state}
          onChange={pick}
        />
      ),
    })),
    {
      name: 'Gestures',
      content: <Moves name={name} value={verb} onPlay={perform} />,
    },
  ]

  return (
    <section
      className="states"
      id="states"
      style={{ '--bot': paintOf(name) } as CSSProperties}
    >
      <div className="heading">
        <h2>It’s all in the eyes</h2>
        <p>
          Pick a state and your botijo stays that way. Play a gesture and it
          goes straight back to what it was doing.
        </p>
      </div>
      <div className="expressions">
        <figure className="performer">
          <Bot
            ref={performer}
            name={name}
            state={moving ? state : still}
            size="100%"
            interactive
            shadow
          />
          <figcaption aria-live="polite">
            <h3>{verb ?? state}</h3>
            <p>{verb ? MOVES[verb].does : STATES[state]}</p>
          </figcaption>
        </figure>
        <Tabs label="Expressions" tabs={tabs} selection={[tab, open]} />
        <div className="expression-tools">
          <div
            className="state-code"
            data-example={reactElement({ name, state: longest })}
          >
            <Code label={`Code for this ${verb ? 'gesture' : 'state'}`}>
              {verb ? `botijo.play('${verb}')` : reactElement({ name, state })}
            </Code>
          </div>
          <Save options={{ name, state: still }} />
        </div>
      </div>
    </section>
  )
}
