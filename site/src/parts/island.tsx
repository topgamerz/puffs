import type { ReactElement } from 'react'
import { useContext, useEffect, useRef } from 'react'
import { Moving } from './bot.tsx'

interface Mountable {
  readonly mount: (host: Element, animate: boolean) => () => void
}

interface IslandProps {
  readonly load: () => Promise<Mountable>
}

export const Island = ({ load }: IslandProps): ReactElement => {
  const host = useRef<HTMLSpanElement>(null)
  const moving = useContext(Moving)

  useEffect(() => {
    let isGone = false
    let unmount: (() => void) | undefined

    const start = async (): Promise<void> => {
      const { mount } = await load()

      if (!isGone) unmount = mount(host.current!, moving)
    }

    void start()

    return () => {
      isGone = true
      unmount?.()
    }
  }, [load, moving])

  return <span ref={host} className="island" />
}
