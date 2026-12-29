import type { RefObject } from 'react'
import { startTransition, useEffect, useState } from 'react'

export const useSeen = (
  element: RefObject<Element | null>,
  once = false,
): boolean => {
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    if (!element.current) return undefined
    if (typeof IntersectionObserver === 'undefined') {
      const frame = requestAnimationFrame(() => setSeen(true))

      return () => cancelAnimationFrame(frame)
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = (entry?.intersectionRatio ?? 0) >= 0.3

        // What shows up then is built bit by bit, between frames.
        startTransition(() => setSeen(visible))
        if (once && visible) observer.disconnect()
      },
      { threshold: 0.3 },
    )

    observer.observe(element.current)

    return () => observer.disconnect()
  }, [element, once])

  return seen
}
