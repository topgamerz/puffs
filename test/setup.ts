// jsdom says that it is Safari, for which bots are drawn in another way.
if ('document' in globalThis) {
  Object.defineProperty(navigator, 'vendor', {
    configurable: true,
    get: () => 'Google Inc.',
  })
}
