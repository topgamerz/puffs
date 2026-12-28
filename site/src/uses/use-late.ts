import { useEffect, useState } from 'react'

/** The same value, some milliseconds later. */
export const useLate = <T>(value: T, delay: number): T => {
  const [late, setLate] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setLate(value), delay)

    return () => clearTimeout(timer)
  }, [delay, value])

  return late
}
