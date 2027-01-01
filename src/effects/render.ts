import type { Observation, Spell } from '../tracking/gestures'
import { project } from '../tracking/gestures'
import type { Preferences } from '../preferences'
import { drawSeal, sparkColor } from './seals'

type Context = CanvasRenderingContext2D
type Target = { x: number, y: number, radius: number, spell: Spell }
export type Frame = {
  live: boolean, spell: Spell, prefs: Preferences,
  observation: Observation, aspect: number
}

const motes = Array.from({ length: 520 }, () => ({
  angle: Math.random() * 2 * Math.PI, drift: Math.random() - 0.5,
  speed: Math.random(), phase: Math.random(), tail: Math.random() ** 5,
}))

function sparks(c: Context, time: number, spell: Spell, power: number) {
  const color = sparkColor(spell)
  c.globalCompositeOperation = 'lighter'
  for (const p of motes) {
    const progress = (p.phase + time * (0.09 + p.speed * 0.23)) % 1
    const r = 286 + progress ** 2 * (90 + p.speed * 365) + p.drift * 56 + power * p.speed * 310
    const angle = p.angle + progress * p.drift * 0.7
    const x = Math.cos(angle) * r
    const y = Math.sin(angle) * r * (1 - Math.max(0, r - 350) / 1150)
    const w = 0.65 + p.speed * 2
    const alpha = Math.sin(Math.PI * progress) * (0.55 + p.speed * 0.45)
    c.fillStyle = color
    c.globalAlpha = alpha * 0.13
    c.beginPath()
    c.arc(x, y, w * 1.6, 0, Math.PI * 2)
    c.fill()
    c.globalAlpha = alpha
    c.fillStyle = p.speed < 0.76 ? color : '#ffeac4'
    c.fillRect(x - w / 2, y - w / 2, w, w)
    if (p.tail > 0.25) {
      const length = (12 + power * 60) * p.tail
      c.strokeStyle = color
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x - (Math.cos(angle) + p.drift) * length, y - Math.sin(angle) * length)
      c.lineWidth = 1.3
      c.stroke()
    }
  }
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
}

function paint(c: Context, target: Target, time: number, flash: number, prefs: Preferences) {
  c.save()
  c.translate(target.x, target.y)
  const scale = target.radius * prefs.size / 30000
  c.scale(scale, scale)
  const color = sparkColor(target.spell)
  const aura = c.createRadialGradient(0, 0, 0, 0, 0, 490)
  aura.addColorStop(0, color + '48')
  aura.addColorStop(0.28, '#15071860')
  aura.addColorStop(0.54, color + '1d')
  aura.addColorStop(0.58, color + '36')
  aura.addColorStop(1, color + '00')
  c.fillStyle = aura
  c.fillRect(-490, -490, 980, 980)
  if (prefs.sparks) sparks(c, time, target.spell, flash)
  if (flash > 0) {
    c.strokeStyle = color
    c.globalAlpha = 1 - flash
    c.lineWidth = 4 * (1 - flash)
    c.beginPath()
    c.arc(0, 0, 285 + flash * 410, 0, Math.PI * 2)
    c.stroke()
    c.globalAlpha = 1
  }
  const pulse = 1 + (target.spell === 'charge' ? 0.038 * Math.sin(time * 5) : 0.008 * Math.sin(time * 2))
    + (target.spell === 'burst' ? 0.32 : 0.09) * Math.sin(flash * Math.PI)
  c.scale(pulse, pulse)
  drawSeal(c, target.spell, time)
  c.restore()
}

export function createRenderer(canvas: HTMLCanvasElement, anchor: HTMLElement) {
  const ctx = canvas.getContext('2d')!
  let previous: Target[] = []
  let preview = { x: 0, y: 0, radius: 0 }
  let width = 0, height = 0
  let start = -1
  let lastSpell = ''
  let joined = false

  function resize() {
    const rect = canvas.getBoundingClientRect()
    const box = anchor.getBoundingClientRect()
    width = rect.width
    height = rect.height
    const dpr = Math.min(window.devicePixelRatio, 2, Math.sqrt(3000000 / (width * height)))
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    preview = { x: box.left - rect.left + box.width / 2, y: box.top - rect.top + box.height / 2, radius: box.width / 2 }
    previous = []
  }

  function render(frame: Frame, time: number) {
    ctx.clearRect(0, 0, width, height)
    const { prefs, aspect, live, spell, observation: { hands, burst } } = frame
    if ((live && burst && !joined) || (!live && spell !== lastSpell)) start = time
    joined = live && burst
    lastSpell = live ? '' : spell
    const elapsed = (time - start) / 0.82
    const flash = prefs.motion && elapsed >= 0 && elapsed < 1 ? elapsed : 0
    if (!live) {
      previous = []
      paint(ctx, { ...preview, spell }, time, flash, prefs)
      return
    }
    const targets: Target[] = hands.map(hand => ({
      ...project(hand, aspect, width, height, prefs.mirror), spell: hand.fist ? 'charge' : 'shield',
    }))
    if (burst && targets.length === 2) {
      const [a, b] = targets
      targets.splice(0, 2, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, radius: a.radius + b.radius, spell: 'burst' })
    }
    for (const target of targets) {
      // Match by position, since the model may swap the two hands between frames.
      const distance = (p: Target) => Math.hypot(target.x - p.x, target.y - p.y)
      const closest = previous.sort((a, b) => distance(a) - distance(b)).shift()
      if (closest && distance(closest) < target.radius && prefs.motion) {
        target.x += (closest.x - target.x) * 0.56
        target.y += (closest.y - target.y) * 0.56
        target.radius += (closest.radius - target.radius) * 0.5
      }
      paint(ctx, target, time, flash, prefs)
    }
    previous = targets
  }
  return { render, resize }
}
