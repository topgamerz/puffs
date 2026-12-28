import { preview } from './preview.ts'

globalThis.addEventListener(
  'message',
  async ({ data }: MessageEvent<string>) => {
    globalThis.postMessage(await preview(data), { transfer: [] })
  },
)
