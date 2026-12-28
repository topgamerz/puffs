import type { ChangeEvent, ReactElement } from 'react'
import { Icon } from './icon.tsx'

interface WordProps {
  readonly label: string
  readonly value: string
  /** What it can be. Anything at all, if there is no list. */
  readonly options?: readonly string[] | undefined
  readonly onChange: (value: string) => void
}

type Field = HTMLInputElement | HTMLSelectElement

/** A word that can be changed without leaving the sentence it is in. */
export const Word = ({
  label,
  value,
  options,
  onChange,
}: WordProps): ReactElement => {
  const handleChange = (event: ChangeEvent<Field>): void => {
    onChange(event.target.value)
  }

  if (!options) {
    return (
      <span className="word-field">
        <span aria-hidden="true">{value || ' '}</span>
        <input
          aria-label={label}
          value={value}
          onChange={handleChange}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
      </span>
    )
  }

  const listed = options.includes(value) ? options : [value, ...options]

  return (
    <span className="word-field word-list">
      <span aria-hidden="true">{value}</span>
      <Icon name="chevron" size={22} />
      <select aria-label={label} value={value} onChange={handleChange}>
        {listed.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </span>
  )
}
