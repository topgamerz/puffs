/** A clean project where the packed library is installed and put to work. */
export interface Stage {
  /** Packages installed next to botijo. */
  readonly peers: readonly string[]
  /** Files of the project, besides its `package.json`. */
  readonly files: Readonly<Record<string, string>>
  /** Commands that have to succeed, one after another. */
  readonly runs: readonly (readonly [command: string, ...args: string[]])[]
}

type Modules = Readonly<Record<string, string>>

/** Runs the same checks twice: once with `import` and once with `require`. */
export const inBothFormats = (modules: Modules, checks: string) => {
  const imports = Object.entries(modules)
  const esm = imports.map(
    ([name, path]) => `import * as ${name} from '${path}'`,
  )
  const cjs = imports.map(([name, path]) => {
    return `const ${name} = require('${path}')`
  })

  return {
    files: {
      'esm.mjs': `import assert from 'node:assert/strict'\n${esm.join('\n')}${checks}`,
      'cjs.cjs': `const assert = require('node:assert/strict')\n${cjs.join('\n')}${checks}`,
    },
    runs: [
      ['node', 'esm.mjs'],
      ['node', 'cjs.cjs'],
    ],
  } as const
}
