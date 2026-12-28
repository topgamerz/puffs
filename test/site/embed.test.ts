import { expect, test } from 'vitest'
import { readAddress } from '../../site/src/address.ts'
import { imageTag, markdownImage, webAddress } from '../../site/src/embed.ts'

const URL = 'https://example.com/botijo/ada?state=love&color=sky'

test('Should write an address for the web, HTML and Markdown', () => {
  const address = readAddress('/botijo/ada?state=love&color=sky')

  expect(webAddress(address)).toBe(URL)
  expect(imageTag(address)).toContain(`src="${URL}"`)
  expect(imageTag(address)).toContain('alt="ada"')
  expect(markdownImage(address)).toBe(`![ada](${URL})`)
})

test('Should keep the name from breaking the code around it', () => {
  const name = `<b> "x" & [y] (z)`
  const address = { name, params: [] }
  const host = document.createElement('div')

  host.innerHTML = imageTag(address)

  expect(host.children).toHaveLength(1)
  expect(host.querySelector('img')!.alt).toBe(name)
  expect(markdownImage(address)).toMatch(
    /^!\[[^[]+\\\[y\\\] \(z\)\]\([^()]+\)$/,
  )
})
