import type { Tint } from 'botijo'
import { CATALOG } from 'botijo'
import type { ReactElement } from 'react'
import type { Recipe } from '../recipe.ts'
import { Bot } from './bot.tsx'
import { Choice } from './choice.tsx'
import { Custom, Swatch } from './swatch.tsx'

const SHADES = ['none', ...CATALOG.color] as const

interface AppearanceProps {
  readonly recipe: Recipe
  readonly onChange: (part: Partial<Recipe>) => void
}

export const Appearance = ({
  recipe,
  onChange,
}: AppearanceProps): ReactElement => {
  const { shape, color, shade, eyes, finish } = recipe
  const paint = shade === 'none' ? color : ([color, shade] as const)
  const sample = {
    shape,
    eyes,
    finish,
    color: paint,
    size: '100%',
    animate: false,
  }
  const tint = (value: Tint): void => onChange({ color: value })
  const tone = (value: Tint | 'none'): void => onChange({ shade: value })
  const swap =
    shade === 'none'
      ? undefined
      : () => onChange({ color: shade, shade: color })

  return (
    <div className="controls">
      <Choice
        legend="Shape"
        look="thumb"
        values={CATALOG.shape}
        value={shape}
        onChange={(value) => onChange({ shape: value })}
      >
        {(value) => <Bot {...sample} shape={value} />}
      </Choice>
      <Choice
        legend="Eyes"
        look="variant"
        values={CATALOG.eyes}
        value={eyes}
        onChange={(value) => onChange({ eyes: value })}
      >
        {(value) => <Bot {...sample} eyes={value} />}
      </Choice>
      <Choice
        legend="Colour"
        look="swatch"
        values={CATALOG.color}
        value={color}
        onChange={tint}
        before={
          <button
            className="swap"
            type="button"
            title="Swap colours"
            aria-label="Swap colours"
            disabled={!swap}
            onClick={swap}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 8h18l-4-4m4 12H3l4 4" />
            </svg>
          </button>
        }
        extra={<Custom label="Custom colour" color={color} onChange={tint} />}
      >
        {(value) => <Swatch color={value} />}
      </Choice>
      <Choice
        legend="Second colour"
        look="swatch"
        values={SHADES}
        value={shade}
        onChange={tone}
        extra={
          <Custom label="Custom second colour" color={shade} onChange={tone} />
        }
      >
        {(value) => <Swatch color={value} />}
      </Choice>
      <Choice
        legend="Finish"
        look="variant"
        values={CATALOG.finish}
        value={finish}
        onChange={(value) => onChange({ finish: value })}
      >
        {(value) => <Bot {...sample} finish={value} />}
      </Choice>
    </div>
  )
}
