import { useEffect, useRef, type RefObject } from 'react'
import type { Preferences } from '../preferences'
import type { Observation, Spell } from '../tracking/gestures'
import { createRenderer } from '../effects/render'

type Props = {
  video: RefObject<HTMLVideoElement | null>
  canvas: RefObject<HTMLCanvasElement | null>
  observation: RefObject<Observation>
  prefs: Preferences
  spell: Spell
  live: boolean
}

export function Stage({ video, canvas, observation, prefs, spell, live }: Props) {
  const anchor = useRef<HTMLDivElement>(null)
  const clock = useRef(0)
  useEffect(() => {
    const renderer = createRenderer(canvas.current!, anchor.current!)
    let raf = 0
    let last = performance.now()
    const draw = () => {
      const source = video.current!
      const aspect = source.videoWidth / source.videoHeight || 1
      renderer.render({ live, spell, prefs, observation: observation.current, aspect }, clock.current)
    }
    const resize = () => {
      renderer.resize()
      draw()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas.current!)
    observer.observe(anchor.current!)
    const tick = (now: number) => {
      const delta = now - last
      if (delta >= 1000 / (live ? 60 : 40) - 1) {
        last = now
        if (prefs.motion) clock.current += Math.min(delta / 1000, 0.06)
        draw()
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
    <canvas ref={canvas} className="effects" aria-hidden="true" />
    <div ref={anchor} className="anchor" aria-hidden="true" />
  </>
}
