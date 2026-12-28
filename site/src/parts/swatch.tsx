import type { Color, Tint } from 'botijo'
import { COLORS } from 'botijo'
import type { ReactElement } from 'react'

interface SwatchProps {
  readonly color: Tint | 'none'
}

export const hexOf = (color: Tint): string => {
  return COLORS[color as Color] ?? color
}

export const Swatch = ({ color }: SwatchProps): ReactElement => {
  return (
    <span
      className={color === 'none' ? 'dab none' : 'dab'}
      style={{ background: color === 'none' ? undefined : hexOf(color) }}
    />
  )
}

interface CustomProps {
  readonly label: string
  readonly color: Tint | 'none'
  readonly onChange: (color: Tint) => void
}

export const Custom = ({
  label,
  color,
  onChange,
}: CustomProps): ReactElement => {
  return (
    <label
      className={color.startsWith('#') ? 'swatch chosen' : 'swatch'}
      title={label}
    >
      <span
        className="dab wheel"
        style={{ background: color.startsWith('#') ? color : undefined }}
      />
      <input
        type="color"
        aria-label={label}
        value={color === 'none' ? '#ffffff' : hexOf(color)}
        onChange={(event) => onChange(event.target.value as Tint)}
      />
    </label>
  )
}
