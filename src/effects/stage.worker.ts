import { createRenderer, type Frame, type Size } from './render'

type Message = { canvas: OffscreenCanvas } | { size: Size } | { frame: Frame, time: number }
let renderer: ReturnType<typeof createRenderer>

self.onmessage = ({ data }: MessageEvent<Message>) => {
  if ('canvas' in data) renderer = createRenderer(data.canvas)
  else if ('size' in data) renderer.resize(data.size)
  else {
    renderer.render(data.frame, data.time)
    self.postMessage('ready')
  }
}
