import { Botijo } from 'botijo/react'
import type { ComponentProps, CSSProperties, ReactElement } from 'react'
import { createContext, memo, useContext } from 'react'

export const Moving = createContext(true)

const widthOf = (size?: number | string): CSSProperties | undefined => {
  if (typeof size !== 'number') return undefined

  return { '--bot-size': `${size}px` } as CSSProperties
}

/** The size goes on a box around it. See `.bot` in `base.css`. */
export const Bot = memo(
  ({
    animate = true,
    size,
    ...rest
  }: ComponentProps<typeof Botijo>): ReactElement => {
    const moving = useContext(Moving)

    return (
      <span className="bot" style={widthOf(size)}>
        <Botijo {...rest} size="100%" animate={moving && animate} />
      </span>
    )
  },
)
