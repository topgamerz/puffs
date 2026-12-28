import type { ComponentProps, JSX, Ref } from 'preact'
import { h } from 'preact'
import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'preact/hooks'
import type { Animation, BotijoElement } from '../engine/animate.ts'
import { animateBotijo } from '../engine/animate.ts'
import type { BotijoOptions } from '../options.ts'
import { svgAttrs } from '../render/svg.ts'
import { stillMarkup } from '../still.ts'
import { receiveRef } from './ref.ts'
import type { Signalish } from './signals.ts'
import { splitProps } from './signals.ts'

type SvgProps = Omit<
  ComponentProps<'svg'>,
  keyof BotijoOptions | 'children' | 'dangerouslySetInnerHTML' | 'ref'
>

/** Every bot option, plus any attribute or event of an `<svg>`. */
export interface BotijoProps extends Signalish<BotijoOptions>, SvgProps {
  /** Gets the bot's `<svg>`, with a `play` method on it. */
  ref?: Ref<BotijoElement>
}

/**
 * An animated bot. The ref is its `<svg>`, with a `play` method on it.
 *
 * @example
 * <Botijo name="ada" state="thinking" size={96} />
 */
export const Botijo: (props: BotijoProps) => JSX.Element = (props) => {
  const [options, rest] = splitProps(props)
  const element = useRef<BotijoElement>(null)
  const animationRef = useRef<Animation>(null)
  const [markup] = useState(() => ({ __html: stillMarkup(options) }))
  const label = options.label ?? (props['aria-label'] as string | undefined)

  useLayoutEffect(() => {
    animationRef.current ??= animateBotijo(element.current!, options)
    animationRef.current.update(options)
  })

  useLayoutEffect(() => {
    return () => {
      animationRef.current!.stop()
      animationRef.current = null
    }
  }, [])

  useImperativeHandle(props.ref, () => element.current!, [])

  return h('svg', {
    ...svgAttrs({ ...options, label }),
    ...rest,
    ref: element,
    dangerouslySetInnerHTML: markup,
  })
}

receiveRef(Botijo)
