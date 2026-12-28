import type { ReactElement } from 'react'
import { useState } from 'react'
import type { Address, Param } from '../address.ts'
import { imageTag, markdownImage, webAddress } from '../embed.ts'
import { AddressBar } from '../parts/address-bar.tsx'
import { Code } from '../parts/code.tsx'
import { Picture } from '../parts/picture.tsx'
import { Tabs } from '../parts/tabs.tsx'

const NEXT = `// app/botijo/[name]/route.ts
export { serveBotijo as GET } from 'botijo/server'`

const HONO = `import { serveBotijo } from 'botijo/server'

app.get('/botijo/:name', (c) => serveBotijo(c.req.raw))`

const SVELTEKIT = `// src/routes/botijo/[name]/+server.js
import { serveBotijo } from 'botijo/server'

export const GET = ({ request }) => serveBotijo(request)`

const CLOUDFLARE = `import { serveBotijo } from 'botijo/server'

export default { fetch: serveBotijo }`

const BUN = `import { serveBotijo } from 'botijo/server'

Bun.serve({ routes: { '/botijo/:name': serveBotijo } })`

const DENO = `import { serveBotijo } from 'npm:botijo/server'

Deno.serve(serveBotijo)`

const NODE = `import { createServer } from 'node:http'
import { serveBotijo } from 'botijo/server'

createServer(async ({ url }, reply) => {
  const botijo = serveBotijo(new Request(\`http://localhost\${url}\`))

  reply.writeHead(botijo.status, Object.fromEntries(botijo.headers))
  reply.end(await botijo.text())
}).listen(3000)`

const SERVERS = Object.entries({
  'Next.js': NEXT,
  Hono: HONO,
  SvelteKit: SVELTEKIT,
  Cloudflare: CLOUDFLARE,
  Bun: BUN,
  Deno: DENO,
  Node: NODE,
}).map(([name, code]) => {
  return { name, content: <Code label={`${name} route`}>{code}</Code> }
})

const FIRST: readonly Param[] = [
  ['state', 'love'],
  ['color', 'sky'],
  ['animate', ''],
]

interface LinkProps {
  readonly name: string
}

export const Link = ({ name }: LinkProps): ReactElement => {
  const [known, setKnown] = useState(name)
  const [address, setAddress] = useState<Address>({ name, params: FIRST })

  if (name !== known) {
    setKnown(name)
    setAddress({ ...address, name })
  }

  const uses = [
    {
      name: 'URL',
      content: <Code label="Address">{webAddress(address)}</Code>,
    },
    {
      name: 'HTML',
      content: <Code label="Image tag">{imageTag(address)}</Code>,
    },
    {
      name: 'Markdown',
      content: <Code label="Markdown image">{markdownImage(address)}</Code>,
    },
  ]

  return (
    <section className="link" id="url">
      <div className="heading">
        <h2>A botijo in a URL</h2>
        <p>
          Change the underlined words, then share a preview or download the SVG.
          To embed a live URL, add one route to your server.
        </p>
      </div>
      <div className="exchange">
        <AddressBar address={address} onChange={setAddress} />
        <Picture address={address} />
      </div>
      <div className="ways">
        <div>
          <h3>Embed the botijo</h3>
          <Tabs label="Ways to use it" tabs={uses} />
          <p>Replace example.com with the domain serving your SVG.</p>
        </div>
        <div>
          <h3>Add a route</h3>
          <Tabs label="Server" tabs={SERVERS} />
        </div>
      </div>
    </section>
  )
}
