import type { DetectorMessage, Observation } from './gestures.ts'

type Callbacks = {
  loading: () => void
  update: (result: Observation) => void
  failure: (reason: string) => void
}

export const trackingError = 'Hand tracking could not load. Check your connection and browser graphics support, then try again.'
function cameraError(error: unknown) {
  switch ((error as Error)?.name) {
    case 'NotAllowedError': case 'SecurityError':
      return 'Camera access was blocked. Allow camera access in your browser’s site settings, then try again.'
    case 'NotFoundError': case 'OverconstrainedError':
      return 'No camera was found. Connect a camera and try again.'
    default:
      return 'Camera unavailable. Close other apps using your camera and try again.'
  }
}

export function startSession(video: HTMLVideoElement, callbacks: Callbacks) {
  let stopped = false
  let stream: MediaStream | undefined
  let detector: Worker | undefined
  let raf = 0
  let timer = 0
  let lastTime = -1
  let lastFrame = -100

  function stop() {
    if (stopped) return
    stopped = true
    clearTimeout(timer)
    cancelAnimationFrame(raf)
    detector?.terminate()
    stream?.getTracks().forEach(track => track.stop())
    if (video.srcObject === stream) video.srcObject = null
  }

  function fail(message: string) {
    if (stopped) return
    stop()
    callbacks.failure(message)
  }

  // Back pressure: only schedule another frame after the worker replies.
  async function sample(now: number) {
    if (stopped || !detector) return
    if (video.readyState < 2 || video.currentTime === lastTime || now - lastFrame < 40) {
      raf = requestAnimationFrame(sample)
      return
    }
    lastTime = video.currentTime
    lastFrame = now
    try {
      const frame = await createImageBitmap(video)
      if (stopped) return frame.close()
      detector.postMessage({ frame, timestamp: now }, [frame])
    } catch {
      fail(trackingError)
    }
  }

  async function connect() {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      return fail('Camera access needs a supported browser on HTTPS or localhost.')
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 540 } },
      })
      if (stopped) return stream.getTracks().forEach(track => track.stop())
      stream.getVideoTracks()[0].onended = () => fail('Camera disconnected. Reconnect it and try again.')
      callbacks.loading()
      timer = window.setTimeout(() => fail(trackingError), 45000)
      video.srcObject = stream
      await video.play()
    } catch (error) {
      return fail(cameraError(error))
    }
    if (stopped) return
    try {
      detector = new Worker(new URL('./detector.worker.ts', import.meta.url), { type: 'module' })
      detector.onerror = () => fail(trackingError)
      detector.onmessage = ({ data }: MessageEvent<DetectorMessage>) => {
        if (stopped) return
        if (data.type === 'error') return fail(trackingError)
        if (data.type === 'frame') {
          clearTimeout(timer)
          timer = window.setTimeout(() => fail('Camera frames stopped. Restart the camera to continue.'), 8000)
          callbacks.update(data.observation)
        }
        raf = requestAnimationFrame(sample)
      }
    } catch {
      fail(trackingError)
    }
  }
  void connect()
  return stop
}
