import type { Frame } from './nodes.ts'
import { live, tag } from './nodes.ts'

/**
 * Something slow to draw, kept apart from all that moves. Safari works out a
 * filter on its main thread, and again whenever something around it changes.
 * It never does inside a marker, so there it is done once.
 */
export const decalMarkup = (id: string, drawing: string): string => {
  return tag(
    'marker',
    { id, markerUnits: 'userSpaceOnUse', overflow: 'visible', fill: 'none' },
    drawing,
  )
}

/** Where a decal goes. Nothing around may fill it, or the decal would fade. */
export const stickerMarkup = (
  frame: Frame,
  key: string,
  id: string,
): string => {
  return live(frame, key, 'path', {
    d: 'M0 0H1',
    'marker-start': `url(#${id})`,
  })
}
