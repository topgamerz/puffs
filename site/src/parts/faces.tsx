import type { State } from 'botijo'
import type { ReactElement } from 'react'
import { useId, useMemo } from 'react'
import { closeUps } from '../shot.ts'
import { Bot } from './bot.tsx'

interface FacesProps {
  readonly name: string
  readonly states: readonly State[]
  readonly value: State
  readonly onChange: (state: State) => void
}

/** The eyes of a bot in each state. Only the chosen one moves by itself. */
export const Faces = ({
  name,
  states,
  value,
  onChange,
}: FacesProps): ReactElement => {
  const group = useId()
  const shots = useMemo(() => closeUps(name, states), [name, states])

  return (
    <fieldset className="specimens">
      <legend className="sr-only">Try a state on your botijo</legend>
      {states.map((state, index) => (
        <label key={state}>
          <input
            type="radio"
            name={group}
            value={state}
            checked={state === value}
            onChange={() => onChange(state)}
          />
          <span className="frame" style={shots[index]}>
            <Bot
              name={name}
              state={state}
              size="100%"
              animate={state === value || 'hover'}
              interactive
            />
          </span>
          <span>{state}</span>
        </label>
      ))}
    </fieldset>
  )
}
