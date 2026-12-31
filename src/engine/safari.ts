/** Every browser of an iPhone is Safari inside. */
export const isSafari = (): boolean => {
  // Outside of a browser there may be a navigator that has no vendor.
  const vendor: string | undefined = globalThis.navigator?.vendor

  return vendor?.startsWith('Apple') ?? false
}

/**
 * Safari can lay out one thing on its own. With two of them waiting, it goes
 * over the whole page and paints most of it again.
 */
export const layOut = (element: Element): void => {
  if (isSafari()) element.getBoundingClientRect()
}
