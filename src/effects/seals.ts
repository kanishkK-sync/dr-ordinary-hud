import type { Spell } from '../tracking/gestures'

export type Brush = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
const tau = Math.PI * 2
const palettes = {
  shield: ['#ff6412', '#ff9b25', '#ffdf95'],
  charge: ['#862bff', '#be71ff', '#f2caff'],
  burst: ['#008cff', '#31ceff', '#c1faff'],
}
export const sparkColor = (spell: Spell) => palettes[spell][1]

function circle(c: Brush, r: number, weight = 1, start = 0, end = tau) {
  c.beginPath()
  c.arc(0, 0, r, start, end)
  c.lineWidth = weight
  c.stroke()
}

function path(c: Brush, coords: number[], weight = 1) {
  c.beginPath()
  for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1])
  c.lineWidth = weight
  c.stroke()
}

function radial(c: Brush, count: number, draw: (index: number) => void) {
  c.save()
  for (let i = 0; i < count; i++) {
    draw(i)
    c.rotate(tau / count)
  }
  c.restore()
}

function polygon(c: Brush, count: number, r: number, weight: number) {
  c.beginPath()
  for (let i = 0; i <= count; i++) {
    c.lineTo(r * Math.sin(i * tau / count), -r * Math.cos(i * tau / count))
  }
  c.lineWidth = weight
  c.stroke()
}

// Each glyph is a string of connected points on a 3 by 5 grid.
const alphabet = ['majh', 'mboei', 'akci', 'bmfjd', 'aekl', 'nakce', 'njbe', 'maio', 'dfnb', 'abnjf', 'mboci', 'dklbf', 'mceog', 'bnfhd', 'adief', 'ogcma', 'bnhfj', 'agmec', 'ondbc', 'mbihk', 'nbjd', 'aoigm', 'akcid', 'fnab']
function runes(c: Brush, count: number, r: number, size: number) {
  radial(c, count, i => {
    c.save()
    c.translate(0, -r)
    c.scale(size, size)
    const glyph = alphabet[(i * 7 + Math.floor(i / 8)) % alphabet.length]
    path(c, Array.from(glyph).flatMap(ch => {
      const n = ch.charCodeAt(0) - 97
      return [(n % 3 - 1) * 5, (Math.floor(n / 3) - 2) * 4]
    }), 1.7)
    if (i % 3 === 0) path(c, [-6, -4, 5, 5], 1)
    c.restore()
  })
}

function perimeter(c: Brush, [fire, gold, hot]: string[]) {
  c.strokeStyle = gold
  circle(c, 285, 1)
  circle(c, 278, 2.3)
  circle(c, 269, 0.9)
  circle(c, 237, 1.6)
  circle(c, 232, 0.8)
  radial(c, 240, i => {
    const tick = i % 10 === 0 ? 13 : i % 5 === 0 ? 7 : 3
    path(c, [0, -287, 0, -287 - tick], i % 5 === 0 ? 1.6 : 0.85)
  })
  c.strokeStyle = hot
  runes(c, 64, 253, 1.26)
  radial(c, 12, i => {
    circle(c, 281, 2.2, 0.02, 0.34)
    circle(c, 301, 0.8, 0.05, 0.4)
    circle(c, 272, 1.8, 0.35, 0.5)
    if (i % 3) return
    path(c, [-9, -297, 0, -318, 9, -297, 0, -280, -9, -297], 2)
    path(c, [0, -286, 0, -332], 1.2)
  })
  c.strokeStyle = fire
  radial(c, 120, () => path(c, [-4, -229, 0, -222, 4, -229], 1.2))
  c.strokeStyle = gold
  circle(c, 220, 2.2)
}

// Nested inscribed polygons, with small knots at their intersections.
function lattice(c: Brush, [fire, gold, hot]: string[], spell: Spell) {
  const sides = spell === 'shield' ? 4 : spell === 'charge' ? 3 : 5
  c.strokeStyle = fire
  radial(c, sides * 2, () => {
    path(c, [0, -215, 84, -69, 0, -43, -84, -69, 0, -215], 1.2)
    circle(c, 193, 1.6, 0.09, 0.31)
    path(c, [-18, -169, 0, -213, 18, -169], 1.8)
  })
  c.save()
  for (let i = 0; i < 2; i++) {
    c.strokeStyle = gold
    polygon(c, sides, 215, 3)
    polygon(c, sides, 205, 1)
    c.strokeStyle = hot
    polygon(c, sides, 211, 1.5)
    c.strokeStyle = gold
    polygon(c, sides, 162, 1.2)
    c.rotate(Math.PI / sides)
  }
  c.restore()
  c.strokeStyle = hot
  radial(c, sides * 2, () => {
    c.save()
    c.translate(0, -195)
    circle(c, 6, 1.4)
    c.restore()
    path(c, [0, -180, 0, -162], 1.6)
  })
  c.strokeStyle = gold
  circle(c, 152, 1.8)
  circle(c, 146)
  circle(c, 116, 2.4)
  runes(c, 36, 131, 0.86)
  c.strokeStyle = hot
  radial(c, 96, () => path(c, [0, -114, 0, -109], 1.3))
}

function heart(c: Brush, [fire, gold, hot]: string[], spell: Spell) {
  c.strokeStyle = gold
  const count = spell === 'shield' ? 8 : spell === 'charge' ? 6 : 10
  radial(c, count, i => {
    path(c, [-41, -49, 0, -105, 41, -49, 0, -25, -41, -49], 1.8)
    if (i % 2 === 0) path(c, [0, -107, 0, -62], 1.5)
  })
  circle(c, 106, 1.4)
  circle(c, 64)
  c.strokeStyle = hot
  circle(c, 57, 2)
  radial(c, 4, () => {
    path(c, [0, -49, 12, -12, 49, 0, 12, 12, 0, 49], 2)
    c.beginPath()
    c.moveTo(0, -41)
    c.quadraticCurveTo(3, -6, 31, 0)
    c.lineTo(0, 9)
    c.fillStyle = '#fff6d9'
    c.fill()
  })
  const flare = c.createRadialGradient(0, 0, 0, 0, 0, 92)
  flare.addColorStop(0, hot)
  flare.addColorStop(0.18, gold + 'aa')
  flare.addColorStop(1, fire + '00')
  c.fillStyle = flare
  c.globalCompositeOperation = 'lighter'
  c.fillRect(-95, -95, 190, 190)
}

function surface(size: number): Brush {
  if (typeof document === 'undefined') return new OffscreenCanvas(size, size).getContext('2d')!
  const canvas = document.createElement('canvas')
  canvas.height = canvas.width = size
  return canvas.getContext('2d')!
}

// Rasterize the fine strokes and bloom once. Only compositing and rotation
// happen per frame, even with two hands in view.
function layer(spell: Spell, draw: typeof heart) {
  const size = 896
  const ink = surface(size)
  const colors = palettes[spell]
  ink.translate(size / 2, size / 2)
  ink.scale(size / 720, size / 720)
  ink.lineJoin = 'round'
  draw(ink, colors, spell)
  const target = surface(size)
  target.shadowColor = colors[0]
  target.shadowBlur = 14
  target.drawImage(ink.canvas, 0, 0)
  target.globalCompositeOperation = 'lighter'
  target.shadowBlur = 6
  target.globalAlpha = 0.72
  target.drawImage(ink.canvas, 0, 0)
  return target.canvas
}

const cache = new Map<Spell, (HTMLCanvasElement | OffscreenCanvas)[]>()
export function drawSeal(c: Brush, spell: Spell, time: number) {
  let layers = cache.get(spell)
  if (!layers) {
    layers = [layer(spell, perimeter), layer(spell, lattice), layer(spell, heart)]
    cache.set(spell, layers)
  }
  const speed = spell === 'shield' ? 0.1 : spell === 'charge' ? 0.44 : 0.24
  for (let i = 0; i < layers.length; i++) {
    c.save()
    c.rotate(time * speed * [1, -0.72, 0.32][i])
    c.drawImage(layers[i], -360, -360, 720, 720)
    c.restore()
  }
}
