import { expect, test } from 'vitest'
import { calmMarkup } from '../../src/film/calm.ts'

test('Should show the still drawing to whoever prefers reduced motion', () => {
  const markup = calmMarkup('a1', '<path d="moving"/>', '<path d="still"/>')

  expect(markup).toContain('<g class="a1-m"><path d="moving"/></g>')
  expect(markup).toMatch(/<g class="a1-s"[^>]*><path d="still"\/><\/g>/)
  expect(markup).toMatch(
    /reduced-motion:reduce\)\{\.a1-s\{display:inline\}\.a1-m\{display:none\}/,
  )
})

test('Should hide the still drawing even without styles', () => {
  expect(calmMarkup('a1', '', '')).toContain('class="a1-s" display="none"')
})
