import type { Spot } from 'botijo'
import type { DragEvent } from 'react'
import { useRef, useState } from 'react'

/** Lets somebody drop a file on an element. */
export const useDrop = (onFile: (file: File) => void) => {
  const held = useRef<Spot>(null)
  const [over, setOver] = useState(false)

  const letGo = (): void => {
    held.current = null
    setOver(false)
  }

  return {
    over,
    /** Where the file is in the window while it is over the element. */
    held,
    /** Goes on the element. */
    target: {
      onDragOver: (event: DragEvent): void => {
        if (!event.dataTransfer.types.includes('Files')) return

        event.preventDefault()
        held.current = { x: event.clientX, y: event.clientY }
        setOver(true)
      },
      onDragLeave: (event: DragEvent): void => {
        const next = event.relatedTarget as Node | null

        if (!event.currentTarget.contains(next)) letGo()
      },
      onDrop: (event: DragEvent): void => {
        const [file] = event.dataTransfer.files

        if (!file) return

        event.preventDefault()
        letGo()
        onFile(file)
      },
    },
  }
}
