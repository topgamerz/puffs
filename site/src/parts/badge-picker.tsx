import type { Badge, Finish, Tint } from 'botijo'
import { CATALOG } from 'botijo'
import type { ReactElement } from 'react'
import { memo } from 'react'
import { lookOf } from '../../../src/look.ts'
import { badgeMarkup } from '../../../src/render/badge-paint.ts'
import { defsMarkup } from '../../../src/render/defs.ts'
import type { Recipe } from '../recipe.ts'
import { badgeOf, optionsOf } from '../recipe.ts'
import { Bot } from './bot.tsx'
import { Choice } from './choice.tsx'
import { Icon } from './icon.tsx'
import { Custom, Swatch } from './swatch.tsx'

const BADGES = ['auto', ...CATALOG.badge] as const
const COLOURS = ['auto', ...CATALOG.color] as const

interface BadgePickerProps {
  readonly recipe: Recipe
  readonly onChange: (part: Partial<Recipe>) => void
}

interface SignProps {
  readonly badge: Badge
  readonly finish: Finish
  readonly badgeColor: Tint | undefined
}

/** An image gives each sample its own set of gradients and threads. */
const Sign = memo((props: SignProps): ReactElement => {
  const { rig } = lookOf({ ...props, size: 36 }, 'sample')
  if (!rig.badge) return <span className="dab none" />

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-18 -18 36 36">${defsMarkup(rig, {})}${badgeMarkup(rig, rig.badge, {})}</svg>`

  return <img alt="" src={`data:image/svg+xml,${encodeURIComponent(svg)}`} />
})

export const BadgePicker = ({
  recipe,
  onChange,
}: BadgePickerProps): ReactElement => {
  const { badge, badgeColor, badgeCorner, finish } = recipe
  const options = optionsOf(recipe)
  const shown = badgeOf(recipe)
  const tint = (value: Tint | 'auto'): void => onChange({ badgeColor: value })

  return (
    <div className="badges">
      <Choice
        legend="Badge"
        look="thumb"
        values={BADGES}
        value={badge}
        onChange={(value) => onChange({ badge: value })}
      >
        {(value) =>
          value === 'auto' ? (
            'Auto'
          ) : (
            <Sign
              badge={value}
              finish={finish}
              badgeColor={options.badgeColor}
            />
          )
        }
      </Choice>
      {shown !== 'none' && (
        <>
          <Choice
            legend="Corner"
            look="thumb"
            values={CATALOG.badgeCorner}
            value={badgeCorner}
            onChange={(value) => onChange({ badgeCorner: value })}
          >
            {(corner) => (
              <Bot
                {...options}
                badgeCorner={corner}
                shadow={false}
                animate={false}
              />
            )}
          </Choice>
          <Choice
            legend="Badge colour"
            look="swatch"
            values={COLOURS}
            value={badgeColor}
            onChange={tint}
            extra={
              <Custom
                label="Custom badge colour"
                color={badgeColor === 'auto' ? 'none' : badgeColor}
                onChange={tint}
              />
            }
          >
            {(value) =>
              value === 'auto' ? (
                <Icon name="reset" size={16} />
              ) : (
                <Swatch color={value} />
              )
            }
          </Choice>
        </>
      )}
    </div>
  )
}
