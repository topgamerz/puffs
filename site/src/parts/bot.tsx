import { Botijo } from 'botijo/react'
import type { ComponentProps, ReactElement } from 'react'
import { createContext, memo, useContext } from 'react'

export const Moving = createContext(true)

export const Bot = memo(
  ({
    animate = true,
    ...rest
  }: ComponentProps<typeof Botijo>): ReactElement => {
    const moving = useContext(Moving)

    return <Botijo {...rest} animate={moving && animate} />
  },
)
