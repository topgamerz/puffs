import { afterEach, expect, test, vi } from 'vitest'
import { registerAgentTools } from '../../site/src/agents.ts'
import { installPrompt } from '../../site/src/install-prompt.ts'
import { SNIPPETS } from '../../site/src/snippets.ts'
import { CATALOG } from '../../src/catalog.ts'

interface Tool {
  name: string
  execute: (args: Record<string, unknown>) => Promise<Record<string, string>>
  inputSchema: { properties: { finish: { enum: readonly string[] } } }
  annotations: { readOnlyHint: boolean }
}

const registry = () => {
  const tools: Record<string, Tool> = {}
  const registerTool = (tool: Tool): void => {
    tools[tool.name] = tool
  }

  return { tools, registerTool }
}

const expose = (host: object, key: string, value: unknown): void => {
  Object.defineProperty(host, key, { value, configurable: true })
}

afterEach(() => {
  Reflect.deleteProperty(window, 'toolManager')
  Reflect.deleteProperty(document, 'modelContext')
  Reflect.deleteProperty(navigator, 'modelContext')
})

test('Should register the same read-only prompts and snippets the editor offers', async () => {
  const context = registry()
  expose(document, 'modelContext', context)
  const fallback = registry()
  expose(navigator, 'modelContext', fallback)
  await registerAgentTools()
  expect(fallback.tools).toEqual({})
  const install = context.tools.get_botijo_install_prompt!
  const avatar = context.tools.preview_botijo!

  expect(install.annotations.readOnlyHint).toBe(true)
  expect(avatar.annotations.readOnlyHint).toBe(true)
  expect(avatar.inputSchema.properties.finish.enum).toEqual(CATALOG.finish)
  expect(await install.execute({})).toMatchObject({ prompt: installPrompt() })
  const options = {
    name: 'Lía / ☀️',
    state: 'happy',
    finish: 'pearl',
    badge: 'dot',
    badgeCorner: 'bottom-right',
    badgeColor: 'cherry',
  } as const
  await Promise.all(
    Object.entries(SNIPPETS).map(async ([framework, snippet]) => {
      await expect(install.execute({ framework })).resolves.toMatchObject({
        prompt: installPrompt(framework),
      })
      const result = await avatar.execute({ framework, ...options })
      expect(result.code).toBe(snippet(options))
      const link = new URL(result.preview!)
      expect(link.pathname.endsWith('/view.html')).toBe(true)
      expect(decodeURIComponent(link.hash)).toContain(
        '#/Lía / ☀️?state=happy&finish=pearl&badge=dot&badgeCorner=bottom-right&badgeColor=cherry',
      )
      expect(link.hash.includes('animate')).toBe(framework !== 'Server')
    }),
  )
})

test('Should validate public names and values even when an agent skips the schema', async () => {
  const context = registry()
  expose(navigator, 'modelContext', context)
  await registerAgentTools()
  const preview = context.tools.preview_botijo!.execute
  await expect(preview({ name: 'ada' })).resolves.toMatchObject({
    code: SNIPPETS.React({ name: 'ada' }),
  })
  await expect(preview({ name: '   ' })).rejects.toThrow(TypeError)
  await expect(preview({ name: 'a\nb' })).rejects.toThrow(TypeError)
  await expect(preview({ name: 'ada', shape: 'unknown' })).rejects.toThrow(
    TypeError,
  )
  await expect(
    preview({ name: 'ada', framework: 'constructor' }),
  ).rejects.toThrow(TypeError)
})

test('Should use the tool manager when available and do nothing without an agent API', async () => {
  await expect(registerAgentTools()).resolves.toBeUndefined()
  const registerTool = vi.fn<(tool: object) => void>()
  expose(window, 'toolManager', { registerTool })
  await registerAgentTools()
  expect(registerTool).toHaveBeenCalledTimes(2)
  expect(registerTool.mock.calls[0]![0]).toMatchObject({
    name: 'get_botijo_install_prompt',
    naturalLanguageProperties: { annotations: { effectHint: 'none' } },
  })
})
