import type { ReactElement } from 'react'
import {
  useContext,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
} from 'react'
import type { Address } from '../address.ts'
import { dropParam, writeAddress } from '../address.ts'
import { webAddress } from '../embed.ts'
import type { Preview } from '../preview.ts'
import { preview } from '../preview.ts'
import { useSeen } from '../use-seen.ts'
import { Moving } from './bot.tsx'
import { Copy } from './copy.tsx'
import { Icon } from './icon.tsx'

interface PictureProps {
  readonly address: Address
}

/** The image that an address gives, and what the server says of it. */
export const Picture = ({ address }: PictureProps): ReactElement => {
  const moving = useContext(Moving)
  const figure = useRef<HTMLElement>(null)
  const seen = useSeen(figure, true)
  const asked = useDeferredValue(address)
  const link = `./view.html#${writeAddress(address, '')}`
  const [reply, setReply] = useState<Preview>()

  useEffect(() => {
    if (!seen) return undefined

    const url = webAddress(moving ? asked : dropParam(asked, 'animate'))
    let cancelled = false
    let worker: Worker | undefined
    const finish = (result: Preview): void => {
      worker?.terminate()
      if (!cancelled) setReply(result)
    }
    const local = (): void => {
      void preview(url).then(finish)
    }

    /** Recording every pose of the SVG loop can block a swipe on a phone. */
    if (typeof Worker === 'undefined' || location.protocol === 'file:') local()
    else {
      try {
        worker = new Worker(new URL('../preview-worker.ts', import.meta.url), {
          type: 'module',
        })
        worker.addEventListener('message', ({ data }: MessageEvent<Preview>) =>
          finish(data),
        )
        worker.addEventListener('error', (event) => {
          event.preventDefault()
          if (!cancelled) local()
        })
        worker.postMessage(url, [])
      } catch {
        local()
      }
    }

    return () => {
      cancelled = true
      worker?.terminate()
    }
  }, [asked, moving, seen])

  return (
    <figure className="picture" ref={figure}>
      <a href={link} target="_blank" rel="noopener noreferrer">
        <span className="preview">
          {reply && <img src={reply.source} alt={address.name} />}
        </span>
        <span className="primary">
          Open preview<span className="sr-only"> in a new tab</span>
          <Icon name="external" size={18} />
        </span>
      </a>
      <Copy text={link} link />
      <figcaption>
        <code>{reply?.summary ?? ' '}</code>
      </figcaption>
    </figure>
  )
}
