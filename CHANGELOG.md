# Changelog

Everything that changes for the people who use botijo is written here. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the versions follow
[Semantic Versioning](https://semver.org). While they start with `0.`, a breaking change
moves the middle number.

## Unreleased

### Added

- Two finishes for the components, playground and SVG exports. `crochet`
  wraps the body in loops of yarn and `fuzz` gives it a coat of fine, short
  fibres. Both work with one colour or two.

### Changed

- The components weigh about 1.4 kB more, minified and Brotli-compressed.

### Fixed

- A `working` botijo in a fabric finish now rolls through a full turn before
  its animated SVG repeats.
- Animated SVGs leave room for the still pose shown with reduced motion.

## 0.2.0 (2026-12-29)

### Added

- A `plush` finish that covers the body in thick, soft fur that swings as it
  moves, available in the playground, components and SVG exports.

### Changed

- A page full of botijos moves smoothly on a phone. Each one is drawn again only
  when the difference shows, and between all of them they never take more than a
  few milliseconds of a frame.
- Safari draws the lights and the fur of a botijo once and then moves them along
  with it.
- What the server renders stays on the page until it has to move, so hydration
  takes less.
- The components weigh about 3.5 kB more, minified and compressed. Half of that is
  the fur.

## 0.1.0 (2026-12-28)

### Added

- `<Botijo>` components for React, Vue, Svelte, Solid and Preact, plus
  `mountBotijo` for plain JavaScript.
- 24 states, 20 gestures, 18 shapes, 16 colours, 6 pairs of eyes and 6 finishes.
  Use `defineState`, `defineGesture` and `defineShape` to create your own.
- Still SVGs with `renderBotijo` and `botijoDataUri`, and animated SVGs with
  `recordBotijo`. The components and recorded animations respect reduced motion.
- `botijo/server` for SVG responses and URLs, and `botijo/audio` for making a
  botijo follow a voice.
- A playground with live component examples, SVG downloads, shareable previews
  and a guide for coding agents.
