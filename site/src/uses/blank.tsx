import type { ComponentProps, ReactElement, ReactNode } from 'react'
import { useId } from 'react'

interface BlankProps extends ComponentProps<'input'> {
  readonly label: string
  /** Looks as if somebody were on it. */
  readonly active?: boolean
  /** Told when somebody comes to the field, or to its button, and leaves. */
  readonly onActive?: (active: boolean) => void
  /** Goes on the same line, after what is written. */
  readonly children?: ReactNode
}

export const Blank = ({
  label,
  active,
  onActive,
  children,
  ...input
}: BlankProps): ReactElement => {
  const id = useId()

  return (
    <div
      className="blank"
      data-active={active || undefined}
      onFocus={() => onActive?.(true)}
      onBlur={() => onActive?.(false)}
    >
      <label htmlFor={id}>{label}</label>
      <div>
        <input autoComplete="off" {...input} id={id} />
        {children}
      </div>
    </div>
  )
}
