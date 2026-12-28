import { tag } from '../render/nodes.ts'

/**
 * Two drawings in one: whoever prefers reduced motion sees the still one. It
 * is hidden twice, because some programs leave styles out.
 */
export const calmMarkup = (
  id: string,
  moving: string,
  still: string,
): string => {
  const style = `.${id}-s{display:none}@media(prefers-reduced-motion:reduce){.${id}-s{display:inline}.${id}-m{display:none}}`

  return (
    tag('style', {}, style) +
    tag('g', { class: `${id}-m` }, moving) +
    tag('g', { class: `${id}-s`, display: 'none' }, still)
  )
}
