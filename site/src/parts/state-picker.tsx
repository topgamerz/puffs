import type { State } from 'botijo'
import { CATALOG } from 'botijo'
import type { KeyboardEvent, ReactElement } from 'react'
import { useId, useRef, useState } from 'react'
import { EXAMPLES } from '../expressions.ts'
import type { Recipe } from '../recipe.ts'
import { optionsOf } from '../recipe.ts'
import { Bot } from './bot.tsx'
import { Icon } from './icon.tsx'

interface StatePickerProps {
  readonly recipe: Recipe
  readonly onChange: (state: State) => void
}

export const StatePicker = ({
  recipe,
  onChange,
}: StatePickerProps): ReactElement => {
  const group = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const { state } = recipe
  const options = optionsOf(recipe)
  const index = CATALOG.state.indexOf(state)
  const total = CATALOG.state.length

  const shift = (step: number): void => {
    onChange(CATALOG.state[(index + total + step) % total]!)
  }

  const close = (): void => {
    setOpen(false)
    trigger.current?.focus()
    trigger.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }

  const handleKey = (event: KeyboardEvent<HTMLElement>): void => {
    if (
      event.key === 'Escape' ||
      (event.key === 'Enter' && event.target instanceof HTMLInputElement)
    ) {
      event.preventDefault()
      close()
    }
  }

  return (
    <div className="state-picker" onKeyDown={open ? handleKey : undefined}>
      <div className="state-stepper">
        <span>
          State{' '}
          <span>
            {index + 1} / {total}
          </span>
        </span>
        <button
          type="button"
          className="round-button"
          aria-label="Previous state"
          onClick={() => shift(-1)}
        >
          <Icon name="chevron" />
        </button>
        <button
          type="button"
          className="round-button"
          aria-label="Next state"
          onClick={() => shift(1)}
        >
          <Icon name="chevron" />
        </button>
      </div>
      <button
        ref={trigger}
        type="button"
        className="current-state"
        title="Choose a state"
        aria-expanded={open}
        aria-controls={group}
        onClick={() => setOpen(!open)}
      >
        <Bot {...options} size={56} animate={false} shadow={false} />
        <span aria-live="polite">
          <strong>{state}</strong>
          {EXAMPLES[state][1]}
        </span>
        <Icon name="chevron" />
      </button>
      <fieldset id={group} className="all-states choice" hidden={!open}>
        <legend className="sr-only">Choose a state</legend>
        {open &&
          CATALOG.state.map((mood) => (
            <label key={mood} className="variant">
              <input
                type="radio"
                name={group}
                value={mood}
                checked={mood === state}
                onChange={() => onChange(mood)}
                onClick={(event) => {
                  if (event.detail) close()
                }}
              />
              <Bot
                {...options}
                state={mood}
                size={50}
                animate={false}
                shadow={false}
              />
              {mood}
            </label>
          ))}
      </fieldset>
    </div>
  )
}
