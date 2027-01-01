import { useEffect, useRef, type RefObject } from 'react'
import type { Preferences } from '../preferences'
import type { Observation, Spell } from '../tracking/gestures'
import { createRenderer, type Frame, type Size } from '../effects/render'

type Props = {
  video: RefObject<HTMLVideoElement | null>
  canvas: RefObject<HTMLCanvasElement | null>
  observation: RefObject<Observation>
  prefs: Preferences
  spell: Spell
  live: boolean
}

function attachSurface(host: HTMLElement, canvas: Props['canvas']) {
  // A transferred surface can only be used once. Replace it on remount or
  // worker failure so the same renderer can fall back to the main thread.
  function mount() {
    const surface = document.createElement('canvas')
    surface.className = 'effects'
    host.replaceChildren(surface)
    canvas.current = surface
    return surface
  }
  const surface = mount()
  let worker: Worker | undefined
  let renderer: ReturnType<typeof createRenderer> | undefined
  let pending = false
  let size: Size
  let latest: { frame: Frame, time: number } | undefined
  function fallback() {
    worker?.terminate()
    worker = undefined
    renderer = createRenderer(mount())
    if (size) renderer.resize(size)
    if (latest) renderer.render(latest.frame, latest.time)
  }
  if (typeof surface.transferControlToOffscreen === 'function') {
    try {
      worker = new Worker(new URL('../effects/stage.worker.ts', import.meta.url), { type: 'module' })
      const output = surface.transferControlToOffscreen()
      worker.onmessage = () => { pending = false }
      worker.onerror = fallback
      worker.postMessage({ canvas: output }, [output])
    } catch { fallback() }
  } else renderer = createRenderer(surface)

  return {
    resize(next: Size) {
      size = next
      worker?.postMessage({ size })
      renderer?.resize(size)
    },
    draw(frame: Frame, time: number, force: boolean) {
      if (!size) return
      latest = { frame, time }
      if (!worker) renderer?.render(frame, time)
      else if (force || !pending) {
        pending = true
        worker.postMessage(latest)
      }
    },
    dispose() {
      worker?.terminate()
      canvas.current = null
    },
  }
}

export function Stage({ video, canvas, observation, prefs, spell, live }: Props) {
  const anchor = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const clock = useRef(0)
  const output = useRef<ReturnType<typeof attachSurface> | null>(null)
  useEffect(() => {
    const surface = attachSurface(host.current!, canvas)
    output.current = surface
    return () => surface.dispose()
  }, [canvas])

  useEffect(() => {
    const renderer = output.current!
    let raf = 0
    let last = performance.now()
    const draw = (force: boolean) => {
      const source = video.current!
      const aspect = source.videoWidth / source.videoHeight || 1
      renderer.draw({ live, spell, prefs, observation: observation.current, aspect }, clock.current, force)
    }
    const observer = new ResizeObserver(() => {
      const rect = canvas.current!.getBoundingClientRect()
      const box = anchor.current!.getBoundingClientRect()
      const { width, height } = rect
      const dpr = Math.min(window.devicePixelRatio, 2, Math.sqrt(3000000 / (width * height)))
      renderer.resize({ width, height, dpr, radius: box.width / 2,
        x: box.left - rect.left + box.width / 2, y: box.top - rect.top + box.height / 2 })
      draw(true)
    })
    observer.observe(host.current!.parentElement!)
    observer.observe(anchor.current!)
    const tick = (now: number) => {
      const delta = now - last
      if (delta >= 1000 / (live ? 60 : 40) - 1) {
        last = now
        if (prefs.motion) clock.current += Math.min(delta / 1000, 0.06)
        draw(false)
      }
      raf = requestAnimationFrame(tick)
    }
    if (prefs.motion || live) raf = requestAnimationFrame(tick)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [video, canvas, observation, prefs, spell, live])

  return <>
    <video ref={video} muted playsInline hidden={!live} className={prefs.mirror ? 'mirrored' : ''} aria-hidden="true" />
    <div ref={host} aria-hidden="true" />
    <div ref={anchor} className="anchor" aria-hidden="true" />
  </>
}
