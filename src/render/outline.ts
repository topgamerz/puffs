import { FINISHES } from './finishes.ts'
import type { Attrs, Frame } from './nodes.ts'
import { live, tag } from './nodes.ts'
import type { Rig } from './rig.ts'

/** The edge of the body once more, which a still drawing writes only once. */
export const outlineMarkup = (rig: Rig, frame: Frame, attrs: Attrs): string => {
  const { id, finish, still } = rig

  return still && FINISHES[finish].rim
    ? tag('use', { href: `#${id}-p`, ...attrs })
    : live(frame, 'skin', 'path', attrs)
}
