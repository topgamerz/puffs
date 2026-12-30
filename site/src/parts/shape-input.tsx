import type { ContourShape, Point, RadialShape } from 'botijo'
import type { ReactElement } from 'react'
import { useId, useState } from 'react'
import { measurementsOf } from '../../../src/core/define-shape.ts'

export type Measurements = ContourShape | RadialShape

export const KITE: ContourShape = {
  contour: [
    [30, 0],
    [66, 24],
    [49, 58],
    [12, 58],
    [0, 24],
  ],
}
export const PETALS: RadialShape = {
  radii: [8, 5, 8, 5, 8, 5, 8, 5, 8, 5, 8, 5],
}

interface ShapeInputProps {
  readonly value: Measurements
  readonly onChange: (shape: Measurements) => void
}

const point = (value: unknown): value is Point => {
  return (
    Array.isArray(value) && value.length === 2 && value.every(Number.isFinite)
  )
}

const read = (text: string, polygon: boolean): Measurements | undefined => {
  let list: unknown

  try {
    list = JSON.parse(text)
  } catch {
    return undefined
  }

  if (!Array.isArray(list)) return undefined
  let shape: Measurements

  if (polygon) {
    if (!list.every(point)) return undefined
    shape = { contour: list }
  } else {
    shape = { radii: list }
  }

  return measurementsOf(shape) ? shape : undefined
}

const show = (shape: Measurements): string => {
  if (shape.radii) return `[${shape.radii.join(', ')}]`

  const points = shape.contour.map(([x, y]) => `  [${x}, ${y}]`)

  return `[\n${points.join(',\n')}\n]`
}

/** Keep the last valid shape visible while the visitor edits the list. */
export const ShapeInput = ({
  value,
  onChange,
}: ShapeInputProps): ReactElement => {
  const id = useId()
  const [text, setText] = useState(() => show(value))
  const [valid, setValid] = useState(true)
  const polygon = Boolean(value.contour)

  const update = (next: string): void => {
    const shape = read(next, polygon)

    setText(next)
    setValid(Boolean(shape))
    if (shape) onChange(shape)
  }

  return (
    <div className="shape-input">
      <label htmlFor={id}>
        {polygon ? 'Outline points' : 'Distances from the centre'}
      </label>
      <p id={`${id}-help`}>
        {polygon
          ? 'Paste a JSON list of [x, y] points in order. The last joins the first. Use one solid outline, with y increasing downwards.'
          : 'Paste a JSON list of positive radii. Start on the right and go clockwise at equal angles, once around the body.'}
      </p>
      <textarea
        id={id}
        spellCheck={false}
        value={text}
        rows={polygon ? 8 : 4}
        aria-describedby={`${id}-help ${id}-status`}
        aria-invalid={!valid}
        onChange={({ target }) => update(target.value)}
      />
      <div>
        <button
          type="button"
          className="pill"
          onClick={() => update(show(polygon ? KITE : PETALS))}
        >
          Load example
        </button>
        <p role="status" id={`${id}-status`}>
          {valid
            ? 'The body is fitted to the canvas.'
            : `Enter a JSON array of ${polygon ? 'at least three [x, y] pairs enclosing an area' : 'positive numbers'}. The last valid shape is still shown.`}
        </p>
      </div>
    </div>
  )
}
