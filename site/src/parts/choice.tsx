import type { ReactElement, ReactNode } from 'react'
import { useId } from 'react'

interface ChoiceProps<Value extends string> {
  readonly legend: string
  readonly values: readonly Value[]
  readonly value: Value
  readonly onChange: (value: Value) => void
  readonly look: 'variant' | 'thumb' | 'swatch'
  readonly before?: ReactNode
  readonly extra?: ReactNode
  readonly children: (value: Value) => ReactNode
}

export const Choice = <Value extends string>({
  legend,
  values,
  value,
  onChange,
  look,
  before,
  extra,
  children,
}: ChoiceProps<Value>): ReactElement => {
  const name = useId()

  return (
    <fieldset className="choice">
      <legend>
        {legend} <output>{value}</output>
      </legend>
      <div className={look === 'swatch' ? 'swatches' : `${look}s`}>
        {before}
        {values.map((option) => (
          <label key={option} className={look} title={option}>
            <input
              type="radio"
              name={name}
              value={option}
              checked={option === value}
              onChange={() => onChange(option)}
              aria-label={option}
            />
            {children(option)}
            {look === 'variant' && option}
          </label>
        ))}
        {extra}
      </div>
    </fieldset>
  )
}
