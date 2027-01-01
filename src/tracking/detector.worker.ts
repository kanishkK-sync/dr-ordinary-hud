import { HandLandmarker } from '@mediapipe/tasks-vision'
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url'
import { observe, type DetectorMessage } from './gestures'

const send = (message: DetectorMessage) => self.postMessage(message)
async function start() {
  // TFLite sends informational CPU initialization messages to stderr.
  Object.assign(self, { Module: { printErr: (line: string) => {
    if (line.startsWith('INFO:')) console.info(line)
    else console.error(line)
  } } })
  const model = await HandLandmarker.createFromOptions(
    { wasmLoaderPath: new URL(wasmLoaderPath, self.location.href).href,
      wasmBinaryPath: new URL(wasmBinaryPath, self.location.href).href },
    {
      baseOptions: { modelAssetPath: '/hand_landmarker.task', delegate: 'CPU' },
      runningMode: 'VIDEO', numHands: 2,
      minHandDetectionConfidence: 0.55, minTrackingConfidence: 0.55,
    })
  let joined = false
  self.onmessage = ({ data }: MessageEvent<{ frame: ImageBitmap, timestamp: number }>) => {
    const { frame, timestamp } = data
    try {
      const result = model.detectForVideo(frame, timestamp)
      const observation = observe(result.landmarks, frame.width / frame.height, joined)
      joined = observation.burst
      send({ type: 'frame', observation })
    } catch {
      send({ type: 'error' })
    } finally {
      frame.close()
    }
  }
  send({ type: 'ready' })
}
start().catch(() => send({ type: 'error' }))
