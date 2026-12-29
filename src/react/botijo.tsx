import type { ForwardRefExoticComponent, RefAttributes, SVGProps } from 'react'
import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import type { Animation, BotijoElement } from '../engine/animate.ts'
import { animateBotijo } from '../engine/animate.ts'
import type { BotijoOptions } from '../options.ts'
import { svgAttrs } from '../render/svg.ts'
import { splitOptions } from '../split-options.ts'
import { stillMarkup } from '../still.ts'

type SvgProps = Omit<
  SVGProps<SVGSVGElement>,
  keyof BotijoOptions | 'children' | 'dangerouslySetInnerHTML' | 'ref'
>

/** Every bot option, plus any attribute or event of an `<svg>`. */
export interface BotijoProps extends BotijoOptions, SvgProps {}

const useIsomorphicLayoutEffect =
  typeof document === 'undefined' ? useEffect : useLayoutEffect

/**
 * An animated bot. The ref is its `<svg>`, with a `play` method on it.
 *
 * @example
 * <Botijo name="ada" state="thinking" size={96} />
 */
export const Botijo: ForwardRefExoticComponent<
  BotijoProps & RefAttributes<BotijoElement>
> = forwardRef<BotijoElement, BotijoProps>((props, ref) => {
  const [options, rest] = splitOptions(props)
  const element = useRef<BotijoElement>(null)
  const animation = useRef<Animation>(null)
  const mark = useId().replaceAll(/\W/g, '')
  // It is only drawn if somebody reads it. When hydrating, nobody does.
  const [markup] = useState(() => ({
    __html: { toString: () => stillMarkup(options, undefined, mark) },
  }))
  const label = options.label ?? props['aria-label']

  useIsomorphicLayoutEffect(() => {
    const isDrawn = !animation.current

    animation.current = animateBotijo(element.current!, options, isDrawn)

    return animation.current.stop
  }, [])

  useIsomorphicLayoutEffect(() => {
    animation.current?.update(options)
  })

  useImperativeHandle(ref, () => element.current!, [])

  return (
    <svg
      {...svgAttrs({ ...options, label })}
      {...rest}
      ref={element}
      dangerouslySetInnerHTML={markup}
    />
  )
})

Botijo.displayName = 'Botijo'
