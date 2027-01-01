export type Point = { x: number, y: number }
export type Hand = Point & { fist: boolean, span: number }
export type Observation = { hands: Hand[], burst: boolean }
export type Spell = 'shield' | 'charge' | 'burst'

export function describeHand(points: Point[], aspect: number): Hand | null {
  if (points.length !== 21 || !points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y))) return null
  const distance = (i: number, j: number) =>
    Math.hypot((points[i].x - points[j].x) * aspect, points[i].y - points[j].y)
  // Compare tips with middle joints instead of measuring a fixed wrist radius.
  const span = Math.max(distance(5, 17), distance(0, 9))
  if (span < 0.015) return null
  const curled = [8, 12, 16, 20].filter(i => distance(i, 0) < distance(i - 2, 0) + span * 0.08)
  const center = [0, 5, 9, 13, 17]
  const mean = (axis: keyof Point) => center.reduce((sum, i) => sum + points[i][axis], 0) / center.length
  return { x: mean('x'), y: mean('y'), span, fist: curled.length >= 3 }
}

export function observe(landmarks: Point[][], aspect: number, previouslyJoined: boolean): Observation {
  const hands = landmarks.slice(0, 2).map(points => describeHand(points, aspect)).filter(h => h !== null)
  const [a, b] = hands
  const distance = b && Math.hypot((a.x - b.x) * aspect, a.y - b.y)
  const burst = !!b && a.fist && b.fist && distance < (a.span + b.span) * (previouslyJoined ? 1 : 0.78)
  return { hands, burst }
}

// Match the centered object-fit: cover crop, including portrait displays.
export function project(hand: Hand, aspect: number, width: number, height: number, mirror: boolean) {
  const h = Math.max(height, width / aspect)
  return {
    x: width / 2 + (mirror ? -1 : 1) * (hand.x - 0.5) * aspect * h,
    y: height / 2 + (hand.y - 0.5) * h,
    radius: Math.min(Math.min(width, height) * 0.31, Math.max(40, hand.span * h * 1.55)),
  }
}

export type DetectorMessage = { type: 'ready' } | { type: 'error' }
  | { type: 'frame', observation: Observation }
