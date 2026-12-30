import { CATALOG } from 'botijo'
import { botijoUrl } from 'botijo/server'
import { installPrompt } from './install-prompt.ts'
import { SNIPPETS } from './snippets.ts'

type Input = Readonly<Record<string, unknown>>
type Framework = keyof typeof SNIPPETS

interface Tool {
  readonly name: string
  readonly description: string
  readonly inputSchema: Input
  readonly outputSchema: Input
  readonly execute: (args: Input) => Promise<Record<string, string>>
}

interface Registry {
  registerTool: (definition: Input) => void | Promise<void>
}

const FRAMEWORKS = Object.keys(SNIPPETS) as Framework[]
const FRAMEWORK = {
  type: 'string',
  enum: FRAMEWORKS,
  description: 'Target runtime or framework.',
}
const NAME = /^[^<>\r\n]+$/

const choice = <T extends string>(
  values: readonly T[],
  value: unknown,
): T | undefined => {
  if (value === undefined) return undefined
  const match = values.find((item) => item === value)
  if (!match) throw new TypeError(`Choose one of ${values.join(', ')}.`)

  return match
}

const schema = (properties: Input, required: string[] = []): Input => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
})

const text = { type: 'string' }
const url = { type: 'string', format: 'uri' }

const installation: Tool = {
  name: 'get_botijo_install_prompt',
  description:
    'Get instructions for installing the botijo SVG avatar library in an existing project. Omit the framework to let the coding agent detect it. Returns text without running commands.',
  inputSchema: schema({ framework: FRAMEWORK }),
  outputSchema: schema({ prompt: text, guide: url }, ['prompt', 'guide']),
  execute: async ({ framework }) => ({
    prompt: installPrompt(choice(FRAMEWORKS, framework)),
    guide: new URL('./docs/', document.baseURI).href,
  }),
}

const avatar: Tool = {
  name: 'preview_botijo',
  description:
    'Get a botijo SVG avatar preview link and matching integration code. Use a public display name or ID. The same name keeps its appearance across states. Defaults to React.',
  inputSchema: schema(
    {
      name: {
        type: 'string',
        description: 'A public name or ID. It appears in the preview link.',
        minLength: 1,
        maxLength: 80,
        pattern: NAME.source,
      },
      framework: FRAMEWORK,
      state: {
        type: 'string',
        enum: CATALOG.state,
        description: 'Expression or activity.',
      },
      shape: {
        type: 'string',
        enum: CATALOG.shape,
        description: 'Body shape.',
      },
      color: {
        type: 'string',
        enum: CATALOG.color,
        description: 'Body colour.',
      },
      eyes: { type: 'string', enum: CATALOG.eyes, description: 'Eye shape.' },
      finish: {
        type: 'string',
        enum: CATALOG.finish,
        description: 'Surface material.',
      },
      badge: {
        type: 'string',
        enum: CATALOG.badge,
        description: 'Notification or sign. Use none to hide a state’s sign.',
      },
      badgeCorner: {
        type: 'string',
        enum: CATALOG.badgeCorner,
        description: 'Corner for the badge.',
      },
      badgeColor: {
        type: 'string',
        enum: CATALOG.color,
        description: 'Badge colour.',
      },
    },
    ['name'],
  ),
  outputSchema: schema({ preview: url, code: text }, ['preview', 'code']),
  execute: async ({ name, framework, ...look }) => {
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      name.length > 80 ||
      !NAME.test(name)
    )
      throw new TypeError('Use a short public name on one line.')

    const target = choice(FRAMEWORKS, framework) ?? 'React'
    const options = {
      name,
      state: choice(CATALOG.state, look.state),
      shape: choice(CATALOG.shape, look.shape),
      color: choice(CATALOG.color, look.color),
      eyes: choice(CATALOG.eyes, look.eyes),
      finish: choice(CATALOG.finish, look.finish),
      badge: choice(CATALOG.badge, look.badge),
      badgeCorner: choice(CATALOG.badgeCorner, look.badgeCorner),
      badgeColor: choice(CATALOG.color, look.badgeColor),
    }
    const link = new URL('./view.html', document.baseURI)
    link.hash = botijoUrl('', { ...options, animate: target !== 'Server' })
    return { preview: link.href, code: SNIPPETS[target](options) }
  },
}

export const registerAgentTools = async (): Promise<void> => {
  const manager = (window as Window & { toolManager?: Registry }).toolManager
  const context =
    (document as Document & { modelContext?: Registry }).modelContext ??
    (navigator as Navigator & { modelContext?: Registry }).modelContext

  if (!manager?.registerTool && !context?.registerTool) return

  const register = async ({
    name,
    execute,
    ...properties
  }: Tool): Promise<void> => {
    if (manager?.registerTool) {
      return manager.registerTool({
        name,
        execute,
        naturalLanguageProperties: {
          ...properties,
          annotations: { effectHint: 'none', audienceHint: 'developer' },
        },
      })
    }

    return context?.registerTool({
      name,
      execute,
      ...properties,
      annotations: { readOnlyHint: true },
    })
  }
  await Promise.all([register(installation), register(avatar)])
}
