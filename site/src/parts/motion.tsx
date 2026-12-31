import type { Gesture } from 'botijo'
import type { CSSProperties, ReactElement } from 'react'
import { useId } from 'react'
import type { Recipe } from '../recipe.ts'
import { BadgePicker } from './badge-picker.tsx'
import { Gestures } from './gestures.tsx'
import { StatePicker } from './state-picker.tsx'

interface MotionProps {
  readonly recipe: Recipe
  readonly onChange: (part: Partial<Recipe>) => void
  readonly onPlay: (gesture: Gesture) => void
}

const SWITCHES = [
  ['follow', 'Follow pointer'],
  ['interactive', 'React to touch'],
  ['shadow', 'Shadow'],
] as const

const SLOW = 0.5
const FAST = 2

export const Motion = ({
  recipe,
  onChange,
  onPlay,
}: MotionProps): ReactElement => {
  const speed = useId()
  const progress = (recipe.speed - SLOW) / (FAST - SLOW)

  return (
    <div className="controls movement">
      <StatePicker recipe={recipe} onChange={(state) => onChange({ state })} />
      <BadgePicker recipe={recipe} onChange={onChange} />
      <div className="speed">
        <label htmlFor={speed}>Speed</label>
        <input
          id={speed}
          type="range"
          min={SLOW}
          max={FAST}
          step="0.25"
          value={recipe.speed}
          style={{ '--progress': `${progress * 100}%` } as CSSProperties}
          aria-valuetext={`${recipe.speed}×`}
          onChange={(event) => onChange({ speed: event.target.valueAsNumber })}
        />
        <output htmlFor={speed}>{recipe.speed}×</output>
      </div>
      <div className="behaviours">
        {SWITCHES.map(([key, label]) => (
          <label key={key} className="switch">
            <input
              type="checkbox"
              checked={recipe[key]}
              onChange={(event) => onChange({ [key]: event.target.checked })}
            />
            {label}
          </label>
        ))}
      </div>
      <Gestures speed={recipe.speed} onPlay={onPlay} />
    </div>
  )
}
