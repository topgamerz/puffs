# Changelog

Everything that changes for the people who use botijo is written here. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the versions follow
[Semantic Versioning](https://semver.org). While they start with `0.`, a breaking change
moves the middle number.

## 0.1.0 (unreleased)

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
