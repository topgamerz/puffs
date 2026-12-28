import { serveBotijo } from 'botijo/server'

export interface Preview {
  readonly source: string
  readonly summary: string
}

/** Run the same handler as the server demo, without making a network request. */
export const preview = async (url: string): Promise<Preview> => {
  const response = serveBotijo(new Request(url))
  const [type] = response.headers.get('Content-Type')!.split(';')
  const svg = await response.text()
  const weight = (new Blob([svg]).size / 1000).toFixed(1)

  return {
    source: `data:${type},${encodeURIComponent(svg)}`,
    summary: `${response.status} · ${type} · ${weight} kB`,
  }
}
