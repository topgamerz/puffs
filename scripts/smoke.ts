import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { PREACT } from './smoke/preact.ts'
import { REACT_AND_VUE } from './smoke/react-vue.ts'
import { SERVER } from './smoke/server.ts'
import { SOLID } from './smoke/solid.ts'
import type { Stage } from './smoke/stage.ts'
import { SVELTE } from './smoke/svelte.ts'

const run = promisify(execFile)

const ROOT = resolve(import.meta.dirname, '..')

const STAGES: readonly Stage[] = [
  ...REACT_AND_VUE,
  ...SVELTE,
  ...SOLID,
  ...PREACT,
  ...SERVER,
]

const pack = async (folder: string): Promise<string> => {
  const { stdout } = await run(
    'npm',
    ['pack', '--ignore-scripts', '--json', '--pack-destination', folder],
    { cwd: ROOT },
  )
  const [{ filename }] = JSON.parse(stdout) as [{ filename: string }]

  return join(folder, filename)
}

const write = async (path: string, content: string): Promise<void> => {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, content)
}

const tryOut = async (
  tarball: string,
  { peers, files, runs }: Stage,
): Promise<void> => {
  const cwd = await mkdtemp(join(tmpdir(), 'botijo-'))

  try {
    await Promise.all(
      Object.entries({ 'package.json': '{ "private": true }', ...files }).map(
        ([file, content]) => write(join(cwd, file), content),
      ),
    )
    await run(
      'npm',
      ['install', '--no-audit', '--no-fund', tarball, ...peers],
      { cwd },
    )

    for (const [command, ...args] of runs) {
      // oxlint-disable-next-line eslint/no-await-in-loop
      await run(command, args, { cwd })
    }

    console.log(`✔ ${peers.join(', ')}`)
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
}

const folder = await mkdtemp(join(tmpdir(), 'botijo-pack-'))

try {
  const tarball = await pack(folder)

  const results = await Promise.allSettled(
    STAGES.map((stage) => tryOut(tarball, stage)),
  )
  const errors = results.flatMap((result): unknown[] => {
    return result.status === 'rejected' ? [result.reason] : []
  })

  if (errors.length) throw new AggregateError(errors, 'Some stages failed')
} finally {
  await rm(folder, { recursive: true, force: true })
}
